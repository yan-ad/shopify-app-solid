import type {BoundaryErrorResponse} from './types';

/**
 * Pass thrown Fetch responses through unchanged (including status and headers).
 * Also accepts responses unwrapped by a host router, returning their trusted
 * server-generated HTML as a Fetch response. Unknown errors are rethrown.
 *
 * `data` is intentionally not escaped: Shopify authentication responses contain
 * executable App Bridge HTML. Never pass user-provided HTML to this boundary.
 * Prefer passing the original Response to retain security and redirect headers.
 */
export function errorBoundary(error: unknown): Response {
  if (error instanceof Response) return error;
  if (isBoundaryErrorResponse(error)) {
    return new Response(error.status === 204 || error.status === 205 || error.status === 304
      ? null : error.data || 'Handling response', {
      status: error.status,
      statusText: error.statusText,
      headers: {'Content-Type': 'text/html; charset=utf-8'},
    });
  }
  throw error;
}

function isBoundaryErrorResponse(error: unknown): error is BoundaryErrorResponse {
  if (typeof error !== 'object' || error === null) return false;
  const value = error as Partial<BoundaryErrorResponse>;
  return typeof value.status === 'number' && Number.isInteger(value.status) &&
    value.status >= 200 && value.status <= 599 &&
    typeof value.statusText === 'string' && typeof value.data === 'string';
}
