export type IssueStateType = 'backlog' | 'unstarted' | 'started' | 'completed' | 'canceled';

export interface LinearIssueState {
  id: string;
  name: string;
  type: IssueStateType;
  color: string;
}

export interface LinearAssignee {
  id: string;
  name: string;
}

export interface LinearIssue {
  id: string;
  identifier: string;
  title: string;
  url: string;
  updatedAt: string;
  state: LinearIssueState;
  priority: number;
  assignee?: LinearAssignee;
}

export interface LinearPluginSettings {
  apiKey: string;
  cacheExpiration: number;
  // Seconds between background checks of visible issues. 0 turns it off.
  pollInterval: number;
  prefix: string;
  directDetection: boolean;
  showTitle: boolean;
  maxTitleLength: number;
  detectUrls: boolean;
}

export const DEFAULT_SETTINGS: LinearPluginSettings = {
  apiKey: '',
  cacheExpiration: 300,
  pollInterval: 60,
  prefix: 'LINEAR:',
  directDetection: false,
  showTitle: true,
  maxTitleLength: 50,
  detectUrls: true,
};

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  error?: string;
}
