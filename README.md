# @yan-ad/solid-shopify

A community **SolidJS 2** port of Shopify's `@shopify/shopify-app-react-router`, maintained by **yan-ad**. The original package was authored by the **Shopify team (Shopify Inc.)**. This is not an official Shopify product.

**Bun-only server:** `engines.bun` declares the minimum, and importing `/server` or `/adapters/bun` rejects Node or Bun older than 1.4.5. The `/adapters/node` export has been removed. Browser UI still runs in browsers. No performance improvement is claimed without application-specific benchmarks.

This README adapts the configuration, Admin API, embedded layout, webhook, and session-storage workflows from [Shopify's React Router guide](https://shopify.dev/docs/api/shopify-app-react-router) for this port. It is not a copy of the React runtime: HTTP routing, document rendering, and data transport must be supplied by your Solid-compatible host. See [MIGRATION.md](MIGRATION.md) for the full migration checklist and [PORTING.md](PORTING.md) for the upstream snapshot and limitations.

## Requirements and installation

- Bun **>=1.4.5**, TypeScript, and ESM.
- Solid `^2.0.5`, `@solidjs/web` `^2.0.5`, and Solid Router `^2.0.1`.
- `@solidjs/vite-plugin` 3.x with Vite 8/9 for application JSX compilation.
- A host that accepts Fetch `Request` objects, returns `Response` objects, renders Solid 2 on the server, and hydrates in the browser.

Install the npm package using Bun in the application you are migrating:

```sh
bun add @yan-ad/solid-shopify
bun add solid-js@^2.0.5 @solidjs/web@^2.0.5 @solidjs/router@^2.0.1
```

These commands require a release to be available on npm. Publishing access alone does not mean a release has been published. For an unreleased checkout, run `bun install --frozen-lockfile && bun run check && bun pm pack` in this repository and install the generated `yan-ad-solid-shopify-0.1.0.tgz` instead. The repository name remains unchanged for now.

## Entrypoints

| Import | Purpose |
| --- | --- |
| `@yan-ad/solid-shopify/server` | Authentication, sessions, Admin/Storefront clients, billing, scopes, webhooks, Flow, fulfillment, POS, public extensions, and app proxy |
| `@yan-ad/solid-shopify/solid` | Native Solid 2 `AppProvider`, `AppProxyProvider`, and `AppProxyLink` |
| `@yan-ad/solid-shopify/adapters/bun` | Bun runtime adapter / App Bridge URL override |
| `@yan-ad/solid-shopify/test-helpers` | Bun-compatible `testConfig()` and configuration types |

There is no root runtime entrypoint. Shopify clients and session-storage adapters are framework-agnostic dependencies, not React packages that need to be rewritten. App Bridge and Polaris use the same official CDN scripts as upstream; this package does not port React Polaris or App Bridge React.

## Migrating an existing React Router app

| Before | After |
| --- | --- |
| `@shopify/shopify-app-react-router/server` | `@yan-ad/solid-shopify/server` |
| `@shopify/shopify-app-react-router/react` | `@yan-ad/solid-shopify/solid` |
| `@shopify/shopify-app-react-router/adapters/node` | `@yan-ad/solid-shopify/adapters/bun` |
| React Router loaders/actions | Fetch handlers registered with your chosen server host |
| `useLoaderData`, `useFetcher`, `Outlet` | Host-specific data transport and Solid Router composition |
| JSX returned by `boundary.error` | A Fetch `Response` handled at the HTTP boundary |
| `@shopify/shopify-app-react-router/test-helpers` | `@yan-ad/solid-shopify/test-helpers` (`testConfig()`) |

Keep the same app identity, credentials, scopes, API version, billing plans, URLs, and persistent session database unless changing them intentionally. React hooks and React-only UI components cannot be migrated by changing import names alone. Solid Router is a UI router, not a replacement for React Router's server runtime.

## Configure Solid 2

```ts
// vite.config.ts
import {defineConfig} from 'vite';
import solid from '@solidjs/vite-plugin';

export default defineConfig({plugins: [solid()]});
```

```json
{
  "compilerOptions": {
    "jsx": "preserve",
    "jsxImportSource": "@solidjs/web",
    "moduleResolution": "Bundler"
  }
}
```

Do not use the Solid 1 `vite-plugin-solid` plugin or `solid-js/web`. Your host must configure its own SSR and hydration builds. The library's `/solid` export selects server output under the `bun` condition (with a `node` fallback for SSR tooling) and browser output under `browser`/default. The server entrypoint requires Bun at runtime; Node, edge/worker, and SolidStart host integrations are not supported as deployment targets.

## Configure Shopify and session storage

As in Shopify's original guide, create one server-side instance and provide persistent session storage. Keep your existing Prisma or other Shopify session-storage adapter; migrating the UI does not require replacing the database. `session-storage.server` below is your application's module, not an export from this package.

```ts
// shopify.server.ts — server-only
import '@yan-ad/solid-shopify/adapters/bun';
import {ApiVersion, shopifyApp} from '@yan-ad/solid-shopify/server';
import {sessionStorage} from './session-storage.server';

export const shopify = shopifyApp({
  apiKey: process.env.SHOPIFY_API_KEY!,
  apiSecretKey: process.env.SHOPIFY_API_SECRET!,
  appUrl: process.env.SHOPIFY_APP_URL!,
  apiVersion: ApiVersion.January26,
  scopes: ['read_products'],
  sessionStorage,
});

export const authenticate = shopify.authenticate;
export const addDocumentResponseHeaders = shopify.addDocumentResponseHeaders;
export default shopify;
```

The API version and scopes above are illustrative; preserve your current supported values during migration. Never import this module into browser code or serialize session objects, access tokens, or API secrets. Only the public Client ID (`apiKey`) belongs in UI props.

`AppDistribution.ShopifyAdmin` merchant-custom apps require their own application-level user authentication: their `authenticate.admin` context does not verify incoming users with embedded session tokens. Similarly, `unauthenticated.admin` and `unauthenticated.storefront` do not replace your own authorization for jobs or external requests.

## Make an authenticated Admin GraphQL request

Upstream uses a React Router loader/action. Here, write a Fetch handler and register it using your host's routing API:

```ts
// handlers/shop.ts — server-only
import {boundary} from '@yan-ad/solid-shopify/server';
import {shopify} from '../shopify.server';

export async function shopDetails(request: Request): Promise<Response> {
  try {
    const {admin} = await shopify.authenticate.admin(request);
    const response = await admin.graphql(`
      query ShopDetails {
        shop { name }
      }
    `);
    return Response.json(await response.json());
  } catch (error) {
    return boundary.error(error);
  }
}
```

This returns the GraphQL response body, including any GraphQL errors; your application must handle those errors. Mutation handlers follow the same authenticated-client pattern, but must also preserve their original HTTP methods, input validation, authorization, and CSRF protections.

Authentication can throw redirects or HTML intended for document navigation. Forward the original Response unchanged. Do not assume every result is JSON, inject returned auth HTML into a component, or wrap every error in HTTP 200. A client-side query/action transport needs explicit handling for reauthorization and document navigation.

## Authenticate the embedded layout and initialize App Bridge

Before rendering a protected document, authenticate its request on the server. Pass only selected public data to the renderer. The renderer function below is supplied by your host; it must render a complete Solid 2 HTML document containing the provider and hydration integration.

```ts
// handlers/document.ts — server-only, host-neutral integration sketch
import {boundary} from '@yan-ad/solid-shopify/server';
import {shopify} from '../shopify.server';

type RenderDocument = (props: {apiKey: string}) => Promise<string>;

export async function appDocument(
  request: Request,
  renderDocument: RenderDocument,
): Promise<Response> {
  try {
    await shopify.authenticate.admin(request);
    const headers = new Headers({'Content-Type': 'text/html; charset=utf-8'});
    shopify.addDocumentResponseHeaders(request, headers);
    const html = await renderDocument({apiKey: process.env.SHOPIFY_API_KEY!});
    return new Response(html, {headers});
  } catch (error) {
    return boundary.error(error);
  }
}
```

Apply document headers **before** sending or streaming HTML. JSON endpoint headers are not a substitute for document CSP. If your host has parent/loader/action/error headers, explicitly merge or propagate them; it will not automatically invoke React Router's `headers` export. `boundary.headers` remains available for standard Headers collections.

```tsx
// EmbeddedLayout.tsx
import {AppProvider} from '@yan-ad/solid-shopify/solid';
import type {JSX} from '@solidjs/web';

export function EmbeddedLayout(props: {
  apiKey: string;
  nonce?: string;
  children: JSX.Element;
}) {
  return (
    <AppProvider apiKey={props.apiKey} nonce={props.nonce}>
      <main>{props.children}</main>
    </AppProvider>
  );
}
```

Render the layout inside a Solid Router route for default App Bridge navigation support. For another router, pass `navigate={(href) => yourRouterNavigate(href)}` to `AppProvider`. Unlike React Router's filename-based `app.*` convention, your host must explicitly arrange protected routes under this layout and authenticate their server endpoints.

`AppProvider` renders the App Bridge and Polaris scripts, reacts to prop changes, and removes its navigation listener on disposal. Include it in the **initial SSR HTML**; it is not a dynamic script loader for client-only insertion. The optional `polarisUrl` overrides the default URL; use the same override in the server configuration. If using nonce-based CSP, generate a nonce per response and use the same value in the policy and provider. Preserve the built-in `referrerpolicy="no-referrer"`; mutable Shopify scripts must not receive fabricated SRI hashes.

`boundary.error` returns a Response, not JSX, and rethrows ordinary errors. Do not copy upstream's `ErrorBoundary() { return boundary.error(useRouteError()); }` into a Solid component. Never pass user-controlled HTML into the unwrapped-response boundary shape.

## Authenticate webhooks

Keep webhook endpoints separate from the protected embedded UI layout. Pass the original, unread request to Shopify before parsing the payload:

```ts
// handlers/webhook.ts — server-only
import {boundary} from '@yan-ad/solid-shopify/server';
import {shopify} from '../shopify.server';

export async function webhook(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', {status: 405, headers: {Allow: 'POST'}});
  }
  try {
    const {topic, shop, payload} = await shopify.authenticate.webhook(request);
    // Process your existing topic-specific logic here; avoid logging sensitive payloads.
    // Preserve idempotency, uninstall cleanup, and your application's retry strategy.
    void payload;
    console.info(`Received ${topic} webhook for ${shop}`);
    return new Response(null, {status: 200});
  } catch (error) {
    return boundary.error(error);
  }
}
```

Register this handler at the URL configured in your app's webhook subscriptions. Do not consume `request.json()` first or bypass signature verification. Webhooks can arrive after uninstall, so do not assume an authenticated webhook always includes a stored session or Admin API client. Keep existing app-specific TOML subscriptions; `registerWebhooks` is available when shop-specific registration is required.

## App proxies and other Shopify surfaces

```tsx
import {AppProxyLink, AppProxyProvider} from '@yan-ad/solid-shopify/solid';

export function ProxyPage() {
  return (
    <AppProxyProvider appUrl="https://your-app.example/">
      <AppProxyLink href="/apps/example/details">Details</AppProxyLink>
    </AppProxyProvider>
  );
}
```

Authenticate app proxy requests on the server with `shopify.authenticate.public.appProxy(request)`. The provider supplies `<base>` and URL context; links forward native attributes, events, children, and refs. The storefront origin is populated after hydration. Upstream trailing-slash behavior, including query/hash edge cases, is preserved; this is not a general URL normalizer.

The server also retains billing/scopes APIs and authentication for Flow, fulfillment services, POS, checkout, and customer-account extensions. Keep the correct authentication method for each surface. Do not replace them with generic admin authentication, change app pricing, or grant additional scopes just to complete a framework migration.

## Testing and troubleshooting

```sh
bun --version
bun install --frozen-lockfile
bun run check
bun pm pack --dry-run
git diff --check
```

The root package contains `src/server`, `src/solid`, `scripts`, and `skills`; there is no `packages/` workspace. `check` runs strict type checking, server/browser/SSR tests, separate builds, and a built-entrypoint import/SSR smoke test. Solid browser tests compile the router's published JSX; SSR needs its own compilation, not just a Node test environment.

### Test configuration helper

The upstream public `testConfig()` helper is ported without React Router or Jest dependencies:

```ts
import {describe, expect, it} from 'vitest';
import {ApiVersion, shopifyApp} from '@yan-ad/solid-shopify/server';
import {testConfig} from '@yan-ad/solid-shopify/test-helpers';

it('constructs an isolated test app', () => {
  const config = testConfig({apiVersion: ApiVersion.January26});
  const app = shopifyApp(config);
  expect(app.sessionStorage).toBe(config.sessionStorage);
});
```

Use your existing test runner under Bun (for Vitest, use `bun --bun x vitest run`). The helper supplies upstream placeholder credentials, `isTesting: true`, debug logging, and in-memory session storage. Pass the API version explicitly, as upstream's helper does not choose one. Overrides include custom session storage, logger settings, distribution, and future flags; `TestConfig` and `TestOverridesArg` types are exported too.

Each call creates a fresh session store and scopes array, unlike upstream's shared defaults, preventing cross-test leakage. A provided storage override is preserved. The helper does not install mocks, intercept HTTP, mount components, emulate a host router, or bypass authentication. Shopify API-specific utilities remain in `@shopify/shopify-api/test-helpers`; private upstream Jest test fixtures are not public exports of this package.

**Never use `testConfig()` or its in-memory storage in production.** The placeholder credentials, testing mode, and nonpersistent sessions are for isolated tests only. Do not change production credentials/storage or disable signature verification to make tests pass.

Common migration failures:

- **JSX errors or client-only APIs on the server:** check Solid 2 imports, compiler, resolver conditions, and separate SSR output.
- **App Bridge navigation fails:** keep the provider in the initial HTML and inside the router, or supply a navigation adapter.
- **Embedded page blocked by CSP:** apply document headers before sending HTML and preserve headers on thrown Responses.
- **Webhook authentication fails:** preserve the original raw request body and subscription configuration.
- **Lost sessions:** retain the same persistent adapter/database and verify stored session compatibility.

Library checks do not prove live Shopify behavior. Verify installation/login, expired-session reauthorization, embedded navigation, mutations, billing/scopes, webhooks, and enabled extension/app-proxy flows in a development store before production rollout. SolidStart, edge/worker runtime support, and real Shopify Admin browser behavior are not claimed as verified. See [the migration checklist](MIGRATION.md#9-verify-before-switching-production-traffic).

## Installable migration skill

```sh
bunx --bun skills add yan-ad/shopify-app-solid --skill migrate-shopify-react-router
```

The GitHub command requires the skill files to have been pushed first. For a local checkout, run `bunx --bun skills add /absolute/path/to/shopify-app-solid --skill migrate-shopify-react-router` from the application being migrated. The skill bundles its migration guide; it does not install the library or migrate the app automatically. See [skill installation details](skills/README.md).

## Upstream resources and attribution

- [Original Shopify package README](https://github.com/Shopify/shopify-app-js/tree/main/packages/apps/shopify-app-react-router)
- [Shopify App React Router usage guide](https://shopify.dev/docs/api/shopify-app-react-router)
- [ShopifyApp API reference](https://shopify.dev/docs/api/shopify-app-react-router/latest/entrypoints/shopifyapp)
- [Shopify App Bridge](https://shopify.dev/docs/api/app-bridge-library)
- [Polaris web components](https://shopify.dev/docs/api/app-home/using-polaris-components)

Upstream examples describe React Router and can evolve independently of this port's pinned snapshot; follow this README and the actual exported types for Solid-specific integration. Shopify CLI's React Router template is not a Solid application scaffold.

MIT © 2026 yan-ad. Derived portions retain MIT © 2022-present Shopify Inc. See [LICENSE.md](LICENSE.md), [NOTICE.md](NOTICE.md), and the [preserved upstream license](licenses/shopify-app-react-router.MIT.md).
