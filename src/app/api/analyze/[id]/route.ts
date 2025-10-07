// app/api/analyze/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getTemporalClient } from '@/lib/temporal/client';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const {id} = await params;
  try {
    const client = await getTemporalClient();
    const handle = client?.workflow.getHandle(id);
    
    const status = await handle?.describe();
    
    if (status?.status.name === 'RUNNING') {
      return NextResponse.json({
        success: true,
        analysis: {
          id: params.id,
          status: 'RUNNING',
        },
      });
    }
    
    if (status?.status.name === 'COMPLETED') {
      const result = await handle?.result();
      return NextResponse.json({
        success: true,
        analysis: result,
      });
    }
    
    return NextResponse.json({
      success: true,
      analysis: {
        id: params.id,
        status: 'FAILED',
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Analysis not found' },
      { status: 404 }
    );
  }
}