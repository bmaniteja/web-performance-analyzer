// app/api/analyze/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { getTemporalClient } from '@/lib/temporal/client';

const schema = z.object({
  codebaseId: z.string(),
  deploymentUrl: z.string().url().optional(), // Optional runtime analysis
});

export async function POST(req: NextRequest) {
  console.log('=== ANALYZE REQUEST START ===');
  
  try {
    const body = await req.json();
    console.log('📦 Request body:', body);
    
    const { codebaseId, deploymentUrl } = schema.parse(body);
    console.log('✅ Validation passed');
    
    const analysisId = uuidv4();
    console.log('🆔 Generated analysisId:', analysisId);
    
    const client = await getTemporalClient();
    console.log('🔌 Temporal client ready');
    
    const handle = await client.workflow.start('analyzeCodebaseWorkflow', {
      taskQueue: 'analysis-queue',
      workflowId: analysisId,
      args: [{ analysisId, codebaseId, deploymentUrl }],
    });
    
    console.log('✅ Workflow started:', handle.workflowId);
    console.log('=== ANALYZE REQUEST SUCCESS ===');
    
    return NextResponse.json({
      success: true,
      analysisId: handle.workflowId,
      status: 'RUNNING',
    });
  } catch (error) {
    console.error('=== ANALYZE REQUEST FAILED ===');
    console.error('Error:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}