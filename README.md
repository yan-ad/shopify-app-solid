# @yan-ad/solid-shopify

A community **SolidJS v2** port of `@shopify/shopify-app-react-router` — not an official Shopify package. No React, React DOM, or React Router dependencies.

## Package

| Folder | Package / entrypoint | Purpose |
| --- | --- | --- |
| `packages/shopify-app-solid` | `@yan-ad/solid-shopify/server` | Authentication, sessions, Admin/Storefront clients, billing, scopes, webhooks, Flow, fulfillment, POS, public extensions, and app proxy |
| Same folder | `@yan-ad/solid-shopify/solid` | Native Solid 2 `AppProvider`, `AppProxyProvider`, and `AppProxyLink` |
| Same folder | `@yan-ad/solid-shopify/adapters/node` | Node runtime adapter / App Bridge URL override |

The upstream package's React-specific UI consists of these three components; all have been ported to `src/solid`. Framework-agnostic Shopify API clients and session storage remain dependencies. Like upstream, Polaris uses web components loaded from the CDN, not React's `@shopify/polaris`. Other React libraries that upstream does not use do not need to be ported.

## Installable migration skill

Install the migration skill into your application with the [Skills CLI](https://skills.sh/):

```sh
npx skills add yan-ad/shopify-app-solid --skill migrate-shopify-react-router
```

The GitHub command requires these skill files to be pushed first. To install from a local checkout instead, run `npx skills add /absolute/path/to/shopify-app-solid --skill migrate-shopify-react-router` from the application being migrated. The skill bundles its migration reference and does not install the library or change your app automatically. See [skill installation details](skills/README.md).

## Getting started

Requires Node `>=26.0.0`.

```sh
npm install
npm run check
```

`check` runs strict type checking, backend/browser/SSR tests, builds, and a smoke test that imports the distribution output. Builds produce ESM, type declarations, and separate browser/SSR UI output. This is a library workspace, not a runnable application or server scaffold.

The package has not been published to npm. To use it in another application, run `npm run build`, then `npm pack --workspace @yan-ad/solid-shopify`, and install the generated tarball. Install the peer dependencies `solid-js@^2.0.5`, `@solidjs/web@^2.0.5`, and `@solidjs/router@^2.0.1` in your application.

See the [package guide](packages/shopify-app-solid/README.md), [React Router migration guide](packages/shopify-app-solid/MIGRATION.md), and [port provenance / compatibility limits](PORTING.md).

## License and attribution

MIT © 2026 yan-ad. Derived portions retain MIT © 2022-present Shopify Inc. The original `@shopify/shopify-app-react-router` package was authored by the Shopify team. See [LICENSE.md](LICENSE.md) and the [bundled attribution notice](packages/shopify-app-solid/NOTICE.md).
