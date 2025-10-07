// worker/workflows.ts
import { proxyActivities } from '@temporalio/workflow';
import type * as activities from './activities';

const { 
  extractFiles, 
  scanFiles, 
  analyzeRuntimePerformance,
  calculateScore 
} = proxyActivities<typeof activities>({
  retry: {
    maximumAttempts: 3,
  },
});

export interface AnalysisInput {
  analysisId: string;
  codebaseId: string;
  deploymentUrl?: string;
}

export async function analyzeCodebaseWorkflow(
  input: AnalysisInput
): Promise<any> {
  console.log('🚀 Starting analysis workflow...');

  // Step 1: Extract files
  const { fileCount, files } = await extractFiles(input.codebaseId);
  console.log(`📁 Extracted ${fileCount} files`);

  // Step 2: Code analysis (AST + AI)
  const codeFindings = await scanFiles(files);
  console.log(`🔍 Code analysis: ${codeFindings.length} findings`);

  // Step 3: Runtime performance (Chrome + Lighthouse + Source Maps)
  let performanceFindings: any[] = [];
  if (input.deploymentUrl) {
    const codebasePath = `temp/${input.codebaseId}`;
    performanceFindings = await analyzeRuntimePerformance(
      input.deploymentUrl,
      codebasePath
    );
    console.log(`⚡ Performance analysis: ${performanceFindings.length} findings`);
  }

  // Step 4: Combine and score
  const allFindings = [...codeFindings, ...performanceFindings];
  const score = await calculateScore(allFindings);

  const breakdown = {
    astFindings: allFindings.filter(f => f.type === 'ast').length,
    aiFindings: allFindings.filter(f => f.type === 'ai').length,
    performanceFindings: allFindings.filter(f => f.type === 'performance').length,
  };

  console.log('✅ Analysis complete!');
  console.log(`📊 Total: ${allFindings.length} findings`);
  console.log(`   AST: ${breakdown.astFindings}`);
  console.log(`   AI: ${breakdown.aiFindings}`);
  console.log(`   Performance: ${breakdown.performanceFindings}`);

  return {
    analysisId: input.analysisId,
    status: 'COMPLETED',
    findings: allFindings,
    score,
    totalFindings: allFindings.length,
    breakdown,
  };
}