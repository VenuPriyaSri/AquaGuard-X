import React from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, ClipboardList } from 'lucide-react';
import type { ParameterStatus, PondHealthStatus } from '../../types/aquaguard';

interface StatusLabelProps {
  status: ParameterStatus | PondHealthStatus;
  compact?: boolean;
}

export const StatusLabel: React.FC<StatusLabelProps> = ({ status, compact = false }) => {
  if (status === 'Normal' || status === 'Healthy') {
    return (
      <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-semibold text-[#16A34A] whitespace-nowrap">
        <CheckCircle2 className={compact ? 'w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} />
        <span>{status}</span>
      </span>
    );
  }

  if (status === 'Warning') {
    return (
      <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-semibold text-[#D97706] whitespace-nowrap">
        <AlertTriangle className={compact ? 'w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} />
        <span>{status}</span>
      </span>
    );
  }

  if (status === 'Critical') {
    return (
      <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-semibold text-[#DC2626] whitespace-nowrap">
        <AlertOctagon className={compact ? 'w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} />
        <span>{status}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-semibold text-slate-600 whitespace-nowrap">
      <ClipboardList className={compact ? 'w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} />
      <span>{status}</span>
    </span>
  );
};
