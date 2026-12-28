// Put this inline in <head>, after the stylesheet link and before anything paints. It sets the person's saved
// choice on the root before first paint, so a saved "dark" never flashes light. With no saved choice, or "system",
// it sets nothing, and the tokens follow prefers-color-scheme on their own.
try {
  var saved = localStorage.getItem('theme');
  if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved;
} catch (error) {
  // Storage can be blocked; the page then follows the system setting.
}
