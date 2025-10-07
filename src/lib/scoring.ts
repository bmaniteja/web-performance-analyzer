// lib/scoring.ts
import { Finding } from './scanner';

export interface Score {
  overall: number;
  grade: string;
  byCategory: Record<string, number>;
  bySeverity: Record<string, number>;
}

export function calculateScore(findings: Finding[]): Score {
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
  
  return {
    overall: score,
    grade: getGrade(score),
    byCategory,
    bySeverity,
  };
}

function getGrade(score: number): string {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}