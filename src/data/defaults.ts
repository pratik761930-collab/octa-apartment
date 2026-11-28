import type {
  AmenityItem,
  BuildingProfile,
  FaqItem,
  FlatListing,
  GalleryCategory,
  GalleryPhoto,
  SectionVisibility,
  SiteContentConfig,
  ThemeAccentPreset
} from '../types/property';

export const BRAND_LOGO_IMAGE = '/assets/aistudio/octa_apartment_logo_f2de9aac.jpeg';
export const HERO_EXTERIOR_IMAGE = '/assets/aistudio/octa_apartment_hero_img_01d546af.jpeg';
export const ABOUT_US_IMAGE = '/assets/aistudio/octa_apartment_1ab146e5.jpeg';
export const LIVING_ROOM_IMAGE = '/src/assets/images/flat_living_room_1795866905356.jpg';
export const MASTER_BEDROOM_IMAGE = '/src/assets/images/flat_master_bedroom_1795866905755.jpg';
export const MODULAR_KITCHEN_IMAGE = '/src/assets/images/flat_modular_kitchen_1795866905672.jpg';
export const BALCONY_LOUNGE_IMAGE = '/src/assets/images/flat_balcony_lounge_1795866905492.jpg';
export const ENTRANCE_LOBBY_IMAGE = '/src/assets/images/building_entrance_lobby_1795866905731.jpg';

export const DEFAULT_WHATSAPP_MESSAGE =
  'Hello, I found OCTA APARTMENT website and would like to enquire about renting a flat. Please share the available options.';

export const THEME_ACCENT_PALETTES: Record<
  ThemeAccentPreset,
  { label: string; accent: string; accentDark: string; accentLight: string }
> = {
  gold: {
    label: 'Temple Brass Gold (Default)',
    accent: '#B68D40',
    accentDark: '#936F2D',
    accentLight: '#D4B475'
  },
  emerald: {
    label: 'Meenakari Emerald',
    accent: '#2F5D50',
    accentDark: '#23463C',
    accentLight: '#73A697'
  },
  terracotta: {
    label: 'Jaipur Terracotta',
    accent: '#A65D43',
    accentDark: '#874832',
    accentLight: '#D18E76'
  },
  slate: {
    label: 'Sandstone & Slate',
    accent: '#3B4D61',
    accentDark: '#2A3847',
    accentLight: '#8CA3BC'
  }
};

export const DEFAULT_SECTION_VISIBILITY: SectionVisibility = {
  about: true,
  flats: true,
  amenities: true,
  gallery: true,
  uploads: true,
  location: true,
  faqs: true,
  contact: true
};

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  pageTitle: 'OCTA APARTMENT | Residential Flats for Rent in Saharsa',
  announcementEnabled: false,
  announcementText: 'Flat 901 (2.5 BHK) is open now for direct monthly lease.',
  announcementLinkText: 'Enquire Now',
  announcementLinkHref: '#contact',
  navAboutLabel: 'About',
  navFlatsLabel: 'Flats',
  navGalleryLabel: 'Gallery',
  navLocationLabel: 'Location',
  navAdminLogLabel: 'Admin Log',
  navCtaLabel: 'Schedule Visit',
  heroHeadline: 'Find Your Next Home With Us.',
  heroSubtitle: 'Comfortable living, thoughtfully designed for you.',
  heroPrimaryCtaLabel: 'Explore Available Flats',
  heroSecondaryCtaLabel: 'Contact Us',
  factLabel1: 'Building Height',
  factLabel2: 'Total Residences',
  factLabel3: 'Units Open Now',
  factLabel4: 'Rent Schedule',
  aboutEyebrow: 'About Us',
  commitmentsHeading: 'Our Commitment',
  environmentHeading: 'Residential Environment',
  locationCardHeading: 'Building Location',
  nearbyHeading: 'Nearby Conveniences & Delivery Apps',
  flatsEyebrow: 'Residences',
  flatsHeading: 'Available Flats for Rent',
  flatsSubtitle:
    'Monthly rental homes at OCTA APARTMENT with transparent terms and direct owner communication.',
  flatEnquireCtaLabel: 'Enquire Now',
  flatViewPhotosLabel: 'View Photos',
  amenitiesEyebrow: 'Building Facilities',
  amenitiesHeading: 'Amenities & Everyday Comforts',
  amenitiesSubtitle:
    'Essential facilities and local conveniences available to residents at OCTA APARTMENT.',
  galleryEyebrow: 'Visual Tour',
  galleryHeading: 'Property Photo Gallery',
  uploadsEyebrow: 'Downloads & Media',
  uploadsHeading: 'Documents, Brochures & Videos',
  uploadsSubtitle:
    'Download floor plans, rental details, or watch property media shared by the building owner.',
  locationEyebrow: 'Location & Connectivity',
  locationHeading: 'Well-Connected Neighbourhood',
  mapShareLabel: 'Open Location on Google Maps',
  faqEyebrow: 'Lease & Living Guide',
  faqHeading: 'Frequently Asked Questions',
  faqSubtitle:
    'Helpful answers about monthly rent, direct owner visits, utilities, and nearby connectivity.',
  contactEyebrow: 'Direct Owner Contact',
  contactHeading: 'Enquire or Schedule a Visit',
  contactSubtitle:
    'Share your requirements and expected move-in date. The property owner will get in touch directly.',
  contactSubmitLabel: 'Submit Enquiry',
  contactOwnerNote: 'Direct communication with the property owner.',
  contactSuccessTitle: 'Enquiry Submitted Successfully',
  whatsappButtonLabel: 'WhatsApp Us',
  whatsappMessage: DEFAULT_WHATSAPP_MESSAGE,
  footerNote: 'Direct Residential Leasing.'
};

export const DEFAULT_FAQS: FaqItem[] = [
  {
    question: 'Is there any brokerage fee to rent a flat at OCTA APARTMENT?',
    answer:
      'No. All rentals at OCTA APARTMENT are handled directly with the building owner with transparent monthly terms and zero brokerage.'
  },
  {
    question: 'How is the rent paid and what is included?',
    answer:
      'Rent is paid on a monthly basis. Contact the owner directly on WhatsApp or via the enquiry form to confirm flat availability and utility terms.'
  },
  {
    question: 'Who is OCTA APARTMENT best suited for?',
    answer:
      'Our 5-floor residential building with 8 residences is thoughtfully maintained for families and working professionals seeking a peaceful environment.'
  },
  {
    question: 'Are schools, hospitals, markets, and transport nearby?',
    answer:
      'Yes — 24-hour bus service runs along Bypass Road, Simraha, with schools, hospitals, Sitaram Chowk / Hatiya Gachi markets, and Blinkit, Zomato, JioMart, Omsent, and Flipkart Minutes delivery nearby.'
  }
];

export const GALLERY_CATEGORIES: GalleryCategory[] = [
  'Living Rooms',
  'Bedrooms',
  'Kitchens',
  'Bathrooms',
  'Balconies',
  'Common Areas'
];

export const DEFAULT_AMENITIES: AmenityItem[] = [
  {
    key: 'water',
    label: '24/7 Water Supply',
    description: 'Continuous water availability throughout the building.',
    enabled: true
  },
  {
    key: 'power',
    label: 'Electricity Support',
    description: 'Reliable power connectivity for everyday residential comfort.',
    enabled: true
  },
  {
    key: 'parking',
    label: 'Resident Parking',
    description: 'Convenient parking access within the building premises.',
    enabled: true
  },
  {
    key: 'balcony',
    label: 'Open Ventilation & Balconies',
    description: 'Thoughtfully laid out rooms with natural light and fresh air.',
    enabled: true
  },
  {
    key: 'transport',
    label: '24-Hour Main Road Bus Access',
    description: 'Round-the-clock bus transport connectivity right along the road.',
    enabled: true
  },
  {
    key: 'delivery',
    label: 'Instant Minutes Delivery Access',
    description: 'Serviceable by Blinkit, Zomato, JioMart, Omsent, and Flipkart Minutes.',
    enabled: true
  }
];

export const DEFAULT_BUILDING: BuildingProfile = {
  isPlaceholder: false,
  buildingName: 'OCTA APARTMENT',
  tagline: '5 Floor Residential Building · Saharsa',
  locationShort: 'Bypass Road, Simraha, Saharsa 852202',
  fullAddress: 'OCTA APARTMENT, Bypass Road, Simraha, Saharsa, Bihar 852202',
  aboutHeadline: 'More Than Just a Place to Live — A Place to Belong.',
  aboutDescription:
    'We believe that a home is more than four walls; it is where comfort meets convenience, where everyday moments become lasting memories, and where you feel truly at ease.\n\nOur residential property is designed to offer a comfortable, welcoming and peaceful living experience. With thoughtfully maintained spaces, essential amenities and a convenient location, we aim to make everyday life easier for our residents.\n\nWhether you are a family looking for a place to settle, a working professional seeking convenience, or someone searching for a comfortable new beginning, we want to help you find a place that feels like home.\n\nYour comfort matters. Your home starts here. We look forward to welcoming you.',
  totalFloors: '5 Floor Building',
  totalApartments: '08 Residences',
  unitsOpenDisplay: '02 Available',
  paymentModel: 'Monthly Paying · Direct Lease',
  environmentNote:
    'A welcoming residential atmosphere designed for families and working professionals seeking comfort and peace of mind.',
  availableApps: 'Blinkit, Zomato, JioMart, Omsent, Flipkart Minutes',
  leasingWhatsApp: '917250663886',
  leasingPhoneDisplay: '+91 72506 63886',
  heroImageUrl: HERO_EXTERIOR_IMAGE,
  aboutImageUrl: ABOUT_US_IMAGE,
  brandLogoUrl: BRAND_LOGO_IMAGE,
  visitHours: '9:00 AM – 7:00 PM Daily · Direct Owner Visits',
  mapEmbedUrl:
    'https://www.google.com/maps?q=OCTA+APARTMENT,+Bypass+Road,+Simraha,+Saharsa+852202&output=embed',
  mapShareUrl: 'https://share.google/SiAExYkhQvwvIbYkg',
  themeAccent: 'gold',
  siteContent: DEFAULT_SITE_CONTENT,
  sectionVisibility: DEFAULT_SECTION_VISIBILITY,
  customSections: [],
  faqs: DEFAULT_FAQS,
  commitments: [
    {
      title: 'Comfortable Living',
      description: 'Spaces designed for everyday comfort.'
    },
    {
      title: 'Trust & Transparency',
      description: 'Clear rental information and honest communication.'
    },
    {
      title: 'Convenience',
      description: 'Easy access to nearby essential facilities.'
    },
    {
      title: 'A Welcoming Environment',
      description: 'A residential atmosphere where you can feel at home.'
    }
  ],
  nearbyPlaces: [
    {
      category: 'Nearby Schools & College',
      details:
        'Bapu Bal Vikas Vidyalaya Saharsa, DAV Public School Saharsa, St. Xavious Public School Saharsa, Buddha Public School Saharsa, B.S. College Saharsa'
    },
    {
      category: 'Nearby Hospitals & Clinics',
      details:
        'Swaraj Hospital Saharsa, Kaushik Hospital (Dr. H.S. Thakur, Dr. Preeti Mishra)'
    },
    {
      category: 'Nearby Markets',
      details: 'Sitaram Chowk, Islamia Chowk, Bhavishah Chowk, Hatiya Gachi, Saharsa'
    },
    {
      category: 'Public Transport',
      details: '24-hour bus service moving through the road'
    },
    {
      category: 'Available Minutes & Delivery Apps',
      details: 'Blinkit, Zomato, JioMart, Omsent, Flipkart Minutes'
    }
  ],
  amenities: DEFAULT_AMENITIES
};

export const HALL_INTERIOR_IMAGE = '/assets/aistudio/hall_bab70288.jpeg';
export const ROOM_INTERIOR_IMAGE = '/assets/aistudio/room_daaa73d2.jpeg';
export const KITCHEN_INTERIOR_IMAGE = '/assets/aistudio/kitchen_9851e8ea.jpeg';
export const WASHROOM_INTERIOR_IMAGE = '/assets/aistudio/washroom__1b3fc334.jpeg';
export const EXIT_GATE_INTERIOR_IMAGE = '/assets/aistudio/exit_gate_flat_f88539e9.jpeg';

export const SAMPLE_FLATS_TEMPLATE: Omit<FlatListing, 'id'>[] = [
  {
    flatNumber: '901',
    showFlatNumberPublicly: true,
    configurationLabel: '2.5 BHK',
    bedrooms: 2,
    bathrooms: 2,
    carpetAreaSqFt: 0,
    monthlyRent: 8000,
    securityDeposit: 0,
    floorNumber: '1st Floor',
    furnishingStatus: 'Semi-Furnished',
    availabilityStatus: 'Available',
    description:
      'Spacious 2.5 BHK flat featuring 2 big bedrooms and 2 bathrooms on the 1st floor, semi-furnished with monthly rent payment.',
    photos: [
      HALL_INTERIOR_IMAGE,
      ROOM_INTERIOR_IMAGE,
      KITCHEN_INTERIOR_IMAGE,
      WASHROOM_INTERIOR_IMAGE,
      EXIT_GATE_INTERIOR_IMAGE
    ]
  },
  {
    flatNumber: 'Unit 02',
    showFlatNumberPublicly: false,
    configurationLabel: '2nd Unit Open',
    bedrooms: 2,
    bathrooms: 2,
    carpetAreaSqFt: 0,
    monthlyRent: 0,
    securityDeposit: 0,
    floorNumber: 'Contact for Floor',
    furnishingStatus: 'Semi-Furnished',
    availabilityStatus: 'Available',
    description:
      'Second available unit at OCTA APARTMENT. Contact the owner directly for layout details, monthly rent, and visit scheduling.',
    photos: [BALCONY_LOUNGE_IMAGE, HALL_INTERIOR_IMAGE]
  }
];

export const DEFAULT_GALLERY_PLACEHOLDERS: GalleryPhoto[] = [
  {
    id: 'octa-hall',
    category: 'Living Rooms',
    caption: 'Spacious living hall with marble-finish flooring & false ceiling',
    url: HALL_INTERIOR_IMAGE
  },
  {
    id: 'octa-room',
    category: 'Bedrooms',
    caption: 'Bright bedroom with recessed ceiling lighting & wooden window',
    url: ROOM_INTERIOR_IMAGE
  },
  {
    id: 'octa-kitchen',
    category: 'Kitchens',
    caption: 'Granite counter kitchen with sink & wooden ventilation window',
    url: KITCHEN_INTERIOR_IMAGE
  },
  {
    id: 'octa-washroom',
    category: 'Bathrooms',
    caption: 'Pedestal washbasin & tiled bathroom entrance',
    url: WASHROOM_INTERIOR_IMAGE
  },
  {
    id: 'octa-exit-gate',
    category: 'Common Areas',
    caption: 'Solid wood flat entrance door & common passage',
    url: EXIT_GATE_INTERIOR_IMAGE
  }
];
