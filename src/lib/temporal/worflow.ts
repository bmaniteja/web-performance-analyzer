// lib/temporal/workflows.ts
import { proxyActivities } from '@temporalio/workflow';
import type * as activities from './activities';

const { extractFiles, scanFiles, calculateScore } = proxyActivities<typeof activities>({
  startToCloseTimeout: '10 minutes',
});

export interface AnalysisInput {
  analysisId: string;
  codebaseId: string;
}

export interface AnalysisResult {
  analysisId: string;
  status: string;
  findings: any[];
  score: any;
  totalFindings: number;
}

export async function analyzeCodebaseWorkflow(
  input: AnalysisInput
): Promise<AnalysisResult> {
  // Step 1: Extract files
  const { fileCount, files } = await extractFiles(input.codebaseId);
  
  // Step 2: Scan files
  const findings = await scanFiles(files);
  
  // Step 3: Calculate score
  const score = await calculateScore(findings);
  
  return {
    analysisId: input.analysisId,
    status: 'COMPLETED',
    findings,
    score,
    totalFindings: findings.length,
  };
}