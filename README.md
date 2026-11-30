# Obsidian Linear Plugin

An Obsidian plugin that integrates with Linear task management. When a Linear ticket identifier is typed, it auto-converts to an inline badge showing the ticket title and status.

## Features

- **Inline badges** - Linear issues render as clickable badges using your workspace's status colors
- **Live Preview support** - Works in both Reading mode and Live Preview (Source mode)
- **Configurable detection** - Use `LINEAR:ENG-123` prefix (default) or enable direct pattern detection
- **Compact mode** - Use `LINEAR:-ENG-123` for minimal badges (key + status only)
- **URL conversion** - Automatically converts Linear URLs to badges
- **Caching** - Configurable cache TTL to minimize API calls
- **Live refresh** - Badges in open notes update when the issue changes in Linear (one request per interval for all visible badges)
- **Tooltips** - Hover to see full title, assignee, and priority

## Installation

### Manual Installation

1. Download `main.js`, `manifest.json`, and `styles.css` from the latest release
2. Create a folder called `obsidian-linear` in your vault's `.obsidian/plugins/` directory
3. Copy the files into the folder
4. Enable the plugin in Obsidian Settings → Community plugins

### From Source

```bash
git clone <repo-url>
cd obsidian-linear
npm install
npm run build
```

The build is written to `build/` (`main.js`, `manifest.json`, `styles.css`). Copy those files to your vault's `.obsidian/plugins/obsidian-linear/` folder.

## Configuration

1. Get a Linear API key from [Linear Settings → API](https://linear.app/settings/api)
2. Open Obsidian Settings → Linear Integration
3. Paste your API key

### Settings

| Setting | Default | Description |
|---------|---------|-------------|
| API Key | - | Your Linear personal API key |
| Prefix | `LINEAR:` | Prefix to trigger badge rendering |
| Direct Detection | Off | Detect `ENG-123` patterns without prefix |
| Detect URLs | On | Convert Linear URLs to badges |
| Show Title | On | Display issue title in badge |
| Max Title Length | 50 | Truncate long titles |
| Cache Duration | 300s | How long to cache issue data |
| Live Refresh Interval | 60s | How often to check visible issues for changes (0 = off) |

## Usage

### Basic Usage

Type a Linear issue with the prefix:

```
LINEAR:ENG-123
```

This renders as a badge: `[ENG-123 | Fix login bug | In Progress]`

### Compact Mode

Add a hyphen after the prefix for a minimal badge:

```
LINEAR:-ENG-123
```

This renders without the title: `[ENG-123 | In Progress]`

### Direct Detection (Optional)

Enable "Direct Detection" in settings to detect patterns without prefix:

```
ENG-123
```

**Note:** This may cause false positives with other text matching the pattern.

### URL Detection

Linear URLs are automatically converted:

```
https://linear.app/myteam/issue/ENG-123/fix-login-bug
```

## Commands

- **Clear Linear issue cache** - Clears all cached issue data
- **Refresh Linear issues in current file** - Re-fetches all issues in the current note

## Badge States

Badges show a colored left border based on issue state:

- 🟢 **Completed** - Green
- 🟡 **Started** - Yellow
- 🔵 **Unstarted** - Blue
- ⚪ **Backlog** - Gray
- 🔴 **Canceled** - Red

## Development

```bash
# Install dependencies
npm install

# Build for development (watch mode)
npm run dev

# Typecheck and build for production
npm run build
```

Both write to `build/`, which is a complete plugin folder. CI builds every push to `main` and every pull request, and attaches the `build/` folder to the run as a downloadable artifact. To test in a vault, symlink it in place of the plugin folder:

```bash
ln -s "$PWD/build" /path/to/vault/.obsidian/plugins/obsidian-linear
```

Obsidian saves the plugin's settings (including your API key) as `data.json` in that folder, so with the symlink they live in `build/data.json`. Builds leave it alone, but deleting `build/` removes it.

### Releasing

1. If the release needs a newer Obsidian, raise `minAppVersion` in `manifest.json` and commit it.
2. Run `npm version patch` (or `minor` / `major`). This updates `package.json`, `manifest.json` and `versions.json`, commits them, and tags the bare version, e.g. `1.0.1`. Obsidian requires the tag to match the manifest version exactly, with no `v` prefix.
3. Run `git push --follow-tags`.
4. The release workflow builds the plugin and creates a draft GitHub release with `main.js`, `manifest.json` and `styles.css` attached. Review the generated notes, then publish it.

## License

MIT
