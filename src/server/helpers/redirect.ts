/** Create a Fetch redirect response, including support for relative locations.
 * Unlike Response.redirect(), this preserves arbitrary ResponseInit headers and
 * the router-compatible default status (302).
 */
export function redirect(url: string, init: number | ResponseInit = 302): Response {
  const responseInit = typeof init === 'number' ? {status: init} : {...init};
  const headers = new Headers(responseInit.headers);
  headers.set('Location', url);
  return new Response(null, {...responseInit, status: responseInit.status ?? 302, headers});
}
