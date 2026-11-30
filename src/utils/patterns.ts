import type { LinearPluginSettings } from '../types';

const BASE_ISSUE_PATTERN = '[A-Z][A-Z0-9_]*-\\d+';

export interface IssueMatch {
  identifier: string;
  fullMatch: string;
  start: number;
  end: number;
  compact: boolean;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function createPrefixPattern(prefix: string): RegExp {
  const escapedPrefix = escapeRegex(prefix);
  return new RegExp(`${escapedPrefix}(-?)(${BASE_ISSUE_PATTERN})`, 'g');
}

export function createDirectPattern(): RegExp {
  return new RegExp(`\\b(${BASE_ISSUE_PATTERN})\\b`, 'g');
}

export function createUrlPattern(): RegExp {
  return new RegExp(
    `https://linear\\.app/[^/\\s]+/issue/(${BASE_ISSUE_PATTERN})(?:/[^\\s]*)?`,
    'g'
  );
}

export function findIssueMatches(text: string, settings: LinearPluginSettings): IssueMatch[] {
  const matches: IssueMatch[] = [];
  const seen = new Set<string>();

  if (settings.detectUrls) {
    const urlPattern = createUrlPattern();
    let urlMatch;
    while ((urlMatch = urlPattern.exec(text)) !== null) {
      const key = `${urlMatch.index}-${urlMatch[0]}`;
      if (!seen.has(key)) {
        seen.add(key);
        matches.push({
          identifier: urlMatch[1],
          fullMatch: urlMatch[0],
          start: urlMatch.index,
          end: urlMatch.index + urlMatch[0].length,
          compact: false,
        });
      }
    }
  }

  if (settings.prefix) {
    const prefixPattern = createPrefixPattern(settings.prefix);
    let prefixMatch;
    while ((prefixMatch = prefixPattern.exec(text)) !== null) {
      const key = `${prefixMatch.index}-${prefixMatch[0]}`;
      if (!seen.has(key)) {
        seen.add(key);
        matches.push({
          identifier: prefixMatch[2],
          fullMatch: prefixMatch[0],
          start: prefixMatch.index,
          end: prefixMatch.index + prefixMatch[0].length,
          compact: prefixMatch[1] === '-',
        });
      }
    }
  }

  if (settings.directDetection) {
    const directPattern = createDirectPattern();
    let directMatch;
    while ((directMatch = directPattern.exec(text)) !== null) {
      const start = directMatch.index;
      const end = start + directMatch[0].length;
      const alreadyMatched = matches.some(
        (m) => (start >= m.start && start < m.end) || (end > m.start && end <= m.end)
      );
      if (!alreadyMatched) {
        const key = `${start}-${directMatch[0]}`;
        if (!seen.has(key)) {
          seen.add(key);
          matches.push({
            identifier: directMatch[1],
            fullMatch: directMatch[0],
            start,
            end,
            compact: false,
          });
        }
      }
    }
  }

  matches.sort((a, b) => a.start - b.start);
  return matches;
}
