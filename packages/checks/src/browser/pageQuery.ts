import type { PageQuery } from '../render/detectors/textOverlap';

/** Answers the detectors that ask the live page, about the elements a snapshot was taken of (same index). */
export function pageQuery(elements: readonly Element[]): PageQuery {
  const index = new Map(elements.map((element, i) => [element, i]));
  return {
    stackAt: (x, y) =>
      document
        .elementsFromPoint(x - scrollX, y - scrollY)
        .flatMap((element) => (index.has(element) ? [index.get(element) ?? 0] : [])),
    textOf: (i) => (elements[i]?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    loadErrors: () =>
      (window as unknown as { __swashPageErrors?: string[] }).__swashPageErrors ?? [],
    canvasBlank: (i) => {
      const canvas = elements[i];
      if (!(canvas instanceof HTMLCanvasElement)) return false;
      try {
        const context = canvas.getContext('2d');
        if (!context) return false;
        if (!canvas.width || !canvas.height) return true;
        const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
        return !data.some((value, at) => at % 4 === 3 && value > 0);
      } catch {
        return false;
      }
    },
  };
}
