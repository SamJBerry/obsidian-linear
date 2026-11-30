// Fields every issue query returns. Keep in sync with `LinearIssue` in types.ts.
const ISSUE_FIELDS = `
    id
    identifier
    title
    url
    updatedAt
    state {
      id
      name
      type
      color
    }
    priority
    assignee {
      id
      name
    }
`;

export const ISSUE_BY_IDENTIFIER_QUERY = `
query IssueByIdentifier($identifier: String!) {
  issue(id: $identifier) {
${ISSUE_FIELDS}
  }
}
`;

// `includeArchived` keeps completed issues in the result after Linear
// auto-archives them, so their badges keep updating.
export const ISSUES_BY_IDS_QUERY = `
query IssuesByIds($ids: [ID!]!, $first: Int!) {
  issues(filter: { id: { in: $ids } }, first: $first, includeArchived: true) {
    nodes {
${ISSUE_FIELDS}
    }
  }
}
`;

export const VIEWER_QUERY = `
query Viewer {
  viewer {
    id
    name
    email
  }
}
`;
