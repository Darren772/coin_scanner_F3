import React from 'react';
import type { Scenario } from '../../types';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'error' | 'warning' | 'info' | 'muted';
  size?: 'sm' | 'md';
  className?: string;
}

const variantClasses: Record<string, string> = {
  success: 'bg-brand-500/15 text-brand-400 border border-brand-500/30',
  error:   'bg-red-500/15 text-red-400 border border-red-500/30',
  warning: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
  info:    'bg-blue-500/15 text-blue-400 border border-blue-500/30',
  muted:   'bg-white/5 text-slate-400 border border-white/10',
};

const sizeClasses: Record<string, string> = {
  sm: 'text-xs px-2 py-0.5',
  md: 'text-sm px-2.5 py-1',
};

export function Badge({ children, variant = 'muted', size = 'sm', className = '' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center rounded-full font-medium ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}>
      {children}
    </span>
  );
}

// ── Scenario-specific badge ────────────────────────────────────────────────────

const scenarioConfig: Record<Scenario, { label: string; cls: string }> = {
  A: { label: 'A — Deviation',    cls: 'badge-scenario-A' },
  B: { label: 'B — Fibo Entry',   cls: 'badge-scenario-B' },
  C: { label: 'C — Trend Fibo',   cls: 'badge-scenario-C' },
  D: { label: 'D — Basic',        cls: 'badge-scenario-D' },
};

interface ScenarioBadgeProps {
  scenario: Scenario;
  short?: boolean;
}

export function ScenarioBadge({ scenario, short = false }: ScenarioBadgeProps) {
  const { label, cls } = scenarioConfig[scenario];
  return (
    <span className={`inline-flex items-center rounded-full text-xs font-semibold px-2.5 py-0.5 ${cls}`}>
      {short ? scenario : label}
    </span>
  );
}

// ── Pass/Fail badge ───────────────────────────────────────────────────────────

export function PassBadge({ pass }: { pass: boolean }) {
  return (
    <span className={pass ? 'phase-badge-pass' : 'phase-badge-fail'}>
      {pass ? 'Pass' : 'Fail'}
    </span>
  );
}
