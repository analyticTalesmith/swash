import { cn } from 'cn';

// Latin letters and digits have full-width forms 0xFEE0 above their ASCII code points.
const toFullWidth = (text: string) =>
  text
    .replace(/[!-~]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0xfee0))
    .replace(/ /g, '　');

/**
 * Vaporwave's full-width, widely spaced lettering (Ａ Ｅ Ｓ Ｔ Ｈ Ｅ Ｔ Ｉ Ｃ) for a brand moment. Screen
 * readers get the plain words, since full-width forms are read letter by letter.
 */
export function WideText({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn('font-display tracking-vapor', className)}>
      <span aria-hidden="true">{toFullWidth(text)}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}
