import { join } from 'path';
import { existsSync, writeFileSync } from 'fs';
import { getLfsGitattributes } from '../config';

export interface LfsStatus {
  isInstalled: boolean;
  hasGitattributes: boolean;
}

export async function checkLfs(): Promise<LfsStatus> {
  let isInstalled = false;
  try {
    const proc = Bun.spawn(['git', 'lfs', 'version'], {
      stdout: 'pipe',
      stderr: 'pipe',
    });
    const exitCode = await proc.exited;
    isInstalled = exitCode === 0;
  } catch {
    isInstalled = false;
  }

  const hasGitattributes = existsSync(join(process.cwd(), '.gitattributes'));
  return { isInstalled, hasGitattributes };
}

export async function setupLfs(): Promise<boolean> {
  try {
    const proc = Bun.spawn(['git', 'lfs', 'install'], {
      stdout: 'pipe',
      stderr: 'pipe',
    });
    await proc.exited;

    const gitattributesPath = join(process.cwd(), '.gitattributes');
    if (!existsSync(gitattributesPath)) {
      writeFileSync(gitattributesPath, getLfsGitattributes(), 'utf8');
    }
    return true;
  } catch {
    return false;
  }
}
