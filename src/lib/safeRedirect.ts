/**
 * A post-sign-in return path must stay inside this app.
 *
 * A leading slash is not enough: `/\attacker.example` starts with `/` and is
 * not `//`, yet browsers parse it as an off-origin URL, so a crafted sign-in
 * link could land someone on a lookalike page after they authenticate.
 * Parsing the value and comparing origins rejects every such form.
 */
export function safeInternalRedirect(value: string | null | undefined): string | null {
  if (!value || !value.startsWith('/')) return null;
  try {
    const url = new URL(value, window.location.origin);
    if (url.origin !== window.location.origin) return null;
    if (!url.pathname.startsWith('/')) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}
