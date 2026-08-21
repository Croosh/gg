import * as p from '@clack/prompts';
import pc from 'picocolors';
import { isGitRepo, getTimelines, createAndSwitchTimeline, switchTimeline } from '../core/git';

export async function timelinesCommand(nameArg?: string, options: { create?: boolean } = {}) {
  p.intro(pc.bgCyan(pc.black(' gg timelines - Timeline Management ')));

  if (!(await isGitRepo())) {
    p.cancel(pc.red('Current directory is not a Git repository.'));
    return;
  }

  // If user passed a branch directly
  if (nameArg) {
    if (options.create) {
      const s = p.spinner();
      s.start(`Creating new timeline '${nameArg}'...`);
      const ok = await createAndSwitchTimeline(nameArg);
      if (ok) {
        s.stop(pc.green(`Created and switched to timeline '${nameArg}'!`));
      } else {
        s.stop(pc.red(`Failed to create timeline '${nameArg}'.`));
      }
      p.outro('Done.');
      return;
    } else {
      const s = p.spinner();
      s.start(`Switching to timeline '${nameArg}'...`);
      const res = await switchTimeline(nameArg);
      if (res.success) {
        s.stop(pc.green(`Switched to timeline '${nameArg}'!`));
      } else {
        s.stop(pc.red(`Could not switch: ${res.error}`));
      }
      p.outro('Done.');
      return;
    }
  }

  const timelines = await getTimelines();
  if (timelines.length === 0) {
    p.cancel('No timelines found.');
    return;
  }

  const choices = timelines.map((t) => ({
    value: t.name,
    label: `${t.isCurrent ? '* ' : '  '}${t.name}`,
    hint: t.lastCheckpointMessage ? `"${t.lastCheckpointMessage}" (${t.lastCheckpointDate})` : undefined,
  }));

  choices.push({
    value: '__CREATE_NEW__',
    label: '+ Create a new timeline branch...',
    hint: 'Branch off from current position',
  });

  const selected = await p.select({
    message: 'Select a timeline or create a new one:',
    options: choices,
  });

  if (p.isCancel(selected)) {
    p.cancel('Cancelled.');
    return;
  }

  if (selected === '__CREATE_NEW__') {
    const newName = await p.text({
      message: 'Name your new timeline:',
      placeholder: 'e.g. boss-battle-experiment, stylized-shaders',
      validate: (val) => {
        if (!val || val.trim().length === 0) return 'Please provide a name';
        if (/\s/.test(val)) return 'Name cannot contain spaces';
      },
    });

    if (p.isCancel(newName)) {
      p.cancel('Cancelled.');
      return;
    }

    const s = p.spinner();
    s.start(`Creating timeline '${newName}'...`);
    const ok = await createAndSwitchTimeline(newName);
    if (ok) {
      s.stop(pc.green(`Created and switched to timeline '${newName}'!`));
    } else {
      s.stop(pc.red('Failed to create timeline.'));
    }
  } else {
    const s = p.spinner();
    s.start(`Switching to timeline '${selected}'...`);
    const res = await switchTimeline(selected as string);
    if (res.success) {
      s.stop(pc.green(`Switched to timeline '${selected}'!`));
    } else {
      s.stop(pc.red(`Failed: ${res.error}`));
    }
  }

  p.outro('Timeline updated.');
}
