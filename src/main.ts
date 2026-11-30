import { Notice, Plugin } from 'obsidian';
import { LinearPluginSettings, DEFAULT_SETTINGS } from './types';
import { LinearSettingTab } from './settings';
import { LinearClient } from './api/linearClient';
import { IssueCache } from './cache/issueCache';
import { InlineIssueRenderer } from './rendering/inlineIssueRenderer';
import { createInlineIssueViewPlugin } from './rendering/inlineIssueViewPlugin';
import { IssuePoller } from './sync/issuePoller';

// rebuildView() is an undocumented internal Obsidian API, so it's missing from
// the public typings. It re-renders the leaf's view from scratch.
declare module 'obsidian' {
  interface WorkspaceLeaf {
    rebuildView(): void;
  }
}

// How often the poller checks whether a poll is due. The poll interval itself
// comes from settings.
const POLL_TICK_MS = 15_000;

export default class LinearPlugin extends Plugin {
  settings: LinearPluginSettings = DEFAULT_SETTINGS;
  client: LinearClient | null = null;
  cache: IssueCache = new IssueCache();
  private readingModeRenderer: InlineIssueRenderer | null = null;

  async onload() {
    await this.loadSettings();

    this.addSettingTab(new LinearSettingTab(this.app, this));

    if (this.settings.apiKey) {
      this.initializeClient();
    }

    this.readingModeRenderer = new InlineIssueRenderer(this);
    this.registerMarkdownPostProcessor(
      this.readingModeRenderer.postProcess.bind(this.readingModeRenderer)
    );

    this.registerEditorExtension(createInlineIssueViewPlugin(this));

    const poller = new IssuePoller(this);
    this.registerInterval(window.setInterval(() => poller.tick(), POLL_TICK_MS));

    this.addCommand({
      id: 'clear-linear-cache',
      name: 'Clear Linear issue cache',
      callback: () => {
        this.cache.clear();
        new Notice('Linear issue cache cleared');
      },
    });

    this.addCommand({
      id: 'refresh-linear-issues',
      name: 'Refresh Linear issues in current file',
      callback: () => {
        this.cache.clear();
        this.app.workspace.activeLeaf?.rebuildView();
        new Notice('Refreshing Linear issues...');
      },
    });
  }

  onunload() {
    this.cache.clear();
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
    this.initializeClient();
  }

  initializeClient() {
    if (this.settings.apiKey) {
      this.client = new LinearClient(this.settings.apiKey);
    } else {
      this.client = null;
    }
  }
}
