import {
  Decoration,
  DecorationSet,
  EditorView,
  ViewPlugin,
  ViewUpdate,
  WidgetType,
} from '@codemirror/view';
import { RangeSetBuilder } from '@codemirror/state';
import type { Extension } from '@codemirror/state';
import type LinearPlugin from '../main';
import { findIssueMatches, IssueMatch } from '../utils/patterns';
import { IssueWidget } from './issueWidget';

function buildDecorations(view: EditorView, plugin: LinearPlugin): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();

  const selection = view.state.selection.main;

  for (const { from, to } of view.visibleRanges) {
    const text = view.state.doc.sliceString(from, to);
    const matches = findIssueMatches(text, plugin.settings);

    for (const match of matches) {
      const matchFrom = from + match.start;
      const matchTo = from + match.end;

      const cursorInside =
        selection.from >= matchFrom && selection.from <= matchTo;

      if (!cursorInside) {
        const widget = new IssueWidget(match.identifier, match.compact, plugin);
        builder.add(
          matchFrom,
          matchTo,
          Decoration.replace({
            widget,
            inclusive: false,
          })
        );
      }
    }
  }

  return builder.finish();
}

class InlineIssueViewPluginValue {
  decorations: DecorationSet;
  private plugin: LinearPlugin;

  constructor(view: EditorView, plugin: LinearPlugin) {
    this.plugin = plugin;
    this.decorations = buildDecorations(view, plugin);
  }

  update(update: ViewUpdate) {
    if (
      update.docChanged ||
      update.viewportChanged ||
      update.selectionSet
    ) {
      this.decorations = buildDecorations(update.view, this.plugin);
    }
  }
}

export function createInlineIssueViewPlugin(plugin: LinearPlugin): Extension {
  return ViewPlugin.define(
    (view) => new InlineIssueViewPluginValue(view, plugin),
    {
      decorations: (v) => v.decorations,
    }
  );
}
