# Miramenta Architecture & Sister Ecosystem Guide

## 1. Role Split with Fragmenta NEXT

| Dimension | Fragmenta NEXT (`fragmenta-next.pages.dev`) | Miramenta (`miramenta.pages.dev`予定) |
| :--- | :--- | :--- |
| Domain | Web UI Patterns, Design Styles, CSS/Tailwind Tokens | Composition, Photography, Painting, Cinema |
| Primary Output | MIT HTML/CSS/Tailwind code & tokens | Structured Image / Video AI prompt vocabulary |
| Verification | Static code audit engine (`audit_fragment_code`) | 1-variable Before/After visual comparison |
| Agent Layer | `/llms.txt`, `/api/v1/*`, Stateless `/mcp` | `/llms.txt`, `/api/v1/*`, Stateless `/mcp` |

## 2. Single Source of Truth (`data/entries.json`)

Every entry lives in `data/entries.json`. Running `npm run build` automatically:
1. Type-checks TypeScript (`tsc --noEmit`).
2. Validates ID format (`CP|PH|PT|CN-###`), unique slugs, and required fields (`scripts/validate-entries.mjs`).
3. Builds the React/Vite app into `dist/`.
4. Emits machine-readable artifacts into `dist/api/v1/catalog.json`, `dist/api/v1/entries/{ID}.json`, `dist/llms.txt`, `dist/_headers`, and `dist/_routes.json`.
5. Executes end-to-end assertions against the Stateless MCP handler (`scripts/test-mcp.mjs`).

## 3. Media & Repository Size Policy

- Keep Git lightweight: schematic SVGs live in code (`src/components/SchematicPlate.tsx`), and small compressed stills (`WebP`/`AVIF` < 200KB) may live in `public/plates/`.
- Host heavy video A/B loops (`MP4`/`WebM`) and high-res raw masters in **Cloudflare R2** (or external CDN) and link them via `entry.mediaUrl`.
- Keep raw hypotheses, experiment logs, and uncut test renders in Google Drive (e.g. 虫ロボット工房), promoting only verified 1-variable teaching demonstrations into Miramenta.

## 4. Planned Migration from Fragmenta NEXT

When migrating existing Composition (36), Camera & Angle (24), and Pose & Gesture (24) entries from Fragmenta NEXT:
1. Import their structured JSON into `data/entries.json` (preserving IDs or adding legacy redirect mappings).
2. Add static `301` redirect rules in Fragmenta NEXT's `_redirects` **before** any dynamic (`:param` / `*`) rules so Cloudflare Pages does not drop them.
