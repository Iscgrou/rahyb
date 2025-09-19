import { DataSource, InsertDocument } from "@shared/schema";
import { storage } from "../../storage";
import { createHash } from "crypto";

interface GitHubRelease {
  id: number;
  tag_name: string;
  name: string;
  body: string;
  published_at: string;
  html_url: string;
  author: {
    login: string;
  };
}

interface GitHubIssue {
  id: number;
  number: number;
  title: string;
  body: string;
  state: string;
  html_url: string;
  created_at: string;
  updated_at: string;
  user: {
    login: string;
  };
  labels: Array<{ name: string }>;
  comments: number;
}

interface GitHubDiscussion {
  id: string;
  title: string;
  body: string;
  url: string;
  createdAt: string;
  updatedAt: string;
  author: {
    login: string;
  };
  category: {
    name: string;
  };
  answerChosenAt?: string;
}

export class GitHubConnector {
  private readonly apiBaseUrl = "https://api.github.com";
  private readonly token: string;

  constructor() {
    this.token = process.env.GITHUB_TOKEN || '';
    if (!this.token) {
      console.warn("GitHub token not found. API requests will be rate-limited.");
    }
  }

  private getHeaders() {
    const headers: Record<string, string> = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'RAH-YAB/1.0'
    };
    
    if (this.token) {
      headers['Authorization'] = `token ${this.token}`;
    }
    
    return headers;
  }

  private createContentHash(content: string): string {
    return createHash('sha256').update(content).digest('hex');
  }

  private async makeRequest(url: string): Promise<any> {
    try {
      const response = await fetch(url, { headers: this.getHeaders() });
      
      if (!response.ok) {
        if (response.status === 403) {
          console.warn(`Rate limited for URL: ${url}`);
          throw new Error(`GitHub API rate limit exceeded`);
        }
        if (response.status === 404) {
          console.warn(`Resource not found: ${url}`);
          return null;
        }
        throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error(`GitHub API request failed for ${url}:`, error);
      throw error;
    }
  }

  private async makeGraphQLRequest(query: string, variables?: any): Promise<any> {
    try {
      const response = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: {
          ...this.getHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ query, variables })
      });

      const result = await response.json();
      
      if (result.errors) {
        console.error('GraphQL errors:', result.errors);
        throw new Error(`GraphQL error: ${result.errors[0].message}`);
      }
      
      return result.data;
    } catch (error) {
      console.error('GraphQL request failed:', error);
      throw error;
    }
  }

  async extractFromRepository(source: DataSource): Promise<number> {
    if (!source.repoOwner || !source.repoName) {
      throw new Error(`Invalid repository configuration for ${source.name}`);
    }

    let documentsCount = 0;
    const metadata = source.metadata as any || {};
    const strategy = metadata.extractReleases ? 'github_full' : 'github_basic';
    
    try {
      // Extract releases
      if (strategy === 'github_full' || metadata.extractReleases) {
        const releasesCount = await this.extractReleases(source);
        documentsCount += releasesCount;
      }

      // Extract issues
      if (strategy === 'github_full' && metadata.extractIssues) {
        const issuesCount = await this.extractIssues(source);
        documentsCount += issuesCount;
      }

      // Extract discussions
      if (strategy === 'github_full' && metadata.extractDiscussions) {
        const discussionsCount = await this.extractDiscussions(source);
        documentsCount += discussionsCount;
      }

      return documentsCount;
    } catch (error) {
      console.error(`Failed to extract from repository ${source.name}:`, error);
      throw error;
    }
  }

  private async extractReleases(source: DataSource): Promise<number> {
    const metadata = source.metadata as any || {};
    const maxReleases = metadata.extractReleases || 3;
    const url = `${this.apiBaseUrl}/repos/${source.repoOwner}/${source.repoName}/releases?per_page=${maxReleases}`;
    
    try {
      const releases: GitHubRelease[] = await this.makeRequest(url);
      if (!releases || !Array.isArray(releases)) return 0;

      let count = 0;
      for (const release of releases.slice(0, maxReleases)) {
        const content = `# ${release.name || release.tag_name}\n\n${release.body || 'No release notes available.'}`;
        const contentHash = this.createContentHash(content);
        
        const document: InsertDocument = {
          sourceId: source.sourceId,
          documentId: `release-${release.id}`,
          type: 'release',
          title: release.name || release.tag_name,
          content: content,
          url: release.html_url,
          author: release.author.login,
          tags: ['release', 'github', source.repoName!],
          contentHash: contentHash,
          publishedAt: new Date(release.published_at),
          metadata: {
            releaseId: release.id,
            tagName: release.tag_name,
            repository: `${source.repoOwner}/${source.repoName}`
          }
        };

        await storage.createDocument(document);
        count++;
      }

      console.log(`Extracted ${count} releases from ${source.name}`);
      return count;
    } catch (error) {
      console.error(`Failed to extract releases from ${source.name}:`, error);
      return 0;
    }
  }

  private async extractIssues(source: DataSource): Promise<number> {
    const url = `${this.apiBaseUrl}/repos/${source.repoOwner}/${source.repoName}/issues?state=all&sort=updated&per_page=50`;
    
    try {
      const issues: GitHubIssue[] = await this.makeRequest(url);
      if (!issues || !Array.isArray(issues)) return 0;

      let count = 0;
      for (const issue of issues) {
        // Skip pull requests (they appear in issues API)
        if (issue.html_url.includes('/pull/')) continue;

        const content = `# ${issue.title}\n\n${issue.body || 'No description available.'}`;
        const contentHash = this.createContentHash(content);
        const tags = ['issue', 'github', source.repoName!, issue.state];
        
        // Add label tags
        if (issue.labels && issue.labels.length > 0) {
          tags.push(...issue.labels.map(label => `label:${label.name}`));
        }

        const document: InsertDocument = {
          sourceId: source.sourceId,
          documentId: `issue-${issue.id}`,
          type: 'issue',
          title: issue.title,
          content: content,
          url: issue.html_url,
          author: issue.user.login,
          tags: tags,
          contentHash: contentHash,
          publishedAt: new Date(issue.created_at),
          metadata: {
            issueId: issue.id,
            issueNumber: issue.number,
            state: issue.state,
            commentsCount: issue.comments,
            labels: issue.labels?.map(l => l.name) || [],
            repository: `${source.repoOwner}/${source.repoName}`
          }
        };

        await storage.createDocument(document);
        count++;
      }

      console.log(`Extracted ${count} issues from ${source.name}`);
      return count;
    } catch (error) {
      console.error(`Failed to extract issues from ${source.name}:`, error);
      return 0;
    }
  }

  private async extractDiscussions(source: DataSource): Promise<number> {
    const query = `
      query($owner: String!, $name: String!, $first: Int!) {
        repository(owner: $owner, name: $name) {
          discussions(first: $first, orderBy: {field: UPDATED_AT, direction: DESC}) {
            nodes {
              id
              title
              body
              url
              createdAt
              updatedAt
              author {
                login
              }
              category {
                name
              }
              answerChosenAt
              comments(first: 5) {
                nodes {
                  body
                  author {
                    login
                  }
                  createdAt
                }
              }
            }
          }
        }
      }
    `;

    try {
      const variables = {
        owner: source.repoOwner,
        name: source.repoName,
        first: 25
      };

      const data = await this.makeGraphQLRequest(query, variables);
      if (!data?.repository?.discussions?.nodes) return 0;

      const discussions: GitHubDiscussion[] = data.repository.discussions.nodes;
      let count = 0;

      for (const discussion of discussions) {
        // Focus on answered discussions
        if (!discussion.answerChosenAt) continue;

        const content = `# ${discussion.title}\n\n${discussion.body || 'No description available.'}`;
        const contentHash = this.createContentHash(content);
        const tags = ['discussion', 'github', source.repoName!, discussion.category.name, 'answered'];

        const document: InsertDocument = {
          sourceId: source.sourceId,
          documentId: `discussion-${discussion.id}`,
          type: 'discussion',
          title: discussion.title,
          content: content,
          url: discussion.url,
          author: discussion.author.login,
          tags: tags,
          contentHash: contentHash,
          publishedAt: new Date(discussion.createdAt),
          metadata: {
            discussionId: discussion.id,
            category: discussion.category.name,
            answerChosenAt: discussion.answerChosenAt,
            repository: `${source.repoOwner}/${source.repoName}`
          }
        };

        await storage.createDocument(document);
        count++;
      }

      console.log(`Extracted ${count} discussions from ${source.name}`);
      return count;
    } catch (error) {
      console.error(`Failed to extract discussions from ${source.name}:`, error);
      return 0;
    }
  }
}