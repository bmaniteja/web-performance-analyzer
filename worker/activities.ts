// worker/activities.ts
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';
import { analyzeWithAST } from '../src/lib/analyzers/ast-analyzer';
import { analyzeWithAI } from '../src/lib/analyzers/openai-analyzer';
import { analyzeWithChromeAndLighthouse } from '../src/lib/analyzers/chrome-performance-analyzer';

export interface FileInfo {
  path: string;
  relativePath: string;
}

export interface AnalysisProgress {
  stage: string;
  current: number;
  total: number;
  message: string;
}

// Extract files
export async function extractFiles(codebaseId: string) {
  console.log('📁 Extracting files...');
  const dir = join(process.cwd(), 'temp', codebaseId);
  const files = await getFiles(dir, dir);
  
  console.log(`✅ Extracted ${files.length} files`);
  return {
    fileCount: files.length,
    files,
  };
}

async function getFiles(dir: string, baseDir: string): Promise<FileInfo[]> {
  const files: FileInfo[] = [];
  const entries = await readdir(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    
    if (entry.isDirectory()) {
      if (!entry.name.startsWith('.') && entry.name !== 'node_modules') {
        files.push(...await getFiles(fullPath, baseDir));
      }
    } else if (/\.(tsx?|jsx?)$/.test(entry.name)) {
      files.push({
        path: fullPath,
        relativePath: fullPath.replace(baseDir + '/', ''),
      });
    }
  }
  
  return files;
}

// Scan files with parallel analysis
export async function scanFiles(files: FileInfo[]) {
  console.log(`🔍 Starting parallel analysis of ${files.length} files...`);
  
  const BATCH_SIZE = 5; // Process 5 files at a time
  const allFindings: any[] = [];
  
  // Process files in batches
  for (let i = 0; i < files.length; i += BATCH_SIZE) {
    const batch = files.slice(i, i + BATCH_SIZE);
    console.log(`📦 Processing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(files.length / BATCH_SIZE)}`);
    
    // Analyze batch in parallel
    const batchPromises = batch.map(async (file) => {
      const findings: any[] = [];
      
      try {
        const content = await readFile(file.path, 'utf-8');
        
        // Run AST and AI in parallel
        const [astFindings, aiFindings] = await Promise.allSettled([
          analyzeWithAST(file.relativePath, content),
          shouldAnalyzeWithAI(file.relativePath) 
            ? analyzeWithAI(file.relativePath, content)
            : Promise.resolve([]),
        ]);
        
        if (astFindings.status === 'fulfilled') {
          findings.push(...astFindings.value);
          console.log(`  ✅ ${file.relativePath}: ${astFindings.value.length} AST findings`);
        } else {
          console.error(`  ❌ AST failed for ${file.relativePath}:`, astFindings.reason);
        }
        
        if (aiFindings.status === 'fulfilled') {
          findings.push(...aiFindings.value);
          console.log(`  ✅ ${file.relativePath}: ${aiFindings.value.length} AI findings`);
        } else if (shouldAnalyzeWithAI(file.relativePath)) {
          console.error(`  ❌ AI failed for ${file.relativePath}:`, aiFindings.reason);
        }
      } catch (error) {
        console.error(`  ❌ Error analyzing ${file.relativePath}:`, error);
      }
      
      return findings;
    });
    
    const batchResults = await Promise.all(batchPromises);
    allFindings.push(...batchResults.flat());
  }
  
  console.log(`✅ Code analysis complete: ${allFindings.length} findings`);
  return allFindings;
}

function shouldAnalyzeWithAI(filePath: string): boolean {
  // Only analyze important files with AI to save costs
  const important = [
    'page.tsx',
    'layout.tsx',
    'route.ts',
    'middleware.ts',
  ];
  
  const isApiRoute = filePath.includes('api/');
  const isComponent = filePath.includes('components/') && filePath.length < 200; // Not too long
  const isImportantFile = important.some(pattern => filePath.endsWith(pattern));
  
  return isApiRoute || isComponent || isImportantFile;
}

// Runtime performance analysis with Chrome DevTools
export async function analyzeRuntimePerformance(
  deploymentUrl?: string,
  codebasePath?: string
): Promise<any[]> {
  console.log('🌐 Starting Chrome + Lighthouse runtime analysis...');
  
  if (!deploymentUrl) {
    console.log('⚠️  No deployment URL provided, skipping runtime analysis');
    return [];
  }
  
  try {
    const findings = await analyzeWithChromeAndLighthouse(
      deploymentUrl,
      codebasePath
    );
    console.log(`✅ Runtime analysis complete: ${findings.length} findings`);
    return findings;
  } catch (error) {
    console.error('❌ Runtime analysis failed:', error);
    return [];
  }
}

// Calculate final score
export async function calculateScore(findings: any[]) {
  console.log('📊 Calculating score...');
  
  const weights = {
    critical: -25,
    high: -15,
    medium: -8,
    low: -3,
  };
  
  let score = 100;
  const byCategory: Record<string, number> = {};
  const bySeverity: Record<string, number> = { 
    critical: 0, 
    high: 0, 
    medium: 0, 
    low: 0 
  };
  const byType: Record<string, number> = {
    ast: 0,
    ai: 0,
    performance: 0,
  };
  
  for (const finding of findings) {
    score += weights[finding.severity as keyof typeof weights];
    byCategory[finding.category] = (byCategory[finding.category] || 0) + 1;
    bySeverity[finding.severity] = (bySeverity[finding.severity] || 0) + 1;
    byType[finding.type] = (byType[finding.type] || 0) + 1;
  }
  
  score = Math.max(0, Math.min(100, score));
  
  const getGrade = (s: number) => {
    if (s >= 90) return 'A';
    if (s >= 80) return 'B';
    if (s >= 70) return 'C';
    if (s >= 60) return 'D';
    return 'F';
  };
  
  console.log(`✅ Score calculated: ${score}/100 (Grade ${getGrade(score)})`);
  
  return {
    overall: score,
    grade: getGrade(score),
    byCategory,
    bySeverity,
    byType,
  };
}