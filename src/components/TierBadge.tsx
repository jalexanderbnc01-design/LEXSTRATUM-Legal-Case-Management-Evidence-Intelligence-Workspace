import React from 'react';
import type { EntityRefType, EvidentiaryTier } from '../types/lexstratum';

export const TIER_CONFIG: Record<
  EvidentiaryTier,
  { label: string; short: string; textClass: string; bgClass: string; borderClass: string }
> = {
  VERIFIED_FACT: {
    label: '[VERIFIED FACT]',
    short: 'VERIFIED FACT',
    textClass: 'text-[#34D399]',
    bgClass: 'bg-[#059669]/12',
    borderClass: 'border-[#059669]/40',
  },
  TENANT_ALLEGATION: {
    label: '[TENANT ALLEGATION]',
    short: 'TENANT ALLEGATION',
    textClass: 'text-[#FBBF24]',
    bgClass: 'bg-[#D97706]/12',
    borderClass: 'border-[#D97706]/40',
  },
  POTENTIAL_LEGAL_ISSUE: {
    label: '[POTENTIAL LEGAL ISSUE]',
    short: 'POTENTIAL LEGAL ISSUE',
    textClass: 'text-[#60A5FA]',
    bgClass: 'bg-[#3B82F6]/12',
    borderClass: 'border-[#3B82F6]/40',
  },
  REQUIRES_PROF_VERIFICATION: {
    label: '[REQUIRES PROF. VERIFICATION]',
    short: 'PROF. VERIFICATION REQ.',
    textClass: 'text-[#22D3EE]',
    bgClass: 'bg-[#06B6D4]/12',
    borderClass: 'border-[#06B6D4]/40',
  },
  NYV: {
    label: '[NYV — NOT YET VERIFIED]',
    short: 'NYV',
    textClass: 'text-[#9CA3AF]',
    bgClass: 'bg-[#292C30]',
    borderClass: 'border-[#3B4047]',
  },
};

export const TierTag: React.FC<{ tier: EvidentiaryTier; compact?: boolean }> = ({ tier, compact }) => {
  const cfg = TIER_CONFIG[tier] || TIER_CONFIG.NYV;
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-mono font-medium tracking-tight border whitespace-nowrap shrink-0 ${cfg.textClass} ${cfg.bgClass} ${cfg.borderClass}`}
    >
      {compact ? cfg.short : cfg.label}
    </span>
  );
};

export const EntityLinkButton: React.FC<{
  type: EntityRefType;
  id: string;
  onSelect: (type: EntityRefType, id: string) => void;
  subtle?: boolean;
}> = ({ type, id, onSelect, subtle }) => {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSelect(type, id);
      }}
      className={`inline-flex items-center font-mono text-[11px] px-1.5 py-0.5 rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        subtle
          ? 'border-[#2E3238] bg-[#1C1E22] text-[#D1D5DB] hover:border-[#3B82F6] hover:text-[#60A5FA]'
          : 'border-[#343941] bg-[#292C30] text-[#E5E7EB] hover:border-[#3B82F6] hover:text-[#60A5FA]'
      }`}
      title={`Inspect relational links for ${id}`}
    >
      {id}
    </button>
  );
};
