# Migrating from Shopify App React Router to Shopify App Solid

This guide migrates an application using `@shopify/shopify-app-react-router` to this repository's **community SolidJS 2 port**, `@yan-ad/solid-shopify`.

This is not an official Shopify package or an automatic React-to-Solid converter. The port is based on upstream **4.0.6**; review differences if your application uses another version. JSX syntax is similar, but React components, hooks, context, and route modules cannot simply be reused in Solid.

## 1. Plan the host application migration

Before changing dependencies, choose a Bun-compatible server host that can:

- Receive standard Fetch `Request` objects and return `Response` objects.
- Forward thrown Shopify responses without changing their status, body, or headers.
- Render Solid 2 HTML on the server and hydrate it in the browser.
- Keep secrets, API clients, and session storage in server-only modules.
- Expose your existing auth, webhook, app proxy, and application URLs.

Solid Router handles UI navigation; it does **not** replace React Router's server loaders, actions, HTTP endpoints, or document rendering by itself. This package does not supply a SolidStart scaffold or a server-function transport adapter. Select and verify a host compatible with Solid 2 before migrating production traffic.

Create a migration inventory before editing: for every route, record its URL, HTTP methods, loader/action behavior, authentication surface, redirects, headers, validation, UI, and tests. Include resource/API routes, background jobs, database access, file uploads, downloads, and third-party React components when present. Map each item to an owner and equivalent implementation in the chosen host. Preserve public URLs, form field names, response shapes, and business behavior unless a change is explicitly approved. Do not declare migration complete while required routes or dependencies remain unresolved.

Keep the existing application working while migrating. Retain the same Shopify app identity, API key/secret, scopes, API version, distribution, billing configuration, and persistent session storage unless changing them intentionally. Do not delete existing sessions as part of a framework migration.

## 2. Install the local package and Solid 2 toolchain

Requires Bun `>=1.4.5`. In the existing application, install the npm package using Bun and Solid 2 dependencies:

```sh
bun add @yan-ad/solid-shopify
bun add solid-js@^2.0.5 @solidjs/web@^2.0.5 @solidjs/router@^2.0.1
bun add --dev @solidjs/vite-plugin@^3 vite@^8 typescript
```

Migrate the application to Bun and commit `bun.lock`. Import the existing lockfile with `bun install` first, then remove the old lockfile after reviewing dependency resolution. Update CI, containers, process managers, and deployment commands to execute Bun rather than Node. These commands require an available npm release. If installing an unreleased local version, run `bun install --frozen-lockfile`, `bun run check`, and `bun pm pack` in this repository, then install the generated tarball in the application. In a monorepo, a local workspace dependency is another option. Keep any Shopify session-storage adapter your application already uses.

Once no application code or remaining dependencies need React, remove `@shopify/shopify-app-react-router`, `react`, `react-dom`, `react-router`, their React type packages, and React-specific build plugins. Remove React-dependent UI packages only after replacing their usage; the Shopify port does not replace arbitrary React libraries.

Configure the Solid 2 Vite plugin instead of a React plugin:

```ts
// vite.config.ts
import {defineConfig} from 'vite';
import solid from '@solidjs/vite-plugin';

export default defineConfig({plugins: [solid()]});
```

Merge these settings into your existing TypeScript configuration:

```json
{
  "compilerOptions": {
    "jsx": "preserve",
    "jsxImportSource": "@solidjs/web",
    "moduleResolution": "Bundler"
  }
}
```

Do not use the Solid 1 `vite-plugin-solid` plugin or `solid-js/web` imports. Solid 2 uses `@solidjs/web`. Your host still needs its own SSR build and hydration configuration; the Vite example above only selects the JSX compiler.

## 3. Update package imports

| Previous import | Replacement |
| --- | --- |
| `@shopify/shopify-app-react-router/server` | `@yan-ad/solid-shopify/server` |
| `@shopify/shopify-app-react-router/react` | `@yan-ad/solid-shopify/solid` |
| `@shopify/shopify-app-react-router/adapters/node` | `@yan-ad/solid-shopify/adapters/bun` |
| `@shopify/shopify-app-react-router/server/adapters/node` | `@yan-ad/solid-shopify/server/adapters/bun` |
| `@shopify/shopify-app-react-router/test-helpers` | `@yan-ad/solid-shopify/test-helpers` |

There is no root package entrypoint. Import `/server` or `/solid` explicitly. The distribution is ESM-only; migrate CommonJS `require` usage as needed.

## 4. Preserve the Shopify server instance

Keep the existing `shopifyApp` configuration in a server-only module and change its imports:

```diff
-import '@shopify/shopify-app-react-router/adapters/node';
-import {shopifyApp} from '@shopify/shopify-app-react-router/server';
+import '@yan-ad/solid-shopify/adapters/bun';
+import {shopifyApp} from '@yan-ad/solid-shopify/server';
```

Keep your existing session storage, hooks, billing plans, webhook configuration, and future flags that are supported by the upstream snapshot. The port retains the production server implementation for authentication, billing, scopes, API clients, webhook registration, and authenticated/unauthenticated contexts; this is not a guarantee that every configuration from every upstream version is supported.

Never import the Shopify server instance from a browser component. Only pass explicitly selected public data, such as the app's Client ID, to the browser. Do not serialize authentication contexts, access tokens, secrets, or session objects.

## 5. Replace loaders/actions with HTTP handlers

A typical React Router loader receives `{request}` through React Router. Your new host must provide the request and expose the endpoint itself.

Before:

```ts
import type {LoaderFunctionArgs} from 'react-router';
import {authenticate} from './shopify.server';

export async function loader({request}: LoaderFunctionArgs) {
  await authenticate.admin(request);
  return {apiKey: process.env.SHOPIFY_API_KEY!};
}
```

After — a host-neutral Fetch handler, **not** a drop-in route declaration:

```ts
import {boundary} from '@yan-ad/solid-shopify/server';
import {shopify} from './shopify.server';

export async function appData(request: Request): Promise<Response> {
  try {
    await shopify.authenticate.admin(request);
    return Response.json({apiKey: process.env.SHOPIFY_API_KEY!});
  } catch (error) {
    return boundary.error(error);
  }
}
```

Register that handler with your host's HTTP routing API. Replace `useLoaderData`, `useActionData`, `useFetcher`, React Router forms, and `Outlet` with your host's data transport and Solid Router's route composition. There is no mechanical one-to-one replacement supplied by this package.

Some authentication responses contain HTML or redirects intended for document navigation. A background JSON fetch must not blindly parse or inject them. Your host/transport must preserve the intended navigation and App Bridge reauthorization behavior; test both document loads and client navigation.

For mutation handlers, preserve the original HTTP method, validation, authorization, and CSRF protections. Do not turn protected actions into unauthenticated client-side API calls.

## 6. Move error/header boundaries to the HTTP layer

React Router applications often render `boundary.error(useRouteError())` from a React error component. **Do not copy that pattern:** this port's `boundary.error(error)` returns a Fetch `Response`, not JSX.

- Catch thrown responses at the HTTP boundary, as shown above.
- Pass the original Response to `boundary.error` whenever possible; it is returned unchanged.
- Unknown ordinary errors are rethrown for the host's error handling.
- Do not convert every exception to a successful HTML/JSON response.
- Do not pass user-controlled HTML to the optional unwrapped-response boundary shape.

The server's `addDocumentResponseHeaders(request, headers)` still needs to run for the application's **HTML document responses**. Call it while headers are mutable, before streaming or sending the document. Adding it only to JSON endpoints is insufficient.

`boundary.headers` remains available for merging standard header collections, but no React Router `headers` export is invoked automatically by the new host. Wire header propagation explicitly and verify CSP, redirect, reauthorization, cookie, and other security headers are not lost.

## 7. Replace the embedded application provider

Change the UI import from `/react` to `/solid` and rewrite the surrounding component as a Solid component:

```tsx
import {AppProvider} from '@yan-ad/solid-shopify/solid';
import type {JSX} from '@solidjs/web';

export function EmbeddedLayout(props: {
  apiKey: string;
  nonce?: string;
  children: JSX.Element;
}) {
  return (
    <AppProvider apiKey={props.apiKey} nonce={props.nonce}>
      {props.children}
    </AppProvider>
  );
}
```

By default, render this inside a Solid Router route so App Bridge's `shopify:navigate` events can use `useNavigate`. For another router, pass a `navigate` adapter explicitly. Keep reactive reads as `props.apiKey` and `props.children` rather than assuming React's rerender model.

`AppProvider` loads the official App Bridge and Polaris scripts; it is not a port of `@shopify/app-bridge-react` or React Polaris components. Rewrite those components separately or use compatible web components. Existing React hooks and context providers are not Solid-compatible.

Include the provider in the initial SSR document so its scripts load normally. It is not a dynamic client-side script loader. Preserve `polarisUrl` overrides if needed. If you use a CSP nonce, generate it per response and pass the same nonce to the document policy and provider.

## 8. Migrate webhooks, auth routes, and app proxies

Keep the HTTP paths and methods configured in Shopify aligned with your new host:

- **Auth/install routes:** keep calling your existing `shopify.login` / `shopify.authenticate.admin` flows where applicable. Forward authentication Responses unchanged.
- **Webhooks:** pass the original request to `shopify.authenticate.webhook(request)` before reading or transforming the body. Preserve signature verification, topic handling, session deletion, and response status behavior.
- **App proxy:** authenticate on the server with `shopify.authenticate.public.appProxy(request)`. Change `AppProxyProvider` and `AppProxyLink` imports to `/solid`.
- **Public extensions, POS, Flow, and fulfillment services:** retain the corresponding authentication calls rather than replacing them with generic admin authentication.

App proxy URL helpers preserve upstream trailing-slash behavior, including its query/hash edge cases. The storefront origin is populated after hydration. Verify links both in SSR output and after hydration in the actual storefront.

Do not change app URLs, redirect allowlists, webhook destinations, or scopes accidentally. If your deployment URL changes, update the corresponding Shopify configuration and environment variables intentionally.

## 9. Verify before switching production traffic

- [ ] Type checking and the host application's client/SSR builds pass with Solid 2.
- [ ] No unintended React imports or duplicate Solid runtimes remain in browser bundles.
- [ ] Only public Client ID/data is serialized to the browser.
- [ ] Existing persistent sessions remain readable by the same storage adapter.
- [ ] Install, login, expired-session reauthorization, and direct protected-route visits work in a development store.
- [ ] Embedded document CSP and App Bridge navigation work without iframe or header errors.
- [ ] Client-side navigation and background mutations handle authentication failures correctly.
- [ ] Admin/Storefront operations and any scope or billing flows used by the app work.
- [ ] Valid webhooks are processed; invalid signatures are rejected without bypassing authentication.
- [ ] App proxy URLs, public extensions, POS, and other enabled integrations work where applicable.
- [ ] Error statuses, redirects, response headers, and unknown errors survive the host adapter unchanged.
- [ ] The installed package contains browser/SSR builds and declarations, not just source files.

This repository's `bun run check` verifies the library's unit tests, builds, and distribution smoke test. It does **not** verify your host integration or Shopify development-store flows. Keep a rollback path to the previous deployment until those checks pass.

## Bun-only runtime migration

This port no longer supports the Node server runtime. Use `@yan-ad/solid-shopify/adapters/bun`, set `engines.bun` to `>=1.4.5`, and start the server with Bun. The `engines` field is advisory; server imports also enforce the runtime. Update Docker/CI images, hosting runtime settings, launch scripts, and process managers. Check that session storage, database drivers, native extensions, and background workers support Bun before switching traffic. Keep browser code free of Bun/server imports. Bun implements many Node-compatible APIs, so a `node:` import does not itself imply a Node process is required. Do not claim lower latency or higher throughput without benchmarks of the consuming application.

## Migrating test utilities

Replace the upstream helper import with `import {testConfig} from '@yan-ad/solid-shopify/test-helpers'`. Keep passing an explicit `apiVersion` to `testConfig({apiVersion: yourApiVersion})` before constructing `shopifyApp`. Logger, future-flag, distribution, and session-storage overrides are supported, and `TestConfig` / `TestOverridesArg` types are exported. Unlike upstream, calls receive isolated default stores and scopes arrays. Run the test runner under Bun; no Jest globals or React Router runtime are required by this helper.

Use it only in tests: its placeholder credentials, testing mode, and in-memory sessions are not production configuration. It does not provide private upstream Jest fixtures, HTTP mocks, React rendering utilities, or a host router adapter. Preserve signature verification and add tests for your actual Fetch host and Solid components separately.
