#!/usr/bin/env bun
import { Command } from 'commander';
import { runInteractiveDashboard } from './ui/prompts';
import { initCommand } from './commands/init';
import { saveCommand } from './commands/save';
import { logCommand } from './commands/log';
import { travelCommand } from './commands/travel';
import { statusCommand } from './commands/status';
import { timelinesCommand } from './commands/timelines';
import { undoCommand } from './commands/undo';

const program = new Command();

program
  .name('gg')
  .description('GameGit - A simple, interactive Git wrapper for Godot & Game Dev')
  .version('0.1.0');

// Default action: launch interactive dashboard if no subcommands provided
program
  .action(async () => {
    await runInteractiveDashboard();
  });

program
  .command('init')
  .description('Initialize a new GameGit project with Godot .gitignore & Git LFS')
  .option('-y, --yes', 'Skip interactive questions and accept defaults')
  .action(async (options) => {
    await initCommand({ skipPrompts: options.yes });
  });

program
  .command('save [message]')
  .alias('checkpoint')
  .alias('commit')
  .description('Save your current progress into a new checkpoint')
  .option('-m, --milestone <tag>', 'Tag this save as a milestone (e.g. v0.1-alpha)')
  .action(async (message, options) => {
    await saveCommand(message, { milestone: options.milestone });
  });

program
  .command('log')
  .alias('timeline')
  .alias('history')
  .description('View project timeline, checkpoints, and milestones')
  .option('-n, --limit <number>', 'Number of checkpoints to show', '25')
  .action(async (options) => {
    await logCommand({ limit: parseInt(options.limit, 10) });
  });

program
  .command('travel [checkpoint]')
  .alias('restore')
  .alias('jump')
  .alias('checkout')
  .description('Safely time-travel / restore project to a specific checkpoint')
  .action(async (checkpoint) => {
    await travelCommand(checkpoint);
  });

program
  .command('status')
  .description('Show current timeline, checkpoint, and modified game assets/scripts')
  .action(async () => {
    await statusCommand();
  });

program
  .command('timelines [name]')
  .alias('branch')
  .alias('branches')
  .description('List, switch, or create project timelines')
  .option('-c, --create', 'Create a new timeline branch')
  .action(async (name, options) => {
    await timelinesCommand(name, { create: options.create });
  });

program
  .command('undo')
  .alias('revert')
  .description('Safely discard unsaved changes (with automatic backup stash)')
  .option('-f, --force', 'Skip confirmation prompt')
  .action(async (options) => {
    await undoCommand({ force: options.force });
  });

program.parse(process.argv);
