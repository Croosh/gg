import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { categorizePath, isGitRepo, initGitRepo, createCheckpoint, getFileChanges, getCheckpoints, createAndSwitchTimeline, travelToCheckpoint } from '../src/core/git';
import { detectGodotProject } from '../src/core/godot';

describe('Asset Categorization', () => {
  it('categorizes scene files correctly', () => {
    expect(categorizePath('scenes/player.tscn')).toBe('scenes');
    expect(categorizePath('levels/level1.scn')).toBe('scenes');
    expect(categorizePath('resources/stats.tres')).toBe('scenes');
  });

  it('categorizes code and script files correctly', () => {
    expect(categorizePath('scripts/player.gd')).toBe('scripts');
    expect(categorizePath('scripts/Enemy.cs')).toBe('scripts');
    expect(categorizePath('shaders/water.gdshader')).toBe('scripts');
  });

  it('categorizes art and textures correctly', () => {
    expect(categorizePath('art/player.png')).toBe('art');
    expect(categorizePath('models/character.blend')).toBe('art');
    expect(categorizePath('models/tree.fbx')).toBe('art');
    expect(categorizePath('sprites/boss.aseprite')).toBe('art');
  });

  it('categorizes audio files correctly', () => {
    expect(categorizePath('audio/jump.wav')).toBe('audio');
    expect(categorizePath('music/theme.ogg')).toBe('audio');
  });
});

describe('Godot Project Detection', () => {
  let testDir: string;

  beforeEach(() => {
    testDir = mkdtempSync(join(tmpdir(), 'gg-godot-test-'));
  });

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true });
  });

  it('detects Godot 4 project correctly', () => {
    const godotProjectContent = `
config_version=5

[application]

config/name="Awesome Game"
config/features=PackedStringArray("4.3", "Forward Plus")
`;
    writeFileSync(join(testDir, 'project.godot'), godotProjectContent, 'utf8');

    const info = detectGodotProject(testDir);
    expect(info.isGodot).toBe(true);
    expect(info.projectName).toBe('Awesome Game');
    expect(info.configVersion).toBe(5);
    expect(info.engineVersionHint).toBe('Godot 4.x');
  });
});

describe('Git Engine & Checkpoints in Temp Repo', () => {
  let testRepoDir: string;

  beforeEach(async () => {
    testRepoDir = mkdtempSync(join(tmpdir(), 'gg-git-test-'));
    await initGitRepo(testRepoDir);
    // configure dummy user for test repo commits
    await Bun.spawn(['git', 'config', 'user.name', 'GG Tester'], { cwd: testRepoDir }).exited;
    await Bun.spawn(['git', 'config', 'user.email', 'tester@gamegit.dev'], { cwd: testRepoDir }).exited;
  });

  afterEach(() => {
    rmSync(testRepoDir, { recursive: true, force: true });
  });

  it('detects git repo and tracks file changes', async () => {
    expect(await isGitRepo(testRepoDir)).toBe(true);

    writeFileSync(join(testRepoDir, 'main.tscn'), '[gd_scene format=3]', 'utf8');
    writeFileSync(join(testRepoDir, 'player.gd'), 'extends CharacterBody2D', 'utf8');

    const changes = await getFileChanges(testRepoDir);
    expect(changes.length).toBe(2);

    const cpResult = await createCheckpoint('Initial save', 'v0.1', testRepoDir);
    expect(cpResult.success).toBe(true);

    const history = await getCheckpoints(5, testRepoDir);
    expect(history.length).toBe(1);
    expect(history[0].message).toBe('Initial save');
    expect(history[0].isMilestone).toBe(true);
    expect(history[0].milestoneTag).toBe('v0.1');
  });

  it('handles time-travel and branching', async () => {
    writeFileSync(join(testRepoDir, 'save1.txt'), 'version 1', 'utf8');
    await createCheckpoint('Savepoint 1', undefined, testRepoDir);

    writeFileSync(join(testRepoDir, 'save2.txt'), 'version 2', 'utf8');
    await createCheckpoint('Savepoint 2', undefined, testRepoDir);

    const history = await getCheckpoints(5, testRepoDir);
    expect(history.length).toBe(2);

    const firstCp = history[1]; // Savepoint 1
    const travelRes = await travelToCheckpoint(firstCp.hash, testRepoDir);
    expect(travelRes.success).toBe(true);

    // Create branch from past
    const branchRes = await createAndSwitchTimeline('past-experiment', testRepoDir);
    expect(branchRes).toBe(true);

    writeFileSync(join(testRepoDir, 'save3.txt'), 'version 3 in new timeline', 'utf8');
    const newCp = await createCheckpoint('Savepoint in branch', undefined, testRepoDir);
    expect(newCp.success).toBe(true);
  });
});
