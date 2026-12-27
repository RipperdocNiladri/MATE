import React from 'react';
import { BookOpen, Code2, FlaskConical, Sigma, Zap } from 'lucide-react';
import { Subject } from '../types';
import { getToneClasses } from '../data/sampleData';

export const SubjectIcon: React.FC<{
  subject: Pick<Subject, 'icon' | 'tone'>;
  size?: 'sm' | 'md' | 'lg';
}> = ({ subject, size = 'md' }) => {
  const tone = getToneClasses(subject.tone);
  const box =
    size === 'sm' ? 'h-8 w-8 rounded-[9px]' : size === 'lg' ? 'h-12 w-12 rounded-[12px]' : 'h-10 w-10 rounded-[10px]';
  const iconCls = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-5 w-5' : 'h-[18px] w-[18px]';

  const Icon =
    subject.icon === 'code'
      ? Code2
      : subject.icon === 'sigma'
        ? Sigma
        : subject.icon === 'zap'
          ? Zap
          : subject.icon === 'flask'
            ? FlaskConical
            : BookOpen;

  return (
    <span className={`inline-flex items-center justify-center shrink-0 ${box} ${tone.softBg} ${tone.text}`}>
      <Icon className={iconCls} strokeWidth={1.9} />
    </span>
  );
};
