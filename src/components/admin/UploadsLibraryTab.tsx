import React, { useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import {
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Film,
  Image as ImageIcon,
  Music,
  Trash2,
  Upload,
  File as FileIcon
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../firebase/config';
import { detectMediaKind, uploadAnyFile } from '../../utils/uploadHelper';
import { formatFileSize, formatFirestoreDate, isSafePublicUrl } from '../../utils/formatters';
import type { UploadedAsset } from '../../types/property';
import SafeImage from '../SafeImage';

interface UploadsLibraryTabProps {
  uploads: UploadedAsset[];
  portalToken: string | null;
  isAdmin: boolean;
  onSaveServerUploads: (next: UploadedAsset[]) => Promise<void>;
  notify: (msg: string) => void;
  setActionError: (msg: string) => void;
  onRequestDelete: (item: UploadedAsset) => void;
  onAssignAsHero: (url: string) => Promise<void>;
  onAssignAsAbout: (url: string) => Promise<void>;
  onAssignAsLogo: (url: string) => Promise<void>;
  onAddToGallery: (item: UploadedAsset) => Promise<void>;
}

export default function UploadsLibraryTab({
  uploads,
  portalToken,
  isAdmin,
  onSaveServerUploads,
  notify,
  setActionError,
  onRequestDelete,
  onAssignAsHero,
  onAssignAsAbout,
  onAssignAsLogo,
  onAddToGallery
}: UploadsLibraryTabProps) {
  const [titleInput, setTitleInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [showPublicly, setShowPublicly] = useState(true);
  const [externalUrl, setExternalUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploading(true);
    setActionError('');
    let count = 0;
    const addedItems: UploadedAsset[] = [];

    try {
      for (const file of files) {
        const res = await uploadAnyFile(file, 'uploads', portalToken);
        const cleanTitle =
          files.length === 1 && titleInput.trim()
            ? titleInput.trim().slice(0, 160)
            : file.name.replace(/\.[^/.]+$/, '').slice(0, 160) || file.name.slice(0, 160);

        const baseRecord = {
          title: cleanTitle,
          description: descInput.trim().slice(0, 500),
          fileName: res.fileName.slice(0, 200),
          fileType: res.fileType.slice(0, 120),
          mediaKind: res.mediaKind,
          sizeBytes: res.sizeBytes,
          url: res.url.slice(0, 1000),
          storagePath: res.storagePath.slice(0, 400),
          storageProvider: res.storageProvider,
          showOnWebsite: showPublicly
        };

        let docId = `up-${Date.now()}-${count}`;
        if (isAdmin) {
          const refDoc = await addDoc(collection(db, 'uploads'), {
            ...baseRecord,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
          docId = refDoc.id;
        }
        addedItems.push({
          id: docId,
          ...baseRecord,
          createdAt: Date.now(),
          updatedAt: Date.now()
        });
        count += 1;
      }

      if (addedItems.length > 0) {
        await onSaveServerUploads([...addedItems, ...uploads]);
      }

      setTitleInput('');
      setDescInput('');
      notify(`Uploaded ${count} file(s) successfully.`);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to upload one or more files.'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddExternalUrl = async () => {
    const trimmed = externalUrl.trim();
    if (!isSafePublicUrl(trimmed)) {
      setActionError('Please enter a valid https:// file or media URL.');
      return;
    }

    const guessedName = trimmed.split('/').pop()?.split('?')[0] || 'external-file';
    const mediaKind = detectMediaKind('', guessedName);

    const baseRecord = {
      title: (titleInput.trim() || guessedName).slice(0, 160),
      description: descInput.trim().slice(0, 500),
      fileName: guessedName.slice(0, 200),
      fileType: 'application/octet-stream',
      mediaKind,
      sizeBytes: 0,
      url: trimmed.slice(0, 1000),
      storagePath: '',
      storageProvider: 'external' as const,
      showOnWebsite: showPublicly
    };

    try {
      let docId = `ext-${Date.now()}`;
      if (isAdmin) {
        const refDoc = await addDoc(collection(db, 'uploads'), {
          ...baseRecord,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        docId = refDoc.id;
      }
      await onSaveServerUploads([
        { id: docId, ...baseRecord, createdAt: Date.now(), updatedAt: Date.now() },
        ...uploads
      ]);
      setExternalUrl('');
      setTitleInput('');
      setDescInput('');
      notify('External file link added to library.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'uploads');
    }
  };

  const handleToggleWebsiteVisibility = async (item: UploadedAsset) => {
    const nextVal = !item.showOnWebsite;
    try {
      if (isAdmin) {
        await updateDoc(doc(db, 'uploads', item.id), {
          showOnWebsite: nextVal,
          updatedAt: serverTimestamp()
        });
      }
      await onSaveServerUploads(
        uploads.map((u) => (u.id === item.id ? { ...u, showOnWebsite: nextVal } : u))
      );
      notify(
        nextVal
          ? `"${item.title}" is now visible on your public website.`
          : `"${item.title}" hidden from public website.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `uploads/${item.id}`);
    }
  };

  const handleCopyUrl = async (url: string) => {
    try {
      const full = url.startsWith('/') ? `${window.location.origin}${url}` : url;
      await navigator.clipboard.writeText(full);
      notify('File URL copied to clipboard.');
    } catch {
      notify('Copy the URL directly from the link button.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Upload Box */}
      <div className="bg-white rounded-2xl border border-[#E4DDD3] p-6 space-y-5">
        <div>
          <h2 className="font-serif text-2xl text-[#1C1E1C]">
            Upload Any File, Photo, Video, PDF or Brochure
          </h2>
          <p className="text-xs text-[#4F524F] mt-1">
            Upload images, walkthrough videos, logos, floor plans, PDFs, or audio. Assign any image directly as Hero Photo, About Photo, Brand Logo, or Gallery item.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
              Display Title (Optional — defaults to filename)
            </label>
            <input
              type="text"
              maxLength={160}
              placeholder="e.g., Floor Plan PDF or Building Video Tour"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
              Short Description (Optional)
            </label>
            <input
              type="text"
              maxLength={500}
              placeholder="e.g., 1st floor 2.5 BHK layout and monthly terms"
              value={descInput}
              onChange={(e) => setDescInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1E1C] cursor-pointer">
          <input
            type="checkbox"
            checked={showPublicly}
            onChange={(e) => setShowPublicly(e.target.checked)}
          />
          <span>Publish directly on website (Visitors can view / download)</span>
        </label>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <label className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white text-sm font-medium cursor-pointer transition-colors">
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : 'Select Any File(s) to Upload'}</span>
            <input
              type="file"
              multiple
              onChange={handleFilesSelected}
              className="hidden"
            />
          </label>

          <div className="flex-1 flex gap-2">
            <input
              type="url"
              placeholder="Or paste any https:// file, PDF, or video URL"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-xs"
            />
            <button
              type="button"
              onClick={handleAddExternalUrl}
              className="px-4 py-2.5 rounded-lg bg-[#F3EFEA] border border-[#E4DDD3] hover:border-[#B68D40] text-xs font-medium text-[#1C1E1C] cursor-pointer whitespace-nowrap"
            >
              Add Link
            </button>
          </div>
        </div>
      </div>

      {/* Uploaded Files List */}
      {uploads.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E4DDD3] p-10 text-center text-sm text-[#4F524F]">
          No files uploaded yet. Upload photos, videos, PDFs, or brochures above to manage them here.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {uploads.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-[#E4DDD3] overflow-hidden flex flex-col justify-between"
            >
              <div>
                {item.mediaKind === 'image' ? (
                  <div className="aspect-[16/10] bg-[#F3EFEA] overflow-hidden">
                    <SafeImage
                      src={item.url}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : item.mediaKind === 'video' ? (
                  <div className="aspect-[16/10] bg-[#1C1E1C]">
                    <video
                      src={item.url}
                      controls
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="p-5 pb-0 flex items-center justify-between">
                    <div className="w-10 h-10 rounded-lg bg-[#F3EFEA] text-[#B68D40] flex items-center justify-center">
                      {item.mediaKind === 'audio' ? (
                        <Music className="w-5 h-5" />
                      ) : item.mediaKind === 'document' ? (
                        <FileText className="w-5 h-5" />
                      ) : (
                        <FileIcon className="w-5 h-5" />
                      )}
                    </div>
                    <span className="text-[11px] font-medium text-[#4F524F] uppercase">
                      {item.fileName.split('.').pop() || item.mediaKind}
                    </span>
                  </div>
                )}

                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#4F524F]">
                    <span className="inline-flex items-center gap-1 text-[#936F2D] font-medium capitalize">
                      {item.mediaKind === 'image' && <ImageIcon className="w-3.5 h-3.5" />}
                      {item.mediaKind === 'video' && <Film className="w-3.5 h-3.5" />}
                      <span>{item.mediaKind}</span>
                    </span>
                    <span className="tabular-nums">
                      {item.sizeBytes > 0 ? formatFileSize(item.sizeBytes) : 'External'} ·{' '}
                      {formatFirestoreDate(item.createdAt)}
                    </span>
                  </div>

                  <h3 className="font-serif text-xl text-[#1C1E1C] leading-snug">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="text-xs text-[#4F524F] line-clamp-2">{item.description}</p>
                  )}
                </div>
              </div>

              <div className="px-5 pb-5 space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleWebsiteVisibility(item)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      item.showOnWebsite
                        ? 'bg-[#F3EFEA] border-[#B68D40] text-[#1C1E1C]'
                        : 'bg-white border-[#E4DDD3] text-[#4F524F]'
                    }`}
                  >
                    {item.showOnWebsite ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                    <span>{item.showOnWebsite ? 'Shown on Site' : 'Private'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyUrl(item.url)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E4DDD3] text-xs text-[#1C1E1C] hover:border-[#B68D40] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </button>

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E4DDD3] text-xs text-[#1C1E1C] hover:border-[#B68D40]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => onRequestDelete(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E4DDD3] hover:border-red-400 text-xs text-red-600 cursor-pointer ml-auto"
                    title="Delete file"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {(item.mediaKind === 'image' || item.mediaKind === 'video') && (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#E4DDD3]">
                    {item.mediaKind === 'image' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onAssignAsHero(item.url)}
                          className="text-[11px] px-2.5 py-1 rounded bg-[#FAF9F6] border border-[#E4DDD3] hover:border-[#B68D40] text-[#1C1E1C] cursor-pointer"
                        >
                          Set as Hero Photo
                        </button>
                        <button
                          type="button"
                          onClick={() => onAssignAsAbout(item.url)}
                          className="text-[11px] px-2.5 py-1 rounded bg-[#FAF9F6] border border-[#E4DDD3] hover:border-[#B68D40] text-[#1C1E1C] cursor-pointer"
                        >
                          Set as About Photo
                        </button>
                        <button
                          type="button"
                          onClick={() => onAssignAsLogo(item.url)}
                          className="text-[11px] px-2.5 py-1 rounded bg-[#FAF9F6] border border-[#E4DDD3] hover:border-[#B68D40] text-[#1C1E1C] cursor-pointer"
                        >
                          Set as Logo
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onAddToGallery(item)}
                      className="text-[11px] px-2.5 py-1 rounded bg-[#FAF9F6] border border-[#E4DDD3] hover:border-[#B68D40] text-[#1C1E1C] cursor-pointer"
                    >
                      Add to Gallery
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
