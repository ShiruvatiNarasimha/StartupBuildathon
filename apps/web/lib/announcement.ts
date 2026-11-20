export const ANNOUNCEMENT_KEY = "ledgerline:announcement-dismissed";

/**
 * Runs in <head> before first paint. If the visitor dismissed the bar earlier, it's hidden
 * before anything renders, so there is no layout shift on reload.
 */
export const announcementScript = `try{if(localStorage.getItem(${JSON.stringify(ANNOUNCEMENT_KEY)})==="1")document.documentElement.dataset.announcement="dismissed"}catch(e){}`;
