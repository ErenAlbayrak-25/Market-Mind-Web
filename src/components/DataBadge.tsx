import { AlertCircle, CheckCircle2, Info, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { DataNature, ReliabilityLevel } from '../types/analysis.ts';

export function ReliabilityIndicator({ level }: { level: ReliabilityLevel }) {
  if (level === 'yüksek') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Yüksek Güvenilirlik</span>
      </span>
    );
  }
  if (level === 'orta') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
        <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Orta Güvenilirlik</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 dark:text-rose-400 whitespace-nowrap">
      <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Düşük Güvenilirlik</span>
    </span>
  );
}

export function DataNatureIndicator({ nature }: { nature: DataNature }) {
  if (nature === 'gercek_bulgu') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Doğrulanmış Bulgu</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] dark:text-slate-400 whitespace-nowrap">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Analitik Tahmin</span>
    </span>
  );
}
