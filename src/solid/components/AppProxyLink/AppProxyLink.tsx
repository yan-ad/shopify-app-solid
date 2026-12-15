import {omit, useContext} from 'solid-js';
import type {JSX} from '@solidjs/web';
import {AppProxyProviderContext} from '../AppProxyProvider';

export interface AppProxyLinkProps extends JSX.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
}

/** A native anchor formatted for the storefront proxy, with native props/ref. */
export function AppProxyLink(props: AppProxyLinkProps) {
  const context = useContext(AppProxyProviderContext);
  if (!context) {
    throw new Error('AppProxyLink must be used within an AppProxyProvider component');
  }
  // omit preserves reactive property reads, including children and callback refs.
  const anchorProps = omit(props, 'href');
  return <a {...anchorProps} href={context.formatUrl(props.href)} />;
}
