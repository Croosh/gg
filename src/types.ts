export interface Checkpoint {
  id: string; // short hash or tag
  hash: string;
  message: string;
  author: string;
  date: string;
  relativeTime: string;
  isMilestone: boolean;
  milestoneTag?: string;
  branches: string[];
  isCurrent: boolean;
}

export interface Timeline {
  name: string;
  isCurrent: boolean;
  lastCheckpointMessage: string;
  lastCheckpointDate: string;
}

export type AssetCategory = 'scenes' | 'scripts' | 'art' | 'audio' | 'configs' | 'other';

export interface FileChange {
  path: string;
  status: 'added' | 'modified' | 'deleted' | 'renamed' | 'untracked';
  category: AssetCategory;
}

export interface ProjectStatus {
  isRepo: boolean;
  currentTimeline: string;
  isPastCheckpoint: boolean;
  currentCheckpoint?: Checkpoint;
  changes: FileChange[];
  hasChanges: boolean;
  isGodotProject: boolean;
  godotVersion?: string;
  godotProjectName?: string;
  safetyStashCount: number;
}
