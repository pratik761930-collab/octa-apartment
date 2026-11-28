import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { collection, doc, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import {
  DEFAULT_BUILDING,
  DEFAULT_FAQS,
  DEFAULT_GALLERY_PLACEHOLDERS,
  DEFAULT_SECTION_VISIBILITY,
  DEFAULT_SITE_CONTENT,
  THEME_ACCENT_PALETTES
} from '../data/defaults';
import type {
  BuildingProfile,
  FlatListing,
  GalleryPhoto,
  UploadedAsset
} from '../types/property';

export interface ServerSiteState {
  building?: Partial<BuildingProfile>;
  flats?: FlatListing[];
  gallery?: GalleryPhoto[];
  uploads?: UploadedAsset[];
  buildingUpdatedAtMs?: number;
  flatsUpdatedAtMs?: number;
  galleryUpdatedAtMs?: number;
  uploadsUpdatedAtMs?: number;
}

interface PropertyContextValue {
  building: BuildingProfile;
  flats: FlatListing[];
  gallery: GalleryPhoto[];
  publicUploads: UploadedAsset[];
  serverUploads: UploadedAsset[];
  loading: boolean;
  hasLiveBuilding: boolean;
  hasLiveGallery: boolean;
  dataError: string | null;
  refreshSiteData: () => Promise<void>;
  saveSiteStateToServer: (
    patch: Partial<Pick<ServerSiteState, 'building' | 'flats' | 'gallery' | 'uploads'>>,
    bearerToken: string
  ) => Promise<void>;
}

const PropertyContext = createContext<PropertyContextValue | null>(null);

function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts === 'object') {
    const obj = ts as { toMillis?: () => number; seconds?: number };
    if (typeof obj.toMillis === 'function') return obj.toMillis();
    if (typeof obj.seconds === 'number') return obj.seconds * 1000;
  }
  return 0;
}

function normalizeBuilding(data?: Partial<BuildingProfile> | null): BuildingProfile {
  if (!data) return DEFAULT_BUILDING;
  const legacyShort = 'Hatiya Gachi / Sitaram Chowk Area, Saharsa, Bihar';
  const legacyFull =
    'OCTA APARTMENT, Hatiya Gachi & Sitaram Chowk Main Road, Saharsa, Bihar';
  const legacyMap =
    'https://www.google.com/maps?q=OCTA+APARTMENT,+Saharsa,+Bihar&output=embed';
  const legacyHero = '/src/assets/images/hero_apartment_exterior_1795866905453.jpg';
  const legacyAbout = '/src/assets/images/building_entrance_lobby_1795866905731.jpg';

  return {
    ...DEFAULT_BUILDING,
    ...data,
    locationShort:
      !data.locationShort || data.locationShort === legacyShort
        ? DEFAULT_BUILDING.locationShort
        : data.locationShort,
    fullAddress:
      !data.fullAddress || data.fullAddress === legacyFull
        ? DEFAULT_BUILDING.fullAddress
        : data.fullAddress,
    mapEmbedUrl:
      !data.mapEmbedUrl || data.mapEmbedUrl === legacyMap
        ? DEFAULT_BUILDING.mapEmbedUrl
        : data.mapEmbedUrl,
    heroImageUrl:
      !data.heroImageUrl || data.heroImageUrl === legacyHero
        ? DEFAULT_BUILDING.heroImageUrl
        : data.heroImageUrl,
    aboutImageUrl:
      !data.aboutImageUrl || data.aboutImageUrl === legacyAbout
        ? DEFAULT_BUILDING.aboutImageUrl
        : data.aboutImageUrl,
    brandLogoUrl: !data.brandLogoUrl ? DEFAULT_BUILDING.brandLogoUrl : data.brandLogoUrl,
    siteContent: {
      ...DEFAULT_SITE_CONTENT,
      ...(data.siteContent || {})
    },
    sectionVisibility: {
      ...DEFAULT_SECTION_VISIBILITY,
      ...(data.sectionVisibility || {})
    },
    customSections: data.customSections || [],
    faqs: data.faqs && data.faqs.length > 0 ? data.faqs : DEFAULT_FAQS,
    isPlaceholder: false
  };
}

export function PropertyProvider({ children }: { children: React.ReactNode }) {
  const [fsBuildingRaw, setFsBuildingRaw] = useState<Partial<BuildingProfile> | null>(null);
  const [fsFlats, setFsFlats] = useState<FlatListing[]>([]);
  const [fsGallery, setFsGallery] = useState<GalleryPhoto[]>([]);
  const [fsPublicUploads, setFsPublicUploads] = useState<UploadedAsset[]>([]);
  const [serverState, setServerState] = useState<ServerSiteState>({});
  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const refreshSiteData = useCallback(async () => {
    try {
      const resp = await fetch('/api/site-data', { cache: 'no-store' });
      if (resp.ok) {
        const data = (await resp.json()) as ServerSiteState;
        setServerState(data || {});
      }
    } catch {
      // Ignore if offline
    }
  }, []);

  const saveSiteStateToServer = useCallback(
    async (
      patch: Partial<Pick<ServerSiteState, 'building' | 'flats' | 'gallery' | 'uploads'>>,
      bearerToken: string
    ) => {
      const resp = await fetch('/api/site-data', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bearerToken}`
        },
        body: JSON.stringify(patch)
      });
      if (!resp.ok) {
        const err = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || 'Could not save website changes.');
      }
      const resData = (await resp.json()) as { state?: ServerSiteState };
      if (resData.state) {
        setServerState(resData.state);
      } else {
        await refreshSiteData();
      }
    },
    [refreshSiteData]
  );

  useEffect(() => {
    void refreshSiteData();
  }, [refreshSiteData]);

  useEffect(() => {
    const unsubBuilding = onSnapshot(
      doc(db, 'building', 'profile'),
      (snap) => {
        setFsBuildingRaw(snap.exists() ? (snap.data() as Partial<BuildingProfile>) : null);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        setDataError('Unable to load live building profile.');
        handleFirestoreError(error, OperationType.GET, 'building/profile');
      }
    );

    const flatsQuery = query(collection(db, 'flats'), orderBy('createdAt', 'desc'));
    const unsubFlats = onSnapshot(
      flatsQuery,
      (snap) => {
        setFsFlats(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<FlatListing, 'id'>)
          }))
        );
      },
      (error) => {
        setDataError('Unable to load flat listings.');
        handleFirestoreError(error, OperationType.LIST, 'flats');
      }
    );

    const galleryQuery = query(collection(db, 'gallery'), orderBy('createdAt', 'desc'));
    const unsubGallery = onSnapshot(
      galleryQuery,
      (snap) => {
        setFsGallery(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<GalleryPhoto, 'id'>)
          }))
        );
      },
      (error) => {
        setDataError('Unable to load property gallery.');
        handleFirestoreError(error, OperationType.LIST, 'gallery');
      }
    );

    const uploadsQuery = query(
      collection(db, 'uploads'),
      where('showOnWebsite', '==', true)
    );
    const unsubUploads = onSnapshot(
      uploadsQuery,
      (snap) => {
        setFsPublicUploads(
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

    return () => {
      unsubBuilding();
      unsubFlats();
      unsubGallery();
      unsubUploads();
    };
  }, []);

  const building = useMemo(() => {
    const fsTime = toMillis(fsBuildingRaw?.updatedAt);
    const srvTime = serverState.buildingUpdatedAtMs || 0;
    if (serverState.building && (!fsBuildingRaw || srvTime >= fsTime)) {
      return normalizeBuilding(serverState.building);
    }
    if (fsBuildingRaw) {
      return normalizeBuilding(fsBuildingRaw);
    }
    return DEFAULT_BUILDING;
  }, [fsBuildingRaw, serverState.building, serverState.buildingUpdatedAtMs]);

  const hasLiveBuilding = Boolean(fsBuildingRaw || serverState.building);

  const flats = useMemo(() => {
    const fsMax = fsFlats.reduce(
      (max, f) => Math.max(max, toMillis(f.updatedAt), toMillis(f.createdAt)),
      0
    );
    const srvTime = serverState.flatsUpdatedAtMs || 0;
    if (Array.isArray(serverState.flats) && (fsFlats.length === 0 || srvTime >= fsMax)) {
      return serverState.flats;
    }
    return fsFlats;
  }, [fsFlats, serverState.flats, serverState.flatsUpdatedAtMs]);

  const gallery = useMemo(() => {
    const fsMax = fsGallery.reduce((max, g) => Math.max(max, toMillis(g.createdAt)), 0);
    const srvTime = serverState.galleryUpdatedAtMs || 0;
    const raw =
      Array.isArray(serverState.gallery) && (fsGallery.length === 0 || srvTime >= fsMax)
        ? serverState.gallery.length > 0
          ? serverState.gallery
          : DEFAULT_GALLERY_PLACEHOLDERS
        : fsGallery.length > 0
          ? fsGallery
          : DEFAULT_GALLERY_PLACEHOLDERS;
    return raw.filter(
      (g) => (g.category as string) !== 'Building Exterior' && g.id !== 'octa-exterior'
    );
  }, [fsGallery, serverState.gallery, serverState.galleryUpdatedAtMs]);

  const hasLiveGallery =
    fsGallery.length > 0 ||
    (Array.isArray(serverState.gallery) && serverState.gallery.length > 0);

  const serverUploads = useMemo(
    () => (Array.isArray(serverState.uploads) ? serverState.uploads : []),
    [serverState.uploads]
  );

  const publicUploads = useMemo(() => {
    const fsMax = fsPublicUploads.reduce(
      (max, u) => Math.max(max, toMillis(u.updatedAt), toMillis(u.createdAt)),
      0
    );
    const srvTime = serverState.uploadsUpdatedAtMs || 0;
    if (Array.isArray(serverState.uploads) && (fsPublicUploads.length === 0 || srvTime >= fsMax)) {
      return serverState.uploads.filter((u) => u.showOnWebsite);
    }
    return fsPublicUploads;
  }, [fsPublicUploads, serverState.uploads, serverState.uploadsUpdatedAtMs]);

  // Apply selected curated theme accent variables & live page title
  useEffect(() => {
    const preset = building.themeAccent || 'gold';
    const palette = THEME_ACCENT_PALETTES[preset] || THEME_ACCENT_PALETTES.gold;
    const root = document.documentElement;
    root.style.setProperty('--brand-accent', palette.accent);
    root.style.setProperty('--brand-accent-dark', palette.accentDark);
    root.style.setProperty('--brand-accent-light', palette.accentLight);

    const customTitle = building.siteContent?.pageTitle?.trim();
    if (customTitle) {
      document.title = customTitle;
    }
  }, [building.themeAccent, building.siteContent?.pageTitle]);

  return (
    <PropertyContext.Provider
      value={{
        building,
        flats,
        gallery,
        publicUploads,
        serverUploads,
        loading,
        hasLiveBuilding,
        hasLiveGallery,
        dataError,
        refreshSiteData,
        saveSiteStateToServer
      }}
    >
      {children}
    </PropertyContext.Provider>
  );
}

export function useProperty(): PropertyContextValue {
  const ctx = useContext(PropertyContext);
  if (!ctx) throw new Error('useProperty must be used inside PropertyProvider');
  return ctx;
}
