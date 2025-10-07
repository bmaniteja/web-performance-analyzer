// app/api/test-temporal/route.ts
import { NextResponse } from 'next/server';
import { getTemporalClient } from '@/lib/temporal/client';

export async function GET() {
  try {
    const client = await getTemporalClient();
    
    // Test starting a workflow
    const handle = await client.workflow.start('analyzeCodebaseWorkflow', {
      taskQueue: 'analysis-queue',
      workflowId: 'test-' + Date.now(),
      args: [{ 
        analysisId: 'test-123', 
        codebaseId: 'test-codebase' 
      }],
    });
    
    return NextResponse.json({ 
      success: true, 
      workflowId: handle.workflowId,
      message: 'Workflow started successfully' 
    });
  } catch (error) {
    console.error('Temporal test failed:', error);
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
  }
}