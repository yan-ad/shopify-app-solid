# Agent instructions

## Project

This repository contains `@yan-ad/solid-shopify`, a community SolidJS 2 port of Shopify's `@shopify/shopify-app-react-router`. It is a library workspace, not a runnable Shopify application scaffold. The repository name and package directory may differ from the published package name; do not rename either without a request.

Read these instructions before editing. Keep user-facing documentation, code comments, and responses in English. Never commit, push, publish, or deploy unless explicitly requested.

## Repository map

- `packages/shopify-app-solid/src/server/`: Shopify authentication, API clients, billing, webhooks, headers, and Fetch-based boundaries.
- `packages/shopify-app-solid/src/solid/`: native Solid 2 providers and app proxy link, including browser and SSR tests.
- `scripts/build.mjs`: externalized ESM backend plus separate browser/SSR UI builds.
- `scripts/smoke.mjs`: imports the built package and checks SSR rendering.
- `packages/shopify-app-solid/MIGRATION.md`: canonical migration guide.
- `skills/migrate-shopify-react-router/`: installable agent skill with a bundled migration reference.
- `PORTING.md`: upstream snapshot, scope, and known limitations.
- `LICENSE.md`, package `LICENSE.md`, `NOTICE.md`, and `licenses/`: port licensing and original Shopify attribution.

## Toolchain and conventions

- Require Node `>=26.0.0`. Verify the actual runtime with `node --version`; do not claim Node 26 validation when running another version.
- Use npm workspaces and preserve `package-lock.json`. Run commands from the repository root unless noted.
- Package identity is `@yan-ad/solid-shopify`; imports use `/server`, `/solid`, or `/adapters/node`. There is no root runtime entrypoint.
- Use TypeScript, ESM, and the existing code style. Keep changes focused and preserve public APIs unless a change is intentional and documented.
- Do not edit generated `dist/` output or commit `node_modules/`, build output, or tarballs.
- Keep Shopify clients and Solid runtimes external to library builds; avoid bundled duplicate reactive runtimes.

## Solid 2 requirements

Consult installed types and current official documentation before changing framework integration. This project targets Solid 2, not Solid 1 or React.

- JSX/rendering APIs and types come from `@solidjs/web`; do not use `solid-js/web`.
- Use `@solidjs/vite-plugin` 3.x, not the Solid 1 `vite-plugin-solid` plugin.
- TypeScript uses `jsx: "preserve"` and `jsxImportSource: "@solidjs/web"`.
- Preserve Solid 2 reactive props, context syntax, lifecycle setup, and cleanup; do not substitute React hooks or lifecycle assumptions.
- Keep browser and SSR compilation separate. Changing only the test environment does not compile JSX for SSR.
- Browser tests inline `@solidjs/router` so its published JSX is compiled.
- Include AppProvider in the initial SSR HTML; it is not a dynamic script loader. Preserve navigation-listener cleanup and nonce handling.

## Shopify security and protocol invariants

- Keep server modules, secrets, access tokens, and session storage out of browser bundles and serialized UI data.
- Preserve Shopify authentication and signature verification. Never bypass verification to make a test pass.
- Forward thrown Fetch Responses without losing status, body, redirects, or security headers.
- `boundary.error` returns a Response, not JSX, and rethrows ordinary unknown errors. Do not render its result as a component or pass it user-controlled HTML.
- Apply document security headers before sending or streaming HTML. JSON response headers are not a substitute for document integration.
- Authenticate webhooks against the original unread request body.
- Preserve persistent sessions, HTTP methods, validation, authorization, and CSRF protections.
- Do not change app identity, scopes, billing plans, production configuration, or session data without authorization.
- Do not fabricate SRI hashes for mutable Shopify CDN scripts; preserve CSP/nonce and referrer-policy behavior.

## Verification

```sh
node --version
npm ci
npm run check
npm pack --workspace @yan-ad/solid-shopify --dry-run --json
git diff --check
```

`npm run check` runs strict type checking, server/browser/SSR tests, all builds, and the built-entrypoint smoke test. Add regression tests for behavior changes. Inspect package dry-run output when changing exports, licenses, docs packaging, or package metadata.

For the agent skill:

```sh
npx skills add . --list
```

Test installation in an isolated temporary project if changing the skill's structure. Do not install into a user's global agent configuration without permission.

Library checks do not prove live Shopify behavior. Report which commands actually ran, any failures, and any unverified OAuth, billing, webhook, embedded-browser, or host-framework flows. Never claim development-store end-to-end coverage without observing it.

## Documentation, skill, and licensing maintenance

- Keep docs in English and match the actual exports and package name.
- When editing `packages/shopify-app-solid/MIGRATION.md`, update `skills/migrate-shopify-react-router/references/migration.md` to the same content. The installed skill must remain self-contained.
- Keep `skills/README.md`, the skill frontmatter, and installation commands consistent. Repository URLs stay unchanged until a repository rename is requested.
- Keep the upstream snapshot and compatibility limitations accurate; do not imply official Shopify affiliation or universal host support.
- Preserve Shopify's original MIT copyright/permission notice and the port's yan-ad attribution. Ensure license and notice files remain in the package tarball.
- Do not silently remove unsupported-surface or unverified-integration warnings.

## Completion

Summarize changes and verification concisely. Distinguish successful checks from checks not run. Leave unrelated files and user changes untouched; do not create commits unless requested.
