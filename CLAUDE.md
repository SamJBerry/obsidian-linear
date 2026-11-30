# Obsidian Linear Plugin - Development Context

## Architecture Overview

This is an Obsidian plugin that renders Linear issue identifiers as inline badges. It uses:

- **Obsidian API** for plugin lifecycle, settings, and `requestUrl` for CORS-safe HTTP
- **CodeMirror 6** for Live Preview rendering via `ViewPlugin` and `WidgetType`
- **MarkdownPostProcessor** for Reading mode rendering

## Key Files

| File | Purpose |
|------|---------|
| `src/main.ts` | Plugin entry point, lifecycle, commands |
| `src/settings.ts` | Settings tab UI |
| `src/types.ts` | TypeScript interfaces and defaults |
| `src/api/linearClient.ts` | GraphQL client using Obsidian's `requestUrl` |
| `src/api/queries.ts` | GraphQL query strings |
| `src/cache/issueCache.ts` | Time-based cache with TTL |
| `src/utils/patterns.ts` | Regex patterns for issue detection |
| `src/rendering/components.ts` | DOM creation helpers for badges |
| `src/rendering/inlineIssueRenderer.ts` | Reading mode (MarkdownPostProcessor) |
| `src/rendering/inlineIssueViewPlugin.ts` | Live Preview (CM6 ViewPlugin) |
| `src/rendering/issueWidget.ts` | CM6 WidgetType for inline replacement |
| `src/sync/issuePoller.ts` | Background refresh of badges in visible notes |
| `version-bump.mjs` | Run by `npm version`; copies the version into `manifest.json` and `versions.json` |
| `versions.json` | Plugin version → minimum Obsidian version |
| `.github/workflows/ci.yml` | Builds every push to `main` and every PR; uploads `build/` as an artifact |
| `.github/workflows/release.yml` | On a version tag, builds and creates a draft GitHub release |

## Linear API

- **Endpoint**: `https://api.linear.app/graphql`
- **Auth**: `Authorization: <API_KEY>` header (no "Bearer" prefix)
- **Query**: Uses `issue(id: $identifier)` where identifier is like "ENG-123"

## Detection Patterns

Three detection modes (configured in settings):

1. **Prefix mode** (default): `LINEAR:ENG-123` or `LINEAR:-ENG-123` (compact)
2. **Direct mode** (opt-in): `ENG-123` pattern anywhere
3. **URL mode**: `https://linear.app/.../issue/ENG-123`

Base pattern: `[A-Z][A-Z0-9_]*-\d+`

## Rendering Approach

### Reading Mode
- `MarkdownPostProcessor` walks text nodes
- Replaces matches with loading badges
- Fetches async, swaps in real badges

### Live Preview
- `ViewPlugin` with `MatchDecorator` pattern
- `Decoration.replace` substitutes text with `IssueWidget`
- Hides decoration when cursor is inside match (allows editing)

### Live refresh
- `IssuePoller` runs every `pollInterval` seconds (0 = off) while Obsidian is visible
- Collects loaded badges (`a.linear-issue-badge[data-issue-id]`) from visible markdown panes
- Fetches them all in one `issues(filter: { id: { in } })` request (chunks of 50)
- Replaces any badge whose `data-updated-at` differs, in place, in both modes (CM6 ignores DOM changes inside widgets)

## Build

```bash
npm install
npm run build    # Typecheck (tsc --noEmit), then production build
npm run dev      # Watch mode (esbuild only, no typecheck)
```

`npm run build` fails on type errors, and CI runs it, so keep `tsc` clean. Internal Obsidian APIs that are missing from the typings (e.g. `WorkspaceLeaf.rebuildView`) are declared by module augmentation in `src/main.ts`.

### Releasing

Run `npm version patch|minor|major`, then `git push --follow-tags`. `.npmrc` makes the tag the bare version (`1.0.1`, no `v`), and Obsidian requires it to equal `manifest.json`'s version. The release workflow fails if the tag and versions don't match. Otherwise it attaches `build/main.js`, `manifest.json` and `styles.css` to a **draft** release for review.

Output goes to `build/`: the bundled `main.js`, `styles.css` (an esbuild entry point, so watch mode picks up edits) and a copy of `manifest.json`. `build/` is a complete plugin folder; copy or symlink it into `.obsidian/plugins/obsidian-linear/` to install. Edit the root `styles.css` and `manifest.json`, never the copies in `build/`.

## Testing

Manual testing checklist:
- [ ] No API key shows "Configure API key" badge
- [ ] Valid API key renders badges
- [ ] `LINEAR:ENG-123` works in Reading mode
- [ ] `LINEAR:ENG-123` works in Live Preview
- [ ] Clicking badge opens Linear URL
- [ ] Live Preview: clicking a badge opens Linear without revealing the raw text
- [ ] External-link icon shows on loaded badges (including compact) and matches built-in Obsidian links
- [ ] Invalid issues show "Not found" error
- [ ] Cache prevents repeated API calls
- [ ] Compact mode (`LINEAR:-ENG-123`) hides title
- [ ] URL detection works
- [ ] Light and dark themes look correct
- [ ] Status dot, pill tint and left border match the workspace's state colours in Linear, including states of the same type (e.g. In Progress vs In Review vs Blocked)
- [ ] Status labels stay readable in light themes, including near-white states like To Do
- [ ] Live refresh, Reading mode: change an issue's status in Linear; the badge updates within the interval, with no "Loading..." flash
- [ ] Live refresh, Live Preview: same, with the cursor elsewhere; cursor, scroll and undo are unaffected, and clicking the badge still opens Linear
- [ ] Live refresh keeps compact badges compact
- [ ] DevTools Network: one request per interval with badges visible; none with no badges, a background tab, Obsidian minimized, or interval 0
- [ ] Reading mode: a badge scrolled far out of view during a change updates on the next poll after scrolling back
- [ ] Offline: a console warning per interval, no Notices, badges keep their last state; updates resume when back online
- [ ] Deleting an issue in Linear leaves its badge as it was, with no errors

## Common Issues

### Badge not rendering in Live Preview
- Check if cursor is inside the match (decorations hide when editing)
- Verify `registerEditorExtension` is called in `onload`

### API errors
- 401: Invalid API key (check no "Bearer" prefix)
- 404: Issue not found (identifier may be wrong)
- 429: Rate limited (increase cache TTL)

### Styles not applying
- Ensure `styles.css` is in plugin folder (rebuild so `build/styles.css` is current)
- Check CSS variable names match Obsidian's theme variables
