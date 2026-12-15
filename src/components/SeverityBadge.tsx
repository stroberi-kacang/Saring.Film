import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { SeverityLevel, VerdictCode } from '../types/advisory';

interface SeverityIndicatorProps {
  severity: SeverityLevel;
}

const SEVERITY_CONFIG: Record<
  SeverityLevel,
  {
    label: string;
    textColor: string;
    bgTint: string;
    borderTint: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  NONE: {
    label: 'Tidak Ada',
    textColor: 'text-emerald-800',
    bgTint: 'bg-emerald-50',
    borderTint: 'border-emerald-200',
    Icon: CheckCircle2,
  },
  MILD: {
    label: 'Ringan',
    textColor: 'text-amber-800',
    bgTint: 'bg-amber-50',
    borderTint: 'border-amber-200',
    Icon: AlertTriangle,
  },
  MODERATE: {
    label: 'Sedang',
    textColor: 'text-orange-800',
    bgTint: 'bg-orange-50',
    borderTint: 'border-orange-200',
    Icon: AlertTriangle,
  },
  SEVERE: {
    label: 'Berat / Eksplisit',
    textColor: 'text-red-800',
    bgTint: 'bg-red-50',
    borderTint: 'border-red-200',
    Icon: ShieldAlert,
  },
  UNKNOWN: {
    label: 'Belum Terverifikasi',
    textColor: 'text-slate-700',
    bgTint: 'bg-slate-100',
    borderTint: 'border-slate-200',
    Icon: HelpCircle,
  },
};

export const SeverityIndicator: React.FC<SeverityIndicatorProps> = ({ severity }) => {
  const cfg = SEVERITY_CONFIG[severity] ?? SEVERITY_CONFIG.UNKNOWN;
  const Icon = cfg.Icon;

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${cfg.bgTint} ${cfg.borderTint} ${cfg.textColor}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </div>
  );
};

interface VerdictBannerStyle {
  container: string;
  titleColor: string;
  subColor: string;
  Icon: React.ComponentType<{ className?: string }>;
}

export function getVerdictStyle(code: VerdictCode): VerdictBannerStyle {
  switch (code) {
    case 'SAFE':
      return {
        container: 'border-emerald-200 bg-emerald-50/70',
        titleColor: 'text-emerald-950',
        subColor: 'text-emerald-900',
        Icon: ShieldCheck,
      };
    case 'CAUTION':
      return {
        container: 'border-amber-200 bg-amber-50/70',
        titleColor: 'text-amber-950',
        subColor: 'text-amber-900',
        Icon: AlertTriangle,
      };
    case 'UNSAFE':
      return {
        container: 'border-red-200 bg-red-50/70',
        titleColor: 'text-red-950',
        subColor: 'text-red-900',
        Icon: ShieldAlert,
      };
    default:
      return {
        container: 'border-slate-200 bg-slate-100/80',
        titleColor: 'text-slate-900',
        subColor: 'text-slate-700',
        Icon: HelpCircle,
      };
  }
}
