import * as p from '@clack/prompts';
import pc from 'picocolors';
import { isGitRepo, getFileChanges, isPastCheckpoint, createCheckpoint, createAndSwitchTimeline } from '../core/git';
import { formatFileChange } from '../ui/formatters';

export async function saveCommand(messageArg?: string, options: { milestone?: string } = {}) {
  p.intro(pc.bgBlue(pc.black(' gg save - Save Checkpoint ')));

  if (!(await isGitRepo())) {
    p.cancel(pc.red('Current directory is not a Git repository. Run `gg init` first.'));
    return;
  }

  const changes = await getFileChanges();
  if (changes.length === 0) {
    p.log.warn('No changes detected in your project since the last checkpoint.');
    p.outro('Nothing to save.');
    return;
  }

  // Display categorized changed files preview
  p.log.info(pc.bold(`Found ${changes.length} changed file(s):`));
  for (const change of changes.slice(0, 10)) {
    console.log(`  ${formatFileChange(change)}`);
  }
  if (changes.length > 10) {
    console.log(pc.dim(`  ... and ${changes.length - 10} more files`));
  }

  // Check if traveling in past checkpoint
  const inPast = await isPastCheckpoint();
  if (inPast) {
    p.log.warn(pc.yellow('You are currently viewing a past checkpoint.'));
    const timelineName = await p.text({
      message: 'Name a new timeline (branch) for these changes:',
      placeholder: 'e.g. experiment-movement, alternative-lighting',
      validate: (value) => {
        if (!value || value.trim().length === 0) return 'Please provide a timeline name';
        if (/\s/.test(value)) return 'Timeline name cannot contain spaces';
      },
    });

    if (p.isCancel(timelineName)) {
      p.cancel('Save cancelled.');
      return;
    }

    const s = p.spinner();
    s.start(`Forking new timeline '${timelineName}'...`);
    const ok = await createAndSwitchTimeline(timelineName);
    if (!ok) {
      s.stop(pc.red('Failed to create timeline branch.'));
      return;
    }
    s.stop(pc.green(`Switched to new timeline: ${timelineName}`));
  }

  let message = messageArg;
  if (!message) {
    const entered = await p.text({
      message: 'Enter checkpoint description / summary:',
      placeholder: 'e.g. Added jump sound and fixed enemy collision',
      validate: (value) => {
        if (!value || value.trim().length === 0) return 'Checkpoint message cannot be empty';
      },
    });

    if (p.isCancel(entered)) {
      p.cancel('Save cancelled.');
      return;
    }
    message = entered;
  }

  let milestoneTag = options.milestone;
  if (!milestoneTag && !messageArg) {
    const isMilestone = await p.confirm({
      message: 'Tag this save as a major milestone / release?',
      initialValue: false,
    });

    if (isMilestone && !p.isCancel(isMilestone)) {
      const tag = await p.text({
        message: 'Milestone name / tag:',
        placeholder: 'e.g. v0.1-alpha, demo-ready',
      });
      if (!p.isCancel(tag) && tag.trim().length > 0) {
        milestoneTag = tag.trim();
      }
    }
  }

  const s = p.spinner();
  s.start('Saving checkpoint...');
  const result = await createCheckpoint(message, milestoneTag);

  if (result.success) {
    s.stop(pc.green(`Checkpoint saved! [#${result.hash}]`));
    if (milestoneTag) {
      p.log.success(pc.yellow(`Milestone tagged: ${milestoneTag}`));
    }
    p.outro('Progress saved successfully.');
  } else {
    s.stop(pc.red(`Failed to save checkpoint: ${result.error}`));
  }
}
