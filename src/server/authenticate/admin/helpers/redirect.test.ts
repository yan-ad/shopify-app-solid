import {describe, expect, it} from 'vitest';
import {AppDistribution, type BasicParams} from '../../../types';
import {redirectFactory} from './redirect';

const params = {
  config: {appUrl: 'https://app.example.com', apiKey: 'key', distribution: AppDistribution.AppStore},
  logger: {debug: () => {}, info: () => {}},
} as unknown as BasicParams;

describe('authenticated redirect integration', () => {
  it('preserves embedded query parameters for same-origin redirects', () => {
    const redirect = redirectFactory(params, new Request('https://app.example.com/app?shop=demo.myshopify.com&host=abc&embedded=1'), 'demo.myshopify.com');
    const response = redirect('/next?host=override', {status: 303, headers: {'X-Test': 'yes'}});
    const url = new URL(response.headers.get('Location')!);
    expect(response.status).toBe(303);
    expect(response.headers.get('X-Test')).toBe('yes');
    expect(url.searchParams.get('host')).toBe('override');
    expect(url.searchParams.get('shop')).toBe('demo.myshopify.com');
    expect(url.searchParams.get('embedded')).toBe('1');
  });
  it('never leaks incoming query parameters to another origin', () => {
    const redirect = redirectFactory(params, new Request('https://app.example.com/?id_token=secret'), 'demo.myshopify.com');
    expect(redirect('https://other.example.com/next').headers.get('Location')).toBe('https://other.example.com/next');
  });
  it('throws App Bridge reauthorization headers for authenticated data requests', () => {
    const redirect = redirectFactory(params, new Request('https://app.example.com/app', {method: 'POST', headers: {Authorization: 'Bearer token'}}), 'demo.myshopify.com');
    try {
      redirect('shopify://admin/products?shop=restricted&query=shirts');
      expect.fail('Expected thrown response');
    } catch (error) {
      expect(error).toBeInstanceOf(Response);
      const response = error as Response;
      expect(response.status).toBe(401);
      expect(response.headers.get('X-Shopify-API-Request-Failure-Reauthorize-Url')).toBe('https://admin.shopify.com/store/demo/products?query=shirts');
    }
  });
});
