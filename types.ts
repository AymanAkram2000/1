export interface UploadedImage {
  base64: string;
  mimeType: string;
}

export interface GeneratedResult {
  imageUrl: string | null;
  text: string | null;
}

export type Framing = 'full-body' | 'half-body';
export type AspectRatio = '1:1' | '9:16' | '16:9' | '4:3' | '3:4';

export type BackgroundInput = { type: 'text'; value: string } | { type: 'image'; value: UploadedImage | null };
export type StyleInput = { type: 'text'; value: string } | { type: 'image'; value: UploadedImage | null };