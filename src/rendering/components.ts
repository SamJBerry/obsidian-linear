import type { LinearIssue, LinearPluginSettings } from '../types';
import { toCssColor, truncateTitle } from '../utils/statusColors';

function buildTooltipText(issue: LinearIssue): string {
  const lines = [issue.title];
  lines.push(`Status: ${issue.state.name}`);
  if (issue.assignee) {
    lines.push(`Assignee: ${issue.assignee.name}`);
  }
  const priorityLabels = ['No priority', 'Urgent', 'High', 'Medium', 'Low'];
  if (issue.priority > 0 && issue.priority <= 4) {
    lines.push(`Priority: ${priorityLabels[issue.priority]}`);
  }
  return lines.join('\n');
}

export function createIssueBadge(
  issue: LinearIssue,
  settings: LinearPluginSettings,
  compact = false
): HTMLElement {
  const badge = document.createElement('a');
  badge.className = 'linear-issue-badge';
  if (compact) {
    badge.classList.add('compact');
  }
  badge.setAttribute('data-state', issue.state.type);
  // The workspace's own colour for this state, used by styles.css for the left
  // border, status dot and pill tint. States of the same type can differ.
  const stateColor = toCssColor(issue.state.color);
  if (stateColor) {
    badge.style.setProperty('--linear-state-color', stateColor);
  }
  // Read by IssuePoller to find loaded badges and spot outdated ones.
  badge.dataset.issueId = issue.id;
  badge.dataset.updatedAt = issue.updatedAt;
  badge.href = issue.url;
  badge.setAttribute('target', '_blank');
  badge.setAttribute('rel', 'noopener noreferrer');
  badge.setAttribute('title', buildTooltipText(issue));

  const keySpan = document.createElement('span');
  keySpan.className = 'linear-issue-key';
  keySpan.textContent = issue.identifier;
  badge.appendChild(keySpan);

  if (settings.showTitle && !compact) {
    const titleSpan = document.createElement('span');
    titleSpan.className = 'linear-issue-title';
    titleSpan.textContent = truncateTitle(issue.title, settings.maxTitleLength);
    badge.appendChild(titleSpan);
  }

  const statusSpan = document.createElement('span');
  statusSpan.className = 'linear-issue-status';
  statusSpan.setAttribute('data-state', issue.state.type);
  const statusDot = document.createElement('span');
  statusDot.className = 'linear-issue-status-dot';
  statusDot.setAttribute('aria-hidden', 'true');
  statusSpan.appendChild(statusDot);
  statusSpan.appendChild(document.createTextNode(issue.state.name));
  badge.appendChild(statusSpan);

  // Empty span styled by Obsidian's own `.external-link` rule, so the icon
  // matches built-in links (and follows theme overrides).
  const linkIcon = document.createElement('span');
  linkIcon.className = 'external-link linear-issue-link-icon';
  linkIcon.setAttribute('aria-hidden', 'true');
  badge.appendChild(linkIcon);

  // In Live Preview, stop the browser from moving the caret onto the widget,
  // which would swap the badge back to raw text before `click` fires.
  badge.addEventListener('mousedown', (e) => {
    e.preventDefault();
  });

  badge.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    window.open(issue.url, '_blank', 'noopener,noreferrer');
  });

  return badge;
}

export function createLoadingBadge(identifier: string): HTMLElement {
  const badge = document.createElement('span');
  badge.className = 'linear-issue-badge loading';

  const keySpan = document.createElement('span');
  keySpan.className = 'linear-issue-key';
  keySpan.textContent = identifier;
  badge.appendChild(keySpan);

  const loadingSpan = document.createElement('span');
  loadingSpan.className = 'linear-issue-title';
  loadingSpan.textContent = 'Loading...';
  badge.appendChild(loadingSpan);

  return badge;
}

export function createErrorBadge(identifier: string, errorMessage: string): HTMLElement {
  const badge = document.createElement('span');
  badge.className = 'linear-issue-badge error';

  const keySpan = document.createElement('span');
  keySpan.className = 'linear-issue-key';
  keySpan.textContent = identifier;
  badge.appendChild(keySpan);

  const errorSpan = document.createElement('span');
  errorSpan.className = 'linear-issue-error-msg';
  errorSpan.textContent = errorMessage;
  badge.appendChild(errorSpan);

  return badge;
}

export function createNoApiKeyBadge(identifier: string): HTMLElement {
  return createErrorBadge(identifier, 'Configure API key');
}
