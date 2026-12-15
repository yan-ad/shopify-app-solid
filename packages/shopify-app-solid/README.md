# @yan-ad/solid-shopify

Framework-agnostic Shopify integration on the server, native SolidJS 2 in the browser. A community port, not affiliated with Shopify.

## Solid 2 configuration

Use `@solidjs/vite-plugin` 3.x with Vite 8/9, **not** the Solid 1 `vite-plugin-solid` plugin. Set TypeScript's `jsx` to `"preserve"` and `jsxImportSource` to `"@solidjs/web"`.

```ts
// vite.config.ts
import {defineConfig} from 'vite';
import solid from '@solidjs/vite-plugin';
export default defineConfig({plugins: [solid()]});
```

The `/solid` entrypoint selects SSR output on Node and browser output in browser bundlers. For SSR in non-Node runtimes, configure the host resolver to select the `node` condition for this entrypoint, or map the bundler to the server output. SolidStart-specific integration is not provided or tested.

## Server

Create the instance once in a **server-only** module. Never send API secrets, access tokens, or session storage to the browser.

```ts
import '@yan-ad/solid-shopify/adapters/node';
import {ApiVersion, shopifyApp} from '@yan-ad/solid-shopify/server';
import {sessionStorage} from './session-storage.server'; // Your application's persistent implementation

export const shopify = shopifyApp({
  apiKey: process.env.SHOPIFY_API_KEY!,
  apiSecretKey: process.env.SHOPIFY_API_SECRET!,
  appUrl: process.env.SHOPIFY_APP_URL!,
  apiVersion: ApiVersion.January26,
  scopes: ['read_products'],
  sessionStorage,
});
```

Routes use Fetch `Request`/`Response`. The host must forward *thrown Response* objects without losing their status or headers; do not pass these functions directly into client queries/actions without a transport adapter.

```ts
import {boundary} from '@yan-ad/solid-shopify/server';
import {shopify} from './shopify.server';

export async function adminEndpoint(request: Request): Promise<Response> {
  try {
    const {admin} = await shopify.authenticate.admin(request);
    const result = await admin.graphql(`{ shop { name } }`);
    const response = Response.json(await result.json());
    shopify.addDocumentResponseHeaders(request, response.headers);
    return response;
  } catch (error) {
    return boundary.error(error); // Forwards Response objects; rethrows ordinary errors
  }
}
```

For webhooks, pass the original request (with its raw body still unread) to `shopify.authenticate.webhook(request)`, process `topic`, `shop`, and `payload`, then return a Response. Billing, scopes, and other authentication contexts follow the upstream server API. Apply `addDocumentResponseHeaders` to HTML document responses to configure Shopify's embedded CSP correctly; the JSON example above does not replace the host's document-response integration.

## AppProvider

```tsx
import {AppProvider} from '@yan-ad/solid-shopify/solid';

// apiKey is the public Client ID supplied by the server, not an API secret.
export function EmbeddedApp(props: {apiKey: string; nonce?: string}) {
  return <AppProvider apiKey={props.apiKey} nonce={props.nonce}>
    <main>Shopify + Solid 2</main>
  </AppProvider>;
}
```

By default, the component must be inside Solid Router. For another router or host, provide `navigate={(href) => yourRouterNavigate(href)}`. The `shopify:navigate` listener is removed on disposal. The optional `polarisUrl` prop overrides the default Polaris URL.

Include the provider in the initial SSR HTML so the browser loads the App Bridge/Polaris scripts. Scripts inserted through the client DOM are not guaranteed to execute; the provider is not a dynamic script loader. The nonce must match the host response's CSP and be generated afresh for each response. Mutable vendor URLs do not use SRI because their bytes may change; use a Shopify-compatible CSP and the component's built-in `referrerpolicy="no-referrer"`.

## App proxy

```tsx
import {AppProxyLink, AppProxyProvider} from '@yan-ad/solid-shopify/solid';

export function ProxyPage() {
  return <AppProxyProvider appUrl="https://your-app.example/">
    <AppProxyLink href="/apps/example/details">Details</AppProxyLink>
  </AppProxyProvider>;
}
```

Authenticate app proxy requests on the server with `authenticate.public.appProxy`. The provider supplies a `<base>` element and URL context; links forward native Solid attributes, events, and refs. The storefront origin is populated after hydration. Upstream trailing-slash semantics are preserved, including appending a slash to strings containing query/hash segments; do not treat this helper as a general-purpose URL normalizer.

## Migrating from React Router

See the [step-by-step migration guide](MIGRATION.md) for dependency changes, HTTP handlers, boundaries, components, and a production-readiness checklist.

- Replace `/server` with `@yan-ad/solid-shopify/server`.
- Replace `/react` with `@yan-ad/solid-shopify/solid`.
- Replace `/adapters/node` with `@yan-ad/solid-shopify/adapters/node`.
- React Router loaders/actions are not provided; connect Fetch handlers to your chosen server framework.
- `boundary.error` now returns a `Response`, **not JSX**. Handle it at the server's HTTP boundary rather than rendering it as a UI component.
- `boundary.headers` accepts standard Headers structures for header merging; it does not depend on React Router types.
- Upstream `/test-helpers` (Jest/React Router) are not provided.
- CJS and Solid 1 compatibility are not provided.

## License and attribution

MIT © 2026 yan-ad, with MIT © 2022-present Shopify Inc. retained for upstream portions. The original `@shopify/shopify-app-react-router` package was authored by the Shopify team. See [LICENSE.md](LICENSE.md), [NOTICE.md](NOTICE.md), and the [preserved upstream license](licenses/shopify-app-react-router.MIT.md).
