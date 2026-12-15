---
name: migrate-shopify-react-router
description: Migrate Shopify apps from @shopify/shopify-app-react-router to the community @yan-ad/solid-shopify package on SolidJS 2. Use when replacing Shopify React Router loaders, actions, providers, boundaries, or React dependencies with Solid, or planning and verifying this migration.
---

# Migrate Shopify React Router to Solid 2

## Scope and safety

This is a community port, not an official Shopify package. It targets upstream `@shopify/shopify-app-react-router` 4.0.6 and Solid 2. The port requires Node **>=26.0.0**, is ESM-only, and does not provide an application scaffold, SolidStart adapter, or React Router server-runtime replacement.

Read [the migration reference](references/migration.md) before changing code. It is bundled with the skill so it remains available after installation. Inspect the destination project's instructions, package manifests, lockfile, server entrypoints, Shopify configuration, routes, and session-storage setup. Do not assume this skill is installed in the library repository.

Never expose secrets or access tokens, delete sessions, bypass authentication, change scopes/billing plans, or update production Shopify configuration merely to complete the framework migration. Do not commit or deploy without explicit authorization.

## Workflow

1. **Inventory and plan.** Identify the source Shopify package version, React/UI dependencies, host framework, auth/webhook/app-proxy routes, loaders/actions, error/header boundaries, document renderer, CSP, environment variables, and persistent session adapter. Record features the application actually uses. Ask which server host to target if unresolved; Solid Router alone does not provide HTTP endpoints or loaders/actions.
2. **Verify package availability.** The reference describes a local, unpublished package. Inspect the current repository and registry state before choosing an installation method. Use a built local tarball or workspace dependency when unpublished; never invent a published version. Preserve the existing lockfile's package manager.
3. **Update runtime/tooling.** Require Node >=26.0.0 in application/workspace engines and align CI/runtime pins. Use Solid 2 (`solid-js` ^2.0.5, `@solidjs/web` ^2.0.5, `@solidjs/router` ^2.0.1), `@solidjs/vite-plugin` 3.x and a compatible Vite 8/9 toolchain. Set `jsx: "preserve"`, `jsxImportSource: "@solidjs/web"`. Check current official dependency documentation before implementing framework code.
4. **Port server boundaries first.** Replace Shopify imports using the reference table while retaining the server-only `shopifyApp` configuration and persistent storage. Adapt route handlers to Fetch Request/Response. Forward thrown Responses intact; `boundary.error` returns a Response, not JSX, and rethrows ordinary errors. Apply document headers before streaming HTML. Keep raw webhook bodies unread before verification.
5. **Rewrite UI intentionally.** Port components/hooks using actual Solid 2 APIs, not React import substitution or Solid 1 patterns. Replace loader/action transport and nested-route rendering with the chosen host's integration. Use `/solid` providers; keep AppProvider in initial SSR HTML and inside Solid Router unless supplying a navigation adapter. Replace any remaining React-only UI libraries separately.
6. **Verify incrementally.** Run typecheck, unit tests, client/SSR builds, and installed-package import/render smoke tests. Check conditional exports select SSR output on the server. Exercise development-store authentication, session expiry, App Bridge navigation, CSP, webhooks, billing/scopes, and app proxies as applicable. Never claim those end-to-end checks passed without a real observed run.
7. **Report completion honestly.** List changed files, executed checks, remaining host integrations, unsupported surfaces, and unverified store flows. Retain a rollback path. Remove obsolete React dependencies only after confirming no remaining usage requires them.

## Non-negotiable compatibility checks

- No `react`, `react-dom`, or `react-router` imports in migrated surfaces; no duplicate Solid reactive runtimes.
- Do not use Solid 1 `solid-js/web`, `vite-plugin-solid`, `.Provider`, or React hooks as Solid 2 substitutes. Verify actual supported APIs.
- Never import Shopify server modules into browser bundles or serialize authentication contexts.
- Do not parse every auth response as JSON or inject returned HTML into the DOM. Preserve document-navigation/reauthorization semantics.
- Preserve HTTP methods, validation, authorization, CSRF protections, response status, redirects, and security headers.
- Mutable Shopify CDN scripts must not get fabricated SRI hashes. Preserve nonce/CSP integration and the provider's referrer policy.
- No upstream `/test-helpers`, CommonJS, Solid 1 compatibility, or automatic React-to-Solid conversion is supplied.
