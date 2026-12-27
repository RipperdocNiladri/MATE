import React from 'react';
import { GraduationCap } from 'lucide-react';

export const BrandLogo: React.FC<{ subtitle?: boolean; size?: 'sm' | 'md' }> = ({
  subtitle = false,
  size = 'md',
}) => (
  <span className="inline-flex items-center gap-2.5 select-none">
    <span
      className={`${
        size === 'sm' ? 'h-8 w-8 rounded-[9px]' : 'h-9 w-9 rounded-[10px]'
      } inline-flex items-center justify-center bg-pastel-sage-soft border border-pastel-sage/50 text-pastel-sage-ink shrink-0`}
    >
      <GraduationCap className={size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]'} strokeWidth={1.9} />
    </span>
    <span className="flex flex-col leading-tight">
      <span className="font-display font-bold tracking-tight text-ink text-[15px]">M.A.T.E.</span>
      {subtitle && <span className="text-[11px] text-ink-muted font-medium">Tranquil Education</span>}
    </span>
  </span>
);
