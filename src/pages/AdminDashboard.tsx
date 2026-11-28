import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import {
  deleteObject,
  ref
} from 'firebase/storage';
import {
  Building2,
  Home,
  Image as ImageIcon,
  Inbox,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  Upload,
  Check,
  MessageCircle,
  Settings,
  ArrowLeft,
  Phone,
  AlertCircle,
  Layout,
  FolderUp,
  Film,
  Lock,
  KeyRound
} from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType, storage } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { useProperty } from '../context/PropertyContext';
import {
  DEFAULT_AMENITIES,
  DEFAULT_SECTION_VISIBILITY,
  DEFAULT_SITE_CONTENT,
  GALLERY_CATEGORIES,
  SAMPLE_FLATS_TEMPLATE
} from '../data/defaults';
import {
  buildWhatsAppUrl,
  formatFirestoreDate,
  formatINR,
  isSafeImageUrl,
  isSafePublicUrl
} from '../utils/formatters';
import { uploadAnyFile } from '../utils/uploadHelper';
import type {
  AvailabilityStatus,
  BuildingProfile,
  EnquiryStatus,
  FlatListing,
  FurnishingStatus,
  GalleryCategory,
  GalleryPhoto,
  RentalEnquiry,
  UploadedAsset
} from '../types/property';
import SafeImage from '../components/SafeImage';
import WebsiteEditorTab from '../components/admin/WebsiteEditorTab';
import UploadsLibraryTab from '../components/admin/UploadsLibraryTab';

interface FlatFormState {
  flatNumber: string;
  showFlatNumberPublicly: boolean;
  configurationLabel: string;
  bedrooms: number;
  bathrooms: number;
  carpetAreaSqFt: string;
  monthlyRent: string;
  securityDeposit: string;
  floorNumber: string;
  furnishingStatus: FurnishingStatus;
  availabilityStatus: AvailabilityStatus;
  description: string;
  photos: string[];
}

const EMPTY_FLAT: FlatFormState = {
  flatNumber: '',
  showFlatNumberPublicly: true,
  configurationLabel: '2.5 BHK',
  bedrooms: 2,
  bathrooms: 2,
  carpetAreaSqFt: '0',
  monthlyRent: '',
  securityDeposit: '0',
  floorNumber: '1st Floor',
  furnishingStatus: 'Semi-Furnished',
  availabilityStatus: 'Available',
  description: '',
  photos: []
};

export default function AdminDashboard() {
  const { user, isAdmin, authLoading, loginWithGoogle, loginWithEmail, logout } = useAuth();
  const { building, flats, gallery, hasLiveBuilding, hasLiveGallery } = useProperty();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showEmailLogin, setShowEmailLogin] = useState(false);
  const [authError, setAuthError] = useState('');

  // Server-verified Admin Portal Passcode state (Bearer token stored strictly in React memory)
  const [portalToken, setPortalToken] = useState<string | null>(null);
  const [passcodeMode, setPasscodeMode] = useState<'loading' | 'unclaimed' | 'claimed' | 'env'>('loading');
  const [portalPassInput, setPortalPassInput] = useState('');
  const [portalPassConfirm, setPortalPassConfirm] = useState('');
  const [passcodeError, setPasscodeError] = useState('');
  const [passcodeBusy, setPasscodeBusy] = useState(false);

  // Change password modal (for claimed passcode mode)
  const [showChangePassModal, setShowChangePassModal] = useState(false);
  const [currPassInput, setCurrPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [changePassMsg, setChangePassMsg] = useState('');

  const [tab, setTab] = useState<
    'flats' | 'enquiries' | 'building' | 'website' | 'gallery' | 'uploads'
  >('flats');
  const [toast, setToast] = useState('');
  const [actionError, setActionError] = useState('');

  // Inline confirmation state (avoids window.confirm in iFrames)
  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'flat' | 'enquiry' | 'gallery' | 'upload';
    id: string;
    label: string;
    extra?: GalleryPhoto | UploadedAsset;
  } | null>(null);

  // Flats state
  const [flatForm, setFlatForm] = useState<FlatFormState>(EMPTY_FLAT);
  const [editingFlatId, setEditingFlatId] = useState<string | null>(null);
  const [uploadingFlatPhotos, setUploadingFlatPhotos] = useState(false);
  const [flatPhotoUrlInput, setFlatPhotoUrlInput] = useState('');

  // Building state
  const [buildingForm, setBuildingForm] = useState<BuildingProfile>(building);
  const [ownerNotificationEmail, setOwnerNotificationEmail] = useState('');
  const [uploadingHero, setUploadingHero] = useState(false);

  // Gallery state
  const [galleryCategory, setGalleryCategory] = useState<GalleryCategory>(GALLERY_CATEGORIES[0]);
  const [galleryCaption, setGalleryCaption] = useState('');
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [uploadingGallery, setUploadingGallery] = useState(false);

  // Enquiries & Uploads state
  const [enquiries, setEnquiries] = useState<RentalEnquiry[]>([]);
  const [uploads, setUploads] = useState<UploadedAsset[]>([]);

  useEffect(() => {
    setBuildingForm(building);
  }, [building]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/passcode-status')
      .then((r) => r.json())
      .then((data: { mode?: 'unclaimed' | 'claimed' | 'env' }) => {
        if (active && data.mode) {
          setPasscodeMode(data.mode);
        }
      })
      .catch(() => {
        if (active) setPasscodeMode('unclaimed');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) return;

    const q = query(collection(db, 'enquiries'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setEnquiries(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<RentalEnquiry, 'id'>)
          }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'enquiries');
      }
    );

    const uploadsQ = query(collection(db, 'uploads'), orderBy('createdAt', 'desc'));
    const unsubUploads = onSnapshot(
      uploadsQ,
      (snap) => {
        setUploads(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<UploadedAsset, 'id'>)
          }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'uploads');
      }
    );

    getDoc(doc(db, 'privateConfig', 'notifications'))
      .then((snap) => {
        if (snap.exists()) {
          setOwnerNotificationEmail((snap.data().ownerEmail as string) || '');
        }
      })
      .catch(() => {});

    return () => {
      unsub();
      unsubUploads();
    };
  }, [isAdmin]);

  const notify = (msg: string) => {
    setActionError('');
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleGoogleLogin = async () => {
    setAuthError('');
    try {
      await loginWithGoogle();
    } catch {
      setAuthError('Google Sign-In was cancelled or blocked. Please try again.');
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      await loginWithEmail(email.trim(), password);
    } catch {
      setAuthError(
        'Sign-in failed. Ensure Email/Password sign-in is enabled in Firebase Console and credentials match.'
      );
    }
  };

  const handleSetupPortalPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasscodeError('');
    if (portalPassInput.length < 8) {
      setPasscodeError('Password must be at least 8 characters.');
      return;
    }
    if (portalPassInput !== portalPassConfirm) {
      setPasscodeError('Passwords do not match.');
      return;
    }
    setPasscodeBusy(true);
    try {
      const resp = await fetch('/api/admin/setup-passcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: portalPassInput })
      });
      const data = (await resp.json()) as { token?: string; error?: string; mode?: 'claimed' };
      if (!resp.ok || !data.token) {
        setPasscodeError(data.error || 'Could not set admin password.');
        if (resp.status === 409) setPasscodeMode('claimed');
        return;
      }
      setPortalToken(data.token);
      setPasscodeMode(data.mode || 'claimed');
      setPortalPassInput('');
      setPortalPassConfirm('');
    } catch {
      setPasscodeError('Network error while setting password.');
    } finally {
      setPasscodeBusy(false);
    }
  };

  const handleUnlockPortal = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasscodeError('');
    setPasscodeBusy(true);
    try {
      const resp = await fetch('/api/admin/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: portalPassInput })
      });
      const data = (await resp.json()) as { token?: string; error?: string };
      if (!resp.ok || !data.token) {
        setPasscodeError(data.error || 'Incorrect password.');
        return;
      }
      setPortalToken(data.token);
      setPortalPassInput('');
    } catch {
      setPasscodeError('Unable to reach server for verification.');
    } finally {
      setPasscodeBusy(false);
    }
  };

  const handleChangePortalPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangePassMsg('');
    if (newPassInput.length < 8) {
      setChangePassMsg('New password must be at least 8 characters.');
      return;
    }
    try {
      const resp = await fetch('/api/admin/change-passcode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${portalToken || ''}`
        },
        body: JSON.stringify({
          currentPasscode: currPassInput,
          newPasscode: newPassInput
        })
      });
      const data = (await resp.json()) as { token?: string; error?: string };
      if (!resp.ok || !data.token) {
        setChangePassMsg(data.error || 'Failed to update password.');
        return;
      }
      setPortalToken(data.token);
      setCurrPassInput('');
      setNewPassInput('');
      setShowChangePassModal(false);
      notify('Admin Portal password updated.');
    } catch {
      setChangePassMsg('Network error while updating password.');
    }
  };

  const uploadMediaBatch = async (files: File[], folder: string) => {
    const results: { url: string; path: string; mediaType: 'image' | 'video' }[] = [];
    for (const file of files) {
      if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) continue;
      if (file.size > 50 * 1024 * 1024) {
        notify(`Skipped ${file.name} (exceeds 50 MB limit)`);
        continue;
      }
      const res = await uploadAnyFile(file, folder);
      results.push({
        url: res.url,
        path: res.storagePath,
        mediaType: res.mediaKind === 'video' ? 'video' : 'image'
      });
    }
    return results;
  };

  const handleSaveFlat = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');

    const payload = {
      flatNumber: flatForm.flatNumber.trim().slice(0, 40),
      showFlatNumberPublicly: Boolean(flatForm.showFlatNumberPublicly),
      configurationLabel: flatForm.configurationLabel.trim().slice(0, 30),
      bedrooms: Number(flatForm.bedrooms),
      bathrooms: Number(flatForm.bathrooms),
      carpetAreaSqFt: Number(flatForm.carpetAreaSqFt || 0),
      monthlyRent: Number(flatForm.monthlyRent || 0),
      securityDeposit: Number(flatForm.securityDeposit || 0),
      floorNumber: flatForm.floorNumber.trim().slice(0, 40),
      furnishingStatus: flatForm.furnishingStatus,
      availabilityStatus: flatForm.availabilityStatus,
      description: flatForm.description.trim().slice(0, 1500),
      photos: flatForm.photos.slice(0, 15),
      updatedAt: serverTimestamp()
    };

    try {
      if (editingFlatId) {
        await updateDoc(doc(db, 'flats', editingFlatId), payload);
        notify('Flat updated successfully.');
      } else {
        await addDoc(collection(db, 'flats'), {
          ...payload,
          createdAt: serverTimestamp()
        });
        notify('New flat published.');
      }
      setFlatForm(EMPTY_FLAT);
      setEditingFlatId(null);
    } catch (error) {
      setActionError('Could not save flat. Check numeric values and permissions.');
      handleFirestoreError(error, OperationType.WRITE, 'flats');
    }
  };

  const handleFlatPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingFlatPhotos(true);
    setActionError('');
    try {
      const uploaded = await uploadMediaBatch(
        files.filter((f) => f.type.startsWith('image/')),
        'flats'
      );
      setFlatForm((prev) => ({
        ...prev,
        photos: [...prev.photos, ...uploaded.map((u) => u.url)].slice(0, 15)
      }));
      notify(`Uploaded ${uploaded.length} photo(s).`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingFlatPhotos(false);
    }
  };

  const handleAddFlatPhotoUrl = () => {
    const trimmed = flatPhotoUrlInput.trim();
    if (!isSafeImageUrl(trimmed)) {
      setActionError('Please enter a valid https:// image URL.');
      return;
    }
    setFlatForm((prev) => ({
      ...prev,
      photos: [...prev.photos, trimmed].slice(0, 15)
    }));
    setFlatPhotoUrlInput('');
    setActionError('');
  };

  const handleQuickFlatStatus = async (flatId: string, availabilityStatus: AvailabilityStatus) => {
    try {
      await updateDoc(doc(db, 'flats', flatId), {
        availabilityStatus,
        updatedAt: serverTimestamp()
      });
      notify(`Flat marked as ${availabilityStatus}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `flats/${flatId}`);
    }
  };

  const handleSeedSampleFlats = async () => {
    try {
      for (const item of SAMPLE_FLATS_TEMPLATE) {
        await addDoc(collection(db, 'flats'), {
          ...item,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
      notify('Inserted 2 editable sample flats.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'flats');
    }
  };

  const saveBuildingProfileToFirestore = async (profileOverride?: BuildingProfile) => {
    const source = profileOverride || buildingForm;
    setActionError('');

    const payload = {
      buildingName: source.buildingName.trim().slice(0, 120),
      tagline: source.tagline.trim().slice(0, 120),
      locationShort: source.locationShort.trim().slice(0, 140),
      fullAddress: source.fullAddress.trim().slice(0, 300),
      aboutHeadline: (source.aboutHeadline || '').trim().slice(0, 200),
      aboutDescription: source.aboutDescription.trim().slice(0, 3000),
      totalFloors: source.totalFloors.trim().slice(0, 40),
      totalApartments: source.totalApartments.trim().slice(0, 40),
      unitsOpenDisplay: (source.unitsOpenDisplay || '').trim().slice(0, 40),
      paymentModel: (source.paymentModel || '').trim().slice(0, 60),
      environmentNote: source.environmentNote.trim().slice(0, 500),
      availableApps: (source.availableApps || '').trim().slice(0, 300),
      leasingWhatsApp: source.leasingWhatsApp.trim().slice(0, 20),
      leasingPhoneDisplay: source.leasingPhoneDisplay.trim().slice(0, 60),
      heroImageUrl: source.heroImageUrl.trim().slice(0, 1000),
      aboutImageUrl: (source.aboutImageUrl || '').trim().slice(0, 1000),
      mapEmbedUrl: source.mapEmbedUrl.trim().slice(0, 1000),
      mapShareUrl: (source.mapShareUrl || '').trim().slice(0, 1000),
      themeAccent: source.themeAccent || 'gold',
      siteContent: {
        ...DEFAULT_SITE_CONTENT,
        ...(source.siteContent || {})
      },
      sectionVisibility: {
        ...DEFAULT_SECTION_VISIBILITY,
        ...(source.sectionVisibility || {})
      },
      customSections: (source.customSections || []).slice(0, 12),
      commitments: (source.commitments || []).slice(0, 10),
      nearbyPlaces: (source.nearbyPlaces || []).slice(0, 12),
      amenities: (source.amenities || []).slice(0, 24),
      updatedAt: serverTimestamp()
    };

    try {
      await setDoc(doc(db, 'building', 'profile'), payload);
      if (ownerNotificationEmail.trim()) {
        await setDoc(doc(db, 'privateConfig', 'notifications'), {
          ownerEmail: ownerNotificationEmail.trim().slice(0, 160),
          updatedAt: serverTimestamp()
        });
      }
      notify('Website & building settings published live.');
    } catch (error) {
      setActionError('Failed to save building settings.');
      handleFirestoreError(error, OperationType.WRITE, 'building/profile');
    }
  };

  const handleSaveBuilding = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveBuildingProfileToFirestore();
  };

  const handleHeroUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    setActionError('');
    try {
      const res = await uploadAnyFile(file, 'building');
      setBuildingForm((prev) => ({ ...prev, heroImageUrl: res.url }));
      notify('Hero photograph uploaded. Save Building Settings to publish.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingHero(false);
    }
  };

  const toggleAmenity = (idx: number) => {
    const updated = [...(buildingForm.amenities || DEFAULT_AMENITIES)];
    updated[idx] = { ...updated[idx], enabled: !updated[idx].enabled };
    setBuildingForm({ ...buildingForm, amenities: updated });
  };

  const updateNearby = (idx: number, field: 'category' | 'details', val: string) => {
    const updated = [...(buildingForm.nearbyPlaces || [])];
    updated[idx] = { ...updated[idx], [field]: val };
    setBuildingForm({ ...buildingForm, nearbyPlaces: updated });
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingGallery(true);
    setActionError('');
    try {
      const uploaded = await uploadMediaBatch(files, 'gallery');
      for (const item of uploaded) {
        await addDoc(collection(db, 'gallery'), {
          category: galleryCategory,
          caption: galleryCaption.trim().slice(0, 160),
          url: item.url,
          storagePath: item.path,
          mediaType: item.mediaType,
          createdAt: serverTimestamp()
        });
      }
      setGalleryCaption('');
      notify(`Uploaded ${uploaded.length} gallery item(s).`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gallery upload failed.');
    } finally {
      setUploadingGallery(false);
      e.target.value = '';
    }
  };

  const handleAddGalleryUrl = async () => {
    const trimmed = galleryUrlInput.trim();
    if (!isSafePublicUrl(trimmed)) {
      setActionError('Please enter a valid https:// media URL.');
      return;
    }
    const isVid = /\.(mp4|webm|mov)(\?.*)?$/i.test(trimmed);
    try {
      await addDoc(collection(db, 'gallery'), {
        category: galleryCategory,
        caption: galleryCaption.trim().slice(0, 160),
        url: trimmed,
        storagePath: '',
        mediaType: isVid ? 'video' : 'image',
        createdAt: serverTimestamp()
      });
      setGalleryUrlInput('');
      setGalleryCaption('');
      notify('Gallery item added.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'gallery');
    }
  };

  const handleUpdateGalleryCaption = async (photo: GalleryPhoto, caption: string) => {
    try {
      await updateDoc(doc(db, 'gallery', photo.id), {
        caption: caption.trim().slice(0, 160)
      });
      notify('Gallery caption updated.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `gallery/${photo.id}`);
    }
  };

  const handleEnquiryStatus = async (id: string, status: EnquiryStatus) => {
    try {
      await updateDoc(doc(db, 'enquiries', id), {
        status,
        updatedAt: serverTimestamp()
      });
      notify(`Enquiry marked as ${status}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `enquiries/${id}`);
    }
  };

  const cleanupStoredFile = async (
    storagePath?: string,
    provider?: 'firebase' | 'server' | 'external'
  ) => {
    if (!storagePath) return;
    if (provider === 'server' || !storagePath.includes('/')) {
      try {
        const token = await auth.currentUser?.getIdToken();
        if (token) {
          await fetch(`/api/uploads/${encodeURIComponent(storagePath)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
          });
        }
      } catch {
        // ignore cleanup failure
      }
      return;
    }
    try {
      await deleteObject(ref(storage, storagePath));
    } catch {
      // Ignore missing storage object
    }
  };

  const executeConfirmDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setConfirmDelete(null);

    try {
      if (target.type === 'flat') {
        await deleteDoc(doc(db, 'flats', target.id));
        notify('Flat listing deleted.');
      } else if (target.type === 'enquiry') {
        await deleteDoc(doc(db, 'enquiries', target.id));
        notify('Enquiry deleted.');
      } else if (target.type === 'gallery') {
        const gItem = target.extra as GalleryPhoto | undefined;
        await cleanupStoredFile(gItem?.storagePath);
        await deleteDoc(doc(db, 'gallery', target.id));
        notify('Gallery item removed.');
      } else if (target.type === 'upload') {
        const uItem = target.extra as UploadedAsset | undefined;
        await cleanupStoredFile(uItem?.storagePath, uItem?.storageProvider);
        await deleteDoc(doc(db, 'uploads', target.id));
        notify('Uploaded file deleted.');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${target.type}/${target.id}`);
    }
  };

  if (authLoading || passcodeMode === 'loading') {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center text-sm text-[#4F524F]">
        Loading Owner Portal...
      </div>
    );
  }

  if (!portalToken) {
    const isUnclaimed = passcodeMode === 'unclaimed';
    return (
      <div className="min-h-screen bg-[#F3EFEA] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-[#E4DDD3] p-8 sm:p-10 w-full max-w-md space-y-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#4F524F] hover:text-[#1C1E1C]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Property Website</span>
          </Link>

          <div>
            <div className="w-11 h-11 rounded-xl bg-[#F3EFEA] text-[#B68D40] flex items-center justify-center mb-4">
              {isUnclaimed ? <KeyRound className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <h1 className="font-serif text-3xl text-[#1C1E1C]">
              {isUnclaimed ? 'Set Admin Portal Password' : 'Enter Admin Portal Password'}
            </h1>
            <p className="text-xs text-[#4F524F] mt-1.5 leading-relaxed">
              {isUnclaimed
                ? 'No Admin Portal password has been set yet. Create your owner password below (minimum 8 characters) or set ADMIN_PASSCODE in Settings → Secrets for permanent protection.'
                : 'Enter your Admin Portal access password to unlock owner management controls.'}
            </p>
          </div>

          {passcodeError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs">
              {passcodeError}
            </div>
          )}

          {isUnclaimed ? (
            <form onSubmit={handleSetupPortalPasscode} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Create Admin Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  placeholder="Minimum 8 characters"
                  value={portalPassInput}
                  onChange={(e) => setPortalPassInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Confirm Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  placeholder="Re-enter password"
                  value={portalPassConfirm}
                  onChange={(e) => setPortalPassConfirm(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={passcodeBusy}
                className="w-full py-3 px-4 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white font-medium text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {passcodeBusy ? 'Saving...' : 'Save Password & Continue'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleUnlockPortal} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Admin Portal Password *
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter your admin password"
                  value={portalPassInput}
                  onChange={(e) => setPortalPassInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={passcodeBusy}
                className="w-full py-3 px-4 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white font-medium text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {passcodeBusy ? 'Verifying...' : 'Unlock Admin Portal'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F3EFEA] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-[#E4DDD3] p-8 sm:p-10 w-full max-w-md space-y-6">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-[#4F524F] hover:text-[#1C1E1C]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Property Website</span>
            </Link>
            <button
              type="button"
              onClick={() => setPortalToken(null)}
              className="text-xs text-[#936F2D] hover:underline cursor-pointer"
            >
              Lock Portal
            </button>
          </div>

          <div>
            <h1 className="font-serif text-3xl text-[#1C1E1C]">Verify Owner Account</h1>
            <p className="text-xs text-[#4F524F] mt-1.5 leading-relaxed">
              Portal password verified. Sign in with your authorized owner account (<strong>pratikumar9119@gmail.com</strong>) to enable live database editing.
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full py-3 px-4 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white font-medium text-sm transition-colors cursor-pointer"
          >
            Continue with Google
          </button>

          <div className="border-t border-[#E4DDD3] pt-4">
            <button
              type="button"
              onClick={() => setShowEmailLogin((v) => !v)}
              className="text-xs text-[#4F524F] hover:text-[#1C1E1C] underline cursor-pointer"
            >
              {showEmailLogin ? 'Hide Email & Password Sign-In' : 'Use Email & Password instead'}
            </button>

            {showEmailLogin && (
              <form onSubmit={handleEmailLogin} className="space-y-3 mt-4">
                <p className="text-[11px] text-[#4F524F] leading-relaxed bg-[#FAF9F6] p-2.5 rounded-lg border border-[#E4DDD3]">
                  Requires Email/Password sign-in enabled in your Firebase Console → Authentication → Sign-in method for <strong>pratikumar9119@gmail.com</strong>.
                </p>
                <input
                  type="email"
                  required
                  placeholder="Admin Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
                <input
                  type="password"
                  required
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg border border-[#1C1E1C] text-[#1C1E1C] hover:bg-[#1C1E1C] hover:text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Sign In with Password
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F3EFEA] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-[#E4DDD3] p-8 max-w-md text-center space-y-4">
          <h2 className="font-serif text-2xl text-[#1C1E1C]">Access Restricted</h2>
          <p className="text-sm text-[#4F524F] leading-relaxed">
            Signed in as <strong>{user.email}</strong>, which is not authorized as an owner administrator for this building.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              to="/"
              className="px-5 py-2.5 rounded-lg border border-[#E4DDD3] text-xs font-medium text-[#1C1E1C]"
            >
              Return Home
            </Link>
            <button
              type="button"
              onClick={logout}
              className="px-5 py-2.5 rounded-lg bg-[#1C1E1C] text-white text-xs font-medium cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      {/* Top Bar */}
      <header className="bg-[#1C1E1C] text-white border-b border-white/10 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="text-xs px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#F3EFEA] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Public Website</span>
            </Link>
            <h1 className="font-serif text-xl sm:text-2xl whitespace-nowrap hidden sm:block">
              Owner Management Dashboard
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {passcodeMode === 'claimed' && (
              <button
                type="button"
                onClick={() => {
                  setChangePassMsg('');
                  setShowChangePassModal(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Change Password</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setPortalToken(null)}
              className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lock</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPortalToken(null);
                void logout();
              }}
              className="inline-flex items-center gap-2 text-xs px-4 py-2 rounded-lg bg-white/10 hover:bg-red-600/80 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-5 py-3 rounded-lg bg-[#1C1E1C] text-white text-sm shadow-xl flex items-center gap-2 border border-[#B68D40]">
          <Check className="w-4 h-4 text-[#D4B475]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Change Admin Portal Password Modal */}
      {showChangePassModal && (
        <div className="fixed inset-0 z-50 bg-[#1C1E1C]/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleChangePortalPasscode}
            className="bg-white rounded-2xl border border-[#E4DDD3] p-6 max-w-sm w-full space-y-4"
          >
            <h3 className="font-serif text-2xl text-[#1C1E1C]">Change Portal Password</h3>
            {changePassMsg && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs">
                {changePassMsg}
              </div>
            )}
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currPassInput}
                onChange={(e) => setCurrPassInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                maxLength={128}
                value={newPassInput}
                onChange={(e) => setNewPassInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowChangePassModal(false)}
                className="px-4 py-2 rounded-lg border border-[#E4DDD3] text-xs font-medium text-[#1C1E1C] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white text-xs font-medium cursor-pointer"
              >
                Update Password
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-[#1C1E1C]/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E4DDD3] p-6 max-w-sm w-full space-y-4">
            <h3 className="font-serif text-2xl text-[#1C1E1C]">Confirm Removal</h3>
            <p className="text-sm text-[#4F524F]">
              Are you sure you want to permanently delete <strong>{confirmDelete.label}</strong>?
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-lg border border-[#E4DDD3] text-xs font-medium text-[#1C1E1C] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeConfirmDelete}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-medium cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {actionError && (
          <div className="mb-6 flex items-center gap-2.5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-2 mb-8 border-b border-[#E4DDD3] pb-4">
          {[
            { id: 'flats' as const, label: `Flats (${flats.length})`, icon: Home },
            { id: 'enquiries' as const, label: `Enquiries (${enquiries.length})`, icon: Inbox },
            { id: 'building' as const, label: 'Building & Amenities', icon: Building2 },
            { id: 'website' as const, label: 'Edit Whole Website', icon: Layout },
            { id: 'gallery' as const, label: 'Gallery (Photos & Videos)', icon: ImageIcon },
            { id: 'uploads' as const, label: `Upload Anything (${uploads.length})`, icon: FolderUp }
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'bg-[#1C1E1C] text-white'
                    : 'bg-white text-[#4F524F] border border-[#E4DDD3] hover:text-[#1C1E1C]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: FLATS */}
        {tab === 'flats' && (
          <div className="grid lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleSaveFlat}
              className="lg:col-span-5 bg-white rounded-2xl border border-[#E4DDD3] p-6 space-y-4 h-fit"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl text-[#1C1E1C]">
                  {editingFlatId ? 'Edit Flat' : 'Add New Flat'}
                </h2>
                {editingFlatId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFlatId(null);
                      setFlatForm(EMPTY_FLAT);
                    }}
                    className="text-xs text-[#4F524F] underline cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Flat Number *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    placeholder="e.g., 204"
                    value={flatForm.flatNumber}
                    onChange={(e) =>
                      setFlatForm({ ...flatForm, flatNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Floor Number *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    placeholder="e.g., 2nd Floor"
                    value={flatForm.floorNumber}
                    onChange={(e) =>
                      setFlatForm({ ...flatForm, floorNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#4F524F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={flatForm.showFlatNumberPublicly}
                  onChange={(e) =>
                    setFlatForm({
                      ...flatForm,
                      showFlatNumberPublicly: e.target.checked
                    })
                  }
                />
                <span>Display flat number publicly on website card</span>
              </label>

              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Layout Label (e.g., 2.5 BHK)
                </label>
                <input
                  type="text"
                  maxLength={30}
                  placeholder="e.g., 2.5 BHK"
                  value={flatForm.configurationLabel}
                  onChange={(e) =>
                    setFlatForm({ ...flatForm, configurationLabel: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Bedrooms
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    required
                    value={flatForm.bedrooms}
                    onChange={(e) =>
                      setFlatForm({ ...flatForm, bedrooms: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Bathrooms
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    required
                    value={flatForm.bathrooms}
                    onChange={(e) =>
                      setFlatForm({ ...flatForm, bathrooms: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Carpet (sq. ft.)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20000}
                    value={flatForm.carpetAreaSqFt}
                    onChange={(e) =>
                      setFlatForm({ ...flatForm, carpetAreaSqFt: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Monthly Rent (INR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000000}
                    required
                    value={flatForm.monthlyRent}
                    onChange={(e) =>
                      setFlatForm({ ...flatForm, monthlyRent: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Security Deposit (INR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50000000}
                    value={flatForm.securityDeposit}
                    onChange={(e) =>
                      setFlatForm({ ...flatForm, securityDeposit: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Furnishing Status
                  </label>
                  <select
                    value={flatForm.furnishingStatus}
                    onChange={(e) =>
                      setFlatForm({
                        ...flatForm,
                        furnishingStatus: e.target.value as FurnishingStatus
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
                  >
                    <option value="Unfurnished">Unfurnished</option>
                    <option value="Semi-Furnished">Semi-Furnished</option>
                    <option value="Fully Furnished">Fully Furnished</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Availability
                  </label>
                  <select
                    value={flatForm.availabilityStatus}
                    onChange={(e) =>
                      setFlatForm({
                        ...flatForm,
                        availabilityStatus: e.target.value as AvailabilityStatus
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
                  >
                    <option value="Available">Available</option>
                    <option value="Reserved">Reserved</option>
                    <option value="Rented">Rented</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Description / Highlights
                </label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={flatForm.description}
                  onChange={(e) =>
                    setFlatForm({ ...flatForm, description: e.target.value })
                  }
                  placeholder="Modular kitchen, wardrobes, balcony orientation..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              <div className="space-y-2.5">
                <label className="text-xs font-semibold text-[#1C1E1C] block">
                  Flat Photographs
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-dashed border-[#B68D40] text-xs font-medium text-[#1C1E1C] cursor-pointer hover:bg-[#F3EFEA]">
                    <Upload className="w-4 h-4 text-[#B68D40]" />
                    <span>{uploadingFlatPhotos ? 'Uploading...' : 'Upload Photos'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFlatPhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="Or paste https:// photo URL"
                    value={flatPhotoUrlInput}
                    onChange={(e) => setFlatPhotoUrlInput(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-[#E4DDD3] text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddFlatPhotoUrl}
                    className="px-3 py-1.5 rounded-lg bg-[#F3EFEA] border border-[#E4DDD3] text-xs font-medium cursor-pointer"
                  >
                    Add URL
                  </button>
                </div>

                {flatForm.photos.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {flatForm.photos.map((url, idx) => (
                      <div
                        key={idx}
                        className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#E4DDD3]"
                      >
                        <SafeImage src={url} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          aria-label="Remove photo"
                          onClick={() =>
                            setFlatForm((prev) => ({
                              ...prev,
                              photos: prev.photos.filter((_, i) => i !== idx)
                            }))
                          }
                          className="absolute top-0.5 right-0.5 bg-black/75 text-white rounded w-4 h-4 flex items-center justify-center text-xs cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{editingFlatId ? 'Update Flat Listing' : 'Publish Flat'}</span>
              </button>
            </form>

            {/* Existing Flats List */}
            <div className="lg:col-span-7 space-y-4">
              {flats.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E4DDD3] p-8 text-center space-y-4">
                  <p className="text-[#4F524F] text-sm">
                    No live flats have been saved to the database yet (the public page is showing your default OCTA APARTMENT units).
                  </p>
                  <button
                    type="button"
                    onClick={handleSeedSampleFlats}
                    className="px-5 py-2.5 rounded-lg bg-[#F3EFEA] border border-[#E4DDD3] text-xs font-semibold text-[#1C1E1C] hover:border-[#B68D40] cursor-pointer"
                  >
                    Load OCTA APARTMENT Units (Flat 901 & Unit 02) to Edit
                  </button>
                </div>
              ) : (
                flats.map((flat) => (
                  <div
                    key={flat.id}
                    className="bg-white rounded-2xl border border-[#E4DDD3] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <SafeImage
                        src={flat.photos?.[0] || ''}
                        alt={`Flat ${flat.flatNumber}`}
                        className="w-20 h-20 rounded-xl object-cover bg-[#F3EFEA] shrink-0"
                      />
                      <div>
                        <h3 className="font-serif text-xl text-[#1C1E1C]">
                          Flat {flat.flatNumber} ({flat.bedrooms} BHK)
                        </h3>
                        <p className="text-xs text-[#4F524F] tabular-nums">
                          {flat.floorNumber} · {flat.carpetAreaSqFt} sq.ft ·{' '}
                          {flat.furnishingStatus}
                        </p>
                        <p className="text-sm font-bold text-[#1C1E1C] tabular-nums mt-1">
                          {formatINR(flat.monthlyRent)} / mo{' '}
                          <span className="text-xs font-normal text-[#4F524F]">
                            (Deposit: {formatINR(flat.securityDeposit)})
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Change availability for Flat ${flat.flatNumber}`}
                        value={flat.availabilityStatus}
                        onChange={(e) =>
                          handleQuickFlatStatus(
                            flat.id,
                            e.target.value as AvailabilityStatus
                          )
                        }
                        className="px-3 py-1.5 rounded-lg border border-[#E4DDD3] text-xs font-medium bg-[#FAF9F6]"
                      >
                        <option value="Available">Available</option>
                        <option value="Reserved">Reserved</option>
                        <option value="Rented">Rented</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingFlatId(flat.id);
                          setFlatForm({
                            flatNumber: flat.flatNumber,
                            showFlatNumberPublicly: flat.showFlatNumberPublicly,
                            configurationLabel: flat.configurationLabel || `${flat.bedrooms} BHK`,
                            bedrooms: flat.bedrooms,
                            bathrooms: flat.bathrooms,
                            carpetAreaSqFt: String(flat.carpetAreaSqFt ?? 0),
                            monthlyRent: String(flat.monthlyRent ?? 0),
                            securityDeposit: String(flat.securityDeposit ?? 0),
                            floorNumber: flat.floorNumber,
                            furnishingStatus: flat.furnishingStatus,
                            availabilityStatus: flat.availabilityStatus,
                            description: flat.description || '',
                            photos: flat.photos || []
                          });
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="p-2 rounded-lg border border-[#E4DDD3] hover:border-[#B68D40] text-[#1C1E1C] cursor-pointer"
                        title="Edit flat"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            type: 'flat',
                            id: flat.id,
                            label: `Flat ${flat.flatNumber}`
                          })
                        }
                        className="p-2 rounded-lg border border-[#E4DDD3] hover:border-red-400 text-red-600 cursor-pointer"
                        title="Delete flat"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 2: ENQUIRIES */}
        {tab === 'enquiries' && (
          <div className="space-y-4">
            {enquiries.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E4DDD3] p-10 text-center text-[#4F524F] text-sm">
                No rental enquiries received yet.
              </div>
            ) : (
              enquiries.map((enq) => (
                <div
                  key={enq.id}
                  className="bg-white rounded-2xl border border-[#E4DDD3] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#4F524F]">
                      <h3 className="font-serif text-2xl text-[#1C1E1C] mr-1">
                        {enq.fullName}
                      </h3>
                      <span className="font-semibold text-[#936F2D]">
                        {enq.status || 'New'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatFirestoreDate(enq.createdAt)}
                      </span>
                    </div>

                    <p className="text-sm text-[#1C1E1C]">
                      <strong>Flat:</strong> {enq.preferredFlatLabel} ·{' '}
                      <strong>Move-in:</strong> {enq.moveInDate} ·{' '}
                      <strong>Request:</strong> {enq.visitPreference}
                    </p>
                    <p className="text-xs text-[#4F524F] tabular-nums">
                      Mobile: <strong>{enq.mobile}</strong>
                      {enq.whatsapp ? ` · WhatsApp: ${enq.whatsapp}` : ''}
                    </p>
                    {enq.message && (
                      <p className="text-sm text-[#4F524F] border-t border-[#E4DDD3] pt-2.5 mt-2.5">
                        {enq.message}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={`tel:${enq.mobile}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4DDD3] text-[#1C1E1C] hover:border-[#1C1E1C] text-xs font-medium"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call</span>
                    </a>

                    <a
                      href={buildWhatsAppUrl(
                        enq.whatsapp || enq.mobile,
                        `Hello ${enq.fullName}, thank you for your enquiry regarding ${enq.preferredFlatLabel}.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#25D366] text-white text-xs font-medium"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>

                    <select
                      aria-label={`Update status for ${enq.fullName}`}
                      value={enq.status || 'New'}
                      onChange={(e) =>
                        handleEnquiryStatus(enq.id, e.target.value as EnquiryStatus)
                      }
                      className="px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs bg-[#FAF9F6]"
                    >
                      <option value="New">New</option>
                      <option value="Contacted">Contacted</option>
                      <option value="Visit Scheduled">Visit Scheduled</option>
                      <option value="Closed">Closed</option>
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          type: 'enquiry',
                          id: enq.id,
                          label: `enquiry from ${enq.fullName}`
                        })
                      }
                      className="p-2 rounded-lg border border-[#E4DDD3] hover:border-red-400 text-red-600 cursor-pointer"
                      title="Delete enquiry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: BUILDING & AMENITIES */}
        {tab === 'building' && (
          <form
            onSubmit={handleSaveBuilding}
            className="bg-white rounded-2xl border border-[#E4DDD3] p-6 sm:p-8 space-y-8"
          >
            {!hasLiveBuilding && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                Showing editable default template values. Replace these fields with your actual building information and save to publish live.
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-5">
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Building Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={buildingForm.buildingName}
                  onChange={(e) =>
                    setBuildingForm({ ...buildingForm, buildingName: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Tagline
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={buildingForm.tagline}
                  onChange={(e) =>
                    setBuildingForm({ ...buildingForm, tagline: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Short Location (Hero) *
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={buildingForm.locationShort}
                  onChange={(e) =>
                    setBuildingForm({ ...buildingForm, locationShort: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Full Address *
                </label>
                <input
                  type="text"
                  required
                  maxLength={300}
                  value={buildingForm.fullAddress}
                  onChange={(e) =>
                    setBuildingForm({ ...buildingForm, fullAddress: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Total Floors *
                </label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={buildingForm.totalFloors}
                  onChange={(e) =>
                    setBuildingForm({ ...buildingForm, totalFloors: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Total Apartments *
                </label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={buildingForm.totalApartments}
                  onChange={(e) =>
                    setBuildingForm({ ...buildingForm, totalApartments: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Units Open Now Display
                </label>
                <input
                  type="text"
                  maxLength={40}
                  placeholder="e.g., 02 Available"
                  value={buildingForm.unitsOpenDisplay || ''}
                  onChange={(e) =>
                    setBuildingForm({ ...buildingForm, unitsOpenDisplay: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Rent Schedule / Payment Model
                </label>
                <input
                  type="text"
                  maxLength={60}
                  placeholder="e.g., Monthly Paying · Direct Lease"
                  value={buildingForm.paymentModel || ''}
                  onChange={(e) =>
                    setBuildingForm({ ...buildingForm, paymentModel: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Leasing WhatsApp Number (91 + 10 digits)
                </label>
                <input
                  type="text"
                  maxLength={20}
                  placeholder="9198XXXXXXXX"
                  value={buildingForm.leasingWhatsApp}
                  onChange={(e) =>
                    setBuildingForm({ ...buildingForm, leasingWhatsApp: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Private Owner Email (Enquiry Alerts Only)
                </label>
                <input
                  type="email"
                  maxLength={160}
                  placeholder="owner@example.com (never shown publicly)"
                  value={ownerNotificationEmail}
                  onChange={(e) => setOwnerNotificationEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                About Headline
              </label>
              <input
                type="text"
                maxLength={200}
                value={buildingForm.aboutHeadline || ''}
                onChange={(e) =>
                  setBuildingForm({ ...buildingForm, aboutHeadline: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                About the Building *
              </label>
              <textarea
                rows={5}
                required
                maxLength={3000}
                value={buildingForm.aboutDescription}
                onChange={(e) =>
                  setBuildingForm({ ...buildingForm, aboutDescription: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Available Minutes / Delivery Apps
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={buildingForm.availableApps || ''}
                  onChange={(e) =>
                    setBuildingForm({ ...buildingForm, availableApps: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Residential Environment Note
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={buildingForm.environmentNote}
                  onChange={(e) =>
                    setBuildingForm({ ...buildingForm, environmentNote: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Google Maps Share Link (Open in Maps Button)
                </label>
                <input
                  type="url"
                  maxLength={1000}
                  placeholder="https://share.google/..."
                  value={buildingForm.mapShareUrl || ''}
                  onChange={(e) =>
                    setBuildingForm({ ...buildingForm, mapShareUrl: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Google Maps Embed URL (Interactive Map Frame)
                </label>
                <input
                  type="url"
                  maxLength={1000}
                  value={buildingForm.mapEmbedUrl}
                  onChange={(e) =>
                    setBuildingForm({ ...buildingForm, mapEmbedUrl: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Hero Building Photo
              </label>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-dashed border-[#B68D40] text-xs font-medium cursor-pointer hover:bg-[#F3EFEA]">
                  <Upload className="w-4 h-4 text-[#B68D40]" />
                  <span>{uploadingHero ? 'Uploading...' : 'Upload Hero Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleHeroUpload}
                    className="hidden"
                  />
                </label>
                {buildingForm.heroImageUrl && (
                  <SafeImage
                    src={buildingForm.heroImageUrl}
                    alt="Hero preview"
                    className="w-16 h-10 object-cover rounded-lg border border-[#E4DDD3]"
                  />
                )}
              </div>
            </div>

            {/* Our Commitment Editor */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-serif text-xl text-[#1C1E1C]">Our Commitment</h3>
                <button
                  type="button"
                  onClick={() =>
                    setBuildingForm({
                      ...buildingForm,
                      commitments: [
                        ...(buildingForm.commitments || []),
                        { title: 'New Commitment', description: '' }
                      ].slice(0, 10)
                    })
                  }
                  className="text-xs px-3 py-1.5 rounded-lg border border-[#E4DDD3] hover:border-[#B68D40] text-[#1C1E1C] cursor-pointer"
                >
                  + Add Point
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {(buildingForm.commitments || []).map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E4DDD3] space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => {
                          const updated = [...(buildingForm.commitments || [])];
                          updated[idx] = { ...updated[idx], title: e.target.value };
                          setBuildingForm({ ...buildingForm, commitments: updated });
                        }}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-[#E4DDD3] bg-white text-xs font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const updated = (buildingForm.commitments || []).filter(
                            (_, i) => i !== idx
                          );
                          setBuildingForm({ ...buildingForm, commitments: updated });
                        }}
                        className="text-xs text-red-600 px-2 py-1 cursor-pointer"
                        title="Remove"
                      >
                        ×
                      </button>
                    </div>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => {
                        const updated = [...(buildingForm.commitments || [])];
                        updated[idx] = { ...updated[idx], description: e.target.value };
                        setBuildingForm({ ...buildingForm, commitments: updated });
                      }}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E4DDD3] bg-white text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-serif text-xl text-[#1C1E1C]">
                  Nearby Schools, Hospitals, Markets, Transport & Apps
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setBuildingForm({
                      ...buildingForm,
                      nearbyPlaces: [
                        ...(buildingForm.nearbyPlaces || []),
                        { category: 'Nearby Landmark', details: '' }
                      ].slice(0, 12)
                    })
                  }
                  className="text-xs px-3 py-1.5 rounded-lg border border-[#E4DDD3] hover:border-[#B68D40] text-[#1C1E1C] cursor-pointer"
                >
                  + Add Landmark Group
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {(buildingForm.nearbyPlaces || []).map((place, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E4DDD3] space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={place.category}
                        onChange={(e) => updateNearby(idx, 'category', e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-[#E4DDD3] bg-white text-xs font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const updated = (buildingForm.nearbyPlaces || []).filter(
                            (_, i) => i !== idx
                          );
                          setBuildingForm({ ...buildingForm, nearbyPlaces: updated });
                        }}
                        className="text-xs text-red-600 px-2 py-1 cursor-pointer"
                        title="Remove"
                      >
                        ×
                      </button>
                    </div>
                    <input
                      type="text"
                      value={place.details}
                      onChange={(e) => updateNearby(idx, 'details', e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E4DDD3] bg-white text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-serif text-xl text-[#1C1E1C]">
                  Available Facilities & Amenities
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setBuildingForm({
                      ...buildingForm,
                      amenities: [
                        ...(buildingForm.amenities || DEFAULT_AMENITIES),
                        {
                          key: `custom-${Date.now()}`,
                          label: 'New Facility',
                          description: '',
                          enabled: true
                        }
                      ].slice(0, 24)
                    })
                  }
                  className="text-xs px-3 py-1.5 rounded-lg border border-[#E4DDD3] hover:border-[#B68D40] text-[#1C1E1C] cursor-pointer"
                >
                  + Add Amenity
                </button>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(buildingForm.amenities || DEFAULT_AMENITIES).map((item, idx) => (
                  <div
                    key={item.key || idx}
                    className={`p-3.5 rounded-xl border space-y-2 ${
                      item.enabled
                        ? 'bg-[#F3EFEA] border-[#B68D40]'
                        : 'bg-white border-[#E4DDD3] opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs font-medium text-[#1C1E1C] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(item.enabled)}
                          onChange={() => toggleAmenity(idx)}
                        />
                        <span>Show on website</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = (buildingForm.amenities || DEFAULT_AMENITIES).filter(
                            (_, i) => i !== idx
                          );
                          setBuildingForm({ ...buildingForm, amenities: updated });
                        }}
                        className="text-xs text-red-600 px-1.5 cursor-pointer"
                        title="Remove amenity"
                      >
                        ×
                      </button>
                    </div>
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => {
                        const updated = [...(buildingForm.amenities || DEFAULT_AMENITIES)];
                        updated[idx] = { ...updated[idx], label: e.target.value };
                        setBuildingForm({ ...buildingForm, amenities: updated });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4DDD3] bg-white text-xs font-semibold"
                    />
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => {
                        const updated = [...(buildingForm.amenities || DEFAULT_AMENITIES)];
                        updated[idx] = { ...updated[idx], description: e.target.value };
                        setBuildingForm({ ...buildingForm, amenities: updated });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4DDD3] bg-white text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="px-7 py-3 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white font-medium text-sm transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              <span>Save Building Settings</span>
            </button>
          </form>
        )}

        {/* TAB 4: EDIT WHOLE WEBSITE */}
        {tab === 'website' && (
          <WebsiteEditorTab
            buildingForm={buildingForm}
            setBuildingForm={setBuildingForm}
            onSaveProfile={saveBuildingProfileToFirestore}
            notify={notify}
            setActionError={setActionError}
          />
        )}

        {/* TAB 5: GALLERY (PHOTOS & VIDEOS) */}
        {tab === 'gallery' && (
          <div className="space-y-8">
            <div className="bg-white rounded-2xl border border-[#E4DDD3] p-6 space-y-4">
              <h2 className="font-serif text-2xl text-[#1C1E1C]">
                Upload Property Photographs & Videos
              </h2>

              <div className="grid sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Category
                  </label>
                  <select
                    value={galleryCategory}
                    onChange={(e) =>
                      setGalleryCategory(e.target.value as GalleryCategory)
                    }
                    className="w-full px-3 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                  >
                    {GALLERY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Caption (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    placeholder="e.g., East-facing balcony or living room tour"
                    value={galleryCaption}
                    onChange={(e) => setGalleryCaption(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                  />
                </div>

                <label className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white text-sm font-medium cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>{uploadingGallery ? 'Uploading...' : 'Select Photos / Videos'}</span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#E4DDD3]">
                <input
                  type="url"
                  placeholder="Or paste an https:// photograph or video URL to add directly"
                  value={galleryUrlInput}
                  onChange={(e) => setGalleryUrlInput(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddGalleryUrl}
                  className="px-4 py-2 rounded-lg bg-[#F3EFEA] border border-[#E4DDD3] text-xs font-medium text-[#1C1E1C] cursor-pointer"
                >
                  Add Media URL
                </button>
              </div>
            </div>

            {!hasLiveGallery && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                The public gallery currently displays sample architectural placeholders. Upload your own property photographs or videos above to replace them automatically.
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {gallery.map((photo) => (
                <div
                  key={photo.id}
                  className="bg-white rounded-2xl overflow-hidden border border-[#E4DDD3]"
                >
                  <div className="relative aspect-[4/3] bg-[#1C1E1C]">
                    {photo.mediaType === 'video' ? (
                      <video
                        src={photo.url}
                        controls
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <SafeImage
                        src={photo.url}
                        alt={photo.caption || photo.category}
                        className="w-full h-full object-cover"
                      />
                    )}
                    {hasLiveGallery && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            type: 'gallery',
                            id: photo.id,
                            label: photo.caption || photo.category,
                            extra: photo
                          })
                        }
                        className="absolute top-2 right-2 p-2 rounded-lg bg-white/95 text-red-600 shadow hover:bg-red-50 cursor-pointer"
                        title="Delete item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="p-3 space-y-1.5">
                    <span className="text-xs text-[#936F2D] font-semibold inline-flex items-center gap-1">
                      {photo.mediaType === 'video' && <Film className="w-3 h-3" />}
                      <span>{photo.category}</span>
                    </span>
                    {hasLiveGallery ? (
                      <input
                        type="text"
                        defaultValue={photo.caption || ''}
                        placeholder="Add caption & press Enter"
                        onBlur={(e) => {
                          if (e.target.value !== (photo.caption || '')) {
                            void handleUpdateGalleryCaption(photo, e.target.value);
                          }
                        }}
                        className="w-full px-2 py-1 rounded border border-[#E4DDD3] text-xs text-[#1C1E1C]"
                      />
                    ) : (
                      <p className="text-xs text-[#1C1E1C] truncate">
                        {photo.caption || '—'}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: UPLOAD ANYTHING LIBRARY */}
        {tab === 'uploads' && (
          <UploadsLibraryTab
            uploads={uploads}
            notify={notify}
            setActionError={setActionError}
            onRequestDelete={(item) =>
              setConfirmDelete({
                type: 'upload',
                id: item.id,
                label: item.title || item.fileName,
                extra: item
              })
            }
            onAssignAsHero={async (url) => {
              const updated = { ...buildingForm, heroImageUrl: url };
              setBuildingForm(updated);
              await saveBuildingProfileToFirestore(updated);
            }}
            onAssignAsAbout={async (url) => {
              const updated = { ...buildingForm, aboutImageUrl: url };
              setBuildingForm(updated);
              await saveBuildingProfileToFirestore(updated);
            }}
            onAddToGallery={async (item) => {
              try {
                await addDoc(collection(db, 'gallery'), {
                  category: 'Building Exterior',
                  caption: item.title.slice(0, 160),
                  url: item.url,
                  storagePath: '',
                  mediaType: item.mediaKind === 'video' ? 'video' : 'image',
                  createdAt: serverTimestamp()
                });
                notify(`Added "${item.title}" to Gallery.`);
              } catch (error) {
                handleFirestoreError(error, OperationType.CREATE, 'gallery');
              }
            }}
          />
        )}
      </div>
    </div>
  );
}
