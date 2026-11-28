import React, { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import AboutBuilding from '../components/AboutBuilding';
import AvailableFlats from '../components/AvailableFlats';
import Amenities from '../components/Amenities';
import PhotoGallery from '../components/PhotoGallery';
import PublicUploadsSection from '../components/PublicUploadsSection';
import CustomSections from '../components/CustomSections';
import LocationSection from '../components/LocationSection';
import FaqSection from '../components/FaqSection';
import EnquiryForm from '../components/EnquiryForm';
import Footer from '../components/Footer';
import WhatsAppFloat from '../components/WhatsAppFloat';
import { useLanguage } from '../context/LanguageContext';
import { useProperty } from '../context/PropertyContext';
import { DEFAULT_SECTION_VISIBILITY } from '../data/defaults';
import { getLocalizedSiteContent } from '../data/translations';
import type { FlatListing } from '../types/property';

export default function HomePage() {
  const { building } = useProperty();
  const { lang } = useLanguage();
  const [selectedFlat, setSelectedFlat] = useState<FlatListing | null>(null);
  const visibility = {
    ...DEFAULT_SECTION_VISIBILITY,
    ...(building.sectionVisibility || {})
  };

  useEffect(() => {
    const localized = getLocalizedSiteContent(building, lang);
    if (localized.pageTitle) {
      document.title = localized.pageTitle;
    }
  }, [building, lang]);

  const handleSelectFlat = (flat: FlatListing) => {
    setSelectedFlat(flat);
    const el = document.getElementById('contact');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Hero />
        {visibility.about && <AboutBuilding />}
        {visibility.flats && <AvailableFlats onSelectFlatForEnquiry={handleSelectFlat} />}
        {visibility.amenities && <Amenities />}
        {visibility.gallery && <PhotoGallery />}
        {visibility.uploads && <PublicUploadsSection />}
        <CustomSections />
        {visibility.location && <LocationSection />}
        {visibility.faqs && <FaqSection />}
        {visibility.contact && <EnquiryForm preselectedFlat={selectedFlat} />}
      </main>
      <Footer />
      <WhatsAppFloat />
    </div>
  );
}
