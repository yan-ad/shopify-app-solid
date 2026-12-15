import {describe, expect, it} from 'vitest';
import {redirect} from './redirect';

describe('standards-based redirect', () => {
  it('supports relative locations and defaults to 302', async () => {
    const response = redirect('/auth?shop=example.myshopify.com');
    expect(response).toBeInstanceOf(Response);
    expect(response.status).toBe(302);
    expect(response.headers.get('Location')).toBe('/auth?shop=example.myshopify.com');
    expect(await response.text()).toBe('');
  });
  it('supports numeric status', () => {
    expect(redirect('/next', 303).status).toBe(303);
  });
  it('preserves init without mutating headers or status', () => {
    const headers = new Headers({'X-Test': 'yes', Location: '/old'});
    const init = {status: 307, statusText: 'Temporary Redirect', headers};
    const response = redirect('/new', init);
    expect(response.status).toBe(307);
    expect(response.statusText).toBe('Temporary Redirect');
    expect(response.headers.get('X-Test')).toBe('yes');
    expect(response.headers.get('Location')).toBe('/new');
    expect(headers.get('Location')).toBe('/old');
  });
  it('defaults object init to 302', () => {
    expect(redirect('/next', {headers: {'X-Test': 'yes'}}).status).toBe(302);
  });
});
