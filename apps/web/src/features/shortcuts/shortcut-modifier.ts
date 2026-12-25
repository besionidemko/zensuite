/** The key held down for shortcuts, as it is written on the person's keyboard. */
const isMac = /mac|iphone|ipad/i.test(navigator.userAgent);
export const shortcutModifier = isMac ? '⌘' : 'Ctrl';
