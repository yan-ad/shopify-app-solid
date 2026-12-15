import {createContext, createSignal, onSettled} from 'solid-js';
import type {JSX} from '@solidjs/web';

export interface AppProxyProviderProps {
  /** The app's hosting URL (SHOPIFY_APP_URL), used as the document base. */
  appUrl: string;
  children?: JSX.Element;
}

export type FormatUrlFunction = (
  url: string | undefined,
  addOrigin?: boolean,
) => string | undefined;

export interface AppProxyProviderContextProps {
  readonly appUrl: string;
  readonly requestUrl?: URL;
  formatUrl: FormatUrlFunction;
}

export const AppProxyProviderContext =
  createContext<AppProxyProviderContextProps | null>(null);

/**
 * Provides app-proxy links and a base URL for app-hosted assets.
 * Proxy routes should match the storefront pathname and end with a slash.
 */
export function AppProxyProvider(props: AppProxyProviderProps) {
  const [requestUrl, setRequestUrl] = createSignal<URL>();

  // Defer the storefront origin until after hydration, matching server markup.
  onSettled(() => {
    if (typeof window !== 'undefined') setRequestUrl(new URL(window.location.href));
  });

  const context: AppProxyProviderContextProps = {
    get appUrl() { return props.appUrl; },
    get requestUrl() { return requestUrl(); },
    formatUrl(url, addOrigin = true) {
      if (!url) return url;
      let finalUrl = url;
      if (addOrigin && requestUrl() && finalUrl.startsWith('/')) {
        finalUrl = new URL(`${requestUrl()!.origin}${url}`).href;
      }
      // Keep upstream's string-based formatting, including query/hash behavior.
      if (!finalUrl.endsWith('/')) finalUrl = `${finalUrl}/`;
      return finalUrl;
    },
  };

  // In Solid 2 the context itself is the provider (there is no .Provider).
  return (
    <AppProxyProviderContext value={context}>
      <base href={props.appUrl} />
      {props.children}
    </AppProxyProviderContext>
  );
}
