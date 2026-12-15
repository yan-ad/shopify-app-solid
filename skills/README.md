# Installable migration skill

`migrate-shopify-react-router` guides coding agents through migrating a Shopify React Router application to `@yan-ad/solid-shopify` on SolidJS 2 and Node >=26.0.0.

## Install from GitHub

After these files are pushed to the repository:

```sh
npx skills add yan-ad/shopify-app-solid --skill migrate-shopify-react-router
```

Add `--global` to install for your user rather than the current project. The CLI lets you select supported agents. Installing the skill does not install the Shopify library or modify your application.

## Install from a local checkout

Run this from the application you want to migrate:

```sh
npx skills add /absolute/path/to/shopify-app-solid --skill migrate-shopify-react-router
```

Verify available skills without installing:

```sh
npx skills add /absolute/path/to/shopify-app-solid --list
```

Ask your agent: “Use migrate-shopify-react-router to migrate this Shopify app to Solid 2.”

The skill includes its own migration reference; it does not depend on files outside its installed directory. Its reference is copied from `packages/shopify-app-solid/MIGRATION.md`; keep both in sync when updating migration instructions.
