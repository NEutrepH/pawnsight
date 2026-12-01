/**
 * URL of a file shipped in public/, wherever the site is served from:
 * "/" in development, "/pawnsight/" on GitHub Pages.
 */
export function asset(path: string): string {
  return import.meta.env.BASE_URL + path.replace(/^\/+/, '')
}
