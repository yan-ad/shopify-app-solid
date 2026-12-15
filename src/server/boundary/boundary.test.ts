import {describe, expect, it} from 'vitest';
import {boundary} from './index';

describe('framework-neutral boundary', () => {
  it('preserves the original response, HTML, status and security headers', async () => {
    const response = new Response('<script>appBridge()</script>', {
      status: 401, headers: {'Content-Security-Policy': "frame-ancestors 'none'"},
    });
    expect(boundary.error(response)).toBe(response);
    expect(await boundary.error(response).text()).toBe('<script>appBridge()</script>');
  });
  it('preserves redirect responses', () => {
    const response = new Response(null, {status: 302, headers: {Location: '/auth'}});
    expect(boundary.error(response)).toBe(response);
  });
  it('renders structurally unwrapped trusted HTML without React', async () => {
    const response = boundary.error({status: 401, statusText: 'Unauthorized', data: '<b>Authenticate</b>'});
    expect(response.status).toBe(401);
    expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
    expect(await response.text()).toBe('<b>Authenticate</b>');
  });
  it('handles an empty body and bodyless statuses', async () => {
    expect(await boundary.error({status: 200, statusText: '', data: ''}).text()).toBe('Handling response');
    expect(boundary.error({status: 204, statusText: '', data: ''}).body).toBeNull();
  });
  it.each([null, undefined, 'failure', new Error('failure'), {status: 401}, {status: 0, statusText: '', data: ''}])('rethrows unknown errors: %s', (error) => {
    try { boundary.error(error); expect.fail('Expected a throw'); } catch (caught) { expect(caught).toBe(error); }
  });
  it('prioritizes nonempty error headers', () => {
    const errorHeaders = new Headers({'X-Error': 'yes'});
    expect(boundary.headers({errorHeaders, loaderHeaders: new Headers({'X-Loader': 'yes'})})).toBe(errorHeaders);
  });
  it('merges all non-error header sources', () => {
    const headers = boundary.headers({parentHeaders: new Headers({'X-Parent': 'yes'}), loaderHeaders: new Headers({'X-Loader': 'yes'}), actionHeaders: new Headers({'X-Action': 'yes'}), errorHeaders: new Headers()});
    expect([...headers.keys()]).toEqual(['x-action', 'x-loader', 'x-parent']);
    expect([...boundary.headers({})]).toEqual([]);
  });
});
