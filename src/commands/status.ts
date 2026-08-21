import * as p from '@clack/prompts';
import pc from 'picocolors';
import { getProjectStatus } from '../core/git';
import { formatFileChange, CATEGORY_ICONS, CATEGORY_LABELS } from '../ui/formatters';
import type { AssetCategory, FileChange } from '../types';

export async function statusCommand() {
  p.intro(pc.bgGreen(pc.black(' gg status - Project Status ')));

  const status = await getProjectStatus();

  if (!status.isRepo) {
    p.cancel(pc.red('Current directory is not a Git repository. Run `gg init` to get started.'));
    return;
  }

  // Godot engine info
  if (status.isGodotProject) {
    console.log(`  Project: ${pc.cyan(status.godotProjectName || 'Godot Project')} (${status.godotVersion || 'Godot'})`);
  }

  console.log(`  Timeline: ${pc.green(status.currentTimeline)}`);
  
  if (status.currentCheckpoint) {
    console.log(`  Last Checkpoint: #${status.currentCheckpoint.id} - "${status.currentCheckpoint.message}" (${pc.dim(status.currentCheckpoint.relativeTime)})`);
  }

  if (status.isPastCheckpoint) {
    console.log(`  Position: ${pc.yellow('Viewing a past checkpoint (Detached mode). New saves will fork into a new timeline.')}`);
  }

  if (status.safetyStashCount > 0) {
    console.log(`  Safety Backups: ${status.safetyStashCount} automatic backup(s) preserved`);
  }

  console.log('');

  if (!status.hasChanges) {
    p.log.success(pc.green('Everything is clean and saved! No uncommitted changes.'));
  } else {
    p.log.info(pc.bold(`Unsaved changes (${status.changes.length} file(s)):`));

    // Group by category
    const grouped: Record<AssetCategory, FileChange[]> = {
      scenes: [],
      scripts: [],
      art: [],
      audio: [],
      configs: [],
      other: [],
    };

    for (const change of status.changes) {
      grouped[change.category].push(change);
    }

    for (const [catKey, list] of Object.entries(grouped) as [AssetCategory, FileChange[]][]) {
      if (list.length === 0) continue;
      console.log(`\n  ${pc.bold(CATEGORY_LABELS[catKey])} (${list.length}):`);
      for (const item of list) {
        console.log(`    ${formatFileChange(item)}`);
      }
    }

    console.log('');
  }

  p.outro(`Run ${pc.cyan('gg save')} to create a checkpoint of these changes.`);
}
