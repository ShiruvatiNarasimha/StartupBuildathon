/**
 * Runs in <head> before first paint. Marks the page as scripted, so reveal styles may hide
 * content that will animate in.
 */
export const headScript = `document.documentElement.classList.add("js");`;
