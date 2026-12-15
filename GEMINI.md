# Gemini instructions

Read and follow [AGENTS.md](AGENTS.md) before working in this repository. It is the shared source of repository instructions, including Bun 1.4.5+, Solid 2 APIs, Shopify security invariants, verification, licensing, and contribution rules.

## Gemini-specific workflow

- Keep shared project rules in `AGENTS.md`; this file is an entrypoint, not an independent or conflicting rule set.
- Do not assume Markdown links are automatically loaded into your context: open `AGENTS.md` and any task-relevant references explicitly.
- For Shopify React Router migrations, read `skills/migrate-shopify-react-router/SKILL.md` and `skills/migrate-shopify-react-router/references/migration.md` before changing the consuming application.
- Inspect the actual source and installed framework types rather than applying React or Solid 1 patterns to Solid 2.
- Run `bun run check` for code changes. Check package contents when changing exports, metadata, licenses, or distributed documentation, and report checks not run.
- Do not commit, push, publish, deploy, or install global skills without explicit user authorization.
