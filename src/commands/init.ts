import { join } from 'path';
import { existsSync, writeFileSync } from 'fs';
import * as p from '@clack/prompts';
import pc from 'picocolors';
import { isGitInstalled, isGitRepo, initGitRepo, createCheckpoint } from '../core/git';
import { detectGodotProject } from '../core/godot';
import { checkLfs, setupLfs } from '../core/lfs';
import { GODOT_GITIGNORE } from '../config';

export async function initCommand(options: { skipPrompts?: boolean } = {}) {
  p.intro(pc.bgCyan(pc.black(' gg init - Project Setup ')));

  const gitAvailable = await isGitInstalled();
  if (!gitAvailable) {
    p.cancel(pc.red('Git is not found in your PATH. Please install Git first.'));
    return;
  }

  const alreadyRepo = await isGitRepo();
  const godotInfo = detectGodotProject();

  if (godotInfo.isGodot) {
    p.log.info(`Found Godot project: ${pc.bold(godotInfo.projectName || 'Godot Project')} (${pc.cyan(godotInfo.engineVersionHint || 'Godot')})`);
  } else {
    p.log.warn('No project.godot detected in current directory. Setting up game dev repository.');
  }

  if (alreadyRepo) {
    p.log.info('This directory is already a Git repository.');
  } else {
    const s = p.spinner();
    s.start('Initializing Git repository (main timeline)...');
    const success = await initGitRepo();
    if (!success) {
      s.stop(pc.red('Failed to initialize Git repository.'));
      return;
    }
    s.stop(pc.green('Initialized Git repository on main timeline!'));
  }

  // 1. Setup .gitignore
  const gitignorePath = join(process.cwd(), '.gitignore');
  if (!existsSync(gitignorePath)) {
    const setupIgnore = options.skipPrompts || await p.confirm({
      message: 'Generate Godot-optimized .gitignore (ignores .godot/, .import/, build caches)?',
      initialValue: true,
    });

    if (setupIgnore) {
      writeFileSync(gitignorePath, GODOT_GITIGNORE, 'utf8');
      p.log.success('Created .gitignore for Godot.');
    }
  } else {
    p.log.info('.gitignore already exists.');
  }

  // 2. Setup Git LFS
  const lfsStatus = await checkLfs();
  if (lfsStatus.isInstalled) {
    const setupLfsOpt = options.skipPrompts || await p.confirm({
      message: 'Configure Git LFS for binary assets (.blend, .fbx, .psd, .wav, .aseprite)?',
      initialValue: true,
    });

    if (setupLfsOpt) {
      const s = p.spinner();
      s.start('Setting up Git LFS...');
      await setupLfs();
      s.stop(pc.green('Git LFS configured successfully (.gitattributes created)!'));
    }
  } else {
    p.log.warn('Git LFS is not installed on your system. Run `git lfs install` if you plan to track large assets.');
  }

  // 3. Initial Checkpoint
  const createFirstCheckpoint = options.skipPrompts || await p.confirm({
    message: 'Create initial project checkpoint now?',
    initialValue: true,
  });

  if (createFirstCheckpoint) {
    const s = p.spinner();
    s.start('Creating initial checkpoint...');
    const result = await createCheckpoint(
      godotInfo.isGodot ? `Initial checkpoint (${godotInfo.projectName})` : 'Initial project checkpoint'
    );
    if (result.success) {
      s.stop(pc.green(`Initial checkpoint created [#${result.hash}]`));
    } else {
      s.stop(pc.yellow('Could not create initial checkpoint (workspace might be empty).'));
    }
  }

  p.outro(pc.green('Project is ready! Use `gg` or `gg save` anytime to record your progress.'));
}
