import { DataSource, InsertDocument } from "@shared/schema";
import { storage } from "../../storage";
import { createHash } from "crypto";
import { launch, Browser, Page } from "puppeteer";

export class DocsConnector {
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

  async extractFromWebsite(source: DataSource): Promise<number> {
    let documentsCount = 0;
    
    try {
      if (source.strategy === 'docs_single') {
        documentsCount = await this.extractSinglePage(source);
      } else if (source.strategy === 'docs_crawl') {
        documentsCount = await this.crawlWebsite(source);
      }

      return documentsCount;
    } catch (error) {
      console.error(`Failed to extract from website ${source.name}:`, error);
      throw error;
    } finally {
      await this.closeBrowser();
    }
  }

  private async extractSinglePage(source: DataSource): Promise<number> {
    try {
      const browser = await this.getBrowser();
      const page = await browser.newPage();
      
      await page.setUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 RAH-YAB/1.0');
      await page.goto(source.url, { waitUntil: 'networkidle0', timeout: 30000 });

      // Extract content
      const pageData = await page.evaluate(() => {
        // Extract title
        const title = document.querySelector('title')?.textContent || 
                     document.querySelector('h1')?.textContent || 
                     'Untitled Document';

        // Extract main content
        const contentSelectors = [
          'main', 
          'article', 
          '.content', 
          '.main-content',
          '.documentation',
          '.docs-content',
          'body'
        ];

        let content = '';
        for (const selector of contentSelectors) {
          const element = document.querySelector(selector);
          if (element) {
            content = element.textContent || element.innerText || '';
            break;
          }
        }

        // Extract code blocks
        const codeBlocks: string[] = [];
        document.querySelectorAll('pre code, .highlight, .code-block').forEach(block => {
          const code = block.textContent;
          if (code && code.trim()) {
            codeBlocks.push(code.trim());
          }
        });

        // Extract headers for structure
        const headers: string[] = [];
        document.querySelectorAll('h1, h2, h3, h4').forEach(header => {
          const text = header.textContent;
          if (text && text.trim()) {
            headers.push(text.trim());
          }
        });

        return {
          title: title.trim(),
          content: content.trim(),
          codeBlocks,
          headers,
          url: window.location.href
        };
      });

      await page.close();

      if (!pageData.content) {
        console.warn(`No content extracted from ${source.url}`);
        return 0;
      }

      // Build comprehensive content
      let fullContent = `# ${pageData.title}\n\n${pageData.content}`;
      
      if (pageData.codeBlocks.length > 0) {
        fullContent += `\n\n## Code Examples\n\n${pageData.codeBlocks.map(code => `\`\`\`\n${code}\n\`\`\``).join('\n\n')}`;
      }

      const contentHash = this.createContentHash(fullContent);
      const tags = ['documentation', 'website'];
      
      // Add technology-specific tags
      if (source.url.includes('v2ray')) tags.push('v2ray');
      if (source.url.includes('xray') || source.url.includes('xtls')) tags.push('xray', 'xtls');
      if (source.url.includes('vless')) tags.push('vless');
      if (source.url.includes('config')) tags.push('configuration');

      const document: InsertDocument = {
        sourceId: source.sourceId,
        documentId: `page-${createHash('md5').update(source.url).digest('hex')}`,
        type: 'article',
        title: pageData.title,
        content: fullContent,
        url: pageData.url,
        tags: tags,
        contentHash: contentHash,
        publishedAt: new Date(),
        metadata: {
          pageType: 'documentation',
          codeBlocksCount: pageData.codeBlocks.length,
          headersCount: pageData.headers.length,
          extractedAt: new Date().toISOString()
        }
      };

      await storage.createDocument(document);
      console.log(`Extracted documentation page: ${pageData.title}`);
      return 1;

    } catch (error) {
      console.error(`Failed to extract single page ${source.url}:`, error);
      return 0;
    }
  }

  private async crawlWebsite(source: DataSource): Promise<number> {
    const maxDepth = source.metadata?.maxDepth || 2;
    const domain = new URL(source.url).hostname;
    let documentsCount = 0;
    const visitedUrls = new Set<string>();
    const urlsToVisit: Array<{ url: string; depth: number }> = [{ url: source.url, depth: 0 }];

    try {
      const browser = await this.getBrowser();

      while (urlsToVisit.length > 0 && visitedUrls.size < 50) { // Limit to 50 pages
        const { url, depth } = urlsToVisit.shift()!;
        
        if (visitedUrls.has(url) || depth > maxDepth) continue;
        visitedUrls.add(url);

        try {
          const page = await browser.newPage();
          await page.setUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 RAH-YAB/1.0');
          await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });

          // Extract page data
          const pageData = await page.evaluate(() => {
            const title = document.querySelector('title')?.textContent || 
                         document.querySelector('h1')?.textContent || 
                         'Untitled';

            // Get main content
            let content = '';
            const contentSelectors = ['main', 'article', '.content', '.main-content', '.docs-content'];
            for (const selector of contentSelectors) {
              const element = document.querySelector(selector);
              if (element) {
                content = element.textContent || '';
                break;
              }
            }

            // Extract links for crawling
            const links: string[] = [];
            document.querySelectorAll('a[href]').forEach(link => {
              const href = (link as HTMLAnchorElement).href;
              if (href && href.startsWith('http')) {
                links.push(href);
              }
            });

            return {
              title: title.trim(),
              content: content.trim().substring(0, 5000), // Limit content length
              links
            };
          });

          await page.close();

          // Save document if content is substantial
          if (pageData.content && pageData.content.length > 200) {
            const contentHash = this.createContentHash(pageData.content);
            const tags = ['documentation', 'website', 'crawled'];
            
            if (url.includes('v2ray')) tags.push('v2ray');
            if (url.includes('xray') || url.includes('xtls')) tags.push('xray', 'xtls');

            const document: InsertDocument = {
              sourceId: source.sourceId,
              documentId: `crawl-${createHash('md5').update(url).digest('hex')}`,
              type: 'article',
              title: pageData.title,
              content: pageData.content,
              url: url,
              tags: tags,
              contentHash: contentHash,
              publishedAt: new Date(),
              metadata: {
                pageType: 'documentation',
                depth: depth,
                crawledAt: new Date().toISOString()
              }
            };

            await storage.createDocument(document);
            documentsCount++;
          }

          // Add links to visit queue (same domain only)
          if (depth < maxDepth) {
            pageData.links.forEach(link => {
              try {
                const linkUrl = new URL(link);
                if (linkUrl.hostname === domain && !visitedUrls.has(link)) {
                  urlsToVisit.push({ url: link, depth: depth + 1 });
                }
              } catch (error) {
                // Invalid URL, skip
              }
            });
          }

          // Rate limiting
          await new Promise(resolve => setTimeout(resolve, 1000));

        } catch (pageError) {
          console.error(`Failed to crawl page ${url}:`, pageError);
          continue;
        }
      }

      console.log(`Crawled ${documentsCount} pages from ${source.name}`);
      return documentsCount;

    } catch (error) {
      console.error(`Failed to crawl website ${source.name}:`, error);
      return 0;
    }
  }
}