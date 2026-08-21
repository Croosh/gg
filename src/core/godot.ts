import { join } from 'path';
import { existsSync, readFileSync } from 'fs';

export interface GodotInfo {
  isGodot: boolean;
  projectName?: string;
  configVersion?: number;
  engineVersionHint?: string;
  projectFilePath?: string;
}

export function detectGodotProject(dir: string = process.cwd()): GodotInfo {
  const godot4Path = join(dir, 'project.godot');
  const godot2Path = join(dir, 'engine.cfg');

  if (existsSync(godot4Path)) {
    const content = readFileSync(godot4Path, 'utf8');
    let projectName = 'Godot Project';
    let configVersion = 5; // Default for Godot 4

    const nameMatch = content.match(/config\/name="([^"]+)"/);
    if (nameMatch) {
      projectName = nameMatch[1];
    }

    const versionMatch = content.match(/config_version=(\d+)/);
    if (versionMatch) {
      configVersion = parseInt(versionMatch[1], 10);
    }

    const engineVersionHint = configVersion >= 5 ? 'Godot 4.x' : 'Godot 3.x';

    return {
      isGodot: true,
      projectName,
      configVersion,
      engineVersionHint,
      projectFilePath: godot4Path,
    };
  }

  if (existsSync(godot2Path)) {
    return {
      isGodot: true,
      projectName: 'Legacy Godot Project',
      configVersion: 2,
      engineVersionHint: 'Godot 2.x',
      projectFilePath: godot2Path,
    };
  }

  return { isGodot: false };
}

export async function isGodotRunning(): Promise<boolean> {
  try {
    if (process.platform === 'win32') {
      const proc = Bun.spawn(['tasklist', '/FO', 'CSV', '/NH'], {
        stdout: 'pipe',
        stderr: 'pipe',
      });
      const output = await new Response(proc.stdout).text();
      return /godot/i.test(output);
    } else {
      const proc = Bun.spawn(['ps', '-ax'], {
        stdout: 'pipe',
        stderr: 'pipe',
      });
      const output = await new Response(proc.stdout).text();
      return /godot/i.test(output);
    }
  } catch {
    return false;
  }
}
