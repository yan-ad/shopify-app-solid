# Port provenance and scope

- Source: https://github.com/Shopify/shopify-app-js/tree/main/packages/apps/shopify-app-react-router
- Snapshot: `03a4d21fff7d274336d602d679d6cb0cc8ef465c`
- Upstream version: `4.0.6`
- Community port version: `0.1.0`
- Port author: yan-ad; published package name: `@yan-ad/solid-shopify`.
- Original author: the Shopify team (Shopify Inc.).
- The port is MIT-licensed, with both yan-ad and Shopify copyright notices in `LICENSE.md`.
- Shopify's original MIT license is preserved verbatim in `licenses/shopify-app-react-router.MIT.md`; attribution is bundled in `NOTICE.md`.

## Changes

The production server source is retained to minimize changes to Shopify's authentication protocols. React Router runtime imports are replaced with a Fetch-based redirect helper and local header types. The React JSX boundary is replaced with an HTTP response boundary. CDN constants are kept local so the server entrypoint does not import UI code. The runtime library identity and version are updated. React examples in JSDoc and doc-example files are omitted to avoid misleading Solid users.

The UI is rewritten using Solid 2 context, reactive getters, `omit`, and `onSettled` with cleanup. Solid 2 moves rendering and JSX support into `@solidjs/web`; similar-looking JSX does not guarantee compatibility with React's lifecycle or compiler.

This library does not port all of React Router, React, Polaris React, or App Bridge React: the target package's production source does not require them. App Bridge and Polaris continue to use the official framework-agnostic scripts.

## Verification and limitations

- Strict TypeScript checking, 32 server tests, 5 DOM/Happy DOM tests, and 4 SSR tests.
- Browser/server ESM builds, type declarations, and a smoke test that imports the built entrypoints and renders SSR output.
- These tests do **not yet** verify OAuth/token exchange, billing, or webhooks end-to-end against a real Shopify development store. Those protocols retain the upstream implementation; the full upstream test suite has not been migrated.
- No SolidStart scaffold or built-in server-function transport is provided. Request/response integration, auth/webhook routes, secrets, persistent session storage, deployment, CSP, and document rendering are the host application's responsibility.
- Edge/worker runtime support is not claimed; the server requires Bun >=1.4.5 and rejects Node; the UI SSR export selects Bun. Browser behavior is tested in Happy DOM, not in a real Shopify Admin browser session.
- The public upstream `testConfig()` helper is exported at `/test-helpers`, with isolated default memory storage and scopes per call. Private upstream Jest/React fixtures are not exported. Future upstream updates require manual review and merging.

## Bun-only support

The server and tooling require Bun >=1.4.5. The Bun adapter replaces the removed Node adapter. A runtime guard enforces the server requirement independently of advisory engine metadata. `bun.lock` replaces the npm lockfile. Vitest runs under Bun; browser tests use Happy DOM because jsdom's Undici interceptor dependency is incompatible with the tested Bun runtime. Browser and SSR JSX remain separately compiled. Node-compatible APIs and transitive Node types may remain through Bun compatibility; Node itself is not a supported execution target. Performance has not been benchmarked, and live Shopify store flows remain unverified.
