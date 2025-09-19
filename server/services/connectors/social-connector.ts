import { DataSource, InsertDocument } from "@shared/schema";
import { storage } from "../../storage";
import { createHash } from "crypto";
import { launch, Browser, Page } from "puppeteer";

export class SocialConnector {
  private browser: Browser | null = null;

  private createContentHash(content: string): string {
    return createHash('sha256').update(content).digest('hex');
  }

  private async getBrowser(): Promise<Browser> {
    if (!this.browser) {
      this.browser = await launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
      });
    }
    return this.browser;
  }

  private async closeBrowser(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  async extractFromSocialMedia(source: DataSource): Promise<number> {
    try {
      switch (source.strategy) {
        case 'social_twitter':
          return await this.extractFromTwitter(source);
        case 'social_medium':
          return await this.extractFromMedium(source);
        case 'social_telegraph':
          return await this.extractFromTelegraph(source);
        default:
          console.warn(`Unknown social strategy: ${source.strategy}`);
          return 0;
      }
    } catch (error) {
      console.error(`Failed to extract from social media ${source.name}:`, error);
      throw error;
    } finally {
      await this.closeBrowser();
    }
  }

  private async extractFromTwitter(source: DataSource): Promise<number> {
    // Note: Twitter/X requires authentication for API access
    // This implementation attempts to scrape public tweets via web interface
    // In production, consider using official Twitter API v2 with bearer token
    
    try {
      const browser = await this.getBrowser();
      const page = await browser.newPage();
      
      // Set realistic browser headers
      await page.setUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
      await page.setViewport({ width: 1366, height: 768 });

      // Navigate to the profile page
      await page.goto(source.url, { waitUntil: 'networkidle0', timeout: 30000 });

      // Wait for content to load
      await page.waitForTimeout(3000);

      // Try to extract tweets (X.com structure)
      const tweets = await page.evaluate(() => {
        const tweetElements = document.querySelectorAll('[data-testid="tweet"]');
        const extractedTweets: Array<{
          text: string;
          timestamp: string;
          author: string;
          url: string;
        }> = [];

        tweetElements.forEach((tweet, index) => {
          if (index >= 10) return; // Limit to 10 tweets

          const textElement = tweet.querySelector('[data-testid="tweetText"]');
          const timeElement = tweet.querySelector('time');
          const authorElement = tweet.querySelector('[data-testid="User-Name"]');

          if (textElement && timeElement) {
            extractedTweets.push({
              text: textElement.textContent || '',
              timestamp: timeElement.getAttribute('datetime') || new Date().toISOString(),
              author: authorElement?.textContent?.split('@')[0] || 'Unknown',
              url: `${window.location.origin}${window.location.pathname}/status/${Date.now()}`
            });
          }
        });

        return extractedTweets;
      });

      await page.close();

      let documentsCount = 0;
      for (const tweet of tweets) {
        if (tweet.text.length < 10) continue; // Skip very short tweets

        const contentHash = this.createContentHash(tweet.text);
        const tags = ['twitter', 'social', 'post'];
        
        // Add relevant tags based on content
        if (tweet.text.toLowerCase().includes('v2ray')) tags.push('v2ray');
        if (tweet.text.toLowerCase().includes('xray')) tags.push('xray');
        if (tweet.text.toLowerCase().includes('proxy')) tags.push('proxy');
        if (tweet.text.toLowerCase().includes('vpn')) tags.push('vpn');

        const document: InsertDocument = {
          sourceId: source.sourceId,
          documentId: `tweet-${createHash('md5').update(tweet.text + tweet.timestamp).digest('hex')}`,
          type: 'post',
          title: `Tweet: ${tweet.text.substring(0, 50)}...`,
          content: tweet.text,
          url: tweet.url,
          author: tweet.author,
          tags: tags,
          contentHash: contentHash,
          publishedAt: new Date(tweet.timestamp),
          metadata: {
            platform: 'twitter',
            extractedAt: new Date().toISOString()
          }
        };

        await storage.createDocument(document);
        documentsCount++;
      }

      console.log(`Extracted ${documentsCount} tweets from ${source.name}`);
      return documentsCount;

    } catch (error) {
      console.error(`Failed to extract from Twitter ${source.url}:`, error);
      
      // Fallback: Create a placeholder document indicating the source exists but extraction failed
      const document: InsertDocument = {
        sourceId: source.sourceId,
        documentId: `twitter-placeholder-${Date.now()}`,
        type: 'post',
        title: `Twitter Source: ${source.name}`,
        content: `Twitter/X source identified but content extraction requires API access. Source URL: ${source.url}`,
        url: source.url,
        tags: ['twitter', 'social', 'placeholder'],
        contentHash: this.createContentHash(source.url),
        publishedAt: new Date(),
        metadata: {
          platform: 'twitter',
          extractionStatus: 'requires_api_access',
          extractedAt: new Date().toISOString()
        }
      };

      await storage.createDocument(document);
      return 1;
    }
  }

  private async extractFromMedium(source: DataSource): Promise<number> {
    try {
      const browser = await this.getBrowser();
      const page = await browser.newPage();
      
      await page.setUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36');
      await page.goto(source.url, { waitUntil: 'networkidle0', timeout: 30000 });

      // Wait for Medium content to load
      await page.waitForTimeout(2000);

      const articles = await page.evaluate(() => {
        const articleElements = document.querySelectorAll('article, .postArticle, [data-testid="story"]');
        const extractedArticles: Array<{
          title: string;
          content: string;
          url: string;
          publishedAt: string;
        }> = [];

        articleElements.forEach((article, index) => {
          if (index >= 5) return; // Limit to 5 articles

          const titleElement = article.querySelector('h1, h2, .graf--title, [data-testid="storyTitle"]');
          const contentElement = article.querySelector('.graf--p, .postArticle-content, .story-content');
          const linkElement = article.querySelector('a[href*="/"]');
          const dateElement = article.querySelector('time, .publishedAt');

          if (titleElement && contentElement) {
            extractedArticles.push({
              title: titleElement.textContent?.trim() || 'Untitled',
              content: contentElement.textContent?.trim() || '',
              url: linkElement ? (linkElement as HTMLAnchorElement).href : window.location.href,
              publishedAt: dateElement?.getAttribute('datetime') || new Date().toISOString()
            });
          }
        });

        return extractedArticles;
      });

      await page.close();

      let documentsCount = 0;
      for (const article of articles) {
        if (article.content.length < 100) continue; // Skip very short articles

        const fullContent = `# ${article.title}\n\n${article.content}`;
        const contentHash = this.createContentHash(fullContent);
        const tags = ['medium', 'social', 'article'];
        
        // Add relevant tags
        if (article.title.toLowerCase().includes('v2ray') || article.content.toLowerCase().includes('v2ray')) {
          tags.push('v2ray');
        }
        if (article.title.toLowerCase().includes('proxy') || article.content.toLowerCase().includes('proxy')) {
          tags.push('proxy');
        }

        const document: InsertDocument = {
          sourceId: source.sourceId,
          documentId: `medium-${createHash('md5').update(article.url).digest('hex')}`,
          type: 'article',
          title: article.title,
          content: fullContent,
          url: article.url,
          author: 'ircfspace',
          tags: tags,
          contentHash: contentHash,
          publishedAt: new Date(article.publishedAt),
          metadata: {
            platform: 'medium',
            extractedAt: new Date().toISOString()
          }
        };

        await storage.createDocument(document);
        documentsCount++;
      }

      console.log(`Extracted ${documentsCount} articles from Medium`);
      return documentsCount;

    } catch (error) {
      console.error(`Failed to extract from Medium ${source.url}:`, error);
      return 0;
    }
  }

  private async extractFromTelegraph(source: DataSource): Promise<number> {
    try {
      const browser = await this.getBrowser();
      const page = await browser.newPage();
      
      await page.setUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36');
      await page.goto(source.url, { waitUntil: 'networkidle0', timeout: 30000 });

      const article = await page.evaluate(() => {
        const titleElement = document.querySelector('h1, .tl_article_header');
        const contentElement = document.querySelector('.tl_article_content, article');
        const authorElement = document.querySelector('.tl_article_author, .author');

        return {
          title: titleElement?.textContent?.trim() || 'Telegraph Article',
          content: contentElement?.textContent?.trim() || '',
          author: authorElement?.textContent?.trim() || 'Anonymous',
          url: window.location.href
        };
      });

      await page.close();

      if (!article.content || article.content.length < 100) {
        console.warn(`No substantial content found in Telegraph article: ${source.url}`);
        return 0;
      }

      const fullContent = `# ${article.title}\n\n${article.content}`;
      const contentHash = this.createContentHash(fullContent);
      const tags = ['telegraph', 'social', 'article', 'persian'];

      // Add relevant tags based on content
      if (article.content.includes('تانل') || article.content.includes('سرور')) tags.push('tunnel', 'server');
      if (article.content.includes('پروکسی')) tags.push('proxy');
      if (article.content.includes('V2Ray') || article.content.includes('وی‌تو‌ری')) tags.push('v2ray');

      const document: InsertDocument = {
        sourceId: source.sourceId,
        documentId: `telegraph-${createHash('md5').update(source.url).digest('hex')}`,
        type: 'article',
        title: article.title,
        content: fullContent,
        url: article.url,
        author: article.author,
        tags: tags,
        contentHash: contentHash,
        publishedAt: new Date(),
        metadata: {
          platform: 'telegraph',
          language: 'fa',
          extractedAt: new Date().toISOString()
        }
      };

      await storage.createDocument(document);
      console.log(`Extracted Telegraph article: ${article.title}`);
      return 1;

    } catch (error) {
      console.error(`Failed to extract from Telegraph ${source.url}:`, error);
      return 0;
    }
  }
}