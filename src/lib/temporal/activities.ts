// lib/temporal/activities.ts
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';
import { patterns } from '../patterns';

export interface FileInfo {
  path: string;
  relativePath: string;
}

export async function extractFiles(codebaseId: string) {
  const dir = join(process.cwd(), 'temp', codebaseId);
  const files = await getFiles(dir, dir);
  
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

export async function scanFiles(files: FileInfo[]) {
  const findings: any[] = [];
  
  for (const file of files) {
    const content = await readFile(file.path, 'utf-8');
    const fileFindings = scanFile(file.relativePath, content);
    findings.push(...fileFindings);
  }
  
  return findings;
}

function scanFile(filePath: string, content: string) {
  const findings: any[] = [];
  
  for (const pattern of patterns) {
    const matches = content.matchAll(pattern.regex);
    
    for (const match of matches) {
      const lineNumber = content.substring(0, match.index!).split('\n').length;
      const lines = content.split('\n');
      const start = Math.max(0, lineNumber - 2);
      const end = Math.min(lines.length, lineNumber + 2);
      const snippet = lines.slice(start, end).join('\n');
      
      findings.push({
        pattern: pattern.name,
        severity: pattern.severity,
        category: pattern.category,
        filePath,
        lineNumber,
        description: pattern.description,
        suggestion: pattern.suggestion,
        codeSnippet: snippet,
      });
    }
  }
  
  return findings;
}

export async function calculateScore(findings: any[]) {
  const weights = {
    critical: -25,
    high: -15,
    medium: -8,
    low: -3,
  };
  
  let score = 100;
  const byCategory: Record<string, number> = {};
  const bySeverity: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  
  for (const finding of findings) {
    score += weights[finding.severity as keyof typeof weights];
    byCategory[finding.category] = (byCategory[finding.category] || 0) + 1;
    bySeverity[finding.severity] = (bySeverity[finding.severity] || 0) + 1;
  }
  
  score = Math.max(0, Math.min(100, score));
  
  const getGrade = (s: number) => {
    if (s >= 90) return 'A';
    if (s >= 80) return 'B';
    if (s >= 70) return 'C';
    if (s >= 60) return 'D';
    return 'F';
  };
  
  return {
    overall: score,
    grade: getGrade(score),
    byCategory,
    bySeverity,
  };
}