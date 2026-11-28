import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, storage } from '../firebase/config';
import { compressImageFile } from './formatters';
import type { UploadedMediaKind, UploadStorageProvider } from '../types/property';

export interface UploadResult {
  url: string;
  storagePath: string;
  storageProvider: UploadStorageProvider;
  fileName: string;
  fileType: string;
  mediaKind: UploadedMediaKind;
  sizeBytes: number;
}

export function detectMediaKind(fileType: string, fileName: string): UploadedMediaKind {
  const mime = fileType.toLowerCase();
  const ext = fileName.split('.').pop()?.toLowerCase() || '';

  if (mime.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'].includes(ext)) {
    return 'image';
  }
  if (mime.startsWith('video/') || ['mp4', 'webm', 'mov', 'm4v'].includes(ext)) {
    return 'video';
  }
  if (mime.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a'].includes(ext)) {
    return 'audio';
  }
  if (
    mime.includes('pdf') ||
    mime.includes('word') ||
    mime.includes('document') ||
    mime.includes('sheet') ||
    mime.includes('presentation') ||
    mime.includes('text/') ||
    ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv'].includes(ext)
  ) {
    return 'document';
  }
  return 'other';
}

export async function uploadAnyFile(
  file: File,
  folder = 'library',
  portalToken?: string | null
): Promise<UploadResult> {
  const mediaKind = detectMediaKind(file.type, file.name);
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');

  let uploadPayload: Blob | File = file;
  let contentType = file.type || 'application/octet-stream';

  if (mediaKind === 'image' && !file.type.includes('gif')) {
    try {
      uploadPayload = await compressImageFile(file);
      contentType = 'image/jpeg';
    } catch {
      uploadPayload = file;
    }
  }

  // Primary: Persistent Firebase Storage (when signed into Firebase owner account)
  if (auth.currentUser) {
    try {
      const storagePath = `${folder}/${Date.now()}-${safeName}`;
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, uploadPayload, { contentType });
      const url = await getDownloadURL(storageRef);
      return {
        url,
        storagePath,
        storageProvider: 'firebase',
        fileName: file.name,
        fileType: contentType,
        mediaKind,
        sizeBytes: uploadPayload.size
      };
    } catch {
      // Fall through to authenticated server upload
    }
  }

  // Fallback / Direct Admin Log Upload: Authenticated App Server Upload
  const firebaseToken = await auth.currentUser?.getIdToken().catch(() => null);
  const bearerToken = firebaseToken || portalToken || '';
  if (!bearerToken) {
    throw new Error('Admin Log sign-in required for file upload.');
  }

  const resp = await fetch('/api/uploads', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${bearerToken}`,
      'Content-Type': contentType,
      'X-File-Name': safeName
    },
    body: uploadPayload
  });

  if (!resp.ok) {
    const errBody = (await resp.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || 'Upload failed on both Firebase Storage and app server.');
  }

  const data = (await resp.json()) as { url: string; storagePath: string };
  return {
    url: data.url,
    storagePath: data.storagePath,
    storageProvider: 'server',
    fileName: file.name,
    fileType: contentType,
    mediaKind,
    sizeBytes: uploadPayload.size
  };
}
