import {describe, expect, expectTypeOf, it} from 'vitest';
import {MemorySessionStorage} from '@shopify/shopify-app-session-storage-memory';
import {ApiVersion, AppDistribution, LogSeverity, Session, shopifyApp} from '../index';
import {testConfig} from './index';

describe('testConfig', () => {
  it('preserves upstream placeholder credentials and testing defaults', () => {
    const config = testConfig();
    expect(config.apiKey).toBe('testApiKey');
    expect(config.apiSecretKey).toBe('testApiSecretKey');
    expect(config.appUrl).toBe('https://my-test-app.myshopify.io');
    expect(config.scopes).toEqual(['testScope']);
    expect(config.isTesting).toBe(true);
    expect(config.logger.level).toBe(LogSeverity.Debug);
    expect(config.sessionStorage).toBeInstanceOf(MemorySessionStorage);
    expect(config.future).toBeUndefined();
  });

  it('creates isolated session stores for each call', async () => {
    const first = testConfig();
    const second = testConfig();
    const session = new Session({id: 'offline_test', shop: 'test.myshopify.com', state: 'test', isOnline: false});
    await first.sessionStorage.storeSession(session);
    expect(await first.sessionStorage.loadSession(session.id)).toEqual(session);
    expect(await second.sessionStorage.loadSession(session.id)).toBeUndefined();
  });

  it('preserves custom storage, logger options, future flags, and overrides', () => {
    const sessionStorage = new MemorySessionStorage();
    const log = () => {};
    const config = testConfig({apiVersion: ApiVersion.January26, distribution: AppDistribution.AppStore,
      sessionStorage, logger: {log}, future: {expiringOfflineAccessTokens: true}});
    expect(config.sessionStorage).toBe(sessionStorage);
    expect(config.logger).toMatchObject({level: LogSeverity.Debug, log});
    expect(config.future).toEqual({expiringOfflineAccessTokens: true});
    expectTypeOf(config.distribution).toEqualTypeOf<AppDistribution.AppStore>();
    const app = shopifyApp(config);
    expect(app.sessionStorage).toBe(sessionStorage);
    expect(app.authenticate.admin).toBeTypeOf('function');
  });

  it('does not leak logger overrides or mutable scopes between configurations', () => {
    const config = testConfig({logger: {level: LogSeverity.Error}});
    expect(config.logger.level).toBe(LogSeverity.Error);
    expect(testConfig().logger.level).toBe(LogSeverity.Debug);
    config.scopes.push('changed');
    expect(testConfig().scopes).toEqual(['testScope']);
  });
});
