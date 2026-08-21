# 🎮 GameGit (`gg`)

> A simpler, highly-interactive Git wrapper designed specifically for **Godot Engine** and **Game Development** workflows.

---

## 🌟 Why GameGit?

Standard Git was built for software source code, not the unique workflow of game developers, solo creators, and technical artists. Concepts like staging index, detached `HEAD`, commit hashes, and lost work due to dirty checkouts create unnecessary friction.

**GameGit replaces complex Git mechanics with an intuitive mental model:**
- 💾 **Checkpoints instead of Commits**: One-command saves with auto-categorized game assets.
- ⏳ **Safe Time-Travel**: Travel backwards and forwards through project history without detached HEAD nightmares.
- 🛡️ **Safety Guard Stashes**: Uncommitted work is automatically preserved in background safety stashes before any time-travel or reset.
- 🌿 **Automatic Timeline Forking**: When you travel into past checkpoints and make new saves, `gg` automatically guides you to branch into an alternate timeline (e.g. `experiment-movement`).
- 🎮 **Godot 4 & 3 Engine Aware**: Auto-generates clean `.gitignore`, sets up Git LFS for large 3D/2D/Audio assets, and checks if Godot Editor is running before file operations.
- 🕹️ **Interactive Dashboard & Fast CLI**: Run `gg` with no arguments for a rich interactive terminal menu, or use fast subcommands.

---

## 🚀 Installation & Setup

GameGit is powered by [Bun](https://bun.sh) and compiles into a standalone binary.

### Option 1: Run directly with Bun
```bash
cd D:/Code/gg
bun run dev --help
```

### Option 2: Build Standalone Binary (`gg.exe`)
```bash
bun run build
# The compiled executable will be in dist/gg.exe
```

You can add `D:\Code\gg\dist` to your system `PATH` to use `gg` from any Godot project directory in PowerShell or Terminal!

---

## 📖 Command Reference

| Command | Aliases | Description |
| :--- | :--- | :--- |
| `gg` | *none* | Open the interactive TUI dashboard (menus, status, actions) |
| `gg init` | *none* | Initialize project with Godot `.gitignore`, Git LFS & initial checkpoint |
| `gg save [msg]` | `checkpoint`, `commit` | Save current changes to a checkpoint (`-m` for milestone tag) |
| `gg log` | `timeline`, `history` | View visual checkpoint history, milestones, and timeline tree |
| `gg travel [ref]` | `restore`, `jump` | Safely time-travel / restore project to any checkpoint |
| `gg status` | *none* | Show active timeline, last save, and categorized changed assets |
| `gg timelines [name]` | `branch` | List, switch, or create alternate timelines (`-c` to create) |
| `gg undo` | `revert` | Safely revert uncommitted changes (with automatic backup stash) |

---

## 🎮 Godot Asset Categorization

When running `gg status` or `gg save`, files are automatically grouped:
- 🎬 **Scenes & Resources**: `.tscn`, `.scn`, `.res`, `.tres`
- 📜 **Scripts & Shaders**: `.gd`, `.cs`, `.gdshader`, `.shader`
- 🎨 **Art & Models**: `.png`, `.blend`, `.fbx`, `.aseprite`, `.psd`, `.svg`
- 🎵 **Audio & Music**: `.wav`, `.ogg`, `.mp3`, `.flac`
- ⚙️ **Configs**: `project.godot`, `.cfg`, `.ini`

---

## 🧪 Testing

Run the automated test suite with:
```bash
bun test
```
