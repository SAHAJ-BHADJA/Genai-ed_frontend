'use client';

import { GraduationCap } from 'lucide-react';

interface CourseCardProps {
  code: string;
  title: string;
  instructorName?: string;
  semester?: string;
  newLecturesCount?: number;
  onClick: () => void;
}

export default function CourseCard({
  code,
  title,
  instructorName,
  semester,
  newLecturesCount,
  onClick
}: CourseCardProps) {
  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onClick(); } }}
      className="min-w-0 bg-card border border-border rounded-xl p-6 hover:shadow-lg transition-all cursor-pointer group"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="shrink-0 bg-brand-maroon p-3 rounded-xl group-hover:scale-110 transition-transform">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="max-w-full break-words inline-block bg-brand-yellow text-brand-maroon text-xs font-bold px-3 py-1 rounded-full">
              {code}
            </span>
          </div>
        </div>
        {newLecturesCount !== undefined && newLecturesCount > 0 && (
          <span className="px-3 py-1 bg-brand-yellow text-brand-maroon text-xs font-bold rounded-full">
            {newLecturesCount} new
          </span>
        )}
      </div>

      <h3 className="break-words text-lg font-bold text-foreground mb-2 line-clamp-2">{title}</h3>

      <div className="break-words space-y-2 text-sm text-muted-foreground">
        {instructorName && (
          <p>{instructorName}</p>
        )}
        {semester && (
          <p>{semester}</p>
        )}
      </div>
    </div>
  );
}
