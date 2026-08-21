import * as p from '@clack/prompts';
import pc from 'picocolors';
import { isGitRepo, getCheckpoints, getCurrentBranch } from '../core/git';
import { formatCheckpointSummary } from '../ui/formatters';

export async function logCommand(options: { limit?: number; interactive?: boolean } = {}) {
  p.intro(pc.bgMagenta(pc.black(' gg log - Project Timeline ')));

  if (!(await isGitRepo())) {
    p.cancel(pc.red('Current directory is not a Git repository.'));
    return;
  }

  const limit = options.limit || 25;
  const currentBranch = await getCurrentBranch();
  const checkpoints = await getCheckpoints(limit);

  if (checkpoints.length === 0) {
    p.log.warn('No checkpoints found in this project.');
    p.outro('Make some changes and run `gg save`.');
    return;
  }

  p.log.info(`Current Timeline: ${pc.bold(pc.cyan(currentBranch))}`);
  console.log('');

  // Print visual tree timeline
  for (let i = 0; i < checkpoints.length; i++) {
    const cp = checkpoints[i];
    const isLast = i === checkpoints.length - 1;
    const branchChar = isLast ? '└─' : '├─';
    const marker = cp.isCurrent ? pc.green('*') : (cp.isMilestone ? pc.yellow('[M]') : pc.blue('o'));

    console.log(` ${pc.dim(branchChar)} ${marker} ${formatCheckpointSummary(cp, cp.isCurrent)}`);
    if (!isLast) {
      console.log(` ${pc.dim('│')}`);
    }
  }

  console.log('');
  p.outro(`Showing ${checkpoints.length} checkpoint(s). Use ${pc.cyan('gg travel')} to restore any checkpoint.`);
}
