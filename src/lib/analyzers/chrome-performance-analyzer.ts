// lib/analyzers/chrome-performance-analyzer.ts (continued)
import * as chromeLauncher from 'chrome-launcher';
import lighthouse from 'lighthouse';
import CDP from 'chrome-remote-interface';
import { SourceMapConsumer } from 'source-map';
import { readFile } from 'fs/promises';
import { join } from 'path';

export interface PerformanceFinding {
  type: 'performance';
  pattern: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: 'performance';
  filePath: string;
  lineNumber: number;
  columnNumber?: number;
  description: string;
  suggestion: string;
  codeSnippet: string;
  metrics?: any;
  sourceLocation?: {
    originalFile: string;
    originalLine: number;
    originalColumn: number;
    componentName?: string;
  };
}

interface SourceMapCache {
  [url: string]: SourceMapConsumer;
}

export async function analyzeWithChromeAndLighthouse(
  url: string,
  codebasePath?: string
): Promise<PerformanceFinding[]> {
  const findings: PerformanceFinding[] = [];

  if (!url || !url.startsWith('http')) {
    console.warn('Invalid URL for Chrome analysis, skipping');
    return findings;
  }

  let chrome: any = null;
  let client: any = null;
  const sourceMapCache: SourceMapCache = {};

  try {
    console.log(`🌐 Starting Chrome + Lighthouse analysis for: ${url}`);

    // Launch Chrome
    chrome = await chromeLauncher.launch({
      chromeFlags: [
        '--headless',
        '--disable-gpu',
        '--no-sandbox',
        '--disable-dev-shm-usage',
      ],
    });

    console.log(`✅ Chrome launched on port ${chrome.port}`);

    // Run Lighthouse
    const lighthouseResults = await runLighthouse(url, chrome.port);
    console.log('✅ Lighthouse analysis complete');

    // Connect to Chrome DevTools Protocol
    client = await CDP({ port: chrome.port });
    const { Network, Page, Runtime, Debugger } = client;

    // Enable domains
    await Promise.all([
      Network.enable(),
      Page.enable(),
      Runtime.enable(),
      Debugger.enable(),
    ]);

    console.log('✅ Chrome DevTools Protocol connected');

    // Load source maps
    Network.responseReceived(async (params: any) => {
      const { response } = params;
      if (response.url.endsWith('.map')) {
        await loadSourceMap(response.url, sourceMapCache);
      }
    });

    // Navigate to page
    await Page.navigate({ url });
    await Page.loadEventFired();
    console.log('✅ Page loaded');

    // Wait for network idle
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Analyze Lighthouse results
    const lighthouseFindings = analyzeLighthouseResults(
      lighthouseResults,
      sourceMapCache
    );
    findings.push(...lighthouseFindings);

    // Get console errors with source maps
    const consoleFindings = await analyzeConsoleErrors(
      client,
      sourceMapCache
    );
    findings.push(...consoleFindings);

    // Analyze network performance
    const networkFindings = await analyzeNetworkPerformance(
      client,
      sourceMapCache
    );
    findings.push(...networkFindings);

    console.log(`✅ Chrome analysis complete: ${findings.length} findings`);
  } catch (error) {
    console.error('Chrome analysis error:', error);
  } finally {
    // Cleanup
    if (client) {
      try {
        await client.close();
      } catch (err) {
        console.warn('Error closing CDP client:', err);
      }
    }

    if (chrome) {
      try {
        await chrome.kill();
      } catch (err) {
        console.warn('Error killing Chrome:', err);
      }
    }

    // Destroy source map consumers
    for (const consumer of Object.values(sourceMapCache)) {
      consumer.destroy();
    }
  }

  return findings;
}

async function runLighthouse(url: string, port: number) {
  const options = {
    logLevel: 'error' as const,
    output: 'json' as const,
    onlyCategories: ['performance'],
    port,
  };

  const runnerResult = await lighthouse(url, options);
  if (!runnerResult) {
    throw new Error('Lighthouse returned no results');
  }

  return runnerResult.lhr;
}

function analyzeLighthouseResults(
  lhr: any,
  sourceMapCache: SourceMapCache
): PerformanceFinding[] {
  const findings: PerformanceFinding[] = [];
  const audits = lhr.audits;

  // LCP Analysis
  if (audits['largest-contentful-paint']) {
    const lcp = audits['largest-contentful-paint'].numericValue || 0;
    if (lcp > 2500) {
      findings.push({
        type: 'performance',
        pattern: 'Slow Largest Contentful Paint (LCP)',
        severity: lcp > 4000 ? 'critical' : 'high',
        category: 'performance',
        filePath: 'Core Web Vitals',
        lineNumber: 0,
        description: `LCP is ${Math.round(lcp)}ms (target: < 2500ms). Largest content element renders slowly.`,
        suggestion: 'Optimize images with next/image, reduce server response time, preload critical resources',
        codeSnippet: `LCP: ${Math.round(lcp)}ms\nScore: ${Math.round((audits['largest-contentful-paint'].score || 0) * 100)}/100`,
        metrics: { lcp },
      });
    }
  }

  // TBT Analysis
  if (audits['total-blocking-time']) {
    const tbt = audits['total-blocking-time'].numericValue || 0;
    if (tbt > 300) {
      findings.push({
        type: 'performance',
        pattern: 'High Total Blocking Time (TBT)',
        severity: tbt > 600 ? 'critical' : 'high',
        category: 'performance',
        filePath: 'JavaScript Performance',
        lineNumber: 0,
        description: `TBT is ${Math.round(tbt)}ms (target: < 300ms). Main thread is blocked, page is unresponsive.`,
        suggestion: 'Use code splitting, defer non-critical JS, optimize React re-renders',
        codeSnippet: `TBT: ${Math.round(tbt)}ms`,
        metrics: { tbt },
      });
    }
  }

  // CLS Analysis
  if (audits['cumulative-layout-shift']) {
    const cls = audits['cumulative-layout-shift'].numericValue || 0;
    if (cls > 0.1) {
      findings.push({
        type: 'performance',
        pattern: 'Layout Shift Issues (CLS)',
        severity: cls > 0.25 ? 'high' : 'medium',
        category: 'performance',
        filePath: 'Layout Stability',
        lineNumber: 0,
        description: `CLS is ${cls.toFixed(3)} (target: < 0.1). Content shifts unexpectedly during load.`,
        suggestion: 'Add width/height to images, reserve space for ads/embeds, avoid inserting content above existing content',
        codeSnippet: `CLS: ${cls.toFixed(3)}`,
        metrics: { cls },
      });
    }
  }

  // Unused JavaScript
  if (audits['unused-javascript']) {
    const details = audits['unused-javascript'].details;
    if (details && details.items && details.items.length > 0) {
      const totalWasted = details.items.reduce(
        (sum: number, item: any) => sum + (item.wastedBytes || 0),
        0
      );

      if (totalWasted > 100000) {
        const items = details.items.slice(0, 3);
        const codeSnippet = items
          .map((item: any) => {
            const url = item.url.split('/').pop();
            const wasted = Math.round(item.wastedBytes / 1024);
            return `${url}: ${wasted}KB unused`;
          })
          .join('\n');

        findings.push({
          type: 'performance',
          pattern: 'Unused JavaScript',
          severity: totalWasted > 500000 ? 'high' : 'medium',
          category: 'performance',
          filePath: 'Bundle Size',
          lineNumber: 0,
          description: `${Math.round(totalWasted / 1024)}KB of unused JavaScript detected.`,
          suggestion: 'Remove unused code, implement tree shaking, use dynamic imports for code splitting',
          codeSnippet,
          metrics: { wastedBytes: totalWasted },
        });
      }
    }
  }

  // Render-blocking resources
  if (audits['render-blocking-resources']) {
    const details = audits['render-blocking-resources'].details;
    if (details && details.items && details.items.length > 0) {
      const items = details.items.slice(0, 5);
      const codeSnippet = items
        .map((item: any) => {
          const url = item.url.split('/').pop();
          const time = Math.round(item.wastedMs || 0);
          return `${url}: ${time}ms blocking`;
        })
        .join('\n');

      findings.push({
        type: 'performance',
        pattern: 'Render-Blocking Resources',
        severity: items.length > 5 ? 'high' : 'medium',
        category: 'performance',
        filePath: 'Critical Rendering Path',
        lineNumber: 0,
        description: `${items.length} resources are blocking the initial render.`,
        suggestion: 'Defer non-critical CSS/JS, inline critical CSS, use async/defer for scripts',
        codeSnippet,
      });
    }
  }

  // Large network payloads
  if (audits['total-byte-weight']) {
    const totalBytes = audits['total-byte-weight'].numericValue || 0;
    if (totalBytes > 1700000) {
      findings.push({
        type: 'performance',
        pattern: 'Large Network Payloads',
        severity: totalBytes > 5000000 ? 'high' : 'medium',
        category: 'performance',
        filePath: 'Network',
        lineNumber: 0,
        description: `Total network payload is ${Math.round(totalBytes / 1024 / 1024)}MB (target: < 1.7MB).`,
        suggestion: 'Compress images (use WebP/AVIF), enable gzip/brotli, lazy load images',
        codeSnippet: `Total: ${Math.round(totalBytes / 1024 / 1024)}MB`,
        metrics: { totalBytes },
      });
    }
  }

  // Server response time
  if (audits['server-response-time']) {
    const responseTime = audits['server-response-time'].numericValue || 0;
    if (responseTime > 600) {
      findings.push({
        type: 'performance',
        pattern: 'Slow Server Response Time',
        severity: responseTime > 1000 ? 'high' : 'medium',
        category: 'performance',
        filePath: 'Server',
        lineNumber: 0,
        description: `Server response time is ${Math.round(responseTime)}ms (target: < 600ms).`,
        suggestion: 'Use CDN, enable caching (ISR), optimize API routes, use edge functions',
        codeSnippet: `Response Time: ${Math.round(responseTime)}ms`,
        metrics: { responseTime },
      });
    }
  }

  return findings;
}

async function analyzeConsoleErrors(
  client: any,
  sourceMapCache: SourceMapCache
): Promise<PerformanceFinding[]> {
  const findings: PerformanceFinding[] = [];

  try {
    const { Runtime } = client;

    // Collect console messages
    const messages: any[] = [];
    Runtime.consoleAPICalled((params: any) => {
      if (params.type === 'error') {
        messages.push(params);
      }
    });

    Runtime.exceptionThrown((params: any) => {
      messages.push({
        type: 'error',
        exception: params.exceptionDetails,
      });
    });

    // Wait a bit to collect messages
    await new Promise(resolve => setTimeout(resolve, 2000));

    if (messages.length > 0) {
      for (const msg of messages.slice(0, 5)) {
        let errorText = '';
        let scriptUrl = '';
        let line = 0;
        let column = 0;

        if (msg.exception) {
          errorText = msg.exception.text || msg.exception.exception?.description || 'Unknown error';
          scriptUrl = msg.exception.url || '';
          line = msg.exception.lineNumber || 0;
          column = msg.exception.columnNumber || 0;
        } else if (msg.args && msg.args.length > 0) {
          errorText = msg.args[0].value || 'Console error';
        }

        // Try to map to source
        let sourceLocation = undefined;
        if (scriptUrl && line && column) {
          sourceLocation = await mapToSource(
            scriptUrl,
            line,
            column,
            sourceMapCache
          );
        }

        findings.push({
          type: 'performance',
          pattern: 'Runtime JavaScript Error',
          severity: 'high',
          category: 'performance',
          filePath: sourceLocation?.originalFile || scriptUrl || 'Runtime',
          lineNumber: sourceLocation?.originalLine || line,
          columnNumber: sourceLocation?.originalColumn || column,
          description: `JavaScript error in production: ${errorText}`,
          suggestion: 'Fix the error to prevent crashes and improve user experience',
          codeSnippet: errorText.substring(0, 200),
          sourceLocation,
        });
      }
    }
  } catch (err) {
    console.warn('Could not analyze console errors:', err);
  }

  return findings;
}

async function analyzeNetworkPerformance(
  client: any,
  sourceMapCache: SourceMapCache
): Promise<PerformanceFinding[]> {
  const findings: PerformanceFinding[] = [];

  try {
    const { Network } = client;

    // Collect network requests
    const requests: any[] = [];
    Network.requestWillBeSent((params: any) => {
      requests.push({
        requestId: params.requestId,
        url: params.request.url,
        method: params.request.method,
        timestamp: params.timestamp,
      });
    });

    Network.loadingFinished((params: any) => {
      const req = requests.find(r => r.requestId === params.requestId);
      if (req) {
        req.encodedDataLength = params.encodedDataLength;
        req.finished = true;
      }
    });

    // Wait to collect requests
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Analyze large resources
    const largeResources = requests.filter(
      r => r.finished && r.encodedDataLength > 1024 * 1024 // > 1MB
    );

    if (largeResources.length > 0) {
      const codeSnippet = largeResources
        .slice(0, 3)
        .map(r => {
          const filename = r.url.split('/').pop()?.split('?')[0] || 'unknown';
          const size = Math.round(r.encodedDataLength / 1024 / 1024);
          return `${filename}: ${size}MB`;
        })
        .join('\n');

      findings.push({
        type: 'performance',
        pattern: 'Large Resource Files',
        severity: largeResources.length > 5 ? 'high' : 'medium',
        category: 'performance',
        filePath: 'Network Resources',
        lineNumber: 0,
        description: `${largeResources.length} resources are over 1MB each.`,
        suggestion: 'Use code splitting, compress images, lazy load heavy components',
        codeSnippet,
      });
    }
  } catch (err) {
    console.warn('Could not analyze network performance:', err);
  }

  return findings;
}

async function loadSourceMap(
  url: string,
  cache: SourceMapCache
): Promise<void> {
  try {
    const response = await fetch(url);
    const sourceMapData = await response.json();
    const consumer = await new SourceMapConsumer(sourceMapData);
    cache[url.replace('.map', '')] = consumer;
    console.log(`✅ Loaded source map: ${url}`);
  } catch (err) {
    console.warn(`Failed to load source map ${url}:`, err);
  }
}

async function mapToSource(
  scriptUrl: string,
  line: number,
  column: number,
  cache: SourceMapCache
): Promise<any> {
  try {
    const consumer = cache[scriptUrl];
    if (!consumer) {
      return null;
    }

    const original = consumer.originalPositionFor({ line, column });

    if (original.source) {
      // Extract component name from file path
      const componentName = extractComponentName(original.source);

      return {
        originalFile: original.source,
        originalLine: original.line || 0,
        originalColumn: original.column || 0,
        componentName,
      };
    }
  } catch (err) {
    console.warn('Error mapping to source:', err);
  }

  return null;
}

function extractComponentName(filePath: string): string | undefined {
  // Extract component name from path like "src/components/Header.tsx"
  const match = filePath.match(/\/([^/]+)\.(tsx?|jsx?)$/);
  return match ? match[1] : undefined;
}