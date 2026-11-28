import React, { createContext, useContext, useEffect, useState } from 'react';
import { collection, doc, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import {
  DEFAULT_BUILDING,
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

interface PropertyContextValue {
  building: BuildingProfile;
  flats: FlatListing[];
  gallery: GalleryPhoto[];
  publicUploads: UploadedAsset[];
  loading: boolean;
  hasLiveBuilding: boolean;
  hasLiveGallery: boolean;
  dataError: string | null;
}

const PropertyContext = createContext<PropertyContextValue | null>(null);

export function PropertyProvider({ children }: { children: React.ReactNode }) {
  const [building, setBuilding] = useState<BuildingProfile>(DEFAULT_BUILDING);
  const [flats, setFlats] = useState<FlatListing[]>([]);
  const [gallery, setGallery] = useState<GalleryPhoto[]>(DEFAULT_GALLERY_PLACEHOLDERS);
  const [publicUploads, setPublicUploads] = useState<UploadedAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLiveBuilding, setHasLiveBuilding] = useState(false);
  const [hasLiveGallery, setHasLiveGallery] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    const unsubBuilding = onSnapshot(
      doc(db, 'building', 'profile'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<BuildingProfile>;
          const legacyShort = 'Hatiya Gachi / Sitaram Chowk Area, Saharsa, Bihar';
          const legacyFull =
            'OCTA APARTMENT, Hatiya Gachi & Sitaram Chowk Main Road, Saharsa, Bihar';
          const legacyMap =
            'https://www.google.com/maps?q=OCTA+APARTMENT,+Saharsa,+Bihar&output=embed';
          setBuilding({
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
            siteContent: {
              ...DEFAULT_SITE_CONTENT,
              ...(data.siteContent || {})
            },
            sectionVisibility: {
              ...DEFAULT_SECTION_VISIBILITY,
              ...(data.sectionVisibility || {})
            },
            customSections: data.customSections || [],
            isPlaceholder: false
          });
          setHasLiveBuilding(true);
        } else {
          setBuilding(DEFAULT_BUILDING);
          setHasLiveBuilding(false);
        }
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
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FlatListing, 'id'>)
        }));
        setFlats(list);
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
        if (!snap.empty) {
          setGallery(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<GalleryPhoto, 'id'>)
            }))
          );
          setHasLiveGallery(true);
        } else {
          setGallery(DEFAULT_GALLERY_PLACEHOLDERS);
          setHasLiveGallery(false);
        }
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
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<UploadedAsset, 'id'>)
        }));
        setPublicUploads(items);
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

  // Apply selected curated theme accent variables cleanly on root
  useEffect(() => {
    const preset = building.themeAccent || 'gold';
    const palette = THEME_ACCENT_PALETTES[preset] || THEME_ACCENT_PALETTES.gold;
    const root = document.documentElement;
    root.style.setProperty('--brand-accent', palette.accent);
    root.style.setProperty('--brand-accent-dark', palette.accentDark);
    root.style.setProperty('--brand-accent-light', palette.accentLight);
  }, [building.themeAccent]);

  return (
    <PropertyContext.Provider
      value={{
        building,
        flats,
        gallery,
        publicUploads,
        loading,
        hasLiveBuilding,
        hasLiveGallery,
        dataError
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
