import * as p from '@clack/prompts';
import pc from 'picocolors';
import { isGitRepo, getFileChanges, discardAllChanges } from '../core/git';
import { formatFileChange } from '../ui/formatters';

export async function undoCommand(options: { force?: boolean } = {}) {
  p.intro(pc.bgRed(pc.black(' gg undo - Discard Unsaved Changes ')));

  if (!(await isGitRepo())) {
    p.cancel(pc.red('Current directory is not a Git repository.'));
    return;
  }

  const changes = await getFileChanges();
  if (changes.length === 0) {
    p.log.info('Workspace is clean. There are no unsaved changes to undo.');
    p.outro('Nothing changed.');
    return;
  }

  p.log.warn(pc.yellow(`Found ${changes.length} unsaved file(s) that will be discarded:`));
  for (const change of changes.slice(0, 8)) {
    console.log(`  ${formatFileChange(change)}`);
  }
  if (changes.length > 8) {
    console.log(pc.dim(`  ... and ${changes.length - 8} more files`));
  }

  p.log.info(pc.cyan('A safety backup stash will be automatically created before discarding.'));

  const confirm = options.force || await p.confirm({
    message: pc.red('Are you sure you want to discard all unsaved changes and revert to the last checkpoint?'),
    initialValue: false,
  });

  if (!confirm || p.isCancel(confirm)) {
    p.cancel('Undo cancelled. Your changes are safe.');
    return;
  }

  const s = p.spinner();
  s.start('Discarding changes and preserving safety backup...');
  await discardAllChanges();
  s.stop(pc.green('Workspace reverted to last checkpoint!'));

  p.outro('Undo complete.');
}
