// app/api/upload/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import JSZip from 'jszip';
import { v4 as uuidv4 } from 'uuid';

const MAX_SIZE = 100 * 1024 * 1024; // 100MB

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('codebase') as File;
    
    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      );
    }
    
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { success: false, error: 'File too large (max 100MB)' },
        { status: 400 }
      );
    }
    
    const codebaseId = uuidv4();
    const uploadDir = join(process.cwd(), 'temp', codebaseId);
    await mkdir(uploadDir, { recursive: true });
    
    // Extract ZIP
    const buffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(buffer);
    
    let fileCount = 0;
    for (const [path, zipEntry] of Object.entries(zip.files)) {
      if (zipEntry.dir || path.includes('node_modules')) continue;
      
      const content = await zipEntry.async('nodebuffer');
      const filePath = join(uploadDir, path);
      await mkdir(join(filePath, '..'), { recursive: true });
      await writeFile(filePath, content);
      fileCount++;
    }
    
    return NextResponse.json({
      success: true,
      codebaseId,
      fileCount,
      message: 'Upload successful',
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Upload failed' },
      { status: 500 }
    );
  }
}