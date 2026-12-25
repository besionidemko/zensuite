/** Keeps the page to open after sign-in inside ZenSuite, so links cannot lead elsewhere. */
const DEFAULT_PATH = '/';

export function safeReturnPath(requested: string | undefined, origin: string) {
  if (!requested?.startsWith('/')) return DEFAULT_PATH;
  const url = URL.parse(requested, origin);
  if (url?.origin !== origin) return DEFAULT_PATH;
  // "/.//other.example" becomes "//other.example", which browsers read as another site.
  return url.pathname.replace(/^\/+/, '/') + url.search + url.hash;
}
