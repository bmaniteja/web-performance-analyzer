// lib/scanner.ts
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';
import { patterns, Pattern } from './patterns';

export interface Finding {
  pattern: string;
  severity: string;
  category: string;
  filePath: string;
  lineNumber: number;
  description: string;
  suggestion: string;
  codeSnippet: string;
}

export async function scanDirectory(dir: string): Promise<Finding[]> {
  const findings: Finding[] = [];
  const files = await getFiles(dir);
  
  for (const file of files) {
    if (!isRelevant(file)) continue;
    
    const content = await readFile(file, 'utf-8');
    const fileFindings = scanFile(file, content);
    findings.push(...fileFindings);
  }
  
  return findings;
}

async function getFiles(dir: string): Promise<string[]> {
  const files: string[] = [];
  const entries = await readdir(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const path = join(dir, entry.name);
    
    if (entry.isDirectory()) {
      if (!entry.name.startsWith('.') && entry.name !== 'node_modules') {
        files.push(...await getFiles(path));
      }
    } else {
      files.push(path);
    }
  }
  
  return files;
}

function isRelevant(file: string): boolean {
  return /\.(tsx?|jsx?)$/.test(file);
}

function scanFile(filePath: string, content: string): Finding[] {
  const findings: Finding[] = [];
  
  for (const pattern of patterns) {
    const matches = content.matchAll(pattern.regex);
    
    for (const match of matches) {
      const lineNumber = getLineNumber(content, match.index!);
      const snippet = getSnippet(content, match.index!);
      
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

function getLineNumber(content: string, index: number): number {
  return content.substring(0, index).split('\n').length;
}

function getSnippet(content: string, index: number): string {
  const lines = content.split('\n');
  const lineNum = getLineNumber(content, index);
  const start = Math.max(0, lineNum - 2);
  const end = Math.min(lines.length, lineNum + 2);
  return lines.slice(start, end).join('\n');
}