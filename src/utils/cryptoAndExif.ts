export interface ExtractedFileMetadata {
  sha256Hash: string;
  fileSizeBytes: number;
  mimeType: string;
  lastModifiedIso: string;
  exifVerified: boolean;
  exifSummary: string;
  captureTimestamp: string;
}

export async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function readAscii(view: DataView, start: number, length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    if (start + i >= view.byteLength) break;
    const code = view.getUint8(start + i);
    if (code === 0) break;
    if (code >= 32 && code <= 126) {
      out += String.fromCharCode(code);
    }
  }
  return out.trim();
}

function parseJpegExif(buffer: ArrayBuffer): { found: boolean; make?: string; model?: string; dateTime?: string } {
  try {
    const view = new DataView(buffer);
    if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) {
      return { found: false };
    }
    let offset = 2;
    while (offset + 4 < view.byteLength) {
      const marker = view.getUint16(offset, false);
      offset += 2;
      if (marker === 0xffe1) {
        // APP1 EXIF segment
        const header = readAscii(view, offset + 2, 4);
        if (header === 'Exif') {
          const tiffStart = offset + 8;
          const littleEndian = view.getUint16(tiffStart, false) === 0x4949;
          const ifdOffset = view.getUint32(tiffStart + 4, littleEndian);
          const dirStart = tiffStart + ifdOffset;
          if (dirStart + 2 >= view.byteLength) return { found: true };
          const entries = view.getUint16(dirStart, littleEndian);
          let make: string | undefined;
          let model: string | undefined;
          let dateTime: string | undefined;

          for (let i = 0; i < entries; i++) {
            const entryOffset = dirStart + 2 + i * 12;
            if (entryOffset + 12 > view.byteLength) break;
            const tag = view.getUint16(entryOffset, littleEndian);
            const count = view.getUint32(entryOffset + 4, littleEndian);
            const valueOffset = view.getUint32(entryOffset + 8, littleEndian);
            if (tag === 0x010f && count > 4 && tiffStart + valueOffset + count <= view.byteLength) {
              make = readAscii(view, tiffStart + valueOffset, count);
            } else if (tag === 0x0110 && count > 4 && tiffStart + valueOffset + count <= view.byteLength) {
              model = readAscii(view, tiffStart + valueOffset, count);
            } else if (tag === 0x0132 && count > 4 && tiffStart + valueOffset + count <= view.byteLength) {
              dateTime = readAscii(view, tiffStart + valueOffset, count);
            }
          }
          return { found: true, make, model, dateTime };
        }
      } else if ((marker & 0xff00) !== 0xff00) {
        break;
      } else {
        const size = view.getUint16(offset, false);
        offset += size;
      }
    }
    return { found: false };
  } catch {
    return { found: false };
  }
}

export async function extractFileMetadata(file: File): Promise<{ metadata: ExtractedFileMetadata; dataUrl?: string }> {
  const buffer = await file.arrayBuffer();
  const sha256Hash = await computeSha256Hex(buffer);
  const lastModifiedIso = new Date(file.lastModified).toISOString();

  let exifVerified = false;
  let exifSummary = `File System Modified: ${lastModifiedIso}`;
  let captureTimestamp = lastModifiedIso;

  if (file.type === 'image/jpeg' || file.name.toLowerCase().endsWith('.jpg') || file.name.toLowerCase().endsWith('.jpeg')) {
    const exif = parseJpegExif(buffer);
    if (exif.found) {
      exifVerified = true;
      const parts = [
        exif.make || exif.model ? `Device: ${[exif.make, exif.model].filter(Boolean).join(' ')}` : 'EXIF Header Present',
        exif.dateTime ? `EXIF DateTime: ${exif.dateTime}` : null,
      ].filter(Boolean);
      exifSummary = parts.join(' | ');
      if (exif.dateTime) {
        captureTimestamp = exif.dateTime;
      }
    }
  }

  let dataUrl: string | undefined;
  if (file.size <= 4 * 1024 * 1024 && (file.type.startsWith('image/') || file.type === 'application/pdf' || file.type.startsWith('text/'))) {
    dataUrl = await new Promise<string | undefined>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(file);
    });
  }

  return {
    metadata: {
      sha256Hash,
      fileSizeBytes: file.size,
      mimeType: file.type || 'application/octet-stream',
      lastModifiedIso,
      exifVerified,
      exifSummary,
      captureTimestamp,
    },
    dataUrl,
  };
}
