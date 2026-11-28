import { DEFAULT_BUILDING, DEFAULT_SITE_CONTENT, DEFAULT_WHATSAPP_MESSAGE } from './defaults';
import type { SiteLanguage } from '../context/LanguageContext';
import type {
  AmenityItem,
  AvailabilityStatus,
  BuildingProfile,
  CommitmentItem,
  FaqItem,
  FlatListing,
  FurnishingStatus,
  GalleryCategory,
  GalleryPhoto,
  NearbyPlace,
  SiteContentConfig
} from '../types/property';

export const HI_SITE_CONTENT: SiteContentConfig = {
  pageTitle: 'ऑक्टा अपार्टमेंट | सहरसा में किराए के आवासीय फ्लैट्स',
  announcementEnabled: DEFAULT_SITE_CONTENT.announcementEnabled,
  announcementText: 'फ्लैट 901 (2.5 BHK) अब सीधे मासिक किराए के लिए उपलब्ध है।',
  announcementLinkText: 'अभी पूछताछ करें',
  announcementLinkHref: '#contact',
  navAboutLabel: 'हमारे बारे में',
  navFlatsLabel: 'फ्लैट्स',
  navGalleryLabel: 'गैलरी',
  navLocationLabel: 'लोकेशन',
  navAdminLogLabel: 'एडमिन लॉग',
  navCtaLabel: 'विज़िट बुक करें',
  heroHeadline: 'अपने नए घर की तलाश हमारे साथ पूरी करें।',
  heroSubtitle: 'आपके परिवार के लिए सुकून, सुविधा और अपनेपन से सजा आरामदायक आवास।',
  heroPrimaryCtaLabel: 'उपलब्ध फ्लैट देखें',
  heroSecondaryCtaLabel: 'संपर्क करें',
  factLabel1: 'भवन की ऊंचाई',
  factLabel2: 'कुल आवास',
  factLabel3: 'उपलब्ध फ्लैट',
  factLabel4: 'किराया व्यवस्था',
  aboutEyebrow: 'हमारे बारे में',
  commitmentsHeading: 'हमारी प्रतिबद्धता',
  environmentHeading: 'आवासीय वातावरण',
  locationCardHeading: 'भवन का पता',
  nearbyHeading: 'नज़दीकी सुविधाएं व डिलीवरी ऐप्स',
  flatsEyebrow: 'आवास विकल्प',
  flatsHeading: 'किराए के लिए उपलब्ध फ्लैट्स',
  flatsSubtitle:
    'ऑक्टा अपार्टमेंट में पारदर्शी मासिक किराए और मकान मालिक से सीधे संपर्क की सुविधा।',
  flatEnquireCtaLabel: 'अभी पूछताछ करें',
  flatViewPhotosLabel: 'फोटो देखें',
  amenitiesEyebrow: 'भवन की सुविधाएं',
  amenitiesHeading: 'सुविधाएं और रोज़मर्रा का आराम',
  amenitiesSubtitle:
    'ऑक्टा अपार्टमेंट के निवासियों के लिए उपलब्ध आवश्यक सुविधाएं और आसपास की व्यवस्था।',
  galleryEyebrow: 'प्रॉपर्टी दर्शन',
  galleryHeading: 'प्रॉपर्टी फोटो गैलरी',
  uploadsEyebrow: 'दस्तावेज़ व मीडिया',
  uploadsHeading: 'ब्रोशर, फ्लोर प्लान व वीडियो',
  uploadsSubtitle:
    'भवन मालिक द्वारा साझा किए गए किराया विवरण, दस्तावेज़ और प्रॉपर्टी वीडियो देखें या डाउनलोड करें।',
  locationEyebrow: 'लोकेशन व कनेक्टिविटी',
  locationHeading: 'सुविधाजनक और जुड़ा हुआ इलाका',
  mapShareLabel: 'Google Maps पर लोकेशन खोलें',
  faqEyebrow: 'किराया और निवास मार्गदर्शन',
  faqHeading: 'अक्सर पूछे जाने वाले सवाल',
  faqSubtitle:
    'मासिक किराए, सीधी विज़िट, पानी-बिजली और आसपास की सुविधाओं से जुड़े ज़रूरी जवाब।',
  contactEyebrow: 'सीधे मालिक से संपर्क',
  contactHeading: 'पूछताछ करें या विज़िट बुक करें',
  contactSubtitle:
    'अपनी आवश्यकता और शिफ्ट होने की संभावित तिथि साझा करें। भवन मालिक आपसे सीधे संपर्क करेंगे।',
  contactSubmitLabel: 'पूछताछ भेजें',
  contactOwnerNote: 'बिना किसी ब्रोकरेज के मकान मालिक से सीधा संपर्क।',
  contactSuccessTitle: 'आपकी पूछताछ सफलतापूर्वक दर्ज हो गई है',
  whatsappButtonLabel: 'व्हाट्सएप करें',
  whatsappMessage:
    'नमस्ते, मैंने ऑक्टा अपार्टमेंट की वेबसाइट देखी है और फ्लैट किराए पर लेने के बारे में जानकारी चाहता/चाहती हूँ। कृपया उपलब्ध विकल्प बताएं।',
  footerNote: 'सीधा आवासीय किराया · शून्य ब्रोकरेज।'
};

export const HI_BUILDING_DEFAULTS = {
  buildingName: 'ऑक्टा अपार्टमेंट',
  tagline: '5 मंज़िला आवासीय भवन · सहरसा',
  locationShort: 'बाईपास रोड, सिमराहा, सहरसा 852202',
  fullAddress: 'ऑक्टा अपार्टमेंट, बाईपास रोड, सिमराहा, सहरसा, बिहार 852202',
  aboutHeadline: 'केवल रहने की जगह नहीं — एक अपनापन भरा घर।',
  aboutDescription:
    'हम मानते हैं कि घर केवल चार दीवारों का नाम नहीं होता; यह वह जगह है जहाँ आराम और सुविधा साथ मिलते हैं, जहाँ रोज़ के पल यादगार बनते हैं, और जहाँ आप पूरी तरह निश्चिंत महसूस करते हैं।\n\nहमारा आवासीय परिसर आपको सुरक्षित, शांत और स्वागतपूर्ण जीवन अनुभव देने के लिए बनाया गया है। सुव्यवस्थित स्थान, आवश्यक सुविधाओं और बेहतरीन लोकेशन के साथ हम अपने निवासियों के दैनिक जीवन को आसान बनाने का प्रयास करते हैं।\n\nचाहे आप अपने परिवार के साथ बसने के लिए घर खोज रहे हों, कामकाजी पेशेवर हों, या एक नई शुरुआत की तलाश में हों — हम आपको ऐसा आवास देने के लिए तत्पर हैं जो सच में घर जैसा लगे।\n\nआपका आराम हमारे लिए महत्वपूर्ण है। आपका घर यहीं से शुरू होता है। हम आपका स्वागत करने के लिए उत्साहित हैं।',
  totalFloors: '5 मंज़िला भवन',
  totalApartments: '08 आवास',
  unitsOpenDisplay: '02 उपलब्ध',
  paymentModel: 'मासिक किराया · सीधा करार',
  environmentNote:
    'परिवारों और कामकाजी पेशेवरों के लिए सुकून, सुरक्षा और पारिवारिक माहौल से भरा शांत आवासीय वातावरण।',
  availableApps: 'Blinkit, Zomato, JioMart, Omsent, Flipkart Minutes',
  visitHours: 'सुबह 9:00 से शाम 7:00 बजे तक · सीधे मालिक द्वारा विज़िट'
};

const HI_COMMITMENT_MAP: Record<string, CommitmentItem> = {
  'Comfortable Living': {
    title: 'आरामदायक जीवन',
    description: 'रोज़मर्रा के आराम के लिए सोच-समझकर बनाए गए हवादार कमरे।'
  },
  'Trust & Transparency': {
    title: 'भरोसा और पारदर्शिता',
    description: 'किराए की स्पष्ट जानकारी और बिना किसी दलाली के सीधी बात।'
  },
  Convenience: {
    title: 'रोज़मर्रा की सुविधा',
    description: 'स्कूल, अस्पताल, बाज़ार और बस सेवा तक आसान पहुँच।'
  },
  'A Welcoming Environment': {
    title: 'अपनापन भरा माहौल',
    description: 'एक सुरक्षित और मिलनसार पारिवारिक वातावरण जहाँ आप घर जैसा महसूस करें।'
  }
};

const HI_AMENITY_MAP: Record<string, { label: string; description: string }> = {
  water: {
    label: '24/7 पानी की सप्लाई',
    description: 'पूरे भवन में चौबीसों घंटे निरंतर पानी की उपलब्धता।'
  },
  power: {
    label: 'बिजली की विश्वसनीय सुविधा',
    description: 'दैनिक घरेलू आराम के लिए सुचारु विद्युत व्यवस्था।'
  },
  parking: {
    label: 'निवासी पार्किंग',
    description: 'भवन परिसर के भीतर सुरक्षित पार्किंग सुविधा।'
  },
  balcony: {
    label: 'खुली हवा और बालकनी',
    description: 'प्राकृतिक रोशनी और ताज़ी हवा के लिए सुव्यवस्थित कमरे व बालकनी।'
  },
  transport: {
    label: 'मुख्य सड़क पर 24 घंटे बस सुविधा',
    description: 'मुख्य बाईपास रोड पर दिन-रात सार्वजनिक बस परिवहन उपलब्ध।'
  },
  delivery: {
    label: 'तुरंत मिनट्स डिलीवरी सुविधा',
    description: 'Blinkit, Zomato, JioMart, Omsent और Flipkart Minutes की सेवा उपलब्ध।'
  }
};

const HI_NEARBY_MAP: Record<string, NearbyPlace> = {
  'Nearby Schools & College': {
    category: 'नज़दीकी स्कूल व कॉलेज',
    details:
      'बापू बाल विकास विद्यालय सहरसा, डीएवी पब्लिक स्कूल सहरसा, सेंट ज़ेवियर्स पब्लिक स्कूल सहरसा, बुद्धा पब्लिक स्कूल सहरसा, बी.एस. कॉलेज सहरसा'
  },
  'Nearby Hospitals & Clinics': {
    category: 'नज़दीकी अस्पताल व क्लिनिक',
    details:
      'स्वराज हॉस्पिटल सहरसा, कौशिक हॉस्पिटल (डॉ. एच.एस. ठाकुर, डॉ. प्रीति मिश्रा)'
  },
  'Nearby Markets': {
    category: 'नज़दीकी बाज़ार',
    details: 'सीताराम चौक, इस्लामिया चौक, भविष्य चौक, हटिया गाछी, सहरसा'
  },
  'Public Transport': {
    category: 'सार्वजनिक परिवहन',
    details: 'सड़क पर 24 घंटे बस सेवा की उपलब्धता'
  },
  'Available Minutes & Delivery Apps': {
    category: 'उपलब्ध मिनट्स और डिलीवरी ऐप्स',
    details: 'Blinkit, Zomato, JioMart, Omsent, Flipkart Minutes'
  }
};

const HI_FAQ_MAP: Record<string, FaqItem> = {
  'Is there any brokerage fee to rent a flat at OCTA APARTMENT?': {
    question: 'क्या ऑक्टा अपार्टमेंट में फ्लैट लेने के लिए कोई ब्रोकरेज या दलाली देनी होती है?',
    answer:
      'नहीं। ऑक्टा अपार्टमेंट में सभी किराए की बात सीधे भवन मालिक के साथ पारदर्शी मासिक शर्तों पर होती है और कोई ब्रोकरेज नहीं लगता।'
  },
  'How is the rent paid and what is included?': {
    question: 'किराए का भुगतान कैसे होता है और इसमें क्या शामिल है?',
    answer:
      'किराया मासिक आधार पर देय है। फ्लैट की उपलब्धता और बिजली/सुविधा शर्तों की पुष्टि के लिए व्हाट्सएप या पूछताछ फॉर्म के माध्यम से सीधे मालिक से संपर्क करें।'
  },
  'Who is OCTA APARTMENT best suited for?': {
    question: 'ऑक्टा अपार्टमेंट किन लोगों के लिए सबसे उपयुक्त है?',
    answer:
      'हमारा 5 मंज़िला भवन जिसमें कुल 8 आवास हैं, शांत और सुरक्षित पारिवारिक वातावरण चाहने वाले परिवारों और कामकाजी पेशेवरों के लिए विशेष रूप से उपयुक्त है।'
  },
  'Are schools, hospitals, markets, and transport nearby?': {
    question: 'क्या स्कूल, अस्पताल, बाज़ार और यातायात की सुविधा पास में है?',
    answer:
      'हाँ — बाईपास रोड, सिमराहा पर 24 घंटे बस सेवा चलती है, और प्रमुख स्कूल, अस्पताल, सीताराम चौक / हटिया गाछी बाज़ार तथा Blinkit, Zomato, JioMart, Omsent और Flipkart Minutes की डिलीवरी पास में उपलब्ध है।'
  }
};

const HI_GALLERY_CAT_MAP: Record<string, string> = {
  All: 'सभी',
  'Living Rooms': 'लिविंग रूम',
  Bedrooms: 'बेडरूम',
  Kitchens: 'रसोईघर',
  Bathrooms: 'बाथरूम',
  Balconies: 'बालकनी',
  'Common Areas': 'कॉमन एरिया'
};

const HI_GALLERY_CAPTION_MAP: Record<string, string> = {
  'Spacious living hall with marble-finish flooring & false ceiling':
    'मार्बल-फिनिश टाइल और फॉल्स सीलिंग वाला बड़ा लिविंग हॉल',
  'Bright bedroom with recessed ceiling lighting & wooden window':
    'रौशन सीलिंग लाइटिंग और लकड़ी की खिड़की वाला बड़ा बेडरूम',
  'Granite counter kitchen with sink & wooden ventilation window':
    'ग्रेनाइट काउंटर, सिंक और वेंटिलेशन खिड़की वाला रसोईघर',
  'Pedestal washbasin & tiled bathroom entrance':
    'वॉशबेसिन और टाइल फ्लोर वाला बाथरूम प्रवेश क्षेत्र',
  'Solid wood flat entrance door & common passage':
    'मजबूत लकड़ी का मुख्य प्रवेश द्वार और कॉमन पैसेज',
  'Spacious living room interior': 'हवादार और बड़ा लिविंग रूम',
  'Large bedroom with natural daylight': 'प्राकृतिक रोशनी वाला बड़ा बेडरूम',
  'Functional modern kitchen': 'सुव्यवस्थित आधुनिक रसोईघर',
  'Private ventilated balcony': 'खुली हवा और रोशनी वाली बालकनी',
  'Building entrance and common area': 'भवन का मुख्य प्रवेश द्वार और कॉमन एरिया'
};

const HI_FLAT_DESC_MAP: Record<string, string> = {
  'Spacious 2.5 BHK flat featuring 2 big bedrooms and 2 bathrooms on the 1st floor, semi-furnished with monthly rent payment.':
    'पहली मंज़िल पर स्थित 2 बड़े बेडरूम और 2 बाथरूम वाला विशाल 2.5 BHK फ्लैट, सेमी-फर्निश्ड सुविधा और आसान मासिक किराए के साथ।',
  'Second available unit at OCTA APARTMENT. Contact the owner directly for layout details, monthly rent, and visit scheduling.':
    'ऑक्टा अपार्टमेंट में दूसरा उपलब्ध फ्लैट। लेआउट विवरण, मासिक किराया और विज़िट के लिए सीधे भवन मालिक से संपर्क करें।'
};

export function pickText(
  lang: SiteLanguage,
  value: string | undefined,
  defaultEn: string | undefined,
  defaultHi: string | undefined
): string {
  const cleanVal = (value || '').trim();
  const cleanEn = (defaultEn || '').trim();
  if (lang === 'en') return cleanVal || cleanEn;
  if (!cleanVal || cleanVal === cleanEn) {
    return defaultHi || cleanVal || cleanEn;
  }
  return cleanVal;
}

export function getLocalizedSiteContent(
  building: BuildingProfile,
  lang: SiteLanguage
): SiteContentConfig {
  const merged: SiteContentConfig = {
    ...DEFAULT_SITE_CONTENT,
    ...(building.siteContent || {})
  };
  if (lang === 'en') return merged;

  const out = { ...merged };
  (Object.keys(DEFAULT_SITE_CONTENT) as Array<keyof SiteContentConfig>).forEach((k) => {
    const val = merged[k];
    const defEn = DEFAULT_SITE_CONTENT[k];
    const defHi = HI_SITE_CONTENT[k];
    if (typeof val === 'string' && typeof defEn === 'string' && typeof defHi === 'string') {
      if (val.trim() === defEn.trim() || !val.trim()) {
        (out[k] as string) = defHi;
      }
    }
  });
  if (merged.whatsappMessage?.trim() === DEFAULT_WHATSAPP_MESSAGE.trim()) {
    out.whatsappMessage = HI_SITE_CONTENT.whatsappMessage;
  }
  return out;
}

export function translateAvailability(status: AvailabilityStatus, lang: SiteLanguage): string {
  if (lang === 'en') return status;
  if (status === 'Available') return 'उपलब्ध';
  if (status === 'Reserved') return 'रिज़र्व्ड';
  return 'किराए पर';
}

export function translateFurnishing(status: FurnishingStatus, lang: SiteLanguage): string {
  if (lang === 'en') return status;
  if (status === 'Semi-Furnished') return 'सेमी-फर्निश्ड';
  if (status === 'Fully Furnished') return 'पूर्ण सुसज्जित';
  return 'बिना फर्नीचर';
}

export function translateFloor(floor: string, lang: SiteLanguage): string {
  if (lang === 'en') return floor;
  const f = floor.trim();
  if (f === '1st Floor') return '1वीं मंज़िल';
  if (f === '2nd Floor') return '2री मंज़िल';
  if (f === '3rd Floor') return '3री मंज़िल';
  if (f === '4th Floor') return '4थी मंज़िल';
  if (f === '5th Floor') return '5वीं मंज़िल';
  if (f === 'Ground Floor') return 'भूतल (ग्राउंड फ्लोर)';
  if (f === 'Contact for Floor') return 'मंज़िल हेतु संपर्क करें';
  return floor;
}

export function translateGalleryCategory(cat: GalleryCategory | 'All', lang: SiteLanguage): string {
  if (lang === 'en') return cat;
  return HI_GALLERY_CAT_MAP[cat] || cat;
}

export function translateGalleryPhoto(photo: GalleryPhoto, lang: SiteLanguage): GalleryPhoto {
  if (lang === 'en') return photo;
  return {
    ...photo,
    caption: photo.caption ? HI_GALLERY_CAPTION_MAP[photo.caption.trim()] || photo.caption : ''
  };
}

export function translateAmenity(item: AmenityItem, lang: SiteLanguage): AmenityItem {
  if (lang === 'en') return item;
  const match = HI_AMENITY_MAP[item.key];
  if (!match) return item;
  return {
    ...item,
    label: match.label,
    description: match.description
  };
}

export function translateCommitment(item: CommitmentItem, lang: SiteLanguage): CommitmentItem {
  if (lang === 'en') return item;
  return HI_COMMITMENT_MAP[item.title.trim()] || item;
}

export function translateNearby(place: NearbyPlace, lang: SiteLanguage): NearbyPlace {
  if (lang === 'en') return place;
  return HI_NEARBY_MAP[place.category.trim()] || place;
}

export function translateFaq(faq: FaqItem, lang: SiteLanguage): FaqItem {
  if (lang === 'en') return faq;
  return HI_FAQ_MAP[faq.question.trim()] || faq;
}

export function translateFlatDescription(flat: FlatListing, lang: SiteLanguage): string {
  if (lang === 'en' || !flat.description) return flat.description || '';
  return HI_FLAT_DESC_MAP[flat.description.trim()] || flat.description;
}

export function getBuildingDisplayFields(building: BuildingProfile, lang: SiteLanguage) {
  return {
    buildingName: pickText(
      lang,
      building.buildingName,
      DEFAULT_BUILDING.buildingName,
      HI_BUILDING_DEFAULTS.buildingName
    ),
    tagline: pickText(lang, building.tagline, DEFAULT_BUILDING.tagline, HI_BUILDING_DEFAULTS.tagline),
    locationShort: pickText(
      lang,
      building.locationShort,
      DEFAULT_BUILDING.locationShort,
      HI_BUILDING_DEFAULTS.locationShort
    ),
    fullAddress: pickText(
      lang,
      building.fullAddress,
      DEFAULT_BUILDING.fullAddress,
      HI_BUILDING_DEFAULTS.fullAddress
    ),
    aboutHeadline: pickText(
      lang,
      building.aboutHeadline,
      DEFAULT_BUILDING.aboutHeadline,
      HI_BUILDING_DEFAULTS.aboutHeadline
    ),
    aboutDescription: pickText(
      lang,
      building.aboutDescription,
      DEFAULT_BUILDING.aboutDescription,
      HI_BUILDING_DEFAULTS.aboutDescription
    ),
    totalFloors: pickText(
      lang,
      building.totalFloors,
      DEFAULT_BUILDING.totalFloors,
      HI_BUILDING_DEFAULTS.totalFloors
    ),
    totalApartments: pickText(
      lang,
      building.totalApartments,
      DEFAULT_BUILDING.totalApartments,
      HI_BUILDING_DEFAULTS.totalApartments
    ),
    unitsOpenDisplay: pickText(
      lang,
      building.unitsOpenDisplay,
      DEFAULT_BUILDING.unitsOpenDisplay,
      HI_BUILDING_DEFAULTS.unitsOpenDisplay
    ),
    paymentModel: pickText(
      lang,
      building.paymentModel,
      DEFAULT_BUILDING.paymentModel,
      HI_BUILDING_DEFAULTS.paymentModel
    ),
    environmentNote: pickText(
      lang,
      building.environmentNote,
      DEFAULT_BUILDING.environmentNote,
      HI_BUILDING_DEFAULTS.environmentNote
    ),
    visitHours: pickText(
      lang,
      building.visitHours,
      DEFAULT_BUILDING.visitHours,
      HI_BUILDING_DEFAULTS.visitHours
    )
  };
}
