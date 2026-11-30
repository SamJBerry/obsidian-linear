import { EditorView, WidgetType } from '@codemirror/view';
import type LinearPlugin from '../main';
import type { LinearIssue } from '../types';
import {
  createIssueBadge,
  createLoadingBadge,
  createErrorBadge,
  createNoApiKeyBadge,
} from './components';
import { LinearApiError } from '../api/linearClient';

export class IssueWidget extends WidgetType {
  private identifier: string;
  private compact: boolean;
  private plugin: LinearPlugin;
  private cachedIssue: LinearIssue | null = null;
  private cachedError: string | null = null;
  private loading = false;

  constructor(identifier: string, compact: boolean, plugin: LinearPlugin) {
    super();
    this.identifier = identifier;
    this.compact = compact;
    this.plugin = plugin;
  }

  eq(other: IssueWidget): boolean {
    return (
      this.identifier === other.identifier &&
      this.compact === other.compact
    );
  }

  toDOM(view: EditorView): HTMLElement {
    const container = document.createElement('span');
    container.className = 'linear-issue-widget';

    this.renderContent(container, view);
    return container;
  }

  private async renderContent(container: HTMLElement, view: EditorView): Promise<void> {
    if (!this.plugin.client) {
      container.appendChild(createNoApiKeyBadge(this.identifier));
      return;
    }

    const cachedIssue = this.plugin.cache.get(
      this.identifier,
      this.plugin.settings.cacheExpiration
    );
    if (cachedIssue) {
      container.appendChild(
        createIssueBadge(cachedIssue, this.plugin.settings, this.compact)
      );
      return;
    }

    const cachedError = this.plugin.cache.getError(
      this.identifier,
      this.plugin.settings.cacheExpiration
    );
    if (cachedError) {
      container.appendChild(createErrorBadge(this.identifier, cachedError));
      return;
    }

    if (this.loading) {
      container.appendChild(createLoadingBadge(this.identifier));
      return;
    }

    this.loading = true;
    container.appendChild(createLoadingBadge(this.identifier));

    try {
      const issue = await this.plugin.client.getIssue(this.identifier);
      this.plugin.cache.set(this.identifier, issue);
      this.cachedIssue = issue;

      container.empty();
      container.appendChild(
        createIssueBadge(issue, this.plugin.settings, this.compact)
      );
    } catch (e) {
      const error = e as LinearApiError;
      let errorMessage = 'Error';

      if (error.code === 'NOT_FOUND') {
        errorMessage = 'Not found';
      } else if (error.code === 'UNAUTHORIZED') {
        errorMessage = 'Invalid API key';
      } else if (error.code === 'RATE_LIMITED') {
        errorMessage = 'Rate limited';
      } else if (error.code === 'NETWORK_ERROR') {
        errorMessage = 'Offline';
      }

      this.plugin.cache.setError(this.identifier, errorMessage);
      this.cachedError = errorMessage;

      container.empty();
      container.appendChild(createErrorBadge(this.identifier, errorMessage));
    } finally {
      this.loading = false;
    }
  }

  // Let loaded (clickable) badges handle their own mouse events so CodeMirror
  // doesn't move the cursor into the match. Loading/error badges stay editable.
  ignoreEvent(event: Event): boolean {
    return (
      event.target instanceof Element &&
      event.target.closest('a.linear-issue-badge') !== null
    );
  }
}
