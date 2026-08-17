import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const PLUGINS_DIR = path.join(process.env.COZE_WORKSPACE_PATH || '/workspace/projects', 'plugins');

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ plugin: string }> }
) {
  const { plugin } = await params;
  const pluginDir = path.join(PLUGINS_DIR, plugin);
  
  if (!fs.existsSync(pluginDir)) {
    return NextResponse.json({ error: 'Plugin not found' }, { status: 404 });
  }
  
  try {
    // Create a tar.gz archive of the plugin
    const tmpDir = '/tmp';
    const archiveName = `${plugin}.tar.gz`;
    const archivePath = path.join(tmpDir, archiveName);
    
    // Remove existing archive if any
    if (fs.existsSync(archivePath)) {
      fs.unlinkSync(archivePath);
    }
    
    // Create tar.gz archive
    execSync(`tar -czf ${archivePath} -C ${PLUGINS_DIR} ${plugin}`);
    
    // Read the archive
    const archiveBuffer = fs.readFileSync(archivePath);
    
    // Clean up
    fs.unlinkSync(archivePath);
    
    return new NextResponse(archiveBuffer, {
      headers: {
        'Content-Type': 'application/gzip',
        'Content-Disposition': `attachment; filename="${archiveName}"`,
      },
    });
  } catch (e) {
    return NextResponse.json({ error: 'Failed to create archive' }, { status: 500 });
  }
}
