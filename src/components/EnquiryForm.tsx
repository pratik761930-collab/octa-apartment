import React, { useEffect, useRef, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { CheckCircle2, MessageCircle, Calendar, Send, AlertCircle } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import { useProperty } from '../context/PropertyContext';
import { DEFAULT_SITE_CONTENT } from '../data/defaults';
import { buildWhatsAppUrl, isValidIndianMobile } from '../utils/formatters';
import type { FlatListing, VisitPreference } from '../types/property';

interface EnquiryFormProps {
  preselectedFlat: FlatListing | null;
}

interface SubmittedSummary {
  fullName: string;
  preferredFlatLabel: string;
  moveInDate: string;
  visitPreference: VisitPreference;
}

export default function EnquiryForm({ preselectedFlat }: EnquiryFormProps) {
  const { building, flats } = useProperty();
  const content = { ...DEFAULT_SITE_CONTENT, ...(building.siteContent || {}) };
  const mountTimeRef = useRef(Date.now());

  const [form, setForm] = useState({
    fullName: '',
    mobile: '',
    whatsapp: '',
    preferredFlatId: 'any',
    preferredFlatLabel: 'Any Available Flat / General Enquiry',
    visitPreference: 'Schedule In-Person Visit' as VisitPreference,
    moveInDate: '',
    message: '',
    honeypot: ''
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedData, setSubmittedData] = useState<SubmittedSummary | null>(null);

  useEffect(() => {
    if (preselectedFlat) {
      const cfg = preselectedFlat.configurationLabel || `${preselectedFlat.bedrooms} BHK`;
      const label =
        preselectedFlat.showFlatNumberPublicly && preselectedFlat.flatNumber
          ? `Flat ${preselectedFlat.flatNumber} (${cfg})`
          : `${cfg} — ${preselectedFlat.floorNumber}`;
      setForm((prev) => ({
        ...prev,
        preferredFlatId: preselectedFlat.id,
        preferredFlatLabel: label
      }));
    }
  }, [preselectedFlat]);

  const handleFlatSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    if (selectedId === 'any') {
      setForm((prev) => ({
        ...prev,
        preferredFlatId: 'any',
        preferredFlatLabel: 'Any Available Flat / General Enquiry'
      }));
      return;
    }
    if (selectedId === 'octa-flat-1') {
      setForm((prev) => ({
        ...prev,
        preferredFlatId: 'octa-flat-1',
        preferredFlatLabel: 'Flat 901 (2.5 BHK)'
      }));
      return;
    }
    if (selectedId === 'octa-flat-2') {
      setForm((prev) => ({
        ...prev,
        preferredFlatId: 'octa-flat-2',
        preferredFlatLabel: '2nd Unit Open'
      }));
      return;
    }
    const chosen = flats.find((f) => f.id === selectedId);
    const cfg = chosen ? chosen.configurationLabel || `${chosen.bedrooms} BHK` : '';
    const label = chosen
      ? chosen.showFlatNumberPublicly && chosen.flatNumber
        ? `Flat ${chosen.flatNumber} (${cfg})`
        : `${cfg} — ${chosen.floorNumber}`
      : 'Selected Flat';
    setForm((prev) => ({
      ...prev,
      preferredFlatId: selectedId,
      preferredFlatLabel: label
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Spam & bot protection
    if (form.honeypot.trim() !== '') return;
    if (Date.now() - mountTimeRef.current < 2000) {
      setError('Please take a moment to complete the form before submitting.');
      return;
    }

    const lastSubmit = Number(localStorage.getItem('last_enquiry_ts') || 0);
    if (Date.now() - lastSubmit < 60000) {
      setError('You recently submitted an enquiry. Please wait a minute before sending another.');
      return;
    }

    const trimmedName = form.fullName.trim();
    const trimmedMobile = form.mobile.trim();
    const trimmedWhatsApp = form.whatsapp.trim();
    const trimmedMessage = form.message.trim();

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setError('Please enter your full name (2 to 100 characters).');
      return;
    }
    if (!isValidIndianMobile(trimmedMobile)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (trimmedWhatsApp && !isValidIndianMobile(trimmedWhatsApp)) {
      setError('Please enter a valid 10-digit WhatsApp number or leave it blank.');
      return;
    }
    if (!form.moveInDate) {
      setError('Please select your expected move-in date.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        fullName: trimmedName,
        mobile: trimmedMobile,
        whatsapp: trimmedWhatsApp,
        preferredFlatId: form.preferredFlatId.slice(0, 128),
        preferredFlatLabel: form.preferredFlatLabel.slice(0, 120),
        visitPreference: form.visitPreference,
        moveInDate: form.moveInDate.slice(0, 30),
        message: trimmedMessage.slice(0, 1500),
        status: 'New' as const,
        createdAt: serverTimestamp()
      };

      try {
        await addDoc(collection(db, 'enquiries'), payload);
      } catch (fsError) {
        handleFirestoreError(fsError, OperationType.CREATE, 'enquiries');
      }

      // Non-blocking server notification dispatch (if SMTP is configured on backend)
      fetch('/api/enquiries/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: trimmedName,
          mobile: trimmedMobile,
          whatsapp: trimmedWhatsApp,
          preferredFlatLabel: form.preferredFlatLabel,
          visitPreference: form.visitPreference,
          moveInDate: form.moveInDate,
          message: trimmedMessage
        })
      }).catch(() => {});

      localStorage.setItem('last_enquiry_ts', String(Date.now()));
      setSubmittedData({
        fullName: trimmedName,
        preferredFlatLabel: form.preferredFlatLabel,
        moveInDate: form.moveInDate,
        visitPreference: form.visitPreference
      });
      setForm({
        fullName: '',
        mobile: '',
        whatsapp: '',
        preferredFlatId: 'any',
        preferredFlatLabel: 'Any Available Flat / General Enquiry',
        visitPreference: 'Schedule In-Person Visit',
        moveInDate: '',
        message: '',
        honeypot: ''
      });
    } catch {
      setError('Could not submit your enquiry right now. Please try WhatsApp or try again shortly.');
    } finally {
      setSubmitting(false);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <section id="contact" className="py-20 sm:py-24 bg-[#FAF9F6]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-sm font-medium text-[#936F2D]">{content.contactEyebrow}</p>
          <h2 className="font-serif text-3xl sm:text-5xl text-[#1C1E1C] mt-1.5 text-balance">
            {content.contactHeading}
          </h2>
          <p className="text-[#4F524F] mt-3 text-sm sm:text-base">
            {content.contactSubtitle}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E4DDD3] p-6 sm:p-10">
          {submittedData ? (
            <div className="text-center py-8 space-y-5">
              <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="font-serif text-3xl text-[#1C1E1C]">
                {content.contactSuccessTitle}
              </h3>
              <p className="text-[#4F524F] max-w-lg mx-auto text-sm sm:text-base">
                Thank you, <strong>{submittedData.fullName}</strong>. Your enquiry for{' '}
                <strong>{submittedData.preferredFlatLabel}</strong> has been recorded for the owner.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-3">
                <a
                  href={buildWhatsAppUrl(
                    building.leasingWhatsApp,
                    `Hello, I just submitted an enquiry on your website.\nName: ${submittedData.fullName}\nFlat: ${submittedData.preferredFlatLabel}\nExpected Move-in: ${submittedData.moveInDate}\nPreference: ${submittedData.visitPreference}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-white font-medium text-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Continue on WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => setSubmittedData(null)}
                  className="px-6 py-3 rounded-lg border border-[#E4DDD3] text-sm font-medium text-[#1C1E1C] hover:border-[#1C1E1C] cursor-pointer"
                >
                  Send Another Enquiry
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {/* Hidden Honeypot */}
              <input
                type="text"
                name="website_url"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={form.honeypot}
                onChange={(e) => setForm({ ...form, honeypot: e.target.value })}
                className="hidden"
              />

              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2.5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="enquiry-name"
                    className="block text-xs font-semibold text-[#1C1E1C] mb-2"
                  >
                    Full Name *
                  </label>
                  <input
                    id="enquiry-name"
                    type="text"
                    required
                    maxLength={100}
                    placeholder="e.g., Aarav Sharma"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full px-4 py-3 rounded-lg border border-[#E4DDD3] bg-[#FAF9F6] focus:bg-white focus:outline-none focus:border-[#B68D40] text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="enquiry-mobile"
                    className="block text-xs font-semibold text-[#1C1E1C] mb-2"
                  >
                    Mobile Number *
                  </label>
                  <input
                    id="enquiry-mobile"
                    type="tel"
                    required
                    maxLength={15}
                    placeholder="10-digit mobile number"
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    className="w-full px-4 py-3 rounded-lg border border-[#E4DDD3] bg-[#FAF9F6] focus:bg-white focus:outline-none focus:border-[#B68D40] text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="enquiry-whatsapp"
                    className="block text-xs font-semibold text-[#1C1E1C] mb-2"
                  >
                    WhatsApp Number (Optional)
                  </label>
                  <input
                    id="enquiry-whatsapp"
                    type="tel"
                    maxLength={15}
                    placeholder="If different from mobile"
                    value={form.whatsapp}
                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                    className="w-full px-4 py-3 rounded-lg border border-[#E4DDD3] bg-[#FAF9F6] focus:bg-white focus:outline-none focus:border-[#B68D40] text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="enquiry-flat"
                    className="block text-xs font-semibold text-[#1C1E1C] mb-2"
                  >
                    Preferred Flat
                  </label>
                  <select
                    id="enquiry-flat"
                    value={form.preferredFlatId}
                    onChange={handleFlatSelect}
                    className="w-full px-4 py-3 rounded-lg border border-[#E4DDD3] bg-[#FAF9F6] focus:bg-white focus:outline-none focus:border-[#B68D40] text-sm"
                  >
                    <option value="any">Any Available Flat / General Enquiry</option>
                    {(flats.length > 0
                      ? flats
                      : [
                          {
                            id: 'octa-flat-1',
                            flatNumber: '901',
                            showFlatNumberPublicly: true,
                            configurationLabel: '2.5 BHK',
                            bedrooms: 2,
                            floorNumber: '1st Floor',
                            availabilityStatus: 'Available' as const
                          },
                          {
                            id: 'octa-flat-2',
                            flatNumber: 'Unit 02',
                            showFlatNumberPublicly: false,
                            configurationLabel: '2nd Unit Open',
                            bedrooms: 2,
                            floorNumber: 'Contact for Floor',
                            availabilityStatus: 'Available' as const
                          }
                        ]
                    )
                      .filter((f) => f.availabilityStatus !== 'Rented')
                      .map((flat) => (
                        <option key={flat.id} value={flat.id}>
                          {flat.showFlatNumberPublicly && flat.flatNumber
                            ? `Flat ${flat.flatNumber} — ${flat.configurationLabel || `${flat.bedrooms} BHK`} (${flat.availabilityStatus})`
                            : `${flat.configurationLabel || `${flat.bedrooms} BHK`} — ${flat.floorNumber} (${flat.availabilityStatus})`}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="enquiry-date"
                    className="block text-xs font-semibold text-[#1C1E1C] mb-2"
                  >
                    Expected Move-In Date *
                  </label>
                  <input
                    id="enquiry-date"
                    type="date"
                    required
                    min={todayStr}
                    value={form.moveInDate}
                    onChange={(e) => setForm({ ...form, moveInDate: e.target.value })}
                    className="w-full px-4 py-3 rounded-lg border border-[#E4DDD3] bg-[#FAF9F6] focus:bg-white focus:outline-none focus:border-[#B68D40] text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="enquiry-visit"
                    className="block text-xs font-semibold text-[#1C1E1C] mb-2"
                  >
                    Visit Preference
                  </label>
                  <select
                    id="enquiry-visit"
                    value={form.visitPreference}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        visitPreference: e.target.value as VisitPreference
                      })
                    }
                    className="w-full px-4 py-3 rounded-lg border border-[#E4DDD3] bg-[#FAF9F6] focus:bg-white focus:outline-none focus:border-[#B68D40] text-sm"
                  >
                    <option value="Schedule In-Person Visit">Schedule In-Person Visit</option>
                    <option value="Request Video Walkthrough">Request Video Walkthrough</option>
                    <option value="General Rental Enquiry">General Rental Enquiry</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="enquiry-message"
                  className="block text-xs font-semibold text-[#1C1E1C] mb-2"
                >
                  Message
                </label>
                <textarea
                  id="enquiry-message"
                  rows={4}
                  maxLength={1500}
                  placeholder="Share number of occupants, preferred date and time for a property visit, or any questions..."
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-[#E4DDD3] bg-[#FAF9F6] focus:bg-white focus:outline-none focus:border-[#B68D40] text-sm"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
                <p className="text-xs text-[#4F524F] flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#B68D40]" />
                  <span>
                    {content.contactOwnerNote}
                    {building.visitHours ? ` (${building.visitHours})` : ''}
                  </span>
                </p>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-lg bg-[#1C1E1C] hover:bg-[#B68D40] text-white font-medium text-sm transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Submitting...'
                      : content.contactSubmitLabel || 'Submit Enquiry'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
