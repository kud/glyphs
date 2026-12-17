# @kud/glyphs — Project Instructions

## Overview

Multi-language source of truth for terminal glyphs — Nerd Font codepoints and
Unicode/emoji fallbacks, emitted as escape-safe code by construction. Consumed
by @kud TypeScript CLIs and by zsh design systems (shui) so no project ever
hand-maps codepoints again.

## Source of truth

`glyphs.json` is the **only** file edited by hand. It maps each kebab-case name
to its variants:

```json
"check":  { "nerd": "F00C", "emoji": "✅" }
"bullet": { "nerd": "2022", "unicode": "203A", "emoji": "•" }
```

- `nerd` / `unicode` — codepoint **hex** (a single scalar). Stored as hex so the
  output is escaped by construction, never a raw byte.
- `emoji` — a **literal** string, which may be a multi-scalar grapheme cluster
  (`⚠️` = U+26A0 U+FE0F). Stored literally; escaped only on output.
- `nerd` is expected on every glyph; `unicode` and `emoji` are optional.

`colors.json` is the second hand-edited source: semantic colour tokens
(`ansi16` floor, `ansi256` fallback, optional `hex`) and the state map (state →
glyph name + colour token). Data only — never rendering or capability logic.

## Generated files — never hand-edit

`npm run generate` reads `glyphs.json` and writes:

- `src/generated.ts` — the typed `glyphs` record (variants as `\u{XXXX}`).
- `glyphs.plugin.zsh` — a default zsh plugin: `ICON_*` vars, nerd variant.
- `src/colors.generated.ts`, `zsh/colors.zsh` — from `colors.json`; the zsh
  file is static `COLOR_*` / `STATE_*` assignments only.

Both carry a "do not edit by hand" banner. After any `glyphs.json` change, run
`npm run generate` and commit the regenerated outputs alongside it.

## Escapes by construction

Never write a raw Private-Use-Area byte anywhere — they are invisible in editors
and AI tooling, and mangle in diffs. Codepoints become escapes programmatically:
JS `\u{XXXX}`, zsh `$'\U0000XXXX'` (normalised 8-hex). This is a hard rule and
the whole reason the library exists.

## Consumer-agnostic by design

glyphs names **no specific consumer**. A consumer wanting its own variable prefix
calls `renderZsh({ prefix, variant })` — the prefix is the caller's namespace
(`SHUI_ICON` → `SHUI_ICON_CHECK`); glyphs defaults to `ICON`. Never reintroduce a
hardcoded `SHUI_ICON` alias or any project-specific name into the library.

## Commands

```zsh
npm run generate   # regenerate outputs from glyphs.json and colors.json
npm run typecheck  # tsc --noEmit
npm test           # vitest run
npm run build      # generate + tsup → dist
npm run demo       # web catalogue dev server (demo/, rendered from the JSON)
npm run demo:build # static catalogue → demo/dist (Vercel, /projects/glyphs/demo)
npm run demo:screenshots # build, then regenerate assets/demo-*.png (Chrome; CHROME_PATH to override)
```

## Done means `scripts/check.sh` passes

`sh scripts/check.sh` runs what must pass before a PR: generated files in
sync with the JSON sources (`generate.mjs --check`), typecheck, tests. It
installs dependencies only when `node_modules` is missing; build and demo stay
in CI.

In cloud sessions only, a Stop hook (`.claude/settings.json` →
`.claude/hooks/on-stop.sh`) runs it each time Claude wants to stop and sends
it back while it fails, giving up after three tries. Outside the cloud
(`CLAUDE_CODE_REMOTE` unset) the hook does nothing, because hooks run outside
the sandbox. Don't edit the hook or check.sh to get past a failure; say
what's blocking instead.

The catalogue in `demo/` is rendered from the two JSON sources at build time;
it carries characters only as numeric references built from the hex.
