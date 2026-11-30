import { requestUrl } from 'obsidian';
import type { LinearIssue } from '../types';
import { ISSUE_BY_IDENTIFIER_QUERY, ISSUES_BY_IDS_QUERY, VIEWER_QUERY } from './queries';

const LINEAR_API_URL = 'https://api.linear.app/graphql';

// Linear's default page size. Sending `first` equal to the chunk length keeps
// each request's complexity cost proportional to what we actually ask for.
const MAX_IDS_PER_REQUEST = 50;

export class LinearApiError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = 'LinearApiError';
  }
}

export class LinearClient {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  private async graphql<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
    try {
      const response = await requestUrl({
        url: LINEAR_API_URL,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: this.apiKey,
        },
        body: JSON.stringify({ query, variables }),
      });

      if (response.status !== 200) {
        if (response.status === 401) {
          throw new LinearApiError('Invalid API key', 'UNAUTHORIZED', 401);
        }
        if (response.status === 429) {
          throw new LinearApiError('Rate limit exceeded', 'RATE_LIMITED', 429);
        }
        throw new LinearApiError(
          `API request failed: ${response.status}`,
          'REQUEST_FAILED',
          response.status
        );
      }

      const data = response.json;

      if (data.errors && data.errors.length > 0) {
        const error = data.errors[0];
        if (error.extensions?.code === 'UNAUTHENTICATED') {
          throw new LinearApiError('Invalid API key', 'UNAUTHORIZED', 401);
        }
        throw new LinearApiError(
          error.message || 'GraphQL error',
          error.extensions?.code || 'GRAPHQL_ERROR'
        );
      }

      return data.data as T;
    } catch (e) {
      if (e instanceof LinearApiError) {
        throw e;
      }
      throw new LinearApiError(
        (e as Error).message || 'Network error',
        'NETWORK_ERROR'
      );
    }
  }

  async validateApiKey(): Promise<boolean> {
    try {
      const result = await this.graphql<{ viewer: { id: string } }>(VIEWER_QUERY);
      return !!result.viewer?.id;
    } catch {
      return false;
    }
  }

  async getIssue(identifier: string): Promise<LinearIssue> {
    const result = await this.graphql<{ issue: LinearIssue | null }>(
      ISSUE_BY_IDENTIFIER_QUERY,
      { identifier }
    );

    if (!result.issue) {
      throw new LinearApiError(`Issue ${identifier} not found`, 'NOT_FOUND', 404);
    }

    return result.issue;
  }

  // Fetches issues by UUID. Issues that no longer exist or aren't accessible
  // are simply absent from the result.
  async getIssuesByIds(ids: string[]): Promise<LinearIssue[]> {
    const issues: LinearIssue[] = [];

    for (let i = 0; i < ids.length; i += MAX_IDS_PER_REQUEST) {
      const chunk = ids.slice(i, i + MAX_IDS_PER_REQUEST);
      const result = await this.graphql<{ issues: { nodes: LinearIssue[] } }>(
        ISSUES_BY_IDS_QUERY,
        { ids: chunk, first: chunk.length }
      );
      issues.push(...result.issues.nodes);
    }

    return issues;
  }
}
