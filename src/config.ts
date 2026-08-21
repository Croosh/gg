export const GODOT_GITIGNORE = `# Godot 4+ & 3+ specific ignores
.godot/
.import/
export_presets.cfg

# Imported translations
*.translation

# Mono / C# specific
.mono/
[Bb]in/
[Oo]bj/
*.csproj
*.sln

# Crash logs
godot.log
godot_error.log

# Operating System files
.DS_Store
Thumbs.db
Desktop.ini
`;

export const LFS_PATTERNS = [
  // 3D Models
  '*.blend',
  '*.fbx',
  '*.obj',
  '*.dae',
  '*.gltf',
  '*.glb',
  '*.max',
  '*.mb',
  '*.ma',
  // 2D Textures & Source Graphics
  '*.psd',
  '*.ase',
  '*.aseprite',
  '*.tga',
  '*.exr',
  '*.hdr',
  '*.png',
  '*.jpg',
  '*.jpeg',
  // Audio files
  '*.wav',
  '*.ogg',
  '*.mp3',
  '*.flac',
  // Fonts & Archives
  '*.ttf',
  '*.otf',
  '*.zip',
  '*.tar.gz'
];

export function getLfsGitattributes(): string {
  return LFS_PATTERNS.map(pattern => `${pattern} filter=lfs diff=lfs merge=lfs -text`).join('\n') + '\n';
}
