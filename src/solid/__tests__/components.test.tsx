// @vitest-environment happy-dom
import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSignal, flush, useContext} from 'solid-js';
import {render} from '@solidjs/web';
import {createRouter, memoryHistory} from '@solidjs/router';
import {AppProvider, AppProxyLink, AppProxyProvider, AppProxyProviderContext} from '..';

const disposers: (() => void)[] = [];
function mount(view: Parameters<typeof render>[0]) {
  const host = document.createElement('div');
  document.body.append(host);
  const dispose = render(view, host);
  disposers.push(() => { dispose(); host.remove(); });
  flush();
  return {host, dispose};
}
afterEach(() => {
  disposers.splice(0).forEach(dispose => dispose());
  vi.restoreAllMocks();
});

describe('AppProvider', () => {
  it('uses the real Solid 2 router by default', () => {
    const Router = createRouter({history: memoryHistory(), routes: [
      {path: '/', component: () => <AppProvider apiKey="key"><a href="/next">Next</a></AppProvider>},
      {path: '/next', component: () => <p>Next route</p>},
    ]});
    const {host} = mount(() => <Router />);
    host.querySelector('a')!.dispatchEvent(new Event('shopify:navigate', {bubbles: true}));
    flush();
    expect(host.textContent).toBe('Next route');
  });
  it('renders vendor scripts and children with reactive attributes and CSP nonce', () => {
    const [apiKey, setApiKey] = createSignal('key');
    const [url, setUrl] = createSignal<string>();
    const {host} = mount(() => <AppProvider apiKey={apiKey()} polarisUrl={url()} nonce="nonce" navigate={() => {}}><p>Hello</p></AppProvider>);
    const scripts = host.querySelectorAll('script');
    expect(scripts[0].src).toBe('https://cdn.shopify.com/shopifycloud/app-bridge.js');
    expect(scripts[0].dataset.apiKey).toBe('key');
    expect(scripts[1].src).toBe('https://cdn.shopify.com/shopifycloud/polaris-2.js');
    for (const script of scripts) {
      expect(script.getAttribute('nonce')).toBe('nonce');
      expect(script.getAttribute('referrerpolicy')).toBe('no-referrer');
      expect(script.hasAttribute('integrity')).toBe(false);
    }
    expect(host.textContent).toBe('Hello');
    setApiKey('next'); setUrl('https://example.com/polaris.js'); flush();
    expect(scripts[0].dataset.apiKey).toBe('next');
    expect(scripts[1].src).toBe('https://example.com/polaris.js');
  });

  it('navigates using the latest adapter and removes the exact listener on disposal', () => {
    const first = vi.fn(); const next = vi.fn();
    const [adapter, setAdapter] = createSignal<(href: string) => void>(() => first);
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    const {host, dispose} = mount(() => <AppProvider apiKey="key" navigate={adapter()}><a href="/test">Test</a></AppProvider>);
    const anchor = host.querySelector('a')!;
    anchor.dispatchEvent(new Event('shopify:navigate', {bubbles: true}));
    expect(first).toHaveBeenCalledWith('/test');
    setAdapter(() => next); flush();
    anchor.dispatchEvent(new Event('shopify:navigate', {bubbles: true}));
    expect(next).toHaveBeenCalledWith('/test');
    document.dispatchEvent(new Event('shopify:navigate'));
    anchor.removeAttribute('href');
    anchor.dispatchEvent(new Event('shopify:navigate', {bubbles: true}));
    expect(next).toHaveBeenCalledTimes(1);
    const listener = add.mock.calls.find(([name]) => name === 'shopify:navigate')![1];
    dispose();
    expect(remove).toHaveBeenCalledWith('shopify:navigate', listener);
    anchor.setAttribute('href', '/after');
    document.body.append(anchor);
    anchor.dispatchEvent(new Event('shopify:navigate', {bubbles: true}));
    anchor.remove();
    expect(next).toHaveBeenCalledTimes(1);
  });
});

describe('app proxy components', () => {
  it('forwards native attributes, children, events and refs; updates href and app URL', () => {
    const [href, setHref] = createSignal('/apps/one');
    const [appUrl, setAppUrl] = createSignal('https://app.example/');
    const click = vi.fn((event: MouseEvent) => event.preventDefault());
    let ref: HTMLAnchorElement | undefined;
    const {host} = mount(() => <AppProxyProvider appUrl={appUrl()}><AppProxyLink href={href()} ref={element => {ref = element;}} class="link" target="_blank" rel="noopener" aria-label="Proxy" data-test="yes" onClick={click}>Go</AppProxyLink></AppProxyProvider>);
    const anchor = host.querySelector('a')!;
    expect(ref).toBe(anchor);
    expect(anchor.getAttribute('href')).toBe(`${window.location.origin}/apps/one/`);
    expect(anchor.className).toBe('link');
    expect(anchor.getAttribute('aria-label')).toBe('Proxy');
    expect(anchor.dataset.test).toBe('yes');
    expect(anchor.target).toBe('_blank');
    expect(anchor.rel).toBe('noopener');
    expect(anchor.textContent).toBe('Go');
    anchor.click(); expect(click).toHaveBeenCalledTimes(1);
    setHref('/apps/two/'); setAppUrl('https://next.example/'); flush();
    expect(anchor.getAttribute('href')).toBe(`${window.location.origin}/apps/two/`);
    expect(host.querySelector('base')!.href).toBe('https://next.example/');
  });

  it('exposes a live context and upstream URL formatting semantics', () => {
    let context: import('..').AppProxyProviderContextProps | null = null;
    function Read() { context = useContext(AppProxyProviderContext); return null; }
    mount(() => <AppProxyProvider appUrl="https://app.example"><Read /></AppProxyProvider>);
    expect(context!.appUrl).toBe('https://app.example');
    expect(context!.requestUrl!.href).toBe(window.location.href);
    expect(context!.formatUrl(undefined)).toBeUndefined();
    expect(context!.formatUrl('')).toBe('');
    expect(context!.formatUrl('/one', false)).toBe('/one/');
    expect(context!.formatUrl('relative')).toBe('relative/');
    expect(context!.formatUrl('https://external.example/path/')).toBe('https://external.example/path/');
    expect(context!.formatUrl('/one?q=1#hash', false)).toBe('/one?q=1#hash/');
  });
});
