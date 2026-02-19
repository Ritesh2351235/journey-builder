import { ReactNode } from 'react';

interface TimelineProps {
  children: ReactNode;
}

export function Timeline({ children }: TimelineProps) {
  return (
    <div className="relative max-w-4xl mx-auto px-4 py-8">
      {/* Timeline line */}
      <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-200" />
      
      {/* Timeline items */}
      <div className="space-y-8">
        {children}
      </div>
    </div>
  );
}

interface TimelineItemProps {
  children: ReactNode;
  date: string;
}

export function TimelineItem({ children, date }: TimelineItemProps) {
  return (
    <div className="relative flex gap-6">
      {/* Timeline dot */}
      <div className="flex-shrink-0 w-16 flex items-start justify-center pt-1">
        <div className="w-3 h-3 rounded-full bg-blue-500 border-4 border-white shadow-sm relative z-10" />
      </div>
      
      {/* Content */}
      <div className="flex-1 pb-8">
        <div className="text-sm text-gray-500 mb-2">{date}</div>
        {children}
      </div>
    </div>
  );
}
