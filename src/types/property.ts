export interface NearbyPlace {
  category: string;
  details: string;
}

export interface CommitmentItem {
  title: string;
  description: string;
}

export interface AmenityItem {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface CustomSectionItem {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  mediaUrl: string;
  mediaKind: 'image' | 'video' | 'document' | 'none';
  ctaLabel: string;
  ctaUrl: string;
  enabled: boolean;
}

export interface SectionVisibility {
  about: boolean;
  flats: boolean;
  amenities: boolean;
  gallery: boolean;
  uploads: boolean;
  location: boolean;
  faqs: boolean;
  contact: boolean;
}

export interface SiteContentConfig {
  pageTitle: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementLinkText: string;
  announcementLinkHref: string;
  navAboutLabel: string;
  navFlatsLabel: string;
  navGalleryLabel: string;
  navLocationLabel: string;
  navAdminLogLabel: string;
  navCtaLabel: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroPrimaryCtaLabel: string;
  heroSecondaryCtaLabel: string;
  factLabel1: string;
  factLabel2: string;
  factLabel3: string;
  factLabel4: string;
  aboutEyebrow: string;
  commitmentsHeading: string;
  environmentHeading: string;
  locationCardHeading: string;
  nearbyHeading: string;
  flatsEyebrow: string;
  flatsHeading: string;
  flatsSubtitle: string;
  flatEnquireCtaLabel: string;
  flatViewPhotosLabel: string;
  amenitiesEyebrow: string;
  amenitiesHeading: string;
  amenitiesSubtitle: string;
  galleryEyebrow: string;
  galleryHeading: string;
  uploadsEyebrow: string;
  uploadsHeading: string;
  uploadsSubtitle: string;
  locationEyebrow: string;
  locationHeading: string;
  mapShareLabel: string;
  faqEyebrow: string;
  faqHeading: string;
  faqSubtitle: string;
  contactEyebrow: string;
  contactHeading: string;
  contactSubtitle: string;
  contactSubmitLabel: string;
  contactOwnerNote: string;
  contactSuccessTitle: string;
  whatsappButtonLabel: string;
  whatsappMessage: string;
  footerNote: string;
}

export type ThemeAccentPreset = 'gold' | 'emerald' | 'terracotta' | 'slate';

export interface BuildingProfile {
  isPlaceholder?: boolean;
  buildingName: string;
  tagline: string;
  locationShort: string;
  fullAddress: string;
  aboutHeadline: string;
  aboutDescription: string;
  totalFloors: string;
  totalApartments: string;
  unitsOpenDisplay: string;
  paymentModel: string;
  environmentNote: string;
  availableApps: string;
  leasingWhatsApp: string;
  leasingPhoneDisplay: string;
  heroImageUrl: string;
  aboutImageUrl?: string;
  brandLogoUrl?: string;
  visitHours?: string;
  mapEmbedUrl: string;
  mapShareUrl?: string;
  themeAccent?: ThemeAccentPreset;
  siteContent?: Partial<SiteContentConfig>;
  sectionVisibility?: Partial<SectionVisibility>;
  customSections?: CustomSectionItem[];
  faqs?: FaqItem[];
  commitments: CommitmentItem[];
  nearbyPlaces: NearbyPlace[];
  amenities: AmenityItem[];
  updatedAt?: unknown;
}

export type FurnishingStatus = 'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished';
export type AvailabilityStatus = 'Available' | 'Reserved' | 'Rented';

export interface FlatListing {
  id: string;
  flatNumber: string;
  showFlatNumberPublicly: boolean;
  configurationLabel?: string;
  bedrooms: number;
  bathrooms: number;
  carpetAreaSqFt: number;
  monthlyRent: number;
  securityDeposit: number;
  floorNumber: string;
  furnishingStatus: FurnishingStatus;
  availabilityStatus: AvailabilityStatus;
  description: string;
  photos: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type GalleryCategory =
  | 'Building Exterior'
  | 'Living Rooms'
  | 'Bedrooms'
  | 'Kitchens'
  | 'Bathrooms'
  | 'Balconies'
  | 'Common Areas';

export interface GalleryPhoto {
  id: string;
  category: GalleryCategory;
  caption: string;
  url: string;
  storagePath?: string;
  mediaType?: 'image' | 'video';
  createdAt?: unknown;
}

export type UploadedMediaKind = 'image' | 'video' | 'audio' | 'document' | 'other';
export type UploadStorageProvider = 'firebase' | 'server' | 'external';

export interface UploadedAsset {
  id: string;
  title: string;
  description?: string;
  fileName: string;
  fileType: string;
  mediaKind: UploadedMediaKind;
  sizeBytes: number;
  url: string;
  storagePath?: string;
  storageProvider: UploadStorageProvider;
  showOnWebsite: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type VisitPreference =
  | 'Schedule In-Person Visit'
  | 'Request Video Walkthrough'
  | 'General Rental Enquiry';

export type EnquiryStatus = 'New' | 'Contacted' | 'Visit Scheduled' | 'Closed';

export interface RentalEnquiry {
  id: string;
  fullName: string;
  mobile: string;
  whatsapp?: string;
  preferredFlatId: string;
  preferredFlatLabel: string;
  visitPreference: VisitPreference;
  moveInDate: string;
  message?: string;
  status: EnquiryStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}
