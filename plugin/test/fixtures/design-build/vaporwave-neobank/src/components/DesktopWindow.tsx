import type { ReactNode } from 'react';
import { cn } from 'cn';

/**
 * An old desktop window, vaporwave's found-object frame: a grey-lilac body with a bevelled edge and a teal
 * title bar. It frames a moment (the balance, an empty state); what sits inside it stays plain.
 */
export function DesktopWindow({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-label={title}
      className={cn('bg-window text-window-foreground shadow-window rounded-sm p-1', className)}
    >
      <div className="bg-window-title text-window-title-foreground flex items-center gap-2 px-2 py-1">
        <span aria-hidden="true" className="bg-window-title-foreground/80 size-3 rounded-xs" />
        <span className="text-sm font-medium">{title}</span>
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}
