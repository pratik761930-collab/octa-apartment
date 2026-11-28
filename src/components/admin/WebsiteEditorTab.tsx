import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  HelpCircle,
  Layout,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload
} from 'lucide-react';
import {
  DEFAULT_BUILDING,
  DEFAULT_FAQS,
  DEFAULT_SECTION_VISIBILITY,
  DEFAULT_SITE_CONTENT,
  THEME_ACCENT_PALETTES
} from '../../data/defaults';
import { uploadAnyFile } from '../../utils/uploadHelper';
import type {
  BuildingProfile,
  CustomSectionItem,
  FaqItem,
  SectionVisibility,
  SiteContentConfig,
  ThemeAccentPreset,
  UploadedAsset
} from '../../types/property';
import SafeImage from '../SafeImage';

interface WebsiteEditorTabProps {
  buildingForm: BuildingProfile;
  setBuildingForm: React.Dispatch<React.SetStateAction<BuildingProfile>>;
  onSaveProfile: (profileToSave?: BuildingProfile) => Promise<void>;
  portalToken: string | null;
  uploadedImages: UploadedAsset[];
  notify: (msg: string) => void;
  setActionError: (msg: string) => void;
}

type EditorFocus =
  | 'all'
  | 'header'
  | 'hero'
  | 'about'
  | 'sections'
  | 'faqs'
  | 'custom';

export default function WebsiteEditorTab({
  buildingForm,
  setBuildingForm,
  onSaveProfile,
  portalToken,
  uploadedImages,
  notify,
  setActionError
}: WebsiteEditorTabProps) {
  const [saving, setSaving] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [focus, setFocus] = useState<EditorFocus>('all');
  const [confirmReset, setConfirmReset] = useState(false);

  const siteContent: SiteContentConfig = {
    ...DEFAULT_SITE_CONTENT,
    ...(buildingForm.siteContent || {})
  };

  const visibility: SectionVisibility = {
    ...DEFAULT_SECTION_VISIBILITY,
    ...(buildingForm.sectionVisibility || {})
  };

  const customSections = buildingForm.customSections || [];
  const faqs: FaqItem[] = buildingForm.faqs || DEFAULT_FAQS;

  const updateSiteField = <K extends keyof SiteContentConfig>(
    key: K,
    value: SiteContentConfig[K]
  ) => {
    setBuildingForm((prev) => ({
      ...prev,
      siteContent: {
        ...DEFAULT_SITE_CONTENT,
        ...(prev.siteContent || {}),
        [key]: value
      }
    }));
  };

  const toggleVisibility = (key: keyof SectionVisibility) => {
    setBuildingForm((prev) => ({
      ...prev,
      sectionVisibility: {
        ...DEFAULT_SECTION_VISIBILITY,
        ...(prev.sectionVisibility || {}),
        [key]: !visibility[key]
      }
    }));
  };

  const handleUploadImageForField = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'heroImageUrl' | 'aboutImageUrl' | 'brandLogoUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingTarget(field);
    setActionError('');
    try {
      const res = await uploadAnyFile(file, 'building', portalToken);
      setBuildingForm((prev) => ({ ...prev, [field]: res.url }));
      notify('Image uploaded. Click "Save Whole Website" to publish.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploadingTarget(null);
      e.target.value = '';
    }
  };

  const handleUploadCustomSectionFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
    sectionIdx: number
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingTarget(`custom-${sectionIdx}`);
    setActionError('');
    try {
      const res = await uploadAnyFile(file, 'sections', portalToken);
      const mappedKind: CustomSectionItem['mediaKind'] =
        res.mediaKind === 'image'
          ? 'image'
          : res.mediaKind === 'video'
            ? 'video'
            : 'document';
      const updated = [...customSections];
      updated[sectionIdx] = {
        ...updated[sectionIdx],
        mediaUrl: res.url,
        mediaKind: mappedKind
      };
      setBuildingForm((prev) => ({ ...prev, customSections: updated }));
      notify(`Uploaded ${res.fileName}. Save Whole Website to publish.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingTarget(null);
      e.target.value = '';
    }
  };

  const addCustomSection = () => {
    if (customSections.length >= 12) {
      setActionError('Maximum 12 custom website sections supported.');
      return;
    }
    const newSec: CustomSectionItem = {
      id: `sec-${Date.now()}`,
      eyebrow: 'Resident Information',
      title: 'House Guidelines & Lease Terms',
      body: 'Add custom property details, lease terms, floor plan notes, or resident notices here.',
      mediaUrl: '',
      mediaKind: 'none',
      ctaLabel: 'Enquire Now',
      ctaUrl: '#contact',
      enabled: true
    };
    setBuildingForm((prev) => ({
      ...prev,
      customSections: [...(prev.customSections || []), newSec]
    }));
  };

  const updateCustomSection = (idx: number, patch: Partial<CustomSectionItem>) => {
    const updated = [...customSections];
    updated[idx] = { ...updated[idx], ...patch };
    setBuildingForm((prev) => ({ ...prev, customSections: updated }));
  };

  const removeCustomSection = (idx: number) => {
    const updated = customSections.filter((_, i) => i !== idx);
    setBuildingForm((prev) => ({ ...prev, customSections: updated }));
  };

  const addFaq = () => {
    if (faqs.length >= 20) {
      setActionError('Maximum 20 FAQ items supported.');
      return;
    }
    setBuildingForm((prev) => ({
      ...prev,
      faqs: [
        ...(prev.faqs || DEFAULT_FAQS),
        {
          question: 'New Resident Question',
          answer: 'Write a clear, helpful answer here.'
        }
      ]
    }));
  };

  const updateFaq = (idx: number, patch: Partial<FaqItem>) => {
    const updated = [...faqs];
    updated[idx] = { ...updated[idx], ...patch };
    setBuildingForm((prev) => ({ ...prev, faqs: updated }));
  };

  const removeFaq = (idx: number) => {
    setBuildingForm((prev) => ({
      ...prev,
      faqs: faqs.filter((_, i) => i !== idx)
    }));
  };

  const handleResetDefaults = async () => {
    setConfirmReset(false);
    setSaving(true);
    try {
      setBuildingForm(DEFAULT_BUILDING);
      await onSaveProfile(DEFAULT_BUILDING);
      notify('Website text and images restored to OCTA APARTMENT defaults.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile();
    } finally {
      setSaving(false);
    }
  };

  const showBlock = (key: EditorFocus) => focus === 'all' || focus === key;

  const renderImagePicker = (
    label: string,
    field: 'heroImageUrl' | 'aboutImageUrl' | 'brandLogoUrl',
    value: string,
    previewClass: string
  ) => (
    <div className="space-y-2.5 p-4 rounded-xl bg-[#FAF9F6] border border-[#E4DDD3]">
      <label className="text-xs font-semibold text-[#1C1E1C] block">{label}</label>
      <div className="flex gap-2 items-center">
        <input
          type="text"
          placeholder="Paste image URL or upload"
          value={value}
          onChange={(e) =>
            setBuildingForm((prev) => ({ ...prev, [field]: e.target.value }))
          }
          className="flex-1 px-3 py-2 rounded-lg border border-[#E4DDD3] bg-white text-xs"
        />
        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-[#B68D40] bg-white text-xs font-medium cursor-pointer hover:bg-[#F3EFEA] shrink-0">
          <Upload className="w-3.5 h-3.5 text-[#B68D40]" />
          <span>{uploadingTarget === field ? 'Uploading...' : 'Upload'}</span>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleUploadImageForField(e, field)}
            className="hidden"
          />
        </label>
      </div>

      {uploadedImages.length > 0 && (
        <select
          aria-label={`Choose ${label} from Uploads`}
          value=""
          onChange={(e) => {
            if (e.target.value) {
              setBuildingForm((prev) => ({ ...prev, [field]: e.target.value }));
              notify('Selected uploaded image. Click Save Whole Website to publish.');
            }
          }}
          className="w-full px-3 py-1.5 rounded-lg border border-[#E4DDD3] bg-white text-xs text-[#4F524F]"
        >
          <option value="">Or pick from your Uploaded Images ({uploadedImages.length})...</option>
          {uploadedImages.map((img) => (
            <option key={img.id} value={img.url}>
              {img.title} ({img.fileName})
            </option>
          ))}
        </select>
      )}

      {value && (
        <div className={`${previewClass} rounded-xl overflow-hidden border border-[#E4DDD3] bg-white`}>
          <SafeImage src={value} alt={label} className="w-full h-full object-cover" />
        </div>
      )}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top Action Header */}
      <div className="bg-white rounded-2xl border border-[#E4DDD3] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl text-[#1C1E1C] flex items-center gap-2">
            <Layout className="w-5 h-5 text-[#B68D40]" />
            <span>Edit Whole Website (All Text, Images & Layout)</span>
          </h2>
          <p className="text-xs text-[#4F524F] mt-1">
            Change any headline, button text, navbar link, logo, hero/about photos, FAQs, WhatsApp copy, accent color, or add custom sections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-lg border border-[#E4DDD3] hover:border-[#1C1E1C] text-xs font-medium text-[#1C1E1C] inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Live Site</span>
          </a>

          {confirmReset ? (
            <div className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg">
              <span className="text-xs text-red-800 font-medium">Reset all text & images?</span>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-medium cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1 text-xs text-[#4F524F] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2.5 rounded-lg border border-[#E4DDD3] hover:border-red-300 text-xs font-medium text-[#4F524F] hover:text-red-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Whole Website'}</span>
          </button>
        </div>
      </div>

      {/* Section Quick Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['all', 'All Website Controls'],
            ['header', 'Theme, Visibility & Header'],
            ['hero', 'Hero & All Photos'],
            ['about', 'About & Building Info'],
            ['sections', 'Section Texts, Flats & Contact'],
            ['faqs', `FAQs (${faqs.length})`],
            ['custom', `Custom Sections (${customSections.length})`]
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFocus(key)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              focus === key
                ? 'bg-[#1C1E1C] text-white border-[#1C1E1C]'
                : 'bg-white text-[#4F524F] border-[#E4DDD3] hover:border-[#B68D40]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 1. Theme Accent, Visibility, Header, SEO & Announcement */}
      {showBlock('header') && (
        <div className="bg-white rounded-2xl border border-[#E4DDD3] p-6 space-y-6">
          <div>
            <h3 className="font-serif text-xl text-[#1C1E1C] mb-3">
              Website Accent Color
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(Object.keys(THEME_ACCENT_PALETTES) as ThemeAccentPreset[]).map((key) => {
                const p = THEME_ACCENT_PALETTES[key];
                const active = (buildingForm.themeAccent || 'gold') === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setBuildingForm((prev) => ({ ...prev, themeAccent: key }))
                    }
                    className={`p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
                      active
                        ? 'border-[#1C1E1C] bg-[#F3EFEA]'
                        : 'border-[#E4DDD3] bg-white hover:border-[#B68D40]'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full shrink-0 border border-black/10 flex items-center justify-center"
                      style={{ backgroundColor: p.accent }}
                    >
                      {active && <Check className="w-3 h-3 text-white" />}
                    </span>
                    <span className="text-xs font-medium text-[#1C1E1C]">{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#E4DDD3] pt-5">
            <h3 className="font-serif text-xl text-[#1C1E1C] mb-3">
              Show / Hide Website Sections
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {(
                [
                  ['about', 'About Us'],
                  ['flats', 'Flats'],
                  ['amenities', 'Amenities'],
                  ['gallery', 'Gallery'],
                  ['uploads', 'Media/Files'],
                  ['location', 'Location'],
                  ['faqs', 'FAQs'],
                  ['contact', 'Contact']
                ] as const
              ).map(([key, label]) => {
                const shown = visibility[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleVisibility(key)}
                    className={`px-3 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      shown
                        ? 'bg-[#F3EFEA] border-[#B68D40] text-[#1C1E1C]'
                        : 'bg-white border-[#E4DDD3] text-[#4F524F] opacity-65'
                    }`}
                  >
                    {shown ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#E4DDD3] pt-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-serif text-xl text-[#1C1E1C]">
                Browser Title, Top Banner & Navigation Menu
              </h3>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1E1C] cursor-pointer">
                <input
                  type="checkbox"
                  checked={siteContent.announcementEnabled}
                  onChange={(e) => updateSiteField('announcementEnabled', e.target.checked)}
                />
                <span>Show Top Announcement Banner</span>
              </label>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Browser Tab Title (SEO)
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={siteContent.pageTitle}
                  onChange={(e) => updateSiteField('pageTitle', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Visiting Hours Note (Footer & Contact)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  placeholder="e.g., 9:00 AM – 7:00 PM Daily"
                  value={buildingForm.visitHours || ''}
                  onChange={(e) =>
                    setBuildingForm((prev) => ({ ...prev, visitHours: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Announcement Text
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={siteContent.announcementText}
                  onChange={(e) => updateSiteField('announcementText', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Link Label
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={siteContent.announcementLinkText}
                    onChange={(e) => updateSiteField('announcementLinkText', e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                    Link Target
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={siteContent.announcementLinkHref}
                    onChange={(e) => updateSiteField('announcementLinkHref', e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 pt-2">
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">Nav 1</label>
                <input
                  type="text"
                  value={siteContent.navAboutLabel}
                  onChange={(e) => updateSiteField('navAboutLabel', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">Nav 2</label>
                <input
                  type="text"
                  value={siteContent.navFlatsLabel}
                  onChange={(e) => updateSiteField('navFlatsLabel', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">Nav 3</label>
                <input
                  type="text"
                  value={siteContent.navGalleryLabel}
                  onChange={(e) => updateSiteField('navGalleryLabel', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">Nav 4</label>
                <input
                  type="text"
                  value={siteContent.navLocationLabel}
                  onChange={(e) => updateSiteField('navLocationLabel', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Admin Log Label
                </label>
                <input
                  type="text"
                  value={siteContent.navAdminLogLabel}
                  onChange={(e) => updateSiteField('navAdminLogLabel', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                  Header Button
                </label>
                <input
                  type="text"
                  value={siteContent.navCtaLabel}
                  onChange={(e) => updateSiteField('navCtaLabel', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Hero Text & All Website Showcase Images */}
      {showBlock('hero') && (
        <div className="bg-white rounded-2xl border border-[#E4DDD3] p-6 space-y-5">
          <h3 className="font-serif text-xl text-[#1C1E1C]">
            Hero Headline, Buttons & All Core Website Images
          </h3>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Hero Headline
              </label>
              <input
                type="text"
                maxLength={140}
                value={siteContent.heroHeadline}
                onChange={(e) => updateSiteField('heroHeadline', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Hero Subtitle
              </label>
              <input
                type="text"
                maxLength={240}
                value={siteContent.heroSubtitle}
                onChange={(e) => updateSiteField('heroSubtitle', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Primary Button Label
              </label>
              <input
                type="text"
                maxLength={50}
                value={siteContent.heroPrimaryCtaLabel}
                onChange={(e) => updateSiteField('heroPrimaryCtaLabel', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Secondary Button Label
              </label>
              <input
                type="text"
                maxLength={50}
                value={siteContent.heroSecondaryCtaLabel}
                onChange={(e) => updateSiteField('heroSecondaryCtaLabel', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">Fact 1 Label</label>
              <input
                type="text"
                value={siteContent.factLabel1}
                onChange={(e) => updateSiteField('factLabel1', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">Fact 2 Label</label>
              <input
                type="text"
                value={siteContent.factLabel2}
                onChange={(e) => updateSiteField('factLabel2', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">Fact 3 Label</label>
              <input
                type="text"
                value={siteContent.factLabel3}
                onChange={(e) => updateSiteField('factLabel3', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">Fact 4 Label</label>
              <input
                type="text"
                value={siteContent.factLabel4}
                onChange={(e) => updateSiteField('factLabel4', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4 pt-2 border-t border-[#E4DDD3]">
            {renderImagePicker(
              'Hero Banner Photo',
              'heroImageUrl',
              buildingForm.heroImageUrl,
              'h-28'
            )}
            {renderImagePicker(
              'About Section Photo',
              'aboutImageUrl',
              buildingForm.aboutImageUrl || '',
              'h-28'
            )}
            {renderImagePicker(
              'Brand Logo / Emblem (Optional)',
              'brandLogoUrl',
              buildingForm.brandLogoUrl || '',
              'h-28 w-28'
            )}
          </div>
        </div>
      )}

      {/* 3. Quick Building & About Text directly inside Website Editor */}
      {showBlock('about') && (
        <div className="bg-white rounded-2xl border border-[#E4DDD3] p-6 space-y-5">
          <h3 className="font-serif text-xl text-[#1C1E1C]">
            Building Name, Address, Story & Key Facts
          </h3>

          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Building Name
              </label>
              <input
                type="text"
                value={buildingForm.buildingName}
                onChange={(e) =>
                  setBuildingForm((prev) => ({ ...prev, buildingName: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">Tagline</label>
              <input
                type="text"
                value={buildingForm.tagline}
                onChange={(e) =>
                  setBuildingForm((prev) => ({ ...prev, tagline: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Short Location (Hero)
              </label>
              <input
                type="text"
                value={buildingForm.locationShort}
                onChange={(e) =>
                  setBuildingForm((prev) => ({ ...prev, locationShort: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Full Address
              </label>
              <input
                type="text"
                value={buildingForm.fullAddress}
                onChange={(e) =>
                  setBuildingForm((prev) => ({ ...prev, fullAddress: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                WhatsApp Number (91 + 10 digits)
              </label>
              <input
                type="text"
                value={buildingForm.leasingWhatsApp}
                onChange={(e) =>
                  setBuildingForm((prev) => ({ ...prev, leasingWhatsApp: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Total Floors
              </label>
              <input
                type="text"
                value={buildingForm.totalFloors}
                onChange={(e) =>
                  setBuildingForm((prev) => ({ ...prev, totalFloors: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Total Residences
              </label>
              <input
                type="text"
                value={buildingForm.totalApartments}
                onChange={(e) =>
                  setBuildingForm((prev) => ({ ...prev, totalApartments: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Units Open Display
              </label>
              <input
                type="text"
                value={buildingForm.unitsOpenDisplay}
                onChange={(e) =>
                  setBuildingForm((prev) => ({ ...prev, unitsOpenDisplay: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Payment Model
              </label>
              <input
                type="text"
                value={buildingForm.paymentModel}
                onChange={(e) =>
                  setBuildingForm((prev) => ({ ...prev, paymentModel: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                About Section Headline
              </label>
              <input
                type="text"
                value={buildingForm.aboutHeadline}
                onChange={(e) =>
                  setBuildingForm((prev) => ({ ...prev, aboutHeadline: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                About Building Description
              </label>
              <textarea
                rows={5}
                value={buildingForm.aboutDescription}
                onChange={(e) =>
                  setBuildingForm((prev) => ({ ...prev, aboutDescription: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4DDD3] text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* 4. All Section Headings, Button Labels, WhatsApp & Footer Copy */}
      {showBlock('sections') && (
        <div className="bg-white rounded-2xl border border-[#E4DDD3] p-6 space-y-5">
          <h3 className="font-serif text-xl text-[#1C1E1C]">
            Every Section Title, Button Label, WhatsApp & Footer Text
          </h3>

          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                About Eyebrow
              </label>
              <input
                type="text"
                value={siteContent.aboutEyebrow}
                onChange={(e) => updateSiteField('aboutEyebrow', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Commitments Heading
              </label>
              <input
                type="text"
                value={siteContent.commitmentsHeading}
                onChange={(e) => updateSiteField('commitmentsHeading', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Nearby Box Heading
              </label>
              <input
                type="text"
                value={siteContent.nearbyHeading}
                onChange={(e) => updateSiteField('nearbyHeading', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Flats Eyebrow
              </label>
              <input
                type="text"
                value={siteContent.flatsEyebrow}
                onChange={(e) => updateSiteField('flatsEyebrow', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Flats Heading
              </label>
              <input
                type="text"
                value={siteContent.flatsHeading}
                onChange={(e) => updateSiteField('flatsHeading', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Flats Subtitle
              </label>
              <input
                type="text"
                value={siteContent.flatsSubtitle}
                onChange={(e) => updateSiteField('flatsSubtitle', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Flat Card Button 1
              </label>
              <input
                type="text"
                value={siteContent.flatEnquireCtaLabel}
                onChange={(e) => updateSiteField('flatEnquireCtaLabel', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Flat Card Button 2
              </label>
              <input
                type="text"
                value={siteContent.flatViewPhotosLabel}
                onChange={(e) => updateSiteField('flatViewPhotosLabel', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Downloads/Media Heading
              </label>
              <input
                type="text"
                value={siteContent.uploadsHeading}
                onChange={(e) => updateSiteField('uploadsHeading', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Amenities Eyebrow
              </label>
              <input
                type="text"
                value={siteContent.amenitiesEyebrow}
                onChange={(e) => updateSiteField('amenitiesEyebrow', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Amenities Heading
              </label>
              <input
                type="text"
                value={siteContent.amenitiesHeading}
                onChange={(e) => updateSiteField('amenitiesHeading', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Amenities Subtitle
              </label>
              <input
                type="text"
                value={siteContent.amenitiesSubtitle}
                onChange={(e) => updateSiteField('amenitiesSubtitle', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Gallery Eyebrow
              </label>
              <input
                type="text"
                value={siteContent.galleryEyebrow}
                onChange={(e) => updateSiteField('galleryEyebrow', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Gallery Heading
              </label>
              <input
                type="text"
                value={siteContent.galleryHeading}
                onChange={(e) => updateSiteField('galleryHeading', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Google Maps Button Text
              </label>
              <input
                type="text"
                value={siteContent.mapShareLabel}
                onChange={(e) => updateSiteField('mapShareLabel', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Location Eyebrow
              </label>
              <input
                type="text"
                value={siteContent.locationEyebrow}
                onChange={(e) => updateSiteField('locationEyebrow', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Location Heading
              </label>
              <input
                type="text"
                value={siteContent.locationHeading}
                onChange={(e) => updateSiteField('locationHeading', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Contact Submit Button
              </label>
              <input
                type="text"
                value={siteContent.contactSubmitLabel}
                onChange={(e) => updateSiteField('contactSubmitLabel', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Contact Eyebrow
              </label>
              <input
                type="text"
                value={siteContent.contactEyebrow}
                onChange={(e) => updateSiteField('contactEyebrow', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Contact Heading
              </label>
              <input
                type="text"
                value={siteContent.contactHeading}
                onChange={(e) => updateSiteField('contactHeading', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Contact Subtitle
              </label>
              <input
                type="text"
                value={siteContent.contactSubtitle}
                onChange={(e) => updateSiteField('contactSubtitle', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                WhatsApp Button Label
              </label>
              <input
                type="text"
                value={siteContent.whatsappButtonLabel}
                onChange={(e) => updateSiteField('whatsappButtonLabel', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                WhatsApp Default Greeting
              </label>
              <input
                type="text"
                value={siteContent.whatsappMessage}
                onChange={(e) => updateSiteField('whatsappMessage', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                Footer Tagline Note
              </label>
              <input
                type="text"
                value={siteContent.footerNote}
                onChange={(e) => updateSiteField('footerNote', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* 5. Lease Terms & Resident FAQs Editor */}
      {showBlock('faqs') && (
        <div className="bg-white rounded-2xl border border-[#E4DDD3] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl text-[#1C1E1C] flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-[#B68D40]" />
                <span>Resident FAQs & Lease Guide</span>
              </h3>
              <p className="text-xs text-[#4F524F] mt-0.5">
                Answer common tenant questions about zero brokerage, monthly payments, utilities, and visits.
              </p>
            </div>
            <button
              type="button"
              onClick={addFaq}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F3EFEA] border border-[#E4DDD3] hover:border-[#B68D40] text-xs font-semibold text-[#1C1E1C] cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add FAQ</span>
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">FAQ Eyebrow</label>
              <input
                type="text"
                value={siteContent.faqEyebrow}
                onChange={(e) => updateSiteField('faqEyebrow', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">FAQ Heading</label>
              <input
                type="text"
                value={siteContent.faqHeading}
                onChange={(e) => updateSiteField('faqHeading', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">FAQ Subtitle</label>
              <input
                type="text"
                value={siteContent.faqSubtitle}
                onChange={(e) => updateSiteField('faqSubtitle', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] text-xs"
              />
            </div>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E4DDD3] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#936F2D]">FAQ #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeFaq(idx)}
                    className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={faq.question}
                  onChange={(e) => updateFaq(idx, { question: e.target.value })}
                  placeholder="Question"
                  className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] bg-white text-xs font-semibold"
                />
                <textarea
                  rows={2}
                  value={faq.answer}
                  onChange={(e) => updateFaq(idx, { answer: e.target.value })}
                  placeholder="Answer"
                  className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] bg-white text-xs"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. Custom Website Sections */}
      {showBlock('custom') && (
        <div className="bg-white rounded-2xl border border-[#E4DDD3] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl text-[#1C1E1C]">
                Custom Website Sections (Add Notices, Videos, Rules, or Brochures)
              </h3>
              <p className="text-xs text-[#4F524F] mt-0.5">
                Create extra sections anywhere on your homepage and attach any image, video, or PDF/document.
              </p>
            </div>
            <button
              type="button"
              onClick={addCustomSection}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F3EFEA] border border-[#E4DDD3] hover:border-[#B68D40] text-xs font-semibold text-[#1C1E1C] cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Custom Section</span>
            </button>
          </div>

          {customSections.length === 0 ? (
            <p className="text-xs text-[#4F524F] py-4 border border-dashed border-[#E4DDD3] rounded-xl text-center">
              No custom sections added yet. Click &ldquo;Add Custom Section&rdquo; to create one.
            </p>
          ) : (
            <div className="space-y-4">
              {customSections.map((sec, idx) => (
                <div
                  key={sec.id || idx}
                  className="p-5 rounded-xl bg-[#FAF9F6] border border-[#E4DDD3] space-y-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1C1E1C] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sec.enabled}
                        onChange={(e) =>
                          updateCustomSection(idx, { enabled: e.target.checked })
                        }
                      />
                      <span>Section #{idx + 1} Visible on Website</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => removeCustomSection(idx)}
                      className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                        Eyebrow
                      </label>
                      <input
                        type="text"
                        value={sec.eyebrow}
                        onChange={(e) =>
                          updateCustomSection(idx, { eyebrow: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                        Section Title *
                      </label>
                      <input
                        type="text"
                        value={sec.title}
                        onChange={(e) =>
                          updateCustomSection(idx, { title: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] bg-white text-xs font-semibold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                      Content Text
                    </label>
                    <textarea
                      rows={3}
                      value={sec.body}
                      onChange={(e) => updateCustomSection(idx, { body: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] bg-white text-xs"
                    />
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3 items-end">
                    <div>
                      <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                        Attachment URL (or Upload File)
                      </label>
                      <input
                        type="text"
                        placeholder="https://... or upload on right"
                        value={sec.mediaUrl}
                        onChange={(e) =>
                          updateCustomSection(idx, { mediaUrl: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                        Attachment Display Type
                      </label>
                      <select
                        value={sec.mediaKind}
                        onChange={(e) =>
                          updateCustomSection(idx, {
                            mediaKind: e.target.value as CustomSectionItem['mediaKind']
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] bg-white text-xs"
                      >
                        <option value="none">No Attachment</option>
                        <option value="image">Image</option>
                        <option value="video">Video</option>
                        <option value="document">Document / Download</option>
                      </select>
                    </div>
                    <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-[#B68D40] bg-white text-xs font-medium cursor-pointer hover:bg-[#F3EFEA]">
                      <Upload className="w-3.5 h-3.5 text-[#B68D40]" />
                      <span>
                        {uploadingTarget === `custom-${idx}`
                          ? 'Uploading...'
                          : 'Upload Any File'}
                      </span>
                      <input
                        type="file"
                        onChange={(e) => handleUploadCustomSectionFile(e, idx)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                        Button Label (Optional)
                      </label>
                      <input
                        type="text"
                        value={sec.ctaLabel}
                        onChange={(e) =>
                          updateCustomSection(idx, { ctaLabel: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#1C1E1C] block mb-1">
                        Button Link (e.g., #contact or https://...)
                      </label>
                      <input
                        type="text"
                        value={sec.ctaUrl}
                        onChange={(e) =>
                          updateCustomSection(idx, { ctaUrl: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#E4DDD3] bg-white text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="px-7 py-3 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white font-medium text-sm transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
      >
        <Save className="w-4 h-4" />
        <span>{saving ? 'Saving Website...' : 'Save Whole Website'}</span>
      </button>
    </form>
  );
}
