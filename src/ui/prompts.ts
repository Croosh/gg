import * as p from '@clack/prompts';
import pc from 'picocolors';
import { isGitRepo, getProjectStatus } from '../core/git';
import { initCommand } from '../commands/init';
import { saveCommand } from '../commands/save';
import { logCommand } from '../commands/log';
import { travelCommand } from '../commands/travel';
import { statusCommand } from '../commands/status';
import { timelinesCommand } from '../commands/timelines';
import { undoCommand } from '../commands/undo';

export async function runInteractiveDashboard() {
  console.clear();
  p.intro(pc.bgCyan(pc.bold(pc.black(' GameGit (gg) - Godot & Game Dev Versioning '))));

  const isRepo = await isGitRepo();
  if (!isRepo) {
    p.log.warn('Current directory is not initialized as a GameGit repository.');
    const initNow = await p.confirm({
      message: 'Would you like to initialize this directory now?',
      initialValue: true,
    });

    if (initNow && !p.isCancel(initNow)) {
      await initCommand();
    } else {
      p.outro('Goodbye!');
    }
    return;
  }

  const status = await getProjectStatus();
  
  let header = `Timeline: ${pc.cyan(pc.bold(status.currentTimeline))}`;
  if (status.currentCheckpoint) {
    header += ` | Last Checkpoint: ${pc.green(`#${status.currentCheckpoint.id}`)}`;
  }
  if (status.hasChanges) {
    header += ` | ${pc.yellow(`${status.changes.length} unsaved change(s)`)}`;
  } else {
    header += ` | ${pc.green('Clean')}`;
  }
  p.log.info(header);

  while (true) {
    const action = await p.select({
      message: 'Choose an action:',
      options: [
        { value: 'save', label: 'Save Checkpoint', hint: 'Record changes with a descriptive message' },
        { value: 'log', label: 'View Timeline & History', hint: 'Inspect checkpoints and milestones' },
        { value: 'travel', label: 'Time-Travel (Restore)', hint: 'Jump back or forward to any checkpoint' },
        { value: 'timelines', label: 'Timelines & Branches', hint: 'Switch or create branch timelines' },
        { value: 'status', label: 'Check Project Status', hint: 'See modified scenes, scripts, and assets' },
        { value: 'undo', label: 'Undo Unsaved Changes', hint: 'Discard changes since last savepoint' },
        { value: 'exit', label: 'Exit', hint: 'Quit GameGit dashboard' },
      ],
    });

    if (p.isCancel(action) || action === 'exit') {
      p.outro('Goodbye!');
      break;
    }

    console.log('');
    switch (action) {
      case 'save':
        await saveCommand();
        break;
      case 'log':
        await logCommand();
        break;
      case 'travel':
        await travelCommand();
        break;
      case 'timelines':
        await timelinesCommand();
        break;
      case 'status':
        await statusCommand();
        break;
      case 'undo':
        await undoCommand();
        break;
    }
    console.log('');
  }
}
