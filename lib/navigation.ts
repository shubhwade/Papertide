/**
 * Full page load, used after signing in or out. A client-side navigation could
 * reuse a redirect that the router cached under the previous session.
 */
export function hardNavigate(path: string) {
  window.location.assign(path);
}
