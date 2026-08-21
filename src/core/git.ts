import { extname } from 'path';
import type { Checkpoint, Timeline, FileChange, AssetCategory, ProjectStatus } from '../types';
import { detectGodotProject } from './godot';

export async function runGit(args: string[], cwd: string = process.cwd()): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  const proc = Bun.spawn(['git', ...args], {
    cwd,
    stdout: 'pipe',
    stderr: 'pipe',
  });

  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);

  return { stdout: stdout.trim(), stderr: stderr.trim(), exitCode };
}

export async function isGitInstalled(): Promise<boolean> {
  try {
    const { exitCode } = await runGit(['--version']);
    return exitCode === 0;
  } catch {
    return false;
  }
}

export async function isGitRepo(dir: string = process.cwd()): Promise<boolean> {
  const { exitCode } = await runGit(['rev-parse', '--is-inside-work-tree'], dir);
  return exitCode === 0;
}

export async function initGitRepo(dir: string = process.cwd()): Promise<boolean> {
  const { exitCode } = await runGit(['init', '-b', 'main'], dir);
  return exitCode === 0;
}

export function categorizePath(filePath: string): AssetCategory {
  const ext = extname(filePath).toLowerCase();
  if (['.tscn', '.scn', '.res', '.tres'].includes(ext)) return 'scenes';
  if (['.gd', '.cs', '.gdshader', '.shader', '.py', '.cpp', '.h', '.hpp', '.rs', '.js', '.ts'].includes(ext)) return 'scripts';
  if (['.png', '.jpg', '.jpeg', '.svg', '.psd', '.ase', '.aseprite', '.tga', '.exr', '.hdr', '.blend', '.fbx', '.obj', '.dae', '.gltf', '.glb'].includes(ext)) return 'art';
  if (['.wav', '.ogg', '.mp3', '.flac', '.aiff', '.mid', '.midi'].includes(ext)) return 'audio';
  if (['.godot', '.cfg', '.ini', '.json', '.yaml', '.yml', '.toml', '.xml'].includes(ext)) return 'configs';
  return 'other';
}

export async function getFileChanges(dir: string = process.cwd()): Promise<FileChange[]> {
  const { stdout, exitCode } = await runGit(['status', '--porcelain=v1', '-uall'], dir);
  if (exitCode !== 0 || !stdout) return [];

  const lines = stdout.split('\n').filter(Boolean);
  const changes: FileChange[] = [];

  for (const line of lines) {
    const code = line.slice(0, 2);
    const path = line.slice(3).trim();
    let status: FileChange['status'] = 'modified';

    if (code.includes('?')) status = 'untracked';
    else if (code.includes('A')) status = 'added';
    else if (code.includes('D')) status = 'deleted';
    else if (code.includes('R')) status = 'renamed';
    else status = 'modified';

    changes.push({
      path,
      status,
      category: categorizePath(path),
    });
  }

  return changes;
}

export async function getCurrentBranch(dir: string = process.cwd()): Promise<string> {
  const { stdout, exitCode } = await runGit(['branch', '--show-current'], dir);
  if (exitCode === 0 && stdout) return stdout;
  // Detached HEAD or no commits
  const rev = await runGit(['rev-parse', '--short', 'HEAD'], dir);
  if (rev.exitCode === 0 && rev.stdout) {
    return `(detached at ${rev.stdout})`;
  }
  return 'main';
}

export async function isPastCheckpoint(dir: string = process.cwd()): Promise<boolean> {
  const branch = await getCurrentBranch(dir);
  return branch.startsWith('(detached at');
}

export async function getCheckpoints(limit: number = 30, dir: string = process.cwd()): Promise<Checkpoint[]> {
  // Format: hash | shortHash | author | date (iso) | relativeDate | refNames | subject
  const format = '%H%x00%h%x00%an%x00%cI%x00%cr%x00%D%x00%s';
  const { stdout, exitCode } = await runGit(['log', `-${limit}`, `--format=${format}`], dir);
  if (exitCode !== 0 || !stdout) return [];

  const currentHeadRes = await runGit(['rev-parse', 'HEAD'], dir);
  const currentHead = currentHeadRes.stdout.trim();

  const lines = stdout.split('\n').filter(Boolean);
  const checkpoints: Checkpoint[] = [];

  for (const line of lines) {
    const parts = line.split('\0');
    if (parts.length < 7) continue;

    const [hash, id, author, date, relativeTime, refNames, message] = parts;
    const branches: string[] = [];
    let milestoneTag: string | undefined;

    if (refNames) {
      const refs = refNames.split(',').map(r => r.trim());
      for (const ref of refs) {
        if (ref.startsWith('tag: ')) {
          milestoneTag = ref.replace('tag: ', '');
        } else if (!ref.includes('HEAD')) {
          branches.push(ref);
        }
      }
    }

    checkpoints.push({
      id,
      hash,
      author,
      date,
      relativeTime,
      message,
      isMilestone: !!milestoneTag,
      milestoneTag,
      branches,
      isCurrent: hash === currentHead,
    });
  }

  return checkpoints;
}

export async function getTimelines(dir: string = process.cwd()): Promise<Timeline[]> {
  const { stdout, exitCode } = await runGit(['branch', '--list', '--format=%(HEAD)%00%(refname:short)%00%(subject)%00%(committerdate:relative)'], dir);
  if (exitCode !== 0 || !stdout) return [];

  const lines = stdout.split('\n').filter(Boolean);
  const timelines: Timeline[] = [];

  for (const line of lines) {
    const [headMark, name, lastCheckpointMessage, lastCheckpointDate] = line.split('\0');
    timelines.push({
      name: name || 'unknown',
      isCurrent: headMark === '*',
      lastCheckpointMessage: lastCheckpointMessage || '',
      lastCheckpointDate: lastCheckpointDate || '',
    });
  }

  return timelines;
}

export async function createCheckpoint(message: string, milestoneTag?: string, dir: string = process.cwd()): Promise<{ success: boolean; hash?: string; error?: string }> {
  // 1. Stage all changes
  const addRes = await runGit(['add', '-A'], dir);
  if (addRes.exitCode !== 0) {
    return { success: false, error: addRes.stderr };
  }

  // 2. Commit
  const commitRes = await runGit(['commit', '-m', message], dir);
  if (commitRes.exitCode !== 0) {
    return { success: false, error: commitRes.stderr };
  }

  // 3. Optional Tag
  if (milestoneTag) {
    const tagRes = await runGit(['tag', '-a', milestoneTag, '-m', message], dir);
    if (tagRes.exitCode !== 0) {
      // Non-fatal, just log
    }
  }

  const hashRes = await runGit(['rev-parse', '--short', 'HEAD'], dir);
  return { success: true, hash: hashRes.stdout };
}

export async function createAndSwitchTimeline(name: string, dir: string = process.cwd()): Promise<boolean> {
  const res = await runGit(['checkout', '-b', name], dir);
  return res.exitCode === 0;
}

export async function switchTimeline(name: string, dir: string = process.cwd()): Promise<{ success: boolean; error?: string }> {
  const res = await runGit(['checkout', name], dir);
  return { success: res.exitCode === 0, error: res.stderr };
}

export async function getSafetyStashes(dir: string = process.cwd()): Promise<string[]> {
  const { stdout, exitCode } = await runGit(['stash', 'list'], dir);
  if (exitCode !== 0 || !stdout) return [];
  return stdout.split('\n').filter(l => l.includes('gg-safety'));
}

export async function createSafetyStash(label: string = 'pre-travel', dir: string = process.cwd()): Promise<boolean> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const stashMsg = `gg-safety-${label}-${timestamp}`;
  const res = await runGit(['stash', 'push', '-u', '-m', stashMsg], dir);
  return res.exitCode === 0;
}

export async function travelToCheckpoint(targetRef: string, dir: string = process.cwd()): Promise<{ success: boolean; error?: string }> {
  // If changes exist, auto-create safety stash
  const changes = await getFileChanges(dir);
  if (changes.length > 0) {
    await createSafetyStash('auto-stash-before-travel', dir);
  }

  const res = await runGit(['checkout', targetRef], dir);
  return { success: res.exitCode === 0, error: res.stderr };
}

export async function discardAllChanges(dir: string = process.cwd()): Promise<boolean> {
  // Auto-backup before discarding so user never loses work by mistake
  await createSafetyStash('before-undo', dir);
  await runGit(['reset', '--hard', 'HEAD'], dir);
  await runGit(['clean', '-fd'], dir);
  return true;
}

export async function getProjectStatus(dir: string = process.cwd()): Promise<ProjectStatus> {
  const repo = await isGitRepo(dir);
  if (!repo) {
    return {
      isRepo: false,
      currentTimeline: '',
      isPastCheckpoint: false,
      changes: [],
      hasChanges: false,
      isGodotProject: false,
      safetyStashCount: 0,
    };
  }

  const [currentTimeline, past, changes, checkpoints, godotInfo, stashes] = await Promise.all([
    getCurrentBranch(dir),
    isPastCheckpoint(dir),
    getFileChanges(dir),
    getCheckpoints(1, dir),
    detectGodotProject(dir),
    getSafetyStashes(dir),
  ]);

  return {
    isRepo: true,
    currentTimeline,
    isPastCheckpoint: past,
    currentCheckpoint: checkpoints[0],
    changes,
    hasChanges: changes.length > 0,
    isGodotProject: godotInfo.isGodot,
    godotVersion: godotInfo.engineVersionHint,
    godotProjectName: godotInfo.projectName,
    safetyStashCount: stashes.length,
  };
}
