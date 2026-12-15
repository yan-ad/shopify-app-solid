import {describe, expect, it} from 'vitest';
import type {SessionStorage} from '@shopify/shopify-app-session-storage';
import {ApiVersion, AppDistribution, LoginErrorType, LogSeverity, Session, shopifyApp} from './index';
import {deriveApi} from './shopify-app';

function config() {
  const sessions = new Map<string, Session>();
  const sessionStorage: SessionStorage = {
    storeSession: async (session) => { sessions.set(session.id, session); return true; },
    loadSession: async (id) => sessions.get(id),
    deleteSession: async (id) => { sessions.delete(id); return true; },
    deleteSessions: async (ids) => { ids.forEach((id) => sessions.delete(id)); return true; },
    findSessionsByShop: async (shop) => [...sessions.values()].filter((session) => session.shop === shop),
  };
  return {apiKey: 'test-key', apiSecretKey: 'test-secret', appUrl: 'https://app.example.com', apiVersion: ApiVersion.January26,
    scopes: ['read_products'], sessionStorage, logger: {level: LogSeverity.Error}};
}

describe('shopifyApp backend', () => {
  it('constructs every supported backend context and defaults to AppStore', () => {
    const options = config();
    const app = shopifyApp(options);
    expect(app.sessionStorage).toBe(options.sessionStorage);
    for (const key of ['admin', 'flow', 'fulfillmentService', 'pos', 'webhook'] as const) expect(app.authenticate[key]).toBeTypeOf('function');
    expect(app.authenticate.public.checkout).toBeTypeOf('function');
    expect(app.authenticate.public.customerAccount).toBeTypeOf('function');
    expect(app.authenticate.public.appProxy).toBeTypeOf('function');
    expect(app.unauthenticated.admin).toBeTypeOf('function');
    expect(app.unauthenticated.storefront).toBeTypeOf('function');
    expect(app.registerWebhooks).toBeTypeOf('function');
    expect(app.addDocumentResponseHeaders).toBeTypeOf('function');
    expect(app.login).toBeTypeOf('function');
  });
  it('supports merchant-custom apps without session storage or login', () => {
    const app = shopifyApp({...config(), distribution: AppDistribution.ShopifyAdmin, adminApiAccessToken: 'token', sessionStorage: undefined});
    expect(app).not.toHaveProperty('login');
  });
  it('validates app URL, storage, and obsolete configuration', () => {
    expect(() => shopifyApp({...config(), appUrl: ''})).toThrow('empty appUrl');
    expect(() => shopifyApp({...config(), appUrl: 'invalid'})).toThrow('Invalid appUrl');
    expect(() => shopifyApp({...config(), sessionStorage: undefined})).toThrow('session storage');
    expect(() => shopifyApp({...config(), isEmbeddedApp: false} as any)).toThrow('@yan-ad/solid-shopify');
  });
  it('uses standalone package user-agent version', () => {
    expect(deriveApi({...config(), userAgentPrefix: 'custom'}).config.userAgentPrefix).toBe('custom | Shopify Solid Library v0.1.0');
  });
  it('returns login validation errors and standard install redirect', async () => {
    const app = shopifyApp(config());
    expect(await app.login(new Request('https://app.example.com/login'))).toEqual({});
    expect(await app.login(new Request('https://app.example.com/login', {method: 'POST', body: new URLSearchParams()}))).toEqual({shop: LoginErrorType.MissingShop});
    expect(await app.login(new Request('https://app.example.com/login?shop=invalid.example.com'))).toEqual({shop: LoginErrorType.InvalidShop});
    await expect(app.login(new Request('https://app.example.com/login?shop=demo'))).rejects.toMatchObject({status: 302});
  });
  it('rejects unauthenticated checkout and disallowed Flow methods', async () => {
    const app = shopifyApp(config());
    await expect(app.authenticate.public.checkout(new Request('https://app.example.com/checkout'))).rejects.toMatchObject({status: 401});
    await expect(app.authenticate.flow(new Request('https://app.example.com/flow'))).rejects.toMatchObject({status: 405});
  });
});
