import type LinearPlugin from '../main';
import type { LinearIssue } from '../types';
import { createIssueBadge } from '../rendering/components';

// Only loaded badges carry an issue id; loading and error badges are skipped.
const LOADED_BADGE_SELECTOR = 'a.linear-issue-badge[data-issue-id]';

/**
 * Keeps badges in visible notes up to date by fetching all of their issues in
 * one request and replacing any badge whose data has changed.
 *
 * Badges are replaced in place rather than re-rendered, which works the same
 * in Reading mode and Live Preview: CodeMirror ignores DOM changes inside
 * widgets, and a re-created widget reads the refreshed cache.
 */
export class IssuePoller {
  private plugin: LinearPlugin;
  private polling = false;
  private lastPollAt = 0;

  constructor(plugin: LinearPlugin) {
    this.plugin = plugin;
  }

  // Called on a short fixed timer, so a changed interval setting applies
  // without restarting anything.
  tick(): void {
    const intervalMs = this.plugin.settings.pollInterval * 1000;
    if (intervalMs <= 0) return;
    if (!this.plugin.client) return;
    if (document.visibilityState === 'hidden') return;
    if (this.polling) return;
    if (Date.now() - this.lastPollAt < intervalMs) return;

    void this.pollNow();
  }

  async pollNow(): Promise<void> {
    const client = this.plugin.client;
    if (!client || this.polling) return;

    this.polling = true;
    // Set before fetching so a failing poll waits a full interval to retry.
    this.lastPollAt = Date.now();

    try {
      const badges = this.collectVisibleBadges();
      const ids = Array.from(new Set(badges.map((badge) => badge.dataset.issueId as string)));
      if (ids.length === 0) return;

      const issues = await client.getIssuesByIds(ids);

      const issuesById = new Map<string, LinearIssue>();
      for (const issue of issues) {
        this.plugin.cache.set(issue.identifier, issue);
        issuesById.set(issue.id, issue);
      }

      // Compare each badge's own timestamp rather than diffing the cache, so a
      // badge that was detached during an earlier poll still gets caught up.
      for (const badge of badges) {
        const issue = issuesById.get(badge.dataset.issueId as string);
        if (issue && badge.dataset.updatedAt !== issue.updatedAt) {
          const compact = badge.classList.contains('compact');
          badge.replaceWith(createIssueBadge(issue, this.plugin.settings, compact));
        }
      }
    } catch (e) {
      // Logged rather than shown as a Notice, which would repeat every interval.
      console.warn('[obsidian-linear] Background refresh failed:', e);
    } finally {
      this.polling = false;
    }
  }

  // Markdown panes that are on screen, including popout windows. Background
  // tabs are hidden, so their badges are left alone.
  private collectVisibleBadges(): HTMLElement[] {
    const badges: HTMLElement[] = [];

    for (const leaf of this.plugin.app.workspace.getLeavesOfType('markdown')) {
      const container = leaf.view.containerEl;
      if (!container.isShown()) continue;

      badges.push(...Array.from(container.querySelectorAll<HTMLElement>(LOADED_BADGE_SELECTOR)));
    }

    return badges;
  }
}
