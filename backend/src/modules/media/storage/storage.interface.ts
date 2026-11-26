export interface StorageFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface ImageVariantInfo {
  name: 'thumb' | 'medium' | 'large';
  filename: string;
  url: string;
  width: number;
  height: number;
  size: number;
  mimeType: string;
}

export interface StoredFileResult {
  id: string;
  filename: string;
  path: string;
  url: string;
  size: number;
  mimeType: string;
  width?: number;
  height?: number;
  variants?: Record<string, ImageVariantInfo>;
}

export interface ValidationResult {
  isValid: boolean;
  error?: string;
  detectedMime?: string;
  extension?: string;
}

export interface StorageService {
  saveFile(file: StorageFile, subfolder?: string): Promise<StoredFileResult>;

  deleteFile(fileUrlOrRelativePath: string): Promise<boolean>;

  validateFile(file: StorageFile): ValidationResult;
}
