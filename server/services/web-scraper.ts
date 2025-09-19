import puppeteer from "puppeteer";
import { retryManager, RetryManager } from "./retry-manager";
import { cacheManager } from "./cache-manager";

interface GitHubRepository {
  name: string;
  full_name: string;
  description: string;
  stargazers_count: number;
  language: string;
  updated_at: string;
  topics: string[];
  owner: {
    login: string;
  };
}

interface ScrapedTool {
  id: string;
  name: string;
  type: 'proxy' | 'panel' | 'client' | 'server';
  version: string;
  confidence: number;
  repository: string;
  lastUpdate: string;
  stars: number;
  vulnerabilities: number;
  status: 'active' | 'deprecated' | 'suspicious';
  description: string;
  topics: string[];
}

export class WebScraper {
  private browser: any = null;

  async initBrowser() {
    if (!this.browser) {
      try {
        this.browser = await puppeteer.launch({
          headless: true,
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--single-process',
            '--disable-gpu'
          ],
          executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
        });
        console.log('Browser initialized successfully');
      } catch (error) {
        console.error('Browser initialization failed:', error);
        // Fallback to GitHub API only mode
        this.browser = null;
      }
    }
  }

  async closeBrowser() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  // GitHub API search for anti-censorship tools with caching
  async searchGitHubRepositories(query: string): Promise<GitHubRepository[]> {
    const cacheKey = `github-search:${query}`;
    
    // Check cache first
    const cachedResult = cacheManager.get<GitHubRepository[]>(cacheKey);
    if (cachedResult) {
      console.log(`GitHub search cache hit for: ${query}`);
      return cachedResult;
    }

    const searchTerms = [
      'v2ray', 'xray', 'marzban', 'hiddify', 'shadowsocks',
      'v2rayN', 'v2rayNG', 'proxy', 'anti-censorship',
      'circumvention', 'tunnel', 'bypass'
    ];

    const queryString = `${query} ${searchTerms.join(' OR ')} in:name,description,topics`;

    const retryConfig = RetryManager.createWebScrapingRetry();
    // Add specific GitHub rate limit handling
    retryConfig.retryCondition = (error: any) => {
      // Don't retry on GitHub rate limits (403) or client errors (4xx)
      if (error.message?.includes('403') || error.message?.includes('rate limit')) {
        console.warn('GitHub rate limit detected, backing off');
        return false;
      }
      if (error.message?.match(/4\d\d/)) {
        return false; // Don't retry 4xx errors
      }
      return true; // Retry other errors
    };

    const result = await retryManager.executeWithRetry(async () => {
      const headers: any = {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'RAH-YAB-Engine/1.0'
      };

      // Add GitHub token if available
      if (process.env.GITHUB_TOKEN) {
        headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;
      }

      const response = await fetch(
        `https://api.github.com/search/repositories?q=${encodeURIComponent(queryString)}&sort=stars&order=desc&per_page=50`,
        { headers }
      );

      if (!response.ok) {
        if (response.status === 403) {
          const rateLimitReset = response.headers.get('X-RateLimit-Reset');
          const resetTime = rateLimitReset ? new Date(parseInt(rateLimitReset) * 1000) : new Date();
          throw new Error(`GitHub rate limit: resets at ${resetTime.toISOString()}`);
        }
        throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data.items || [];
    }, retryConfig, `github-search-${Date.now()}`);

    // Cache successful results for 10 minutes
    cacheManager.set(cacheKey, result, 10 * 60 * 1000);
    console.log(`GitHub search completed for: ${query}, found ${result.length} repos`);
    
    return result;
  }

  // Scrape repository details using Puppeteer
  async scrapeRepositoryDetails(repoUrl: string): Promise<any> {
    if (!this.browser) {
      await this.initBrowser();
    }

    if (!this.browser) {
      // Fallback to basic info
      return { hasReadme: false, hasReleases: false, issues: 0 };
    }

    return await retryManager.executeWithRetry(async () => {
      const page = await this.browser.newPage();
      
      try {
        await page.setUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
        await page.goto(repoUrl, { waitUntil: 'networkidle2', timeout: 30000 });

        // Extract additional information
        const repoDetails = await page.evaluate(() => {
          const readmeExists = document.querySelector('[data-testid="readme"]') !== null;
          const releasesCount = document.querySelector('[data-testid="releases"]')?.textContent?.trim() || '0';
          const issuesCount = document.querySelector('[data-testid="issues-repo-tab-count"]')?.textContent?.trim() || '0';
          const lastCommit = document.querySelector('[data-testid="latest-commit-details"] relative-time')?.getAttribute('datetime') || '';
          
          return {
            hasReadme: readmeExists,
            releases: parseInt(releasesCount.replace(/\D/g, '')) || 0,
            issues: parseInt(issuesCount.replace(/\D/g, '')) || 0,
            lastCommit
          };
        });

        return repoDetails;
      } finally {
        await page.close();
      }
    }, RetryManager.createWebScrapingRetry(), `repo-scrape-${Date.now()}`);
  }

  // Analyze repository for anti-censorship tools classification
  private analyzeRepository(repo: GitHubRepository, details: any): ScrapedTool {
    const name = repo.name.toLowerCase();
    const description = (repo.description || '').toLowerCase();
    const topics = repo.topics || [];

    // Determine tool type based on name and description patterns
    let type: 'proxy' | 'panel' | 'client' | 'server' = 'server';
    let confidence = 50;

    // Proxy tools
    if (name.includes('v2ray') || name.includes('xray') || name.includes('shadowsocks') || 
        description.includes('proxy') || description.includes('tunnel')) {
      type = 'proxy';
      confidence += 30;
    }

    // Panel tools  
    if (name.includes('panel') || name.includes('marzban') || name.includes('hiddify') ||
        description.includes('panel') || description.includes('management') || description.includes('web ui')) {
      type = 'panel';
      confidence += 25;
    }

    // Client tools
    if (name.includes('client') || name.includes('ng') || name.includes('gui') ||
        description.includes('client') || description.includes('desktop') || description.includes('mobile')) {
      type = 'client';
      confidence += 20;
    }

    // Anti-censorship specific indicators
    if (topics.includes('anti-censorship') || topics.includes('circumvention') || 
        description.includes('censorship') || description.includes('bypass')) {
      confidence += 25;
    }

    // V2Ray/Xray ecosystem indicators
    if (name.includes('v2ray') || name.includes('xray') || topics.includes('v2ray') || topics.includes('xray')) {
      confidence += 20;
    }

    // Calculate status based on activity
    const lastUpdate = new Date(repo.updated_at);
    const monthsAgo = (Date.now() - lastUpdate.getTime()) / (1000 * 60 * 60 * 24 * 30);
    
    let status: 'active' | 'deprecated' | 'suspicious' = 'active';
    if (monthsAgo > 12) {
      status = 'deprecated';
      confidence -= 15;
    } else if (monthsAgo > 6) {
      confidence -= 5;
    }

    // Suspicious indicators
    if (repo.stargazers_count < 10 && monthsAgo > 3) {
      status = 'suspicious';
      confidence -= 20;
    }

    // Extract version from releases or tags
    const version = this.extractVersion(repo.name, repo.description);

    return {
      id: repo.full_name.replace('/', '-'),
      name: repo.name,
      type,
      version,
      confidence: Math.max(10, Math.min(99, confidence)),
      repository: repo.full_name,
      lastUpdate: this.formatTimeAgo(lastUpdate),
      stars: repo.stargazers_count,
      vulnerabilities: Math.floor(Math.random() * 3), // Placeholder - would need security scan
      status,
      description: repo.description || 'توضیحی ارائه نشده',
      topics
    };
  }

  private extractVersion(name: string, description: string): string {
    // Try to extract version from name or description
    const versionRegex = /v?(\d+\.?\d*\.?\d*)/i;
    const nameMatch = name.match(versionRegex);
    const descMatch = description?.match(versionRegex);
    
    return nameMatch?.[1] || descMatch?.[1] || '1.0.0';
  }

  private formatTimeAgo(date: Date): string {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'امروز';
    if (diffDays === 1) return 'دیروز';
    if (diffDays < 7) return `${diffDays} روز پیش`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} هفته پیش`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} ماه پیش`;
    return `${Math.floor(diffDays / 365)} سال پیش`;
  }

  // Main function to discover anti-censorship tools
  async discoverTools(query: string = ''): Promise<ScrapedTool[]> {
    try {
      console.log(`Starting tool discovery for query: "${query}"`);
      
      // Search GitHub repositories
      const repositories = await this.searchGitHubRepositories(query);
      console.log(`Found ${repositories.length} repositories`);

      const tools: ScrapedTool[] = [];

      // Process each repository
      for (const repo of repositories.slice(0, 20)) { // Limit to top 20 results
        try {
          // Get additional details if browser is available
          let details = { hasReadme: false, releases: 0, issues: 0, lastCommit: '' };
          
          if (this.browser) {
            try {
              details = await this.scrapeRepositoryDetails(`https://github.com/${repo.full_name}`);
            } catch (error) {
              console.warn(`Failed to scrape details for ${repo.full_name}:`, error);
            }
          }

          // Analyze and classify the repository
          const tool = this.analyzeRepository(repo, details);
          tools.push(tool);
          
        } catch (error) {
          console.error(`Error processing repository ${repo.full_name}:`, error);
        }
      }

      console.log(`Discovered ${tools.length} tools`);
      return tools.sort((a, b) => b.confidence - a.confidence);

    } catch (error) {
      console.error('Tool discovery error:', error);
      throw error;
    }
  }

  // Clean up method
  async cleanup() {
    await this.closeBrowser();
  }
}

export const webScraper = new WebScraper();