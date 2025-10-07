// app/api/analyze/[id]/progress/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getTemporalClient } from '@/lib/temporal/client';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const client = await getTemporalClient();
    const handle = client.workflow.getHandle(params.id);
    
    const progress = await handle.query('progress');
    
    return NextResponse.json({
      success: true,
      progress,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to get progress' },
      { status: 500 }
    );
  }
}