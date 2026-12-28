// Tool and rule ids the plugin's skills may name before they exist, each with the card that brings it in
// (prism-skills, 2026-12-12). When a module lands, its ids leave this list: the plugin check refuses an id that
// has arrived, one no skill names, and one whose card is done without it.
export const COMING = {
  tools: {},
  rules: {},
};
