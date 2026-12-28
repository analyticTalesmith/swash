import type { ReactNode } from 'react';

/**
 * The header's brand moment: a dusk sky, a striped sun sinking behind the horizon and a cyan grid floor that
 * drifts slowly toward the viewer. The sun sits below the header's text, never behind it. The drift stops for people who ask their system to reduce motion.
 */
export function SunsetHorizon({ children }: { children: ReactNode }) {
  return (
    <header className="from-sky-top to-sky-horizon relative isolate overflow-hidden bg-linear-to-b">
      <div
        aria-hidden="true"
        className="from-sun-top to-sun-bottom absolute bottom-20 left-1/2 -z-10 size-40 -translate-x-1/2 translate-y-1/2 rounded-full bg-linear-to-b mask-[repeating-linear-gradient(to_bottom,black_0_12px,transparent_12px_16px)] md:right-[12%] md:left-auto md:size-56 md:translate-x-0"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 -z-10 h-20 overflow-hidden perspective-[12rem]"
      >
        <div className="bg-background absolute inset-x-[-50%] top-0 h-[200%] origin-top rotate-x-60 bg-[linear-gradient(var(--grid-line)_1px,transparent_1px),linear-gradient(90deg,var(--grid-line)_1px,transparent_1px)] bg-size-[2.5rem_2.5rem] motion-safe:animate-grid-drift" />
      </div>
      <div className="relative px-4 pt-6 pb-44 md:px-8">{children}</div>
    </header>
  );
}
