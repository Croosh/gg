import * as p from '@clack/prompts';
import pc from 'picocolors';
import { isGitRepo, getCheckpoints, travelToCheckpoint, getFileChanges, getSafetyStashes } from '../core/git';
import { isGodotRunning } from '../core/godot';
import { formatCheckpointSummary } from '../ui/formatters';

export async function travelCommand(targetRefArg?: string) {
  p.intro(pc.bgYellow(pc.black(' gg travel - Time-Travel / Restore Checkpoint ')));

  if (!(await isGitRepo())) {
    p.cancel(pc.red('Current directory is not a Git repository.'));
    return;
  }

  // 1. Check for running Godot Editor
  const godotOpen = await isGodotRunning();
  if (godotOpen) {
    p.log.warn(pc.yellow('Godot Editor appears to be running!'));
    const proceed = await p.confirm({
      message: 'Time-traveling while Godot is open might cause scene reload conflicts. It is recommended to save & close Godot first. Proceed anyway?',
      initialValue: false,
    });

    if (!proceed || p.isCancel(proceed)) {
      p.cancel('Time-travel aborted to protect Godot files.');
      return;
    }
  }

  // 2. Check for uncommitted work
  const changes = await getFileChanges();
  if (changes.length > 0) {
    p.log.info(pc.cyan(`You have ${changes.length} unsaved change(s). They will be backed up automatically in a safety stash.`));
  }

  let targetRef = targetRefArg;

  if (!targetRef) {
    const checkpoints = await getCheckpoints(25);
    if (checkpoints.length === 0) {
      p.cancel('No checkpoints found to restore.');
      return;
    }

    const options = checkpoints.map((cp) => ({
      value: cp.hash,
      label: `${cp.id}: ${cp.message} ${cp.milestoneTag ? `[${cp.milestoneTag}]` : ''} (${cp.relativeTime})`,
      hint: cp.isCurrent ? 'Current' : undefined,
    }));

    const selected = await p.select({
      message: 'Select checkpoint to travel to:',
      options,
    });

    if (p.isCancel(selected)) {
      p.cancel('Time-travel cancelled.');
      return;
    }

    targetRef = selected as string;
  }

  const s = p.spinner();
  s.start(`Traveling to checkpoint [${targetRef.slice(0, 7)}]...`);

  const result = await travelToCheckpoint(targetRef);

  if (result.success) {
    s.stop(pc.green(`Arrived at checkpoint [${targetRef.slice(0, 7)}]!`));
    p.log.info('Your project workspace has been restored to this checkpoint.');
    p.log.info(pc.dim('Tip: If you make new changes here and save, gg will let you branch into a new timeline.'));
    p.outro('Time-travel complete.');
  } else {
    s.stop(pc.red(`Failed to travel: ${result.error}`));
  }
}
