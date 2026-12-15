import {createMemo, onSettled} from 'solid-js';
import {useNavigate} from '@solidjs/router';
import type {JSX} from '@solidjs/web';

export interface AppProviderProps {
  children: JSX.Element;
  /** Shopify app Client ID, normally supplied by the server loader. */
  apiKey: string;
  /** Defaults to the latest stable Polaris 2.x CDN release. */
  polarisUrl?: string;
  /** CSP nonce applied to both vendor scripts. */
  nonce?: string;
  /** Optional router adapter. Otherwise AppProvider must be inside a Solid Router. */
  navigate?: (href: string) => void;
}

/** Loads App Bridge and Polaris and connects App Bridge navigation to Solid Router. */
export function AppProvider(props: AppProviderProps) {
  const navigate = createMemo(() => props.navigate ?? useNavigate());

  onSettled(() => {
    if (typeof document === 'undefined') return;
    const handleNavigate = (event: Event) => {
      const target = event.target;
      // Events dispatched on Document (or another non-element) have no href.
      if (!(target instanceof Element)) return;
      const href = target.getAttribute('href');
      if (href) navigate()(href);
    };
    document.addEventListener('shopify:navigate', handleNavigate);
    return () => document.removeEventListener('shopify:navigate', handleNavigate);
  });

  // These URLs are mutable vendor releases: an integrity hash would break when
  // Shopify updates them. Use a nonce-based CSP rather than a fabricated SRI hash.
  return (
    <>
      <script
        src="https://cdn.shopify.com/shopifycloud/app-bridge.js"
        data-api-key={props.apiKey}
        nonce={props.nonce}
        referrerpolicy="no-referrer"
      />
      <script
        src={props.polarisUrl ?? 'https://cdn.shopify.com/shopifycloud/polaris-2.js'}
        nonce={props.nonce}
        referrerpolicy="no-referrer"
      />
      {props.children}
    </>
  );
}
