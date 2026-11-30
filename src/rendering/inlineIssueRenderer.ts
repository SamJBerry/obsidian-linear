import type { MarkdownPostProcessorContext } from 'obsidian';
import type LinearPlugin from '../main';
import { findIssueMatches } from '../utils/patterns';
import {
  createIssueBadge,
  createLoadingBadge,
  createErrorBadge,
  createNoApiKeyBadge,
} from './components';
import { LinearApiError } from '../api/linearClient';

export class InlineIssueRenderer {
  private plugin: LinearPlugin;

  constructor(plugin: LinearPlugin) {
    this.plugin = plugin;
  }

  async postProcess(el: HTMLElement, ctx: MarkdownPostProcessorContext): Promise<void> {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    const textNodes: Text[] = [];

    let node;
    while ((node = walker.nextNode())) {
      textNodes.push(node as Text);
    }

    for (const textNode of textNodes) {
      await this.processTextNode(textNode);
    }
  }

  private async processTextNode(textNode: Text): Promise<void> {
    const text = textNode.textContent;
    if (!text) return;

    const matches = findIssueMatches(text, this.plugin.settings);
    if (matches.length === 0) return;

    const parent = textNode.parentNode;
    if (!parent) return;

    const fragment = document.createDocumentFragment();
    let lastIndex = 0;

    for (const match of matches) {
      if (match.start > lastIndex) {
        fragment.appendChild(document.createTextNode(text.slice(lastIndex, match.start)));
      }

      const placeholder = createLoadingBadge(match.identifier);
      fragment.appendChild(placeholder);

      this.fetchAndRenderIssue(match.identifier, placeholder, match.compact);

      lastIndex = match.end;
    }

    if (lastIndex < text.length) {
      fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
    }

    parent.replaceChild(fragment, textNode);
  }

  private async fetchAndRenderIssue(
    identifier: string,
    placeholder: HTMLElement,
    compact: boolean
  ): Promise<void> {
    if (!this.plugin.client) {
      const errorBadge = createNoApiKeyBadge(identifier);
      placeholder.replaceWith(errorBadge);
      return;
    }

    const cachedIssue = this.plugin.cache.get(
      identifier,
      this.plugin.settings.cacheExpiration
    );
    if (cachedIssue) {
      const badge = createIssueBadge(cachedIssue, this.plugin.settings, compact);
      placeholder.replaceWith(badge);
      return;
    }

    const cachedError = this.plugin.cache.getError(
      identifier,
      this.plugin.settings.cacheExpiration
    );
    if (cachedError) {
      const errorBadge = createErrorBadge(identifier, cachedError);
      placeholder.replaceWith(errorBadge);
      return;
    }

    try {
      const issue = await this.plugin.client.getIssue(identifier);
      this.plugin.cache.set(identifier, issue);
      const badge = createIssueBadge(issue, this.plugin.settings, compact);
      placeholder.replaceWith(badge);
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

      this.plugin.cache.setError(identifier, errorMessage);
      const errorBadge = createErrorBadge(identifier, errorMessage);
      placeholder.replaceWith(errorBadge);
    }
  }
}
