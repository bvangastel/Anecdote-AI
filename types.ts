export interface GeneratedImage {
  url: string;
  prompt: string;
}

export interface ImageUploadState {
  id: string;
  file: File;
  previewUrl: string;
  base64: string;
  mimeType: string;
  name: string;
}

export enum AppStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export type AspectRatio = '1:1' | '16:9' | '9:16';

export interface ImageStyle {
  id: string;
  name: string;
  description: string; // Displayed to user
  promptModifier: string; // Appended to prompt
}
