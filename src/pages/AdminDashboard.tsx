import React, { useEffect, useMemo, useState } from 'react';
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
import { deleteObject, ref } from 'firebase/storage';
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
  KeyRound,
  Cloud,
  ExternalLink,
  UserCheck
} from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType, storage } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { useProperty } from '../context/PropertyContext';
import {
  DEFAULT_AMENITIES,
  DEFAULT_FAQS,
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
  const { user, isAdmin, authLoading, loginWithGoogle, logout } = useAuth();
  const {
    building,
    flats,
    gallery,
    serverUploads,
    hasLiveBuilding,
    hasLiveGallery,
    saveSiteStateToServer
  } = useProperty();

  // Admin Log Username + Password Auth state (Bearer token stored strictly in React memory)
  const [portalToken, setPortalToken] = useState<string | null>(null);
  const [loggedInUsername, setLoggedInUsername] = useState<string>('');
  const [authMode, setAuthMode] = useState<'loading' | 'unclaimed' | 'claimed' | 'env'>('loading');
  const [hasEnvPasscode, setHasEnvPasscode] = useState(false);

  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordConfirmInput, setPasswordConfirmInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  // Change credentials modal
  const [showChangeCredsModal, setShowChangeCredsModal] = useState(false);
  const [currUsernameInput, setCurrUsernameInput] = useState('');
  const [currPassInput, setCurrPassInput] = useState('');
  const [newUsernameInput, setNewUsernameInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [changeCredsMsg, setChangeCredsMsg] = useState('');

  const [tab, setTab] = useState<
    'website' | 'flats' | 'building' | 'gallery' | 'uploads' | 'enquiries'
  >('website');
  const [toast, setToast] = useState('');
  const [actionError, setActionError] = useState('');

  // Inline confirmation state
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

  // Enquiries & Firestore Uploads state
  const [enquiries, setEnquiries] = useState<RentalEnquiry[]>([]);
  const [fsUploads, setFsUploads] = useState<UploadedAsset[]>([]);

  useEffect(() => {
    setBuildingForm(building);
  }, [building]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then(
        (data: {
          mode?: 'unclaimed' | 'claimed' | 'env';
          hasEnvPasscode?: boolean;
        }) => {
          if (active) {
            setAuthMode(data.mode || 'unclaimed');
            setHasEnvPasscode(Boolean(data.hasEnvPasscode));
          }
        }
      )
      .catch(() => {
        if (active) setAuthMode('unclaimed');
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
        setFsUploads(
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

  const activeUploads = useMemo(() => {
    if (isAdmin && fsUploads.length > 0) return fsUploads;
    return serverUploads;
  }, [isAdmin, fsUploads, serverUploads]);

  const uploadedImages = useMemo(
    () => activeUploads.filter((u) => u.mediaKind === 'image'),
    [activeUploads]
  );

  const notify = (msg: string) => {
    setActionError('');
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleSetupCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const trimmedUser = usernameInput.trim();
    if (trimmedUser.length < 3) {
      setLoginError('Username must be at least 3 characters.');
      return;
    }
    if (!hasEnvPasscode && passwordInput.length < 8) {
      setLoginError('Password must be at least 8 characters.');
      return;
    }
    if (!hasEnvPasscode && passwordInput !== passwordConfirmInput) {
      setLoginError('Passwords do not match.');
      return;
    }

    setLoginBusy(true);
    try {
      const resp = await fetch('/api/admin/setup-credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: trimmedUser,
          passcode: passwordInput
        })
      });
      const data = (await resp.json()) as {
        token?: string;
        username?: string;
        mode?: 'claimed';
        error?: string;
      };
      if (!resp.ok || !data.token) {
        setLoginError(data.error || 'Could not create Admin Log login.');
        if (resp.status === 409) setAuthMode('claimed');
        return;
      }
      setPortalToken(data.token);
      setLoggedInUsername(data.username || trimmedUser);
      setAuthMode(data.mode || 'claimed');
      setPasswordInput('');
      setPasswordConfirmInput('');
    } catch {
      setLoginError('Network error while creating Admin Log login.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginBusy(true);
    try {
      const resp = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: usernameInput.trim(),
          passcode: passwordInput
        })
      });
      const data = (await resp.json()) as {
        token?: string;
        username?: string;
        error?: string;
      };
      if (!resp.ok || !data.token) {
        setLoginError(data.error || 'Invalid username or password.');
        return;
      }
      setPortalToken(data.token);
      setLoggedInUsername(data.username || usernameInput.trim());
      setPasswordInput('');
    } catch {
      setLoginError('Unable to reach server for sign-in.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleChangeCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangeCredsMsg('');
    if (newUsernameInput.trim() && newUsernameInput.trim().length < 3) {
      setChangeCredsMsg('New username must be at least 3 characters.');
      return;
    }
    if (!hasEnvPasscode && newPassInput && newPassInput.length < 8) {
      setChangeCredsMsg('New password must be at least 8 characters.');
      return;
    }
    try {
      const resp = await fetch('/api/admin/change-credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${portalToken || ''}`
        },
        body: JSON.stringify({
          currentUsername: currUsernameInput.trim(),
          currentPasscode: currPassInput,
          newUsername: newUsernameInput.trim(),
          newPasscode: newPassInput
        })
      });
      const data = (await resp.json()) as {
        token?: string;
        username?: string;
        error?: string;
      };
      if (!resp.ok || !data.token) {
        setChangeCredsMsg(data.error || 'Failed to update credentials.');
        return;
      }
      setPortalToken(data.token);
      if (data.username) setLoggedInUsername(data.username);
      setCurrUsernameInput('');
      setCurrPassInput('');
      setNewUsernameInput('');
      setNewPassInput('');
      setShowChangeCredsModal(false);
      notify('Admin Log credentials updated.');
    } catch {
      setChangeCredsMsg('Network error while updating credentials.');
    }
  };

  const handleConnectGoogleSync = async () => {
    setActionError('');
    try {
      await loginWithGoogle();
      notify('Google cloud sync connected.');
    } catch {
      setActionError('Google Sign-In was cancelled or blocked. Local Admin Log edits still work.');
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
      const res = await uploadAnyFile(file, folder, portalToken);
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
    if (!portalToken) return;
    setActionError('');

    const baseFlat = {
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
      photos: flatForm.photos.slice(0, 15)
    };

    try {
      let nextFlats: FlatListing[];
      if (editingFlatId) {
        if (isAdmin) {
          await updateDoc(doc(db, 'flats', editingFlatId), {
            ...baseFlat,
            updatedAt: serverTimestamp()
          });
        }
        nextFlats = flats.map((f) =>
          f.id === editingFlatId ? { ...f, ...baseFlat, updatedAt: Date.now() } : f
        );
        notify('Flat updated live.');
      } else {
        let newId = `flat-${Date.now()}`;
        if (isAdmin) {
          const refDoc = await addDoc(collection(db, 'flats'), {
            ...baseFlat,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
          newId = refDoc.id;
        }
        nextFlats = [
          { id: newId, ...baseFlat, createdAt: Date.now(), updatedAt: Date.now() },
          ...flats
        ];
        notify('New flat published live.');
      }

      await saveSiteStateToServer({ flats: nextFlats }, portalToken);
      setFlatForm(EMPTY_FLAT);
      setEditingFlatId(null);
    } catch (error) {
      setActionError('Could not save flat. Check numeric values and try again.');
      if (isAdmin) handleFirestoreError(error, OperationType.WRITE, 'flats');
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
      setActionError('Please enter a valid https:// or /uploads/ image URL.');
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
    if (!portalToken) return;
    try {
      if (isAdmin) {
        await updateDoc(doc(db, 'flats', flatId), {
          availabilityStatus,
          updatedAt: serverTimestamp()
        });
      }
      const nextFlats = flats.map((f) =>
        f.id === flatId ? { ...f, availabilityStatus, updatedAt: Date.now() } : f
      );
      await saveSiteStateToServer({ flats: nextFlats }, portalToken);
      notify(`Flat marked as ${availabilityStatus}.`);
    } catch (error) {
      if (isAdmin) handleFirestoreError(error, OperationType.UPDATE, `flats/${flatId}`);
    }
  };

  const handleSeedSampleFlats = async () => {
    if (!portalToken) return;
    try {
      const seeded: FlatListing[] = [];
      for (let i = 0; i < SAMPLE_FLATS_TEMPLATE.length; i += 1) {
        const item = SAMPLE_FLATS_TEMPLATE[i];
        let id = `octa-flat-${Date.now()}-${i}`;
        if (isAdmin) {
          const refDoc = await addDoc(collection(db, 'flats'), {
            ...item,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
          id = refDoc.id;
        }
        seeded.push({ id, ...item, createdAt: Date.now(), updatedAt: Date.now() });
      }
      await saveSiteStateToServer({ flats: [...seeded, ...flats] }, portalToken);
      notify('Loaded Flat 901 & Unit 02 into Admin Log.');
    } catch (error) {
      if (isAdmin) handleFirestoreError(error, OperationType.CREATE, 'flats');
    }
  };

  const saveBuildingProfileToFirestore = async (profileOverride?: BuildingProfile) => {
    if (!portalToken) return;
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
      brandLogoUrl: (source.brandLogoUrl || '').trim().slice(0, 1000),
      visitHours: (source.visitHours || '').trim().slice(0, 120),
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
      faqs: (source.faqs || DEFAULT_FAQS).slice(0, 20),
      commitments: (source.commitments || []).slice(0, 10),
      nearbyPlaces: (source.nearbyPlaces || []).slice(0, 12),
      amenities: (source.amenities || []).slice(0, 24)
    };

    try {
      await saveSiteStateToServer({ building: payload }, portalToken);

      if (isAdmin) {
        await setDoc(doc(db, 'building', 'profile'), {
          ...payload,
          updatedAt: serverTimestamp()
        });
        if (ownerNotificationEmail.trim()) {
          await setDoc(doc(db, 'privateConfig', 'notifications'), {
            ownerEmail: ownerNotificationEmail.trim().slice(0, 160),
            updatedAt: serverTimestamp()
          });
        }
      }
      notify('Whole website changes saved live!');
    } catch (error) {
      setActionError('Failed to save website settings.');
      if (isAdmin) handleFirestoreError(error, OperationType.WRITE, 'building/profile');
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
      const res = await uploadAnyFile(file, 'building', portalToken);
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
    if (!files.length || !portalToken) return;
    setUploadingGallery(true);
    setActionError('');
    try {
      const uploaded = await uploadMediaBatch(files, 'gallery');
      const newItems: GalleryPhoto[] = [];
      for (let i = 0; i < uploaded.length; i += 1) {
        const item = uploaded[i];
        const basePhoto = {
          category: galleryCategory,
          caption: galleryCaption.trim().slice(0, 160),
          url: item.url,
          storagePath: item.path,
          mediaType: item.mediaType
        };
        let id = `gal-${Date.now()}-${i}`;
        if (isAdmin) {
          const refDoc = await addDoc(collection(db, 'gallery'), {
            ...basePhoto,
            createdAt: serverTimestamp()
          });
          id = refDoc.id;
        }
        newItems.push({ id, ...basePhoto, createdAt: Date.now() });
      }
      const existingLive = hasLiveGallery ? gallery : [];
      await saveSiteStateToServer({ gallery: [...newItems, ...existingLive] }, portalToken);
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
    if (!portalToken) return;
    const trimmed = galleryUrlInput.trim();
    if (!isSafePublicUrl(trimmed)) {
      setActionError('Please enter a valid https:// or /uploads/ media URL.');
      return;
    }
    const isVid = /\.(mp4|webm|mov)(\?.*)?$/i.test(trimmed);
    const basePhoto = {
      category: galleryCategory,
      caption: galleryCaption.trim().slice(0, 160),
      url: trimmed,
      storagePath: '',
      mediaType: (isVid ? 'video' : 'image') as 'image' | 'video'
    };
    try {
      let id = `gal-${Date.now()}`;
      if (isAdmin) {
        const refDoc = await addDoc(collection(db, 'gallery'), {
          ...basePhoto,
          createdAt: serverTimestamp()
        });
        id = refDoc.id;
      }
      const existingLive = hasLiveGallery ? gallery : [];
      await saveSiteStateToServer(
        { gallery: [{ id, ...basePhoto, createdAt: Date.now() }, ...existingLive] },
        portalToken
      );
      setGalleryUrlInput('');
      setGalleryCaption('');
      notify('Gallery item added.');
    } catch (error) {
      if (isAdmin) handleFirestoreError(error, OperationType.CREATE, 'gallery');
    }
  };

  const handleUpdateGalleryCaption = async (photo: GalleryPhoto, caption: string) => {
    if (!portalToken) return;
    const clean = caption.trim().slice(0, 160);
    try {
      if (isAdmin) {
        await updateDoc(doc(db, 'gallery', photo.id), { caption: clean });
      }
      const nextGallery = gallery.map((g) =>
        g.id === photo.id ? { ...g, caption: clean } : g
      );
      await saveSiteStateToServer({ gallery: nextGallery }, portalToken);
      notify('Gallery caption updated.');
    } catch (error) {
      if (isAdmin) handleFirestoreError(error, OperationType.UPDATE, `gallery/${photo.id}`);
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
        const token = (await auth.currentUser?.getIdToken().catch(() => null)) || portalToken;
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
    if (!confirmDelete || !portalToken) return;
    const target = confirmDelete;
    setConfirmDelete(null);

    try {
      if (target.type === 'flat') {
        if (isAdmin) {
          await deleteDoc(doc(db, 'flats', target.id));
        }
        await saveSiteStateToServer(
          { flats: flats.filter((f) => f.id !== target.id) },
          portalToken
        );
        notify('Flat listing deleted.');
      } else if (target.type === 'enquiry') {
        await deleteDoc(doc(db, 'enquiries', target.id));
        notify('Enquiry deleted.');
      } else if (target.type === 'gallery') {
        const gItem = target.extra as GalleryPhoto | undefined;
        await cleanupStoredFile(gItem?.storagePath);
        if (isAdmin) {
          await deleteDoc(doc(db, 'gallery', target.id));
        }
        await saveSiteStateToServer(
          { gallery: gallery.filter((g) => g.id !== target.id) },
          portalToken
        );
        notify('Gallery item removed.');
      } else if (target.type === 'upload') {
        const uItem = target.extra as UploadedAsset | undefined;
        await cleanupStoredFile(uItem?.storagePath, uItem?.storageProvider);
        if (isAdmin) {
          await deleteDoc(doc(db, 'uploads', target.id));
        }
        await saveSiteStateToServer(
          { uploads: activeUploads.filter((u) => u.id !== target.id) },
          portalToken
        );
        notify('Uploaded file deleted.');
      }
    } catch (error) {
      if (isAdmin) {
        handleFirestoreError(error, OperationType.DELETE, `${target.type}/${target.id}`);
      }
    }
  };

  if (authLoading || authMode === 'loading') {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center text-sm text-[#4F524F]">
        Loading Admin Log...
      </div>
    );
  }

  // USERNAME + PASSWORD GATE FOR ADMIN LOG
  if (!portalToken) {
    const isUnclaimed = authMode === 'unclaimed';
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
              {isUnclaimed ? 'Set Up Admin Log Login' : 'Admin Log'}
            </h1>
            <p className="text-xs text-[#4F524F] mt-1.5 leading-relaxed">
              {isUnclaimed
                ? hasEnvPasscode
                  ? 'Your ADMIN_PASSCODE secret is set. Create your Admin Log username and enter your passcode below (or set ADMIN_USERNAME in Settings → Secrets for permanent setup).'
                  : 'Create your Admin Log username and password below (or set ADMIN_USERNAME and ADMIN_PASSCODE in Settings → Secrets for permanent access).'
                : 'Sign in with your Admin Log username and password to edit the entire website, images, text, flats, and uploads.'}
            </p>
          </div>

          {loginError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs">
              {loginError}
            </div>
          )}

          {isUnclaimed ? (
            <form onSubmit={handleSetupCredentials} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  {hasEnvPasscode ? 'Choose Admin Username *' : 'Create Username *'}
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={60}
                  autoComplete="username"
                  placeholder="e.g., octa_admin"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  {hasEnvPasscode
                    ? 'Enter Configured ADMIN_PASSCODE *'
                    : 'Create Password * (min 8 chars)'}
                </label>
                <input
                  type="password"
                  required
                  minLength={hasEnvPasscode ? 1 : 8}
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder={hasEnvPasscode ? 'Enter your secret passcode' : 'Minimum 8 characters'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              {!hasEnvPasscode && (
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Confirm Password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={passwordConfirmInput}
                    onChange={(e) => setPasswordConfirmInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loginBusy}
                className="w-full py-3 px-4 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white font-medium text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {loginBusy ? 'Creating Login...' : 'Create Login & Open Admin Log'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Username *
                </label>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="Enter admin username"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Enter admin password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loginBusy}
                className="w-full py-3 px-4 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white font-medium text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {loginBusy ? 'Signing In...' : 'Sign In to Admin Log'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      {/* Top Bar */}
      <header className="bg-[#1C1E1C] text-white border-b border-white/10 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="text-xs px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#F3EFEA] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Public Website</span>
            </Link>
            <div>
              <h1 className="font-serif text-xl sm:text-2xl whitespace-nowrap leading-none">
                Admin Log
              </h1>
              {loggedInUsername && (
                <p className="text-[11px] text-[#D4B475] hidden sm:block mt-0.5">
                  Signed in as {loggedInUsername}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isAdmin ? (
              <button
                type="button"
                onClick={handleConnectGoogleSync}
                title="Optional: Link Google Owner Account for Firestore cloud sync & tenant enquiries"
                className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-[#B68D40] hover:bg-[#936F2D] text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Cloud className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Connect Google Sync</span>
              </button>
            ) : (
              <span className="hidden md:inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 whitespace-nowrap">
                <UserCheck className="w-3.5 h-3.5" />
                <span>{user?.email}</span>
              </span>
            )}

            {authMode === 'claimed' && (
              <button
                type="button"
                onClick={() => {
                  setChangeCredsMsg('');
                  setCurrUsernameInput(loggedInUsername);
                  setShowChangeCredsModal(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Change Login</span>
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
                if (user) void logout();
              }}
              className="inline-flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-lg bg-white/10 hover:bg-red-600/80 transition-colors cursor-pointer whitespace-nowrap"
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

      {/* Change Admin Log Credentials Modal */}
      {showChangeCredsModal && (
        <div className="fixed inset-0 z-50 bg-[#1C1E1C]/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleChangeCredentials}
            className="bg-white rounded-2xl border border-[#E4DDD3] p-6 max-w-sm w-full space-y-4"
          >
            <h3 className="font-serif text-2xl text-[#1C1E1C]">Update Admin Log Login</h3>
            {changeCredsMsg && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs">
                {changeCredsMsg}
              </div>
            )}
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Current Username
              </label>
              <input
                type="text"
                required
                value={currUsernameInput}
                onChange={(e) => setCurrUsernameInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
              />
            </div>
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
                New Username (leave blank to keep current)
              </label>
              <input
                type="text"
                minLength={3}
                maxLength={60}
                value={newUsernameInput}
                onChange={(e) => setNewUsernameInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
              />
            </div>
            {!hasEnvPasscode && (
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  New Password (min 8 chars, optional)
                </label>
                <input
                  type="password"
                  minLength={8}
                  maxLength={128}
                  value={newPassInput}
                  onChange={(e) => setNewPassInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>
            )}
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowChangeCredsModal(false)}
                className="px-4 py-2 rounded-lg border border-[#E4DDD3] text-xs font-medium text-[#1C1E1C] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white text-xs font-medium cursor-pointer"
              >
                Save Credentials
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
            { id: 'website' as const, label: 'Edit Whole Website', icon: Layout },
            { id: 'flats' as const, label: `Flats (${flats.length})`, icon: Home },
            { id: 'building' as const, label: 'Building & Amenities', icon: Building2 },
            { id: 'gallery' as const, label: 'Gallery (Photos & Videos)', icon: ImageIcon },
            {
              id: 'uploads' as const,
              label: `Upload Anything (${activeUploads.length})`,
              icon: FolderUp
            },
            { id: 'enquiries' as const, label: `Enquiries (${enquiries.length})`, icon: Inbox }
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

        {/* TAB 1: EDIT WHOLE WEBSITE */}
        {tab === 'website' && (
          <WebsiteEditorTab
            buildingForm={buildingForm}
            setBuildingForm={setBuildingForm}
            onSaveProfile={saveBuildingProfileToFirestore}
            portalToken={portalToken}
            uploadedImages={uploadedImages}
            notify={notify}
            setActionError={setActionError}
          />
        )}

        {/* TAB 2: FLATS */}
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
                    placeholder="e.g., 901"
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
                    placeholder="e.g., 1st Floor"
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
                    className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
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
                    className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Area (sq.ft.)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20000}
                    value={flatForm.carpetAreaSqFt}
                    onChange={(e) =>
                      setFlatForm({ ...flatForm, carpetAreaSqFt: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Monthly Rent (INR) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={flatForm.monthlyRent}
                    onChange={(e) =>
                      setFlatForm({ ...flatForm, monthlyRent: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Security Deposit (INR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={flatForm.securityDeposit}
                    onChange={(e) =>
                      setFlatForm({ ...flatForm, securityDeposit: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Furnishing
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
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={flatForm.description}
                  onChange={(e) =>
                    setFlatForm({ ...flatForm, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-2">
                  Flat Photographs
                </label>
                <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-dashed border-[#B68D40] text-xs font-medium text-[#1C1E1C] hover:bg-[#F3EFEA] cursor-pointer">
                  <Upload className="w-4 h-4 text-[#B68D40]" />
                  <span>
                    {uploadingFlatPhotos ? 'Uploading...' : 'Upload Flat Photos'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFlatPhotoUpload}
                    className="hidden"
                  />
                </label>

                <div className="flex gap-2 mt-2">
                  <input
                    type="text"
                    placeholder="Or paste image URL"
                    value={flatPhotoUrlInput}
                    onChange={(e) => setFlatPhotoUrlInput(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-[#E4DDD3] text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddFlatPhotoUrl}
                    className="px-3 py-1.5 rounded-lg bg-[#F3EFEA] text-xs font-medium text-[#1C1E1C] cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                {flatForm.photos.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 mt-3">
                    {flatForm.photos.map((url, idx) => (
                      <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-[#E4DDD3]">
                        <SafeImage
                          src={url}
                          alt={`Flat photo ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setFlatForm({
                              ...flatForm,
                              photos: flatForm.photos.filter((_, i) => i !== idx)
                            })
                          }
                          className="absolute top-1 right-1 w-5 h-5 rounded bg-[#1C1E1C]/80 text-white text-xs flex items-center justify-center cursor-pointer"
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
                className="w-full py-3 px-4 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{editingFlatId ? 'Update Flat' : 'Publish Flat'}</span>
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              {flats.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E4DDD3] p-8 text-center space-y-4">
                  <h3 className="font-serif text-2xl text-[#1C1E1C]">
                    Manage OCTA APARTMENT Units
                  </h3>
                  <p className="text-sm text-[#4F524F] max-w-md mx-auto">
                    Your website displays Flat 901 &amp; Unit 02 by default. Load them into your editable list or add a custom flat on the left.
                  </p>
                  <button
                    type="button"
                    onClick={handleSeedSampleFlats}
                    className="px-5 py-2.5 rounded-lg bg-[#B68D40] hover:bg-[#936F2D] text-white text-xs font-medium cursor-pointer"
                  >
                    Load Flat 901 &amp; Unit 02 into Editor
                  </button>
                </div>
              ) : (
                flats.map((flat) => (
                  <div
                    key={flat.id}
                    className="bg-white rounded-2xl border border-[#E4DDD3] p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-24 h-20 rounded-xl overflow-hidden bg-[#F3EFEA] shrink-0">
                        <SafeImage
                          src={flat.photos?.[0] || ''}
                          alt={`Flat ${flat.flatNumber}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-[#936F2D]">
                          {flat.availabilityStatus} · {flat.floorNumber}
                        </div>
                        <h3 className="font-serif text-2xl text-[#1C1E1C]">
                          Flat {flat.flatNumber} ({flat.configurationLabel || `${flat.bedrooms} BHK`})
                        </h3>
                        <p className="text-xs text-[#4F524F] mt-0.5 tabular-nums">
                          {flat.monthlyRent > 0 ? `${formatINR(flat.monthlyRent)} / mo` : 'On Enquiry'} ·{' '}
                          {flat.furnishingStatus}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                      <select
                        aria-label={`Change status for Flat ${flat.flatNumber}`}
                        value={flat.availabilityStatus}
                        onChange={(e) =>
                          handleQuickFlatStatus(
                            flat.id,
                            e.target.value as AvailabilityStatus
                          )
                        }
                        className="px-3 py-1.5 rounded-lg border border-[#E4DDD3] text-xs bg-[#FAF9F6]"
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
                            carpetAreaSqFt: String(flat.carpetAreaSqFt),
                            monthlyRent: String(flat.monthlyRent),
                            securityDeposit: String(flat.securityDeposit),
                            floorNumber: flat.floorNumber,
                            furnishingStatus: flat.furnishingStatus,
                            availabilityStatus: flat.availabilityStatus,
                            description: flat.description || '',
                            photos: flat.photos || []
                          });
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

        {/* TAB 3: BUILDING & AMENITIES */}
        {tab === 'building' && (
          <form
            onSubmit={handleSaveBuilding}
            className="bg-white rounded-2xl border border-[#E4DDD3] p-6 sm:p-8 space-y-8"
          >
            {!hasLiveBuilding && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                Showing editable default OCTA APARTMENT values. Edit any field and click Save Building Settings to publish live.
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
                  value={buildingForm.leasingWhatsApp}
                  onChange={(e) =>
                    setBuildingForm({ ...buildingForm, leasingWhatsApp: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Display Phone Label (Footer)
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={buildingForm.leasingPhoneDisplay}
                  onChange={(e) =>
                    setBuildingForm({ ...buildingForm, leasingPhoneDisplay: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>
            </div>

            {isAdmin && (
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Private Owner Notification Email (Saved securely in Cloud)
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
            )}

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

        {/* TAB 4: GALLERY (PHOTOS & VIDEOS) */}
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
                  type="text"
                  placeholder="Or paste an https:// or /uploads/ photograph or video URL"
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
                        placeholder="Add caption & blur to save"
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

        {/* TAB 5: UPLOAD ANYTHING LIBRARY */}
        {tab === 'uploads' && (
          <UploadsLibraryTab
            uploads={activeUploads}
            portalToken={portalToken}
            isAdmin={isAdmin}
            onSaveServerUploads={async (nextUploads) => {
              if (!portalToken) return;
              await saveSiteStateToServer({ uploads: nextUploads }, portalToken);
            }}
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
            onAssignAsLogo={async (url) => {
              const updated = { ...buildingForm, brandLogoUrl: url };
              setBuildingForm(updated);
              await saveBuildingProfileToFirestore(updated);
            }}
            onAddToGallery={async (item) => {
              if (!portalToken) return;
              const basePhoto = {
                category: 'Building Exterior' as GalleryCategory,
                caption: item.title.slice(0, 160),
                url: item.url,
                storagePath: '',
                mediaType: (item.mediaKind === 'video' ? 'video' : 'image') as
                  | 'image'
                  | 'video'
              };
              try {
                let id = `gal-${Date.now()}`;
                if (isAdmin) {
                  const refDoc = await addDoc(collection(db, 'gallery'), {
                    ...basePhoto,
                    createdAt: serverTimestamp()
                  });
                  id = refDoc.id;
                }
                const existingLive = hasLiveGallery ? gallery : [];
                await saveSiteStateToServer(
                  { gallery: [{ id, ...basePhoto, createdAt: Date.now() }, ...existingLive] },
                  portalToken
                );
                notify(`Added "${item.title}" to Gallery.`);
              } catch (error) {
                if (isAdmin) handleFirestoreError(error, OperationType.CREATE, 'gallery');
              }
            }}
          />
        )}

        {/* TAB 6: ENQUIRIES */}
        {tab === 'enquiries' && (
          <div className="space-y-4">
            {!isAdmin ? (
              <div className="bg-white rounded-2xl border border-[#E4DDD3] p-8 sm:p-10 text-center max-w-lg mx-auto space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#F3EFEA] text-[#B68D40] flex items-center justify-center mx-auto">
                  <Cloud className="w-6 h-6" />
                </div>
                <h3 className="font-serif text-2xl text-[#1C1E1C]">
                  Connect Google Owner Sync for Tenant Enquiries
                </h3>
                <p className="text-xs sm:text-sm text-[#4F524F] leading-relaxed">
                  Prospective tenant mobile numbers and messages are stored privately in Firestore. Click below to sign in with <strong>pratikumar9119@gmail.com</strong> and view enquiries.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleConnectGoogleSync}
                    className="px-5 py-2.5 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white text-xs font-medium cursor-pointer transition-colors"
                  >
                    Connect Google (pratikumar9119@gmail.com)
                  </button>
                  <Link
                    to="/"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg border border-[#E4DDD3] text-xs font-medium text-[#1C1E1C]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View Live Site</span>
                  </Link>
                </div>
              </div>
            ) : enquiries.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E4DDD3] p-10 text-center text-sm text-[#4F524F]">
                No tenant enquiries received yet.
              </div>
            ) : (
              enquiries.map((enq) => (
                <div
                  key={enq.id}
                  className="bg-white rounded-2xl border border-[#E4DDD3] p-6 flex flex-col lg:flex-row gap-5 lg:items-center justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#936F2D]">
                        {enq.status || 'New'}
                      </span>
                      <span className="text-[#4F524F]">· {enq.visitPreference}</span>
                      <span className="text-[#4F524F]">
                        · {formatFirestoreDate(enq.createdAt)}
                      </span>
                    </div>
                    <h3 className="font-serif text-2xl text-[#1C1E1C]">
                      {enq.fullName} —{' '}
                      <span className="text-[#4F524F] font-sans text-base font-normal">
                        {enq.preferredFlatLabel}
                      </span>
                    </h3>
                    <p className="text-xs text-[#4F524F]">
                      Mobile: <strong className="text-[#1C1E1C]">{enq.mobile}</strong>
                      {enq.whatsapp ? ` · WhatsApp: ${enq.whatsapp}` : ''} · Move-in:{' '}
                      <strong className="text-[#1C1E1C]">{enq.moveInDate}</strong>
                    </p>
                    {enq.message && (
                      <p className="text-sm text-[#4F524F] pt-1 max-w-2xl">{enq.message}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <a
                      href={`tel:${enq.mobile}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4DDD3] text-xs font-medium text-[#1C1E1C] hover:border-[#1C1E1C]"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call</span>
                    </a>
                    <a
                      href={buildWhatsAppUrl(
                        enq.whatsapp || enq.mobile,
                        `Hello ${enq.fullName}, thank you for enquiring about ${enq.preferredFlatLabel} at ${building.buildingName}.`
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
      </div>
    </div>
  );
}
