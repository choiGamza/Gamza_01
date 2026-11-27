export type FileTargetType = 'NOTICE' | 'PROJECT' | 'PROFILE' | 'APPROVAL' | 'CHAT';

export interface UploadedFileItem {
  id: number;
  targetType: FileTargetType | string;
  targetId: string;
  originalName: string;
  contentType: string;
  fileSize: number;
  fileSizeLabel: string;
  image: boolean;
  url: string;
  downloadUrl: string;
  uploaderId: string;
  uploaderName: string;
  createdAt: string;
}
