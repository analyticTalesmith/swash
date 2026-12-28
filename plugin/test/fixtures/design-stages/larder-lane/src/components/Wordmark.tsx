/**
 * The restaurant's name set in type, in the awning green and the display serif, beside one painted tile as its
 * icon; there is no logo file yet. The tile is drawn in the brand green with a lighter wash and an ochre centre.
 */
function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2 font-heading text-lg font-bold text-primary">
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 40 40"
        className="size-8 border border-border"
      >
        <rect width="40" height="40" fill="#f9f6ee" />
        <g fill="#8fb0a2">
          <path d="M0 0 h9 a9 9 0 0 1 -9 9z" />
          <path d="M40 0 v9 a9 9 0 0 1 -9 -9z" />
          <path d="M0 40 v-9 a9 9 0 0 1 9 9z" />
          <path d="M40 40 h-9 a9 9 0 0 1 9 -9z" />
        </g>
        <g fill="#24483a">
          <path d="M20 7 C 23 13, 23 16, 20 19 C 17 16, 17 13, 20 7z" />
          <path d="M20 33 C 17 27, 17 24, 20 21 C 23 24, 23 27, 20 33z" />
          <path d="M7 20 C 13 17, 16 17, 19 20 C 16 23, 13 23, 7 20z" />
          <path d="M33 20 C 27 23, 24 23, 21 20 C 24 17, 27 17, 33 20z" />
        </g>
        <circle cx="20" cy="20" r="2.2" fill="#c98a2b" />
      </svg>
      Larder &amp; Lane
    </span>
  );
}

export { Wordmark };
