# Claude Code instructions

Read and follow [AGENTS.md](AGENTS.md) before working in this repository. It is the shared source of repository instructions, including Bun 1.4.5+, Solid 2 APIs, Shopify security invariants, verification, licensing, and contribution rules.

## Claude-specific workflow

- Keep this file as a lightweight entrypoint; put shared project rules in `AGENTS.md` rather than maintaining a divergent copy.
- Before delegating work, give subagents the relevant `AGENTS.md` rules and explicit file ownership. Avoid concurrent edits to the same files.
- For Shopify React Router migrations, read `skills/migrate-shopify-react-router/SKILL.md` and its bundled reference. The skill can be installed into a consuming application; installing it is not the same as installing the library.
- Use `bun run check` for full verification and package dry-run checks for distribution changes. Clearly report any live Shopify flows that remain untested.
- Do not commit, push, publish, deploy, or install global skills without explicit user authorization.
