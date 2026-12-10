import { FormEvent, useState } from 'react';
import { Check, Copy, Download, Mail, MapPin, Phone, Send } from 'lucide-react';
import { submitContactMessage } from '../firebase';
import { ProfileInfo } from '../types/portfolio';
import { getNormalizedCvUrl, triggerCvDownload } from '../utils/downloadCv';
import { SpotlightCard } from './SpotlightCard';

interface ContactSectionProps {
  profile: ProfileInfo;
}

export function ContactSection({ profile }: ContactSectionProps) {
  const cvUrl = getNormalizedCvUrl(profile.originalPdfUrl);
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = senderEmail.trim();
    const cleanMessage = message.trim();

    if (!cleanName || !cleanEmail || !cleanMessage) {
      setErrorMsg('Please enter your name, email address, and message.');
      setSubmitted(false);
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      setSubmitted(false);
      return;
    }

    setErrorMsg('');
    setSubmitted(false);
    setSending(true);

    try {
      await submitContactMessage({
        senderName: cleanName,
        senderEmail: cleanEmail,
        senderPhone,
        subject,
        message: cleanMessage,
      });
      setName('');
      setSenderEmail('');
      setSenderPhone('');
      setSubject('');
      setMessage('');
      setSubmitted(true);
    } catch {
      setErrorMsg('Could not deliver your message right now. Please try again in a moment.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section id="contact" className="relative py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* Direct Contact Info */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-mono tracking-widest text-sky-600 dark:text-sky-400">
                GET IN TOUCH
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#14122B] dark:text-white text-balance">
                Let’s{' '}
                <span className="bg-gradient-to-r from-violet-600 to-sky-500 dark:from-violet-400 dark:to-sky-400 bg-clip-text text-transparent">
                  Connect
                </span>
              </h2>
            </div>

            <p className="text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-300">
              Available for Executive Supply Chain, Inventory Control, and Store Operations
              leadership across manufacturing and industrial groups.
            </p>

            <div className="space-y-3 pt-1">
              <SpotlightCard className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-300">
                    <Mail className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-medium text-[#14122B] dark:text-white truncate">
                    {profile.email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="no-print inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-full bg-indigo-50 dark:bg-white/[0.06] text-xs font-mono font-medium text-zinc-700 dark:text-zinc-200 hover:bg-violet-600 hover:text-white transition-colors shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </SpotlightCard>

              {profile.phone && (
                <SpotlightCard className="px-4 py-3.5 flex items-center gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
                    <Phone className="w-4 h-4" />
                  </span>
                  <a
                    href={`tel:${profile.phone.replace(/\s+/g, '')}`}
                    className="text-sm font-mono font-medium text-[#14122B] dark:text-white hover:text-violet-500 transition-colors tabular-nums"
                  >
                    {profile.phone}
                  </a>
                </SpotlightCard>
              )}

              <SpotlightCard className="px-4 py-3.5 flex items-center gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                  <MapPin className="w-4 h-4" />
                </span>
                <span className="text-sm text-zinc-700 dark:text-zinc-200">
                  {profile.location}
                </span>
              </SpotlightCard>
            </div>

            {cvUrl && (
              <div className="pt-1">
                <a
                  href={cvUrl}
                  download="Kamrul_Hasan_CV.pdf"
                  target={cvUrl.startsWith('data:') ? undefined : '_blank'}
                  rel={cvUrl.startsWith('data:') ? undefined : 'noreferrer'}
                  onClick={(e) => triggerCvDownload(e, cvUrl, 'Kamrul_Hasan_CV.pdf')}
                  className="no-print inline-flex items-center gap-2 min-h-[44px] rounded-full border border-indigo-200 dark:border-violet-400/35 bg-white/80 dark:bg-white/[0.04] px-6 py-2.5 text-sm font-semibold text-[#14122B] dark:text-white hover:border-violet-500 transition-colors"
                >
                  <Download className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  <span>Download CV PDF</span>
                </a>
              </div>
            )}
          </div>

          {/* Direct Message Form (Saves straight to Firestore Admin Inbox) */}
          <div className="no-print lg:col-span-7">
            <SpotlightCard className="p-6 sm:p-8">
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-2"
                    >
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      maxLength={120}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="HR Manager / Recruiter"
                      className="w-full min-h-[44px] rounded-xl border border-indigo-200/80 dark:border-white/15 bg-white dark:bg-[#0B091A] px-3.5 py-2.5 text-sm text-[#14122B] dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-2"
                    >
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      maxLength={160}
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      placeholder="hr@company.com"
                      className="w-full min-h-[44px] rounded-xl border border-indigo-200/80 dark:border-white/15 bg-white dark:bg-[#0B091A] px-3.5 py-2.5 text-sm text-[#14122B] dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-2"
                    >
                      Phone / WhatsApp (Optional)
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      maxLength={40}
                      value={senderPhone}
                      onChange={(e) => setSenderPhone(e.target.value)}
                      placeholder="+880 1XXX-XXXXXX"
                      className="w-full min-h-[44px] rounded-xl border border-indigo-200/80 dark:border-white/15 bg-white dark:bg-[#0B091A] px-3.5 py-2.5 text-sm text-[#14122B] dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-subject"
                      className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-2"
                    >
                      Subject / Role (Optional)
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      maxLength={160}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Interview Invitation / Inquiry"
                      className="w-full min-h-[44px] rounded-xl border border-indigo-200/80 dark:border-white/15 bg-white dark:bg-[#0B091A] px-3.5 py-2.5 text-sm text-[#14122B] dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-2"
                  >
                    Message or Role Details
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share role details, interview schedule, or inquiry..."
                    className="w-full rounded-xl border border-indigo-200/80 dark:border-white/15 bg-white dark:bg-[#0B091A] px-3.5 py-2.5 text-sm text-[#14122B] dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none resize-y"
                  />
                </div>

                {errorMsg && (
                  <p role="alert" className="text-xs font-medium text-rose-500">
                    {errorMsg}
                  </p>
                )}

                {submitted && !errorMsg && (
                  <p
                    role="status"
                    className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-600 dark:text-emerald-300"
                  >
                    <Check className="w-4 h-4 shrink-0" />
                    <span>Message delivered! Your inquiry has been saved directly for review.</span>
                  </p>
                )}

                <div className="flex items-center justify-end pt-1">
                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex items-center justify-center gap-2 min-h-[46px] rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-7 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:from-violet-500 hover:to-indigo-500 transition-all disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    <span>{sending ? 'Sending...' : 'Send Message'}</span>
                  </button>
                </div>
              </form>
            </SpotlightCard>
          </div>
        </div>
      </div>
    </section>
  );
}
