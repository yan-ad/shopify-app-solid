// @vitest-environment node
import {describe, expect, it} from 'vitest';
import {renderToString} from '@solidjs/web';
import {createRouter} from '@solidjs/router';
import {AppProvider, AppProxyLink, AppProxyProvider} from '..';

// Run with the Solid plugin's ssr: true option and node export conditions.
describe('server rendering', () => {
  it('supports the default router during SSR', () => {
    const Router = createRouter({routes: [{path: '/', component: () => <AppProvider apiKey="key"><p>Routed SSR</p></AppProvider>}]});
    expect(renderToString(() => <Router url="https://app.example/" />)).toContain('Routed SSR');
  });
  it('renders scripts, nonce and children without DOM globals', () => {
    expect(typeof window).toBe('undefined');
    const html = renderToString(() => <AppProvider apiKey="server-key" nonce="server-nonce" navigate={() => {throw new Error('must not navigate');}}><p>Server content</p></AppProvider>);
    expect(html).toContain('data-api-key="server-key"');
    expect(html).toContain('nonce="server-nonce"');
    expect(html).toContain('referrerpolicy="no-referrer"');
    expect(html).toContain('polaris-2.js');
    expect(html).toContain('Server content');
  });

  it('renders proxy links without reading browser location', () => {
    const html = renderToString(() => <AppProxyProvider appUrl="https://app.example/"><AppProxyLink href="/apps/proxy" class="proxy">Proxy content</AppProxyLink></AppProxyProvider>);
    expect(html).toContain('<base href="https://app.example/"');
    expect(html).toContain('href="/apps/proxy/"');
    expect(html).toContain('class="proxy"');
    expect(html).toContain('Proxy content');
  });

  it('requires an enclosing proxy provider', () => {
    expect(() => renderToString(() => <AppProxyLink href="/missing">Missing</AppProxyLink>)).toThrow('AppProxyLink must be used within an AppProxyProvider component');
  });
});
