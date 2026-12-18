# Vendored copy

Hallmark v2.0.0 from https://github.com/Nutlope/hallmark (skills/hallmark), commit
04977e15f3dfd6ee4b74c887dac3eb52665d6c92, MIT (see LICENSE).

Reviewed before vendoring (2026-12-18). Removed from this copy:

- `scripts/install.mjs`: installs the skill into `~/.claude`, `~/.codex` and similar home folders.
- `scripts/install-hook.mjs`: edits `.claude/settings.json` to add a PostToolUse hook.
- `scripts/lint-hook.mjs`: the hook that installer wires up.

`references/flow.md` still mentions the hook; it is not installed here. Run sloplint by hand.

Things that reach the network, only when asked:

- `scripts/imagegen.mjs` posts prompts to Together AI's paid image API, and only runs when
  `TOGETHER_API_KEY` is set. Pila does not set it.
- `scripts/theme.mjs photos --save` downloads photos from Wikimedia Commons.
- The render tier of `scripts/sloplint.mjs` needs `puppeteer-core` and a Chrome (`CHROME_PATH`);
  neither is a Pila dependency.

Pila's own choices on top of Hallmark live in `design-system/pila/MASTER.md`.
