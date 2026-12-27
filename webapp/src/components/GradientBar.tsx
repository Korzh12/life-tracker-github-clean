import React from 'react';
import { motion } from 'framer-motion';
import { pctColor } from '../utils/analytics';

interface GradientBarProps {
  label: string;
  sublabel?: string;
  pct: number;
  rawPctLabel?: string;
  height?: 'sm' | 'md' | 'lg';
  showBadge?: boolean;
  rightExtra?: React.ReactNode;
}

export const GradientBar: React.FC<GradientBarProps> = ({
  label,
  sublabel,
  pct,
  rawPctLabel,
  height = 'md',
  showBadge = true,
  rightExtra,
}) => {
  const clamped = Math.max(0, Math.min(100, pct));
  const hClass = height === 'sm' ? 'h-1.5' : height === 'lg' ? 'h-2.5' : 'h-2';
  const color = pctColor(clamped);

  const grad =
    clamped <= 45
      ? 'linear-gradient(90deg, #b91c1c 0%, #dc2626 100%)'
      : clamped <= 75
      ? 'linear-gradient(90deg, #dc2626 0%, #d97706 60%, #eab308 100%)'
      : 'linear-gradient(90deg, #dc2626 0%, #d97706 42%, #16a34a 100%)';

  return (
    <div className="w-full">
      {(label || showBadge || rightExtra) && (
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="min-w-0">
            {label && <div className="text-[13px] font-medium text-slate-200 truncate">{label}</div>}
            {sublabel && <div className="text-[11px] text-slate-400 truncate mt-0.5">{sublabel}</div>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {rightExtra}
            {showBadge && (
              <span
                className="text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-md bg-slate-900/90 border"
                style={{
                  color,
                  borderColor: `${color}45`,
                }}
              >
                {rawPctLabel ?? `${Math.round(pct)}%`}
              </span>
            )}
          </div>
        </div>
      )}
      <div className={`w-full rounded-full bg-slate-800/80 overflow-hidden ${hClass}`}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="h-full rounded-full"
          style={{ background: grad }}
        />
      </div>
    </div>
  );
};
