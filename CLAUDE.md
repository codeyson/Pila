# PilaPilot (repository: Pila)

Virtual queue web app for small businesses in the Philippines. Read `CONTEXT.md` for the domain language before working.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues on codeyson/Pila. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Working in this repo

- Next.js rules for agents live in `AGENTS.md` (managed by Next.js, keep it).
- All Queue rules go through the Queue module (`src/queue/queue.ts`); test them there with `npm test`. Pages stay thin.
- Schema changes are new files in `supabase/migrations/`.
- UI work (pages, components, colors, type, accessibility) uses the `ui-ux-pro-max` skill in `.claude/skills/` (vendored from nextlevelbuilder/ui-ux-pro-max-skill at b8120d2, MIT). Hallmark (`.claude/skills/hallmark`, vendored from Nutlope/hallmark at 04977e1, MIT; see its VENDORED.md) is used alongside it for the visual system and the gates (run `scripts/sloplint.mjs`). The agreed visual direction is `design-system/pila/MASTER.md`.
