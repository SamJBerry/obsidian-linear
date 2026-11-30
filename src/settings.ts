import { App, Notice, PluginSettingTab, Setting } from 'obsidian';
import type LinearPlugin from './main';

export class LinearSettingTab extends PluginSettingTab {
  plugin: LinearPlugin;

  constructor(app: App, plugin: LinearPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h2', { text: 'Linear Integration Settings' });

    new Setting(containerEl)
      .setName('API Key')
      .setDesc('Your Linear personal API key. Get one from Linear Settings → API.')
      .addText((text) =>
        text
          .setPlaceholder('lin_api_...')
          .setValue(this.plugin.settings.apiKey)
          .onChange(async (value) => {
            this.plugin.settings.apiKey = value.trim();
            await this.plugin.saveSettings();
          })
      )
      .then((setting) => {
        const inputEl = setting.controlEl.querySelector('input');
        if (inputEl) {
          inputEl.type = 'password';
          inputEl.style.width = '300px';
        }
      });

    new Setting(containerEl)
      .setName('Validate API Key')
      .setDesc('Test if your API key is valid')
      .addButton((button) =>
        button.setButtonText('Validate').onClick(async () => {
          if (!this.plugin.settings.apiKey) {
            new Notice('Please enter an API key first');
            return;
          }
          button.setDisabled(true);
          button.setButtonText('Validating...');
          try {
            const isValid = await this.plugin.client?.validateApiKey();
            if (isValid) {
              new Notice('API key is valid!');
            } else {
              new Notice('API key is invalid. Please check and try again.');
            }
          } catch (e) {
            new Notice('Failed to validate API key: ' + (e as Error).message);
          } finally {
            button.setDisabled(false);
            button.setButtonText('Validate');
          }
        })
      );

    containerEl.createEl('h3', { text: 'Detection' });

    new Setting(containerEl)
      .setName('Prefix')
      .setDesc('Prefix used to detect Linear issue identifiers (e.g., LINEAR:ENG-123)')
      .addText((text) =>
        text
          .setPlaceholder('LINEAR:')
          .setValue(this.plugin.settings.prefix)
          .onChange(async (value) => {
            this.plugin.settings.prefix = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Direct Detection')
      .setDesc(
        'Detect issue patterns without prefix (e.g., ENG-123). May cause false positives.'
      )
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.directDetection)
          .onChange(async (value) => {
            this.plugin.settings.directDetection = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Detect Linear URLs')
      .setDesc('Convert Linear URLs to badges (e.g., https://linear.app/.../issue/ENG-123)')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.detectUrls).onChange(async (value) => {
          this.plugin.settings.detectUrls = value;
          await this.plugin.saveSettings();
        })
      );

    containerEl.createEl('h3', { text: 'Display' });

    new Setting(containerEl)
      .setName('Show Title')
      .setDesc('Show the issue title in the badge')
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.showTitle).onChange(async (value) => {
          this.plugin.settings.showTitle = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('Max Title Length')
      .setDesc('Maximum characters for issue title (longer titles will be truncated)')
      .addSlider((slider) =>
        slider
          .setLimits(20, 100, 5)
          .setValue(this.plugin.settings.maxTitleLength)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.maxTitleLength = value;
            await this.plugin.saveSettings();
          })
      );

    containerEl.createEl('h3', { text: 'Cache' });

    new Setting(containerEl)
      .setName('Cache Duration')
      .setDesc('How long to cache issue data (in seconds)')
      .addSlider((slider) =>
        slider
          .setLimits(60, 3600, 60)
          .setValue(this.plugin.settings.cacheExpiration)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.cacheExpiration = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Live Refresh Interval')
      .setDesc('How often to check visible issues for changes, in seconds. 0 turns it off.')
      .addSlider((slider) =>
        slider
          .setLimits(0, 600, 15)
          .setValue(this.plugin.settings.pollInterval)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.pollInterval = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Clear Cache')
      .setDesc('Clear all cached issue data')
      .addButton((button) =>
        button.setButtonText('Clear Cache').onClick(() => {
          this.plugin.cache.clear();
          new Notice('Linear issue cache cleared');
        })
      );
  }
}
