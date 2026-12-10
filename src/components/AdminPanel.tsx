import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import {
  User as FirebaseUser,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import {
  Activity,
  ArrowLeft,
  Check,
  Clock,
  Code2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  Globe,
  ImagePlus,
  Inbox,
  LogOut,
  Mail,
  MailOpen,
  Monitor,
  Phone,
  Plus,
  Radio,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { DEFAULT_PORTFOLIO } from '../data/defaultPortfolio';
import { splicePortfolioIntoBloggerXml } from '../utils/bloggerExport';
import { getNormalizedCvUrl, triggerCvDownload } from '../utils/downloadCv';
import {
  AdminAccessRequest,
  ApprovedAdminRecord,
  BOOTSTRAP_ADMIN_EMAIL,
  ContactMessageRecord,
  OperationType,
  SiteAnalyticsSummary,
  SitePresenceRecord,
  approveAdminAccessRequest,
  auth,
  db,
  deleteContactMessage,
  googleProvider,
  handleFirestoreError,
  markContactMessageStatus,
  rejectAdminAccessRequest,
  resetPortfolioInFirestore,
  resetVisitorAnalytics,
  revokeApprovedAdmin,
  savePortfolioToFirestore,
  submitAdminAccessRequest,
  withdrawAdminAccessRequest,
} from '../firebase';
import {
  CertificationItem,
  EducationItem,
  ExperienceItem,
  KeyMetric,
  PersonalDetails,
  PortfolioData,
  ProjectItem,
  ReferenceItem,
  SkillGroup,
  SkillMeter,
} from '../types/portfolio';

interface AdminPanelProps {
  data: PortfolioData;
  onSaveData: (next: PortfolioData) => void;
  onResetData: () => void;
  onBackToSite: () => void;
}

type AdminTab =
  | 'visitors'
  | 'messages'
  | 'profile'
  | 'metrics'
  | 'experience'
  | 'skills'
  | 'projects'
  | 'education'
  | 'access'
  | 'security';

const EMPTY_PERSONAL: PersonalDetails = {
  fatherName: '',
  motherName: '',
  presentAddress: '',
  permanentAddress: '',
  dateOfBirth: '',
  nationality: '',
  religion: '',
  maritalStatus: '',
  bloodGroup: '',
  height: '',
};

const inputCls =
  'w-full rounded-xl border border-indigo-200/80 dark:border-white/15 bg-white dark:bg-[#0B091A] px-3.5 py-2.5 text-sm text-[#14122B] dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none';

const labelCls = 'block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5';

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function compressImageToDataUri(file: File, maxDim = 960, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outMime, quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function getTimestampMillis(ts: unknown): number {
  if (!ts || typeof ts !== 'object') return 0;
  const obj = ts as { toMillis?: () => number; seconds?: number };
  if (typeof obj.toMillis === 'function') return obj.toMillis();
  if (typeof obj.seconds === 'number') return obj.seconds * 1000;
  return 0;
}

function GoogleMark() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function AdminPanel({
  data,
  onSaveData,
  onResetData,
  onBackToSite,
}: AdminPanelProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isBootstrapAdmin, setIsBootstrapAdmin] = useState(false);
  const [isApprovedSecondary, setIsApprovedSecondary] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  // Applicant access request state
  const [myRequest, setMyRequest] = useState<AdminAccessRequest | null>(null);
  const [requestNote, setRequestNote] = useState('');
  const [requestBusy, setRequestBusy] = useState(false);

  // Primary admin queue & approved admins state
  const [accessRequests, setAccessRequests] = useState<AdminAccessRequest[]>([]);
  const [approvedAdmins, setApprovedAdmins] = useState<ApprovedAdminRecord[]>([]);
  const [reviewingUid, setReviewingUid] = useState<string | null>(null);

  const [draft, setDraft] = useState<PortfolioData>(() => structuredClone(data));
  const [activeTab, setActiveTab] = useState<AdminTab>('profile');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Real-time visitor analytics & inbox messages state
  const [totalViews, setTotalViews] = useState<number>(0);
  const [analyticsUpdatedAt, setAnalyticsUpdatedAt] = useState<number>(0);
  const [presenceList, setPresenceList] = useState<SitePresenceRecord[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [resettingStats, setResettingStats] = useState(false);
  const [messagesList, setMessagesList] = useState<ContactMessageRecord[]>([]);
  const [messageBusyId, setMessageBusyId] = useState<string | null>(null);

  const isAuthorizedAdmin = isBootstrapAdmin || isApprovedSecondary;

  useEffect(() => {
    if (!dirty) {
      setDraft(structuredClone(data));
    }
  }, [data, dirty]);

  useEffect(() => {
    getRedirectResult(auth).catch((err: unknown) => {
      const code = (err as { code?: string })?.code || '';
      const msg = err instanceof Error ? err.message : 'Google redirect sign-in failed.';
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setAuthError(
          `Domain "${host}" is not authorized in Firebase Authentication. Add it to Firebase Console -> Authentication -> Settings -> Authorized domains.`
        );
      } else if (msg) {
        setAuthError(msg);
      }
    });

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthError('');
      if (!nextUser) {
        setIsBootstrapAdmin(false);
        setIsApprovedSecondary(false);
        setMyRequest(null);
        setAccessRequests([]);
        setApprovedAdmins([]);
        setAuthReady(true);
        return;
      }
      const email = (nextUser.email || '').trim().toLowerCase();
      setIsBootstrapAdmin(Boolean(nextUser.emailVerified && email === BOOTSTRAP_ADMIN_EMAIL));
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Listen to own /admins/{uid} & /adminRequests/{uid} in real time for non-bootstrap users
  useEffect(() => {
    if (!authReady || !user || isBootstrapAdmin) return;

    const adminPath = `admins/${user.uid}`;
    const unsubAdmin = onSnapshot(
      doc(db, 'admins', user.uid),
      (snap) => {
        setIsApprovedSecondary(Boolean(user.emailVerified && snap.exists()));
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, adminPath);
      }
    );

    const reqPath = `adminRequests/${user.uid}`;
    const unsubReq = onSnapshot(
      doc(db, 'adminRequests', user.uid),
      (snap) => {
        if (snap.exists()) {
          setMyRequest(snap.data() as AdminAccessRequest);
        } else {
          setMyRequest(null);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, reqPath);
      }
    );

    return () => {
      unsubAdmin();
      unsubReq();
    };
  }, [authReady, user, isBootstrapAdmin]);

  // Listen to all requests & approved admins in real time when Primary Admin is signed in
  useEffect(() => {
    if (!authReady || !user || !isBootstrapAdmin) return;

    const unsubReqs = onSnapshot(
      collection(db, 'adminRequests'),
      (snap) => {
        const items: AdminAccessRequest[] = snap.docs.map((d) => ({
          ...(d.data() as AdminAccessRequest),
          uid: d.id,
        }));
        setAccessRequests(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'adminRequests');
      }
    );

    const unsubAdmins = onSnapshot(
      collection(db, 'admins'),
      async (snap) => {
        const items: ApprovedAdminRecord[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<ApprovedAdminRecord, 'uid'>),
          uid: d.id,
        }));
        setApprovedAdmins(items);

        // Keep server upload allowlist synced with approved admins
        try {
          const idToken = await user.getIdToken();
          await fetch('/api/admin/sync-admins', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              admins: items.map((a) => ({ uid: a.uid, email: a.email })),
            }),
          });
        } catch {
          // Non-fatal background sync
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'admins');
      }
    );

    return () => {
      unsubReqs();
      unsubAdmins();
    };
  }, [user, isBootstrapAdmin]);

  const pendingRequests = useMemo(
    () => accessRequests.filter((r) => r.status === 'pending'),
    [accessRequests]
  );

  const reviewedRequests = useMemo(
    () => accessRequests.filter((r) => r.status !== 'pending'),
    [accessRequests]
  );

  // Real-time visitor analytics, live presence & contact inbox listeners for authorized admins
  useEffect(() => {
    if (!user || !isAuthorizedAdmin) {
      setTotalViews(0);
      setPresenceList([]);
      setMessagesList([]);
      return;
    }

    const tickId = window.setInterval(() => setNowMs(Date.now()), 5000);

    const unsubSummary = onSnapshot(
      doc(db, 'analytics', 'summary'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data() as SiteAnalyticsSummary;
          setTotalViews(typeof d.totalViews === 'number' ? d.totalViews : 0);
          setAnalyticsUpdatedAt(getTimestampMillis(d.updatedAt));
        } else {
          setTotalViews(0);
          setAnalyticsUpdatedAt(0);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'analytics/summary');
      }
    );

    const unsubPresence = onSnapshot(
      collection(db, 'sitePresence'),
      (snap) => {
        const items: SitePresenceRecord[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<SitePresenceRecord, 'sessionId'>),
          sessionId: d.id,
        }));
        setPresenceList(items);
        setNowMs(Date.now());
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'sitePresence');
      }
    );

    const unsubMessages = onSnapshot(
      collection(db, 'contactMessages'),
      (snap) => {
        const items: ContactMessageRecord[] = snap.docs
          .map((d) => ({
            ...(d.data() as Omit<ContactMessageRecord, 'id'>),
            id: d.id,
          }))
          .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
        setMessagesList(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'contactMessages');
      }
    );

    return () => {
      window.clearInterval(tickId);
      unsubSummary();
      unsubPresence();
      unsubMessages();
    };
  }, [user, isAuthorizedAdmin]);

  const unreadMessagesCount = useMemo(
    () => messagesList.filter((m) => m.status === 'unread').length,
    [messagesList]
  );

  const activeVisitors = useMemo(() => {
    return presenceList
      .filter((item) => {
        const seenMs = getTimestampMillis(item.lastSeen);
        return seenMs === 0 || nowMs - seenMs <= 65_000;
      })
      .sort((a, b) => getTimestampMillis(b.lastSeen) - getTimestampMillis(a.lastSeen));
  }, [presenceList, nowMs]);

  const deviceBreakdown = useMemo(() => {
    let desktop = 0;
    let mobile = 0;
    let tablet = 0;
    activeVisitors.forEach((v) => {
      if (v.device === 'mobile') mobile += 1;
      else if (v.device === 'tablet') tablet += 1;
      else desktop += 1;
    });
    return { desktop, mobile, tablet };
  }, [activeVisitors]);

  const showNote = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const updateDraft = (updater: (prev: PortfolioData) => PortfolioData) => {
    setDraft((prev) => updater(prev));
    setDirty(true);
  };

  const formatAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
    if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Domain "${host}" is not authorized in Firebase Auth. Add it in Firebase Console -> Authentication -> Settings -> Authorized domains, or sign in via your main app URL.`;
    }
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      return 'Browser blocked the Google sign-in popup. Click "Use Redirect Sign-In" below.';
    }
    if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
      return 'Sign-in popup closed before finishing. Try again or use "Redirect Sign-In" below.';
    }
    return msg;
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirErr) {
          setAuthError(formatAuthError(redirErr));
        }
      } else {
        setAuthError(formatAuthError(err));
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRedirectSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      setAuthError(formatAuthError(err));
      setAuthBusy(false);
    }
  };

  const handleSwitchAccount = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleSubmitAccessRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified) {
      setAuthError('A verified Google email is required to apply.');
      return;
    }
    setRequestBusy(true);
    setAuthError('');
    try {
      await submitAdminAccessRequest(user, requestNote);
      setRequestNote('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to submit request.';
      setAuthError(msg);
    } finally {
      setRequestBusy(false);
    }
  };

  const handleWithdrawOrReapply = async () => {
    if (!user) return;
    setRequestBusy(true);
    setAuthError('');
    try {
      await withdrawAdminAccessRequest(user.uid);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not reset request.';
      setAuthError(msg);
    } finally {
      setRequestBusy(false);
    }
  };

  const handleApproveRequest = async (reqItem: AdminAccessRequest) => {
    if (!user || !isBootstrapAdmin) return;
    setReviewingUid(reqItem.uid);
    try {
      await approveAdminAccessRequest(reqItem, user.uid);
      showNote('ok', `Approved admin access for ${reqItem.email}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to approve request.';
      showNote('err', msg);
    } finally {
      setReviewingUid(null);
    }
  };

  const handleRejectRequest = async (reqItem: AdminAccessRequest) => {
    if (!user || !isBootstrapAdmin) return;
    setReviewingUid(reqItem.uid);
    try {
      await rejectAdminAccessRequest(reqItem.uid, user.uid);
      showNote('ok', `Declined access request from ${reqItem.email}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to decline request.';
      showNote('err', msg);
    } finally {
      setReviewingUid(null);
    }
  };

  const handleRevokeAdmin = async (admin: ApprovedAdminRecord) => {
    if (!user || !isBootstrapAdmin) return;
    setReviewingUid(admin.uid);
    try {
      await revokeApprovedAdmin(admin.uid);
      showNote('ok', `Removed admin access for ${admin.email}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to remove admin.';
      showNote('err', msg);
    } finally {
      setReviewingUid(null);
    }
  };

  const handleSaveAll = async () => {
    if (!user || !isAuthorizedAdmin) return;
    setSaving(true);
    try {
      await savePortfolioToFirestore(draft, user.uid);
      onSaveData(draft);
      setDirty(false);
      showNote('ok', 'All portfolio changes saved and published live.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save portfolio changes.';
      showNote('err', msg);
    } finally {
      setSaving(false);
    }
  };

  const uploadMediaFile = async (
    file: File,
    key: string,
    onSuccessUrl: (url: string) => void
  ) => {
    if (!user || !isAuthorizedAdmin) return;
    const isPdf =
      file.type === 'application/pdf' ||
      file.type === 'application/x-pdf' ||
      file.name.toLowerCase().endsWith('.pdf');
    const isImage =
      file.type.startsWith('image/') ||
      /\.(jpe?g|png|webp|gif)$/i.test(file.name);

    if (!isPdf && !isImage) {
      showNote('err', 'Please select a valid PDF document or JPEG/PNG/WebP/GIF image.');
      return;
    }

    if (isPdf && file.size > 10 * 1024 * 1024) {
      showNote('err', 'PDF resume must be smaller than 10 MB.');
      return;
    }
    if (isImage && file.size > 5.5 * 1024 * 1024) {
      showNote('err', 'Image must be smaller than 5.5 MB.');
      return;
    }

    setUploadingKey(key);
    try {
      const isBloggerStatic =
        Boolean(window.__IS_BLOGGER_THEME__) ||
        window.location.hostname.toLowerCase().endsWith('.blogspot.com');

      let rawDataUri = '';
      if (isPdf) {
        const loaded = await readFileAsBase64(file);
        const commaIdx = loaded.indexOf(',');
        const payloadPart = commaIdx !== -1 ? loaded.slice(commaIdx + 1) : loaded;
        rawDataUri = `data:application/pdf;base64,${payloadPart}`;
      } else {
        rawDataUri = await readFileAsBase64(file);
      }

      let serverErrorMsg = '';
      if (!isBloggerStatic) {
        try {
          const idToken = await user.getIdToken();
          const res = await fetch('/api/upload', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              mimeType: isPdf ? 'application/pdf' : file.type || 'image/jpeg',
              fileName: file.name,
              base64: rawDataUri,
            }),
          });
          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            const json = await res.json();
            if (res.ok && json.url) {
              onSuccessUrl(json.url);
              showNote(
                'ok',
                isPdf
                  ? 'CV PDF uploaded successfully. Click "Save Changes" to publish.'
                  : 'Uploaded successfully. Click "Save Changes" to publish.'
              );
              return;
            }
            serverErrorMsg = json.error || `Upload failed (${res.status}).`;
          }
        } catch {
          serverErrorMsg = 'Upload server unreachable.';
        }
      }

      // Direct Firestore Data URI fallback (works on Blogger & when server storage is unavailable)
      if (isImage) {
        const targetDim = key === 'brandLogoUrl' ? 256 : 760;
        const compressed = await compressImageToDataUri(file, targetDim, 0.78);
        if (compressed.length > 740_000) {
          showNote(
            'err',
            serverErrorMsg || 'Compressed image too large for Firestore. Please paste an HTTPS image URL.'
          );
          return;
        }
        onSuccessUrl(compressed);
        showNote('ok', 'Photo prepared for Firestore. Click "Save Changes" to publish.');
        return;
      }

      if (isPdf) {
        if (rawDataUri.length <= 750_000) {
          onSuccessUrl(rawDataUri);
          showNote(
            'ok',
            'CV PDF embedded for Firestore. Click "Save Changes" to publish.'
          );
          return;
        }
        showNote(
          'err',
          serverErrorMsg ||
            'PDF exceeds 540 KB limit for direct Blogger/Firestore storage. Please compress under 540 KB or paste a Google Drive / HTTPS PDF link below.'
        );
      }
    } catch {
      showNote('err', 'Error reading or uploading the selected file.');
    } finally {
      setUploadingKey(null);
    }
  };

  const [exportingBlogger, setExportingBlogger] = useState(false);
  const [bloggerXmlPreview, setBloggerXmlPreview] = useState('');

  const generateBloggerXmlString = async (): Promise<string> => {
    const res = await fetch('/kamrul-hasan-blogger-theme.xml');
    if (!res.ok) {
      throw new Error('Could not load compiled Blogger theme template.');
    }
    const baseXml = await res.text();
    if (!baseXml.includes('/*BLOGGER_PORTFOLIO_DATA*/')) {
      throw new Error('Invalid Blogger theme template.');
    }
    return splicePortfolioIntoBloggerXml(baseXml, draft);
  };

  const handleDownloadBloggerXml = async () => {
    setExportingBlogger(true);
    try {
      const xml = await generateBloggerXmlString();
      const blob = new Blob([xml], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'kamrul-hasan-blogger-theme.xml';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      showNote('ok', 'Blogger theme XML downloaded with your current portfolio data.');
    } catch {
      showNote('err', 'Could not generate Blogger XML.');
    } finally {
      setExportingBlogger(false);
    }
  };

  const handleCopyBloggerXml = async () => {
    setExportingBlogger(true);
    try {
      const xml = await generateBloggerXmlString();
      setBloggerXmlPreview(xml);
      await navigator.clipboard.writeText(xml);
      showNote('ok', 'Theme XML copied! Open Blogger -> Theme -> Edit HTML and paste all.');
    } catch {
      showNote('ok', 'XML code opened below — press Ctrl+A then Ctrl+C to copy.');
    } finally {
      setExportingBlogger(false);
    }
  };

  const handleResetDefault = async () => {
    if (!user || !isAuthorizedAdmin) return;
    try {
      await resetPortfolioInFirestore();
      onResetData();
      setDraft(structuredClone(DEFAULT_PORTFOLIO));
      setDirty(false);
      setConfirmReset(false);
      showNote('ok', 'Portfolio restored to default CV data.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error resetting portfolio.';
      showNote('err', msg);
    }
  };

  // Loading / Google Sign-In Gate
  if (!authReady || !user) {
    return (
      <div className="min-h-screen bg-[#F6F6FB] dark:bg-[#070514] text-[#14122B] dark:text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-indigo-200/80 dark:border-violet-500/25 bg-white/95 dark:bg-[#110F26]/95 p-7 shadow-2xl space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/25">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <h1 className="font-display text-xl font-bold">Admin Sign In</h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Google Authentication Required
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-violet-600 dark:hover:text-violet-400"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Site</span>
            </button>
          </div>

          {!authReady ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400 py-4">
              Checking sign-in session...
            </p>
          ) : (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300 rounded-xl border border-indigo-200/70 dark:border-white/10 bg-indigo-50/50 dark:bg-white/[0.03] px-4 py-3">
                Sign in with Google to enter the Admin CMS or request admin access from the
                primary owner.
              </p>

              {authError && (
                <p className="text-xs font-medium text-rose-500 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 leading-relaxed">
                  {authError}
                </p>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={authBusy}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2.5 rounded-full bg-white dark:bg-white text-zinc-900 border border-zinc-200 px-6 py-2.5 text-sm font-semibold shadow-md hover:bg-zinc-50 transition-colors disabled:opacity-60"
              >
                <GoogleMark />
                <span>{authBusy ? 'Connecting...' : 'Sign in with Google'}</span>
              </button>

              <button
                type="button"
                onClick={handleRedirectSignIn}
                disabled={authBusy}
                className="w-full min-h-[40px] inline-flex items-center justify-center rounded-full border border-indigo-200 dark:border-white/15 px-5 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:border-violet-500 hover:text-violet-600 dark:hover:text-white transition-colors disabled:opacity-60"
              >
                Popup not opening? Use Redirect Sign-In
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Non-admin user: Apply for Access / Pending / Rejected Screen
  if (!isAuthorizedAdmin) {
    return (
      <div className="min-h-screen bg-[#F6F6FB] dark:bg-[#070514] text-[#14122B] dark:text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-indigo-200/80 dark:border-violet-500/25 bg-white/95 dark:bg-[#110F26]/95 p-7 shadow-2xl space-y-5">
          {/* Signed-in User Header */}
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-indigo-200/70 dark:border-white/10">
            <div className="flex items-center gap-3 min-w-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Applicant'}
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 rounded-full object-cover border border-violet-400/35 shrink-0"
                />
              ) : (
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white font-bold">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{user.displayName || 'Google User'}</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-indigo-200 dark:border-white/15 text-zinc-500 hover:text-rose-500"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-xl border border-indigo-200/70 dark:border-white/10 bg-indigo-50/50 dark:bg-white/[0.03] px-4 py-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300 space-y-1">
            <p>
              Primary Owner account:{' '}
              <strong className="text-[#14122B] dark:text-white">{BOOTSTRAP_ADMIN_EMAIL}</strong>
            </p>
            <p>
              If you own this portfolio, click <strong>Switch</strong> below to sign in with that
              Gmail, or request access from this email.
            </p>
          </div>

          {myRequest?.status === 'pending' ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                  <Clock className="w-5 h-5" />
                </span>
                <div>
                  <h1 className="font-display text-lg font-bold">Approval Pending</h1>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Waiting for primary admin approval
                  </p>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3">
                Your admin access request has been submitted. Once the primary admin approves your
                request, this page will automatically unlock the Admin CMS.
              </p>

              {myRequest.note && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Your note: “{myRequest.note}”
                </p>
              )}

              {authError && <p className="text-xs font-medium text-rose-500">{authError}</p>}

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleWithdrawOrReapply}
                  disabled={requestBusy}
                  className="rounded-full border border-rose-500/35 px-4 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 disabled:opacity-60"
                >
                  Withdraw Request
                </button>
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  disabled={authBusy}
                  className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 dark:border-white/15 px-4 py-2 text-xs font-semibold"
                >
                  <GoogleMark />
                  <span>Switch Account</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToSite}
                  className="rounded-full border border-indigo-200 dark:border-white/15 px-4 py-2 text-xs font-semibold"
                >
                  Back to Site
                </button>
              </div>
            </div>
          ) : myRequest?.status === 'rejected' ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500">
                  <ShieldAlert className="w-5 h-5" />
                </span>
                <div>
                  <h1 className="font-display text-lg font-bold">Request Declined</h1>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    The primary admin declined this access request.
                  </p>
                </div>
              </div>

              {authError && <p className="text-xs font-medium text-rose-500">{authError}</p>}

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleWithdrawOrReapply}
                  disabled={requestBusy}
                  className="rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60"
                >
                  Apply Again
                </button>
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  disabled={authBusy}
                  className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 dark:border-white/15 px-4 py-2 text-xs font-semibold"
                >
                  <GoogleMark />
                  <span>Switch Account</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToSite}
                  className="rounded-full border border-indigo-200 dark:border-white/15 px-4 py-2 text-xs font-semibold"
                >
                  Back to Site
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitAccessRequest} className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
                  <UserPlus className="w-5 h-5" />
                </span>
                <div>
                  <h1 className="font-display text-lg font-bold">Request Admin Access</h1>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Apply for permission from the primary admin
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="access-note" className={labelCls}>
                  Message to Primary Admin (Optional)
                </label>
                <textarea
                  id="access-note"
                  rows={3}
                  maxLength={300}
                  value={requestNote}
                  onChange={(e) => setRequestNote(e.target.value)}
                  placeholder="Briefly describe who you are or what you will update..."
                  className={inputCls}
                />
              </div>

              {authError && <p className="text-xs font-medium text-rose-500">{authError}</p>}

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="submit"
                  disabled={requestBusy}
                  className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-lg shadow-violet-600/25 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{requestBusy ? 'Submitting...' : 'Apply for Admin Access'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  disabled={authBusy}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-indigo-200 dark:border-white/15 px-4 py-2 text-xs font-semibold"
                >
                  <GoogleMark />
                  <span>Switch</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToSite}
                  className="min-h-[42px] rounded-full border border-indigo-200 dark:border-white/15 px-4 py-2 text-xs font-semibold"
                >
                  Site
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  const TABS: { id: AdminTab; label: string; badge?: number }[] = [
    { id: 'visitors', label: 'Live Viewers', badge: activeVisitors.length },
    { id: 'messages', label: 'Inbox Messages', badge: unreadMessagesCount },
    { id: 'profile', label: 'Profile & Photos' },
    { id: 'metrics', label: 'About Stats' },
    { id: 'experience', label: 'Experience' },
    { id: 'skills', label: 'Skills & Meters' },
    { id: 'projects', label: 'Projects & Photos' },
    { id: 'education', label: 'Education & Personal' },
    ...(isBootstrapAdmin
      ? [
          {
            id: 'access' as const,
            label: 'Admin Access',
            badge: pendingRequests.length,
          },
        ]
      : []),
    { id: 'security', label: 'Account & Reset' },
  ];

  const personal = draft.personalInfo || EMPTY_PERSONAL;

  const handleToggleMessageStatus = async (msgItem: ContactMessageRecord) => {
    if (!user) return;
    setMessageBusyId(msgItem.id);
    const nextStatus = msgItem.status === 'unread' ? 'read' : 'unread';
    try {
      await markContactMessageStatus(msgItem.id, nextStatus, user.uid);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update message status.';
      showNote('err', msg);
    } finally {
      setMessageBusyId(null);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    setMessageBusyId(messageId);
    try {
      await deleteContactMessage(messageId);
      showNote('ok', 'Message deleted from inbox.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete message.';
      showNote('err', msg);
    } finally {
      setMessageBusyId(null);
    }
  };

  const handleResetAnalytics = async () => {
    setResettingStats(true);
    try {
      await resetVisitorAnalytics();
      showNote('ok', 'Visitor counters reset back to 0.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to reset visitor counters.';
      showNote('err', msg);
    } finally {
      setResettingStats(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6FB] dark:bg-[#070514] text-[#14122B] dark:text-white pb-16">
      {/* Top Sticky Admin Header */}
      <header className="sticky top-0 z-30 border-b border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#0F0C24]/95 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Admin'}
                referrerPolicy="no-referrer"
                className="h-9 w-9 shrink-0 rounded-full border border-violet-400/40 object-cover"
              />
            ) : (
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-sky-500 text-white font-display font-bold">
                {(user.displayName || user.email || 'A').charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-sm sm:text-base font-bold truncate">
                  Portfolio Admin CMS
                </h1>
                <span className="hidden sm:inline-flex rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[10px] font-mono text-violet-600 dark:text-violet-300">
                  {isBootstrapAdmin ? 'Primary' : 'Approved'}
                </span>
              </div>
              <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
                {dirty ? 'Unsaved changes' : user.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('messages')}
              title="Open Inbox Messages"
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] rounded-full border border-violet-500/35 bg-violet-500/10 px-3 py-1.5 text-xs font-mono font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-500/15 transition-colors tabular-nums"
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>{unreadMessagesCount} Unread</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('visitors')}
              title="Open Real-Time Visitor Dashboard"
              className="hidden md:inline-flex items-center gap-2 min-h-[38px] rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 transition-colors tabular-nums"
            >
              <span className="relative flex h-2 w-2">
                {activeVisitors.length > 0 && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    activeVisitors.length > 0 ? 'bg-emerald-500' : 'bg-zinc-400'
                  }`}
                />
              </span>
              <span>{activeVisitors.length} Live</span>
              <span className="text-zinc-400">·</span>
              <span>{totalViews} Views</span>
            </button>

            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving}
              className="inline-flex items-center gap-1.5 min-h-[38px] rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-md shadow-violet-600/25 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>

            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 min-h-[38px] rounded-full border border-indigo-200 dark:border-white/15 px-3.5 py-1.5 text-xs font-semibold hover:border-violet-500"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">View Site</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="inline-flex items-center justify-center h-9 w-9 rounded-full border border-indigo-200 dark:border-white/15 text-zinc-600 dark:text-zinc-300 hover:text-rose-500"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {feedback && (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
              feedback.type === 'ok'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300'
            }`}
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Always-Visible Real-Time Live Visitor Overview Bar (Starts from 0) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => setActiveTab('visitors')}
            className="text-left rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-4 hover:border-violet-500/45 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Live Viewers Now</span>
              <Radio
                className={`w-4 h-4 ${
                  activeVisitors.length > 0 ? 'text-emerald-500 animate-pulse' : 'text-zinc-400'
                }`}
              />
            </div>
            <p className="mt-1.5 font-display text-2xl font-extrabold tabular-nums">
              {activeVisitors.length}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('visitors')}
            className="text-left rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-4 hover:border-violet-500/45 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Total Portfolio Views</span>
              <Eye className="w-4 h-4 text-violet-500" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-extrabold tabular-nums">
              {totalViews}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('visitors')}
            className="text-left rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-4 hover:border-violet-500/45 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Desktop Active</span>
              <Monitor className="w-4 h-4 text-sky-500" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-extrabold tabular-nums">
              {deviceBreakdown.desktop}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('visitors')}
            className="text-left rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-4 hover:border-violet-500/45 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Mobile &amp; Tablet</span>
              <Smartphone className="w-4 h-4 text-indigo-500" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-extrabold tabular-nums">
              {deviceBreakdown.mobile + deviceBreakdown.tablet}
            </p>
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-2 min-h-[38px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm'
                    : 'border border-indigo-200 dark:border-white/15 bg-white/80 dark:bg-[#110F26] text-zinc-700 dark:text-zinc-300 hover:border-violet-500'
                }`}
              >
                <span>{t.label}</span>
                {typeof t.badge === 'number' && t.badge > 0 && (
                  <span
                    className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-mono font-bold ${
                      t.id === 'visitors'
                        ? 'bg-emerald-500 text-zinc-950'
                        : t.id === 'messages'
                        ? 'bg-sky-500 text-zinc-950'
                        : 'bg-amber-500 text-zinc-950'
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 0: REAL-TIME LIVE VIEWERS DASHBOARD */}
        {activeTab === 'visitors' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                    <Activity className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-bold">
                      Real-Time Visitor Dashboard
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Live Firestore presence &amp; total visit count starting from 0
                      {analyticsUpdatedAt
                        ? ` · Last visit ${new Date(analyticsUpdatedAt).toLocaleTimeString()}`
                        : ''}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={resettingStats}
                  onClick={handleResetAnalytics}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 px-4 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 disabled:opacity-60"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{resettingStats ? 'Resetting...' : 'Reset Counter to 0'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 space-y-1">
                  <p className="text-xs font-mono text-emerald-600 dark:text-emerald-300">
                    ACTIVE RIGHT NOW
                  </p>
                  <p className="font-display text-3xl font-extrabold tabular-nums">
                    {activeVisitors.length}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Visitors currently viewing the portfolio
                  </p>
                </div>

                <div className="rounded-xl border border-violet-500/25 bg-violet-500/10 p-4 space-y-1">
                  <p className="text-xs font-mono text-violet-600 dark:text-violet-300">
                    TOTAL VIEWS
                  </p>
                  <p className="font-display text-3xl font-extrabold tabular-nums">
                    {totalViews}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Counted live across sessions (starts at 0)
                  </p>
                </div>

                <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 p-4 space-y-1">
                  <p className="text-xs font-mono text-sky-600 dark:text-sky-300">
                    DEVICE SPLIT (LIVE)
                  </p>
                  <div className="flex items-center gap-4 pt-1 text-sm font-bold tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Monitor className="w-4 h-4 text-sky-500" />
                      {deviceBreakdown.desktop}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Smartphone className="w-4 h-4 text-violet-500" />
                      {deviceBreakdown.mobile}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Tablet className="w-4 h-4 text-indigo-500" />
                      {deviceBreakdown.tablet}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Desktop · Mobile · Tablet
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Users className="w-4 h-4 text-violet-500" />
                    <span>Live Active Sessions ({activeVisitors.length})</span>
                  </h3>
                </div>

                {activeVisitors.length === 0 ? (
                  <p className="rounded-xl border border-indigo-200/70 dark:border-white/10 p-5 text-center text-xs text-zinc-500 dark:text-zinc-400">
                    0 visitors currently viewing the public site right now. Open the portfolio in a
                    tab to watch this update live.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-indigo-200/70 dark:border-white/10">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-indigo-50/60 dark:bg-white/[0.04] font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        <tr>
                          <th className="px-4 py-2.5">Session</th>
                          <th className="px-4 py-2.5">Device</th>
                          <th className="px-4 py-2.5">Page</th>
                          <th className="px-4 py-2.5">Last Pulse</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-indigo-200/60 dark:divide-white/10">
                        {activeVisitors.map((v) => {
                          const lastMs = getTimestampMillis(v.lastSeen);
                          const secsAgo = lastMs ? Math.max(0, Math.round((nowMs - lastMs) / 1000)) : 0;
                          return (
                            <tr key={v.sessionId}>
                              <td className="px-4 py-2.5 font-mono text-[11px]">
                                #{v.sessionId.slice(0, 8)}
                              </td>
                              <td className="px-4 py-2.5 capitalize">{v.device}</td>
                              <td className="px-4 py-2.5 font-mono text-[11px] truncate max-w-[200px]">
                                {v.path || '/'}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-[11px] text-emerald-600 dark:text-emerald-300">
                                {secsAgo <= 3 ? 'Just now' : `${secsAgo}s ago`}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 0B: INBOX MESSAGES */}
        {activeTab === 'messages' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
                    <Inbox className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-bold">Contact Form Inbox</h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Messages submitted directly from your portfolio’s Contact section
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="rounded-full border border-sky-500/35 bg-sky-500/10 px-3 py-1 font-semibold text-sky-600 dark:text-sky-300">
                    {unreadMessagesCount} Unread
                  </span>
                  <span className="rounded-full border border-indigo-200 dark:border-white/15 px-3 py-1 text-zinc-500 dark:text-zinc-400">
                    {messagesList.length} Total
                  </span>
                </div>
              </div>

              {messagesList.length === 0 ? (
                <p className="rounded-xl border border-indigo-200/70 dark:border-white/10 p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
                  No messages received yet. Inquiries sent via the “Let’s Connect” form will appear
                  here immediately.
                </p>
              ) : (
                <div className="space-y-4">
                  {messagesList.map((msg) => {
                    const isUnread = msg.status === 'unread';
                    const busy = messageBusyId === msg.id;
                    const createdMs = getTimestampMillis(msg.createdAt);

                    return (
                      <div
                        key={msg.id}
                        className={`rounded-xl border p-5 space-y-3 transition-colors ${
                          isUnread
                            ? 'border-violet-500/45 bg-violet-500/[0.06] dark:bg-violet-500/10'
                            : 'border-indigo-200/70 dark:border-white/10 bg-indigo-50/30 dark:bg-white/[0.02]'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-mono font-semibold ${
                                  isUnread
                                    ? 'bg-sky-500 text-zinc-950'
                                    : 'border border-indigo-200 dark:border-white/15 text-zinc-500 dark:text-zinc-400'
                                }`}
                              >
                                {isUnread ? 'NEW' : 'READ'}
                              </span>
                              <h3 className="font-display text-base font-bold truncate">
                                {msg.senderName}
                              </h3>
                              {createdMs > 0 && (
                                <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                                  · {new Date(createdMs).toLocaleString()}
                                </span>
                              )}
                            </div>

                            {msg.subject && (
                              <p className="text-xs font-semibold text-violet-600 dark:text-violet-300">
                                Subject: {msg.subject}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-600 dark:text-zinc-300 pt-0.5">
                              <a
                                href={`mailto:${msg.senderEmail}`}
                                className="inline-flex items-center gap-1.5 hover:text-violet-500 underline-offset-2 hover:underline"
                              >
                                <Mail className="w-3.5 h-3.5 text-violet-500" />
                                <span>{msg.senderEmail}</span>
                              </a>
                              {msg.senderPhone && (
                                <a
                                  href={`tel:${msg.senderPhone.replace(/\s+/g, '')}`}
                                  className="inline-flex items-center gap-1.5 font-mono hover:text-sky-500"
                                >
                                  <Phone className="w-3.5 h-3.5 text-sky-500" />
                                  <span>{msg.senderPhone}</span>
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleToggleMessageStatus(msg)}
                              className="inline-flex items-center gap-1.5 min-h-[34px] rounded-full border border-indigo-200 dark:border-white/15 px-3.5 py-1 text-xs font-semibold hover:border-violet-500 disabled:opacity-60"
                            >
                              {isUnread ? (
                                <>
                                  <MailOpen className="w-3.5 h-3.5 text-emerald-500" />
                                  <span>Mark Read</span>
                                </>
                              ) : (
                                <>
                                  <Mail className="w-3.5 h-3.5 text-sky-500" />
                                  <span>Mark Unread</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeleteMessage(msg.id)}
                              aria-label="Delete message"
                              className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-rose-500/35 text-rose-500 hover:bg-rose-500/10 disabled:opacity-60"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="rounded-xl border border-indigo-200/60 dark:border-white/10 bg-white/80 dark:bg-[#0B091A] p-4 text-sm leading-relaxed text-[#14122B] dark:text-zinc-200 whitespace-pre-wrap">
                          {msg.message}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 1: PROFILE & PHOTOS */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-5">
              <h2 className="font-display text-lg font-bold">
                Photos &amp; CV PDF Uploads
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
                {[
                  {
                    key: 'brandLogoUrl' as const,
                    title: 'Navbar Logo (Replaces K)',
                    accept: 'image/jpeg,image/png,image/webp,image/gif',
                    isPdf: false,
                    isLogo: true,
                  },
                  {
                    key: 'portraitUrl' as const,
                    title: 'Hero Portrait Photo',
                    accept: 'image/jpeg,image/png,image/webp,image/gif',
                    isPdf: false,
                    isLogo: false,
                  },
                  {
                    key: 'aboutImageUrl' as const,
                    title: 'About Section Photo',
                    accept: 'image/jpeg,image/png,image/webp,image/gif',
                    isPdf: false,
                    isLogo: false,
                  },
                  {
                    key: 'achievementImageUrl' as const,
                    title: 'Career / Achievement Photo',
                    accept: 'image/jpeg,image/png,image/webp,image/gif',
                    isPdf: false,
                    isLogo: false,
                  },
                  {
                    key: 'originalPdfUrl' as const,
                    title: 'Downloadable CV (PDF)',
                    accept: 'application/pdf,.pdf',
                    isPdf: true,
                    isLogo: false,
                  },
                ].map((slot) => {
                  const val = draft.profile[slot.key] || '';
                  const isBusy = uploadingKey === slot.key;

                  return (
                    <div
                      key={slot.key}
                      className="rounded-xl border border-indigo-200/70 dark:border-white/10 bg-indigo-50/40 dark:bg-white/[0.03] p-4 space-y-3"
                    >
                      <p className="text-xs font-semibold">{slot.title}</p>

                      {!slot.isPdf ? (
                        <div className="h-32 w-full overflow-hidden rounded-lg border border-indigo-200/60 dark:border-white/10 bg-zinc-900/50 flex items-center justify-center">
                          {val ? (
                            <img
                              src={val}
                              alt={slot.title}
                              className={
                                slot.isLogo
                                  ? 'h-20 w-20 rounded-xl object-cover border border-white/15 shadow-md'
                                  : 'h-full w-full object-cover object-top'
                              }
                            />
                          ) : slot.isLogo ? (
                            <div className="flex flex-col items-center gap-1.5">
                              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-sky-500 text-lg font-display font-bold text-white shadow-sm">
                                {(draft.profile.brandName || 'K').trim().charAt(0).toUpperCase()}
                              </span>
                              <span className="text-[11px] text-zinc-400">Default letter badge</span>
                            </div>
                          ) : (
                            <span className="text-[11px] text-zinc-400">Using default emblem</span>
                          )}
                        </div>
                      ) : (
                        <div className="h-32 w-full rounded-lg border border-indigo-200/60 dark:border-white/10 bg-zinc-900/20 flex flex-col items-center justify-center p-3 text-center gap-1.5">
                          <FileText className="w-7 h-7 text-violet-500" />
                          <span className="text-[11px] text-zinc-600 dark:text-zinc-300 break-all line-clamp-2">
                            {val
                              ? val.startsWith('data:application/pdf')
                                ? 'Uploaded PDF Resume (Embedded)'
                                : val.split('/').pop()
                              : 'No PDF attached'}
                          </span>
                          {val && (
                            <a
                              href={getNormalizedCvUrl(val)}
                              download="Kamrul_Hasan_CV.pdf"
                              target={val.startsWith('data:') ? undefined : '_blank'}
                              rel={val.startsWith('data:') ? undefined : 'noreferrer'}
                              onClick={(e) => triggerCvDownload(e, getNormalizedCvUrl(val), 'Kamrul_Hasan_CV.pdf')}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-600 dark:text-violet-400 hover:underline"
                            >
                              <Download className="w-3 h-3" />
                              <span>Preview / Download</span>
                            </a>
                          )}
                        </div>
                      )}

                      <input
                        className="w-full rounded-lg border border-indigo-200/80 dark:border-white/15 bg-white dark:bg-[#0B091A] px-2.5 py-1.5 text-[11px] text-[#14122B] dark:text-white placeholder:text-zinc-400 focus:border-violet-500 focus:outline-none"
                        placeholder={
                          slot.isPdf
                            ? 'HTTPS or Google Drive PDF URL...'
                            : 'HTTPS Image URL...'
                        }
                        value={val.startsWith('data:') ? '' : val}
                        onChange={(e) =>
                          updateDraft((prev) => ({
                            ...prev,
                            profile: { ...prev.profile, [slot.key]: e.target.value },
                          }))
                        }
                      />

                      <div className="flex items-center gap-2">
                        <label className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[34px] rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer hover:bg-violet-500">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{isBusy ? 'Uploading...' : 'Upload'}</span>
                          <input
                            type="file"
                            accept={slot.accept}
                            className="hidden"
                            onChange={(e: ChangeEvent<HTMLInputElement>) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              uploadMediaFile(file, slot.key, (url) => {
                                updateDraft((prev) => ({
                                  ...prev,
                                  profile: { ...prev.profile, [slot.key]: url },
                                }));
                              });
                            }}
                          />
                        </label>
                        {val && (
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((prev) => ({
                                ...prev,
                                profile: { ...prev.profile, [slot.key]: '' },
                              }))
                            }
                            aria-label={`Clear ${slot.title}`}
                            className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-indigo-200 dark:border-white/15 text-zinc-500 hover:text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-5">
              <h2 className="font-display text-lg font-bold">Hero, About &amp; Contact Info</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>Navbar Brand Name</label>
                  <input
                    className={inputCls}
                    value={draft.profile.brandName}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, brandName: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Hero Greeting</label>
                  <input
                    className={inputCls}
                    value={draft.profile.greeting}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, greeting: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Full Name</label>
                  <input
                    className={inputCls}
                    value={draft.profile.name}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, name: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Job Role / Title</label>
                  <input
                    className={inputCls}
                    value={draft.profile.role}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, role: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Email Address</label>
                  <input
                    className={inputCls}
                    value={draft.profile.email}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, email: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Phone Number</label>
                  <input
                    className={inputCls}
                    value={draft.profile.phone}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, phone: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Location</label>
                  <input
                    className={inputCls}
                    value={draft.profile.location}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, location: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-1">
                  <label className={labelCls}>Availability Tag</label>
                  <input
                    className={inputCls}
                    value={draft.profile.availability}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, availability: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <div>
                  <label className={labelCls}>Hero Bio</label>
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={draft.profile.bio}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, bio: e.target.value },
                      }))
                    }
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelCls}>About Kicker</label>
                    <input
                      className={inputCls}
                      value={draft.profile.aboutKicker}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          profile: { ...p.profile, aboutKicker: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>About Headline</label>
                    <input
                      className={inputCls}
                      value={draft.profile.aboutHeadline}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          profile: { ...p.profile, aboutHeadline: e.target.value },
                        }))
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>About Bio</label>
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={draft.profile.aboutBio}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, aboutBio: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            {/* Footer & Social Media Icons Card */}
            <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Globe className="w-5 h-5 text-violet-500" />
                  <div>
                    <h2 className="font-display text-lg font-bold">
                      Footer &amp; Social Media Links
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Add links to display icons in the footer, leave empty to hide an icon, or
                      toggle visibility below.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.profile.showFooterSocials !== false}
                  onClick={() =>
                    updateDraft((p) => ({
                      ...p,
                      profile: {
                        ...p.profile,
                        showFooterSocials: p.profile.showFooterSocials === false,
                      },
                    }))
                  }
                  className={`inline-flex items-center gap-2 min-h-[38px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    draft.profile.showFooterSocials !== false
                      ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-zinc-500/10 border border-indigo-200 dark:border-white/15 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {draft.profile.showFooterSocials !== false ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Showing in Footer</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hidden from Footer</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>Facebook URL</label>
                  <input
                    className={inputCls}
                    value={draft.profile.facebook || ''}
                    placeholder="https://facebook.com/..."
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, facebook: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Instagram URL</label>
                  <input
                    className={inputCls}
                    value={draft.profile.instagram || ''}
                    placeholder="https://instagram.com/..."
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, instagram: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>LinkedIn URL</label>
                  <input
                    className={inputCls}
                    value={draft.profile.linkedin}
                    placeholder="https://linkedin.com/in/..."
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, linkedin: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>X / Twitter URL</label>
                  <input
                    className={inputCls}
                    value={draft.profile.twitter || ''}
                    placeholder="https://x.com/..."
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, twitter: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>GitHub URL</label>
                  <input
                    className={inputCls}
                    value={draft.profile.github}
                    placeholder="https://github.com/..."
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, github: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Website URL</label>
                  <input
                    className={inputCls}
                    value={draft.profile.website || ''}
                    placeholder="https://yourwebsite.com"
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        profile: { ...p.profile, website: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ABOUT STATS / METRICS */}
        {activeTab === 'metrics' && (
          <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold">About Highlight Stats</h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  First 3 stats appear prominently in the About Me section.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextMetric: KeyMetric = {
                    id: `m-${Date.now()}`,
                    value: '99%',
                    label: 'New Metric',
                    context: 'Verified',
                  };
                  updateDraft((p) => ({ ...p, metrics: [...p.metrics, nextMetric] }));
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Stat</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {draft.metrics.map((m, idx) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-indigo-200/70 dark:border-white/10 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-violet-500">STAT 0{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          metrics: p.metrics.filter((item) => item.id !== m.id),
                        }))
                      }
                      className="text-zinc-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Value (e.g. 8+ Years)</label>
                      <input
                        className={inputCls}
                        value={m.value}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            metrics: p.metrics.map((it) =>
                              it.id === m.id ? { ...it, value: e.target.value } : it
                            ),
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Label</label>
                      <input
                        className={inputCls}
                        value={m.label}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            metrics: p.metrics.map((it) =>
                              it.id === m.id ? { ...it, label: e.target.value } : it
                            ),
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: EXPERIENCE */}
        {activeTab === 'experience' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Work Experience &amp; Roles</h2>
              <button
                type="button"
                onClick={() => {
                  const nextExp: ExperienceItem = {
                    id: `exp-${Date.now()}`,
                    role: 'New Role',
                    company: 'Company Name',
                    location: 'Chattogram',
                    period: '2026 – Present',
                    employmentType: 'Full-Time',
                    badgeText: 'Verified',
                    summary: '',
                    highlights: ['Key operational responsibility'],
                  };
                  updateDraft((p) => ({ ...p, experience: [nextExp, ...p.experience] }));
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Role</span>
              </button>
            </div>

            {draft.experience.map((exp, idx) => (
              <div
                key={exp.id}
                className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-sky-500">ROLE 0{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        experience: p.experience.filter((item) => item.id !== exp.id),
                      }))
                    }
                    className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Remove</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className={labelCls}>Role Title</label>
                    <input
                      className={inputCls}
                      value={exp.role}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          experience: p.experience.map((it) =>
                            it.id === exp.id ? { ...it, role: e.target.value } : it
                          ),
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Company</label>
                    <input
                      className={inputCls}
                      value={exp.company}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          experience: p.experience.map((it) =>
                            it.id === exp.id ? { ...it, company: e.target.value } : it
                          ),
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Period</label>
                    <input
                      className={inputCls}
                      value={exp.period}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          experience: p.experience.map((it) =>
                            it.id === exp.id ? { ...it, period: e.target.value } : it
                          ),
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Location</label>
                    <input
                      className={inputCls}
                      value={exp.location}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          experience: p.experience.map((it) =>
                            it.id === exp.id ? { ...it, location: e.target.value } : it
                          ),
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Employment Type</label>
                    <input
                      className={inputCls}
                      value={exp.employmentType}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          experience: p.experience.map((it) =>
                            it.id === exp.id ? { ...it, employmentType: e.target.value } : it
                          ),
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Status Pill (e.g. Current / Verified)</label>
                    <input
                      className={inputCls}
                      value={exp.badgeText || ''}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          experience: p.experience.map((it) =>
                            it.id === exp.id ? { ...it, badgeText: e.target.value } : it
                          ),
                        }))
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Summary</label>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={exp.summary}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        experience: p.experience.map((it) =>
                          it.id === exp.id ? { ...it, summary: e.target.value } : it
                        ),
                      }))
                    }
                  />
                </div>

                <div>
                  <label className={labelCls}>Responsibilities / Highlights (one per line)</label>
                  <textarea
                    rows={4}
                    className={inputCls}
                    value={exp.highlights.join('\n')}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        experience: p.experience.map((it) =>
                          it.id === exp.id
                            ? {
                                ...it,
                                highlights: e.target.value
                                  .split('\n')
                                  .map((line) => line.trim())
                                  .filter(Boolean),
                              }
                            : it
                        ),
                      }))
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: SKILLS & METERS */}
        {activeTab === 'skills' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-bold">Skill Progress Bars</h2>
                <button
                  type="button"
                  onClick={() => {
                    const nextMeter: SkillMeter = {
                      id: `sm-${Date.now()}`,
                      name: 'New Skill',
                      level: 85,
                      category: 'Core',
                    };
                    updateDraft((p) => ({
                      ...p,
                      skillMeters: [...(p.skillMeters || []), nextMeter],
                    }));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Skill Bar</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(draft.skillMeters || []).map((meter) => (
                  <div
                    key={meter.id}
                    className="rounded-xl border border-indigo-200/70 dark:border-white/10 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <input
                        className={inputCls}
                        value={meter.name}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            skillMeters: p.skillMeters.map((m) =>
                              m.id === meter.id ? { ...m, name: e.target.value } : m
                            ),
                          }))
                        }
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            skillMeters: p.skillMeters.filter((m) => m.id !== meter.id),
                          }))
                        }
                        className="text-zinc-400 hover:text-rose-500 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={meter.level}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            skillMeters: p.skillMeters.map((m) =>
                              m.id === meter.id ? { ...m, level: Number(e.target.value) } : m
                            ),
                          }))
                        }
                        className="flex-1 accent-violet-600"
                      />
                      <span className="w-12 text-right font-mono text-xs font-bold tabular-nums">
                        {meter.level}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-bold">Skill Discipline Groups</h2>
                <button
                  type="button"
                  onClick={() => {
                    const nextGroup: SkillGroup = {
                      id: `sk-${Date.now()}`,
                      category: 'New Discipline',
                      items: ['Skill 1', 'Skill 2'],
                    };
                    updateDraft((p) => ({ ...p, skills: [...p.skills, nextGroup] }));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Group</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {draft.skills.map((group) => (
                  <div
                    key={group.id}
                    className="rounded-xl border border-indigo-200/70 dark:border-white/10 p-4 space-y-3"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        className={inputCls}
                        value={group.category}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            skills: p.skills.map((g) =>
                              g.id === group.id ? { ...g, category: e.target.value } : g
                            ),
                          }))
                        }
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            skills: p.skills.filter((g) => g.id !== group.id),
                          }))
                        }
                        className="text-zinc-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      className={inputCls}
                      value={group.items.join('\n')}
                      placeholder="One skill per line"
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          skills: p.skills.map((g) =>
                            g.id === group.id
                              ? {
                                  ...g,
                                  items: e.target.value
                                    .split('\n')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                }
                              : g
                          ),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-5 space-y-2">
                <label className={labelCls}>Languages (one per line)</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={(draft.languages || []).join('\n')}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      languages: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    }))
                  }
                />
              </div>

              <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-5 space-y-2">
                <label className={labelCls}>Key Qualities (one per line)</label>
                <textarea
                  rows={4}
                  className={inputCls}
                  value={(draft.qualities || []).join('\n')}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      qualities: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    }))
                  }
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: PROJECTS & COVER PHOTOS */}
        {activeTab === 'projects' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Projects &amp; Operational Work</h2>
              <button
                type="button"
                onClick={() => {
                  const nextProj: ProjectItem = {
                    id: `proj-${Date.now()}`,
                    title: 'New Project',
                    category: 'Operations',
                    year: '2026',
                    client: 'Organization Name',
                    role: 'Lead',
                    summary: 'Project scope and execution summary.',
                    outcome: 'Measurable operational result',
                    stack: ['ERP', 'Inventory'],
                  };
                  updateDraft((p) => ({ ...p, projects: [...p.projects, nextProj] }));
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Project</span>
              </button>
            </div>

            {draft.projects.map((proj, idx) => (
              <div
                key={proj.id}
                className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-sky-500">PROJECT 0{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        projects: p.projects.filter((item) => item.id !== proj.id),
                      }))
                    }
                    className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Remove</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-4 space-y-2.5">
                    <div className="h-36 w-full overflow-hidden rounded-xl border border-indigo-200/70 dark:border-white/10 bg-zinc-900 flex items-center justify-center">
                      {proj.imageUrl ? (
                        <img
                          src={proj.imageUrl}
                          alt={proj.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-xs text-zinc-400">Auto-styled dashboard preview</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[36px] rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer hover:bg-violet-500">
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>
                          {uploadingKey === proj.id ? 'Uploading...' : 'Upload Cover Photo'}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          className="hidden"
                          onChange={(e: ChangeEvent<HTMLInputElement>) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            uploadMediaFile(file, proj.id, (url) => {
                              updateDraft((p) => ({
                                ...p,
                                projects: p.projects.map((it) =>
                                  it.id === proj.id ? { ...it, imageUrl: url } : it
                                ),
                              }));
                            });
                          }}
                        />
                      </label>
                      {proj.imageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((p) => ({
                              ...p,
                              projects: p.projects.map((it) =>
                                it.id === proj.id ? { ...it, imageUrl: '' } : it
                              ),
                            }))
                          }
                          className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-lg border border-indigo-200 dark:border-white/15 text-zinc-500 hover:text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className={labelCls}>Title</label>
                      <input
                        className={inputCls}
                        value={proj.title}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            projects: p.projects.map((it) =>
                              it.id === proj.id ? { ...it, title: e.target.value } : it
                            ),
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Category</label>
                      <input
                        className={inputCls}
                        value={proj.category}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            projects: p.projects.map((it) =>
                              it.id === proj.id ? { ...it, category: e.target.value } : it
                            ),
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Year / Period</label>
                      <input
                        className={inputCls}
                        value={proj.year}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            projects: p.projects.map((it) =>
                              it.id === proj.id ? { ...it, year: e.target.value } : it
                            ),
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Organization / Client</label>
                      <input
                        className={inputCls}
                        value={proj.client}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            projects: p.projects.map((it) =>
                              it.id === proj.id ? { ...it, client: e.target.value } : it
                            ),
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Your Role</label>
                      <input
                        className={inputCls}
                        value={proj.role}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            projects: p.projects.map((it) =>
                              it.id === proj.id ? { ...it, role: e.target.value } : it
                            ),
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Tags / Stack (comma separated)</label>
                      <input
                        className={inputCls}
                        value={proj.stack.join(', ')}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            projects: p.projects.map((it) =>
                              it.id === proj.id
                                ? {
                                    ...it,
                                    stack: e.target.value
                                      .split(',')
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                  }
                                : it
                            ),
                          }))
                        }
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelCls}>Summary</label>
                      <textarea
                        rows={2}
                        className={inputCls}
                        value={proj.summary}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            projects: p.projects.map((it) =>
                              it.id === proj.id ? { ...it, summary: e.target.value } : it
                            ),
                          }))
                        }
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelCls}>Operational Outcome</label>
                      <input
                        className={inputCls}
                        value={proj.outcome}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            projects: p.projects.map((it) =>
                              it.id === proj.id ? { ...it, outcome: e.target.value } : it
                            ),
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Live URL (optional)</label>
                      <input
                        className={inputCls}
                        value={proj.liveUrl || ''}
                        placeholder="https://..."
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            projects: p.projects.map((it) =>
                              it.id === proj.id ? { ...it, liveUrl: e.target.value } : it
                            ),
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Reference / Repo URL (optional)</label>
                      <input
                        className={inputCls}
                        value={proj.repoUrl || ''}
                        placeholder="https://..."
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            projects: p.projects.map((it) =>
                              it.id === proj.id ? { ...it, repoUrl: e.target.value } : it
                            ),
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 6: EDUCATION, REFERENCES & PERSONAL DETAILS */}
        {activeTab === 'education' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">Education</h2>
                <button
                  type="button"
                  onClick={() => {
                    const nextEdu: EducationItem = {
                      id: `edu-${Date.now()}`,
                      degree: 'New Degree',
                      institution: 'Institution Name',
                      location: 'Chattogram',
                      period: '2026',
                      honors: '',
                    };
                    updateDraft((p) => ({ ...p, education: [nextEdu, ...p.education] }));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Degree</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {draft.education.map((edu) => (
                  <div
                    key={edu.id}
                    className="rounded-xl border border-indigo-200/70 dark:border-white/10 p-4 space-y-3"
                  >
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            education: p.education.filter((it) => it.id !== edu.id),
                          }))
                        }
                        className="text-zinc-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      className={inputCls}
                      placeholder="Degree"
                      value={edu.degree}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          education: p.education.map((it) =>
                            it.id === edu.id ? { ...it, degree: e.target.value } : it
                          ),
                        }))
                      }
                    />
                    <input
                      className={inputCls}
                      placeholder="Institution"
                      value={edu.institution}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          education: p.education.map((it) =>
                            it.id === edu.id ? { ...it, institution: e.target.value } : it
                          ),
                        }))
                      }
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        className={inputCls}
                        placeholder="Year / Period"
                        value={edu.period}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            education: p.education.map((it) =>
                              it.id === edu.id ? { ...it, period: e.target.value } : it
                            ),
                          }))
                        }
                      />
                      <input
                        className={inputCls}
                        placeholder="Board / Location"
                        value={edu.location}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            education: p.education.map((it) =>
                              it.id === edu.id ? { ...it, location: e.target.value } : it
                            ),
                          }))
                        }
                      />
                    </div>
                    <input
                      className={inputCls}
                      placeholder="GPA / Honors"
                      value={edu.honors || ''}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          education: p.education.map((it) =>
                            it.id === edu.id ? { ...it, honors: e.target.value } : it
                          ),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">Certifications</h2>
                <button
                  type="button"
                  onClick={() => {
                    const nextCert: CertificationItem = {
                      id: `cert-${Date.now()}`,
                      title: 'Certification Title',
                      issuer: 'Issuer',
                      year: '2026',
                    };
                    updateDraft((p) => ({
                      ...p,
                      certifications: [...p.certifications, nextCert],
                    }));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Certification</span>
                </button>
              </div>
              {draft.certifications.map((cert) => (
                <div key={cert.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <input
                    className={`${inputCls} sm:col-span-5`}
                    value={cert.title}
                    placeholder="Title"
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        certifications: p.certifications.map((c) =>
                          c.id === cert.id ? { ...c, title: e.target.value } : c
                        ),
                      }))
                    }
                  />
                  <input
                    className={`${inputCls} sm:col-span-4`}
                    value={cert.issuer}
                    placeholder="Issuer"
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        certifications: p.certifications.map((c) =>
                          c.id === cert.id ? { ...c, issuer: e.target.value } : c
                        ),
                      }))
                    }
                  />
                  <input
                    className={`${inputCls} sm:col-span-2`}
                    value={cert.year}
                    placeholder="Year"
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        certifications: p.certifications.map((c) =>
                          c.id === cert.id ? { ...c, year: e.target.value } : c
                        ),
                      }))
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        certifications: p.certifications.filter((c) => c.id !== cert.id),
                      }))
                    }
                    className="sm:col-span-1 text-zinc-400 hover:text-rose-500 justify-self-end"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">Professional References</h2>
                <button
                  type="button"
                  onClick={() => {
                    const nextRef: ReferenceItem = {
                      id: `ref-${Date.now()}`,
                      name: 'Reference Name',
                      title: 'Designation',
                      organization: 'Organization',
                      phone: '+880',
                    };
                    updateDraft((p) => ({
                      ...p,
                      references: [...(p.references || []), nextRef],
                    }));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Reference</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(draft.references || []).map((ref) => (
                  <div
                    key={ref.id}
                    className="rounded-xl border border-indigo-200/70 dark:border-white/10 p-4 space-y-3"
                  >
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            references: (p.references || []).filter((r) => r.id !== ref.id),
                          }))
                        }
                        className="text-zinc-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      className={inputCls}
                      placeholder="Name"
                      value={ref.name}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          references: (p.references || []).map((r) =>
                            r.id === ref.id ? { ...r, name: e.target.value } : r
                          ),
                        }))
                      }
                    />
                    <input
                      className={inputCls}
                      placeholder="Title"
                      value={ref.title}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          references: (p.references || []).map((r) =>
                            r.id === ref.id ? { ...r, title: e.target.value } : r
                          ),
                        }))
                      }
                    />
                    <input
                      className={inputCls}
                      placeholder="Organization"
                      value={ref.organization}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          references: (p.references || []).map((r) =>
                            r.id === ref.id ? { ...r, organization: e.target.value } : r
                          ),
                        }))
                      }
                    />
                    <input
                      className={inputCls}
                      placeholder="Phone"
                      value={ref.phone}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          references: (p.references || []).map((r) =>
                            r.id === ref.id ? { ...r, phone: e.target.value } : r
                          ),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-4">
              <h2 className="font-display text-lg font-bold">Personal Particulars</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {(
                  [
                    ['fatherName', "Father's Name"],
                    ['motherName', "Mother's Name"],
                    ['dateOfBirth', 'Date of Birth'],
                    ['nationality', 'Nationality'],
                    ['religion', 'Religion'],
                    ['maritalStatus', 'Marital Status'],
                    ['bloodGroup', 'Blood Group'],
                    ['height', 'Height'],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field}>
                    <label className={labelCls}>{label}</label>
                    <input
                      className={inputCls}
                      value={personal[field]}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          personalInfo: {
                            ...(p.personalInfo || EMPTY_PERSONAL),
                            [field]: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>
                ))}
                <div className="sm:col-span-2">
                  <label className={labelCls}>Present Address</label>
                  <input
                    className={inputCls}
                    value={personal.presentAddress}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        personalInfo: {
                          ...(p.personalInfo || EMPTY_PERSONAL),
                          presentAddress: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Permanent Address</label>
                  <input
                    className={inputCls}
                    value={personal.permanentAddress}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        personalInfo: {
                          ...(p.personalInfo || EMPTY_PERSONAL),
                          permanentAddress: e.target.value,
                        },
                      }))
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: ADMIN ACCESS APPROVALS (PRIMARY ADMIN ONLY) */}
        {activeTab === 'access' && isBootstrapAdmin && (
          <div className="space-y-6">
            {/* Pending Requests */}
            <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold">Pending Admin Requests</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Anyone who signs in with Google at /admin can apply. Approve or decline below.
                  </p>
                </div>
                <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1 text-xs font-mono font-semibold text-amber-600 dark:text-amber-300">
                  {pendingRequests.length} Pending
                </span>
              </div>

              {pendingRequests.length === 0 ? (
                <p className="text-xs text-zinc-500 dark:text-zinc-400 rounded-xl border border-indigo-200/60 dark:border-white/10 p-4">
                  No pending access requests right now.
                </p>
              ) : (
                <div className="space-y-3">
                  {pendingRequests.map((reqItem) => {
                    const busy = reviewingUid === reqItem.uid;
                    return (
                      <div
                        key={reqItem.uid}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-indigo-200/70 dark:border-white/10 bg-indigo-50/40 dark:bg-white/[0.03] p-4"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          {reqItem.photoURL ? (
                            <img
                              src={reqItem.photoURL}
                              alt={reqItem.displayName}
                              referrerPolicy="no-referrer"
                              className="h-10 w-10 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white font-bold">
                              {(reqItem.displayName || reqItem.email).charAt(0).toUpperCase()}
                            </span>
                          )}
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-sm font-bold truncate">{reqItem.displayName}</p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                              {reqItem.email}
                            </p>
                            {reqItem.note && (
                              <p className="text-xs text-zinc-600 dark:text-zinc-300 pt-1">
                                “{reqItem.note}”
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleApproveRequest(reqItem)}
                            className="inline-flex items-center gap-1.5 min-h-[36px] rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-1.5 text-xs font-semibold text-white hover:from-emerald-500 hover:to-teal-500 disabled:opacity-60"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRejectRequest(reqItem)}
                            className="inline-flex items-center gap-1.5 min-h-[36px] rounded-full border border-rose-500/40 px-4 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 disabled:opacity-60"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Decline</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Active Approved Admins */}
            <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-5 h-5 text-violet-500" />
                <h2 className="font-display text-lg font-bold">Authorized Admins</h2>
              </div>

              <div className="space-y-3">
                {/* Primary Owner */}
                <div className="flex items-center justify-between gap-3 rounded-xl border border-violet-500/30 bg-violet-500/10 p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">Primary Admin</p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 truncate">
                      {BOOTSTRAP_ADMIN_EMAIL}
                    </p>
                  </div>
                  <span className="rounded-full bg-violet-600 px-3 py-1 text-[11px] font-mono font-semibold text-white shrink-0">
                    Primary Owner
                  </span>
                </div>

                {/* Secondary Approved Admins */}
                {approvedAdmins.map((admin) => (
                  <div
                    key={admin.uid}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-indigo-200/70 dark:border-white/10 p-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {admin.photoURL ? (
                        <img
                          src={admin.photoURL}
                          alt={admin.displayName || admin.email}
                          referrerPolicy="no-referrer"
                          className="h-9 w-9 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white text-xs font-bold">
                          {(admin.displayName || admin.email).charAt(0).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">
                          {admin.displayName || 'Approved Admin'}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                          {admin.email}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={reviewingUid === admin.uid}
                      onClick={() => handleRevokeAdmin(admin)}
                      className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 px-3.5 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 disabled:opacity-60"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Access</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Reviewed History */}
            {reviewedRequests.length > 0 && (
              <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-3">
                <h3 className="font-display text-sm font-bold text-zinc-600 dark:text-zinc-300">
                  Reviewed Requests History
                </h3>
                <div className="divide-y divide-indigo-200/60 dark:divide-white/10">
                  {reviewedRequests.map((item) => (
                    <div
                      key={item.uid}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold">{item.displayName}</span>{' '}
                        <span className="text-zinc-500 dark:text-zinc-400">({item.email})</span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold shrink-0 ${
                          item.status === 'approved'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                            : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 8: GOOGLE ACCOUNT & RESET */}
        {activeTab === 'security' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-violet-500" />
                <h2 className="font-display text-lg font-bold">Signed-In Google Account</h2>
              </div>

              <div className="flex items-center gap-3.5 rounded-xl border border-indigo-200/70 dark:border-white/10 bg-indigo-50/40 dark:bg-white/[0.03] p-4">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Admin'}
                    referrerPolicy="no-referrer"
                    className="h-11 w-11 rounded-full object-cover"
                  />
                ) : (
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-violet-600 text-white font-bold">
                    {(user.displayName || user.email || 'A').charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{user.displayName || 'Admin User'}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">{user.email}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  className="inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-white/15 px-4 py-2 text-xs font-semibold hover:border-violet-500"
                >
                  <GoogleMark />
                  <span>Switch Google Account</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 px-4 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <RotateCcw className="w-5 h-5 text-rose-500" />
                <h2 className="font-display text-lg font-bold">Restore Default CV</h2>
              </div>
              <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                Resets all portfolio fields back to Kamrul Hasan’s original baseline CV.
              </p>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="rounded-full border border-rose-500/40 px-5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                >
                  Reset Portfolio to Default
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleResetDefault}
                    className="rounded-full bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    Confirm Full Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-full border border-indigo-200 dark:border-white/15 px-4 py-2 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
            <div className="md:col-span-2 rounded-2xl border border-indigo-200/80 dark:border-white/10 bg-white/90 dark:bg-[#110F26]/90 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Code2 className="w-5 h-5 text-sky-500" />
                  <div>
                    <h2 className="font-display text-lg font-bold">
                      Google Blogger Theme (.xml)
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Self-contained Blogger Layout v3 XML template connected to this Firestore
                      database &amp; Google Admin CMS.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={exportingBlogger}
                    onClick={handleDownloadBloggerXml}
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-md shadow-violet-600/25 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      {exportingBlogger ? 'Generating XML...' : 'Download Theme (.xml)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={exportingBlogger}
                    onClick={handleCopyBloggerXml}
                    className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 dark:border-white/15 px-4 py-2 text-xs font-semibold hover:border-violet-500 disabled:opacity-60"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy XML Code</span>
                  </button>
                  <a
                    href="/api/blogger-theme.xml"
                    download="kamrul-hasan-blogger-theme.xml"
                    className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 dark:border-white/15 px-4 py-2 text-xs font-semibold hover:border-violet-500"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Direct XML Link</span>
                  </a>
                </div>
              </div>

              {bloggerXmlPreview && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-sky-500">
                      Theme XML Code (Ctrl+A &rarr; Ctrl+C &rarr; Paste in Blogger Edit HTML)
                    </span>
                    <button
                      type="button"
                      onClick={() => setBloggerXmlPreview('')}
                      className="text-xs text-zinc-400 hover:text-rose-500"
                    >
                      Hide
                    </button>
                  </div>
                  <textarea
                    readOnly
                    rows={8}
                    value={bloggerXmlPreview}
                    onFocus={(e) => e.currentTarget.select()}
                    className={`${inputCls} font-mono text-[11px]`}
                  />
                </div>
              )}

              <ol className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300 space-y-1.5 list-decimal list-inside rounded-xl border border-indigo-200/60 dark:border-white/10 bg-indigo-50/40 dark:bg-white/[0.03] p-4">
                <li>
                  Open Blogger Dashboard &rarr; <strong>Theme</strong> &rarr; click the arrow next
                  to Customize &rarr; <strong>Restore</strong> &rarr; upload{' '}
                  <code>kamrul-hasan-blogger-theme.xml</code> (or choose <strong>Edit HTML</strong>{' '}
                  and paste the copied XML).
                </li>
                <li>
                  To use Google Sign-In Admin on Blogger (triple-click <strong>K</strong> or{' '}
                  <code>#admin</code>), add your <code>*.blogspot.com</code> domain in Firebase
                  Authentication &rarr; Settings &rarr; <strong>Authorized domains</strong>.
                </li>
              </ol>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
