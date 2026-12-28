import { cn } from 'cn';

/**
 * A narrow border of painted tiles with the grout showing (painted-tile's border, at a touch). It sits under the
 * frame and on the empty night, never behind text, so it is decoration only and hidden from assistive technology.
 */
function TileBorder({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('tile-border h-10 w-full', className)} />;
}

export { TileBorder };
