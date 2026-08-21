import pc from 'picocolors';
import type { FileChange, AssetCategory, Checkpoint } from '../types';

export const CATEGORY_ICONS: Record<AssetCategory, string> = {
  scenes: '[scenes]',
  scripts: '[scripts]',
  art: '[art]',
  audio: '[audio]',
  configs: '[config]',
  other: '[files]',
};

export const CATEGORY_LABELS: Record<AssetCategory, string> = {
  scenes: 'Scenes & Resources',
  scripts: 'Scripts & Code',
  art: 'Art & Textures',
  audio: 'Audio & Music',
  configs: 'Configs & Settings',
  other: 'Other Files',
};

export function formatFileChange(change: FileChange): string {
  let statusBadge = '';
  switch (change.status) {
    case 'added':
      statusBadge = pc.green('[+]');
      break;
    case 'modified':
      statusBadge = pc.blue('[~]');
      break;
    case 'deleted':
      statusBadge = pc.red('[-]');
      break;
    case 'renamed':
      statusBadge = pc.magenta('[->]');
      break;
    case 'untracked':
      statusBadge = pc.yellow('[?]');
      break;
  }
  return `${statusBadge} ${pc.dim(CATEGORY_ICONS[change.category])} ${change.path}`;
}

export function formatCheckpointSummary(cp: Checkpoint, isHead: boolean = false): string {
  const headIndicator = isHead ? pc.bold(pc.green(' (YOU ARE HERE)')) : '';
  const milestone = cp.isMilestone ? pc.bold(pc.yellow(` [${cp.milestoneTag}]`)) : '';
  const branchPointers = cp.branches.length > 0 ? pc.cyan(` (${cp.branches.join(', ')})`) : '';
  const idStr = pc.bold(pc.magenta(`#${cp.id}`));
  const timeStr = pc.dim(cp.relativeTime);
  return `${idStr} ${pc.white(cp.message)}${milestone}${branchPointers}${headIndicator} ${timeStr}`;
}
