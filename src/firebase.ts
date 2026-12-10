import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, User as FirebaseUser, getAuth } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { PortfolioData } from './types/portfolio';

export const BOOTSTRAP_ADMIN_EMAIL = 'jahidhasanpciu@gmail.com';

const app = initializeApp(firebaseConfig);

export const db =
  firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export interface AdminAccessRequest {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt?: unknown;
  reviewedAt?: unknown;
  reviewedBy?: string;
}

export interface ApprovedAdminRecord {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  addedAt?: unknown;
  addedBy: string;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

function isSafeUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (
    /^data:(image\/(jpeg|png|webp|gif)|application\/pdf);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) &&
    trimmed.length <= 760_000
  ) {
    return true;
  }
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeNestedUrls<T>(obj: T): T {
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeNestedUrls(item)) as unknown as T;
  }
  if (obj && typeof obj === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(obj)) {
      if (
        (key.endsWith('Url') ||
          key === 'website' ||
          key === 'linkedin' ||
          key === 'github' ||
          key === 'twitter' ||
          key === 'facebook' ||
          key === 'instagram') &&
        typeof val === 'string'
      ) {
        out[key] = isSafeUrl(val) ? val.trim() : '';
      } else if (val !== undefined) {
        out[key] = sanitizeNestedUrls(val);
      }
    }
    return out as T;
  }
  return obj;
}

export function preparePortfolioPayload(data: PortfolioData, uid: string) {
  const sanitized = sanitizeNestedUrls(data);
  return {
    profile: {
      ...sanitized.profile,
      name: (sanitized.profile.name || 'Portfolio').trim().slice(0, 120),
      role: (sanitized.profile.role || '').trim().slice(0, 160),
      email: (sanitized.profile.email || '').trim().slice(0, 160),
    },
    metrics: (sanitized.metrics || []).slice(0, 12),
    experience: (sanitized.experience || []).slice(0, 30),
    projects: (sanitized.projects || []).slice(0, 30),
    skillMeters: (sanitized.skillMeters || []).slice(0, 30),
    skills: (sanitized.skills || []).slice(0, 20),
    education: (sanitized.education || []).slice(0, 20),
    certifications: (sanitized.certifications || []).slice(0, 30),
    ...(sanitized.languages ? { languages: sanitized.languages.slice(0, 20) } : {}),
    ...(sanitized.qualities ? { qualities: sanitized.qualities.slice(0, 20) } : {}),
    ...(sanitized.references ? { references: sanitized.references.slice(0, 20) } : {}),
    ...(sanitized.personalInfo ? { personalInfo: sanitized.personalInfo } : {}),
    ...(sanitized.testimonial ? { testimonial: sanitized.testimonial } : {}),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };
}

export async function savePortfolioToFirestore(data: PortfolioData, uid: string): Promise<void> {
  const path = 'portfolio/main';
  try {
    const payload = preparePortfolioPayload(data, uid);
    const approxBytes = new TextEncoder().encode(JSON.stringify(payload)).length;
    if (approxBytes > 980_000) {
      throw new Error(
        'Combined embedded files exceed Firestore 1 MB limit. Please use a smaller PDF or an external Google Drive / HTTPS URL.'
      );
    }
    await setDoc(doc(db, 'portfolio', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetPortfolioInFirestore(): Promise<void> {
  const path = 'portfolio/main';
  try {
    await deleteDoc(doc(db, 'portfolio', 'main'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitAdminAccessRequest(user: FirebaseUser, note: string): Promise<void> {
  const path = `adminRequests/${user.uid}`;
  try {
    const displayName = (user.displayName || user.email || 'Applicant').trim().slice(0, 120);
    const email = (user.email || '').trim().slice(0, 160);
    const cleanNote = note.trim().slice(0, 300);
    const cleanPhoto = user.photoURL && isSafeUrl(user.photoURL) ? user.photoURL.slice(0, 500) : '';

    await setDoc(doc(db, 'adminRequests', user.uid), {
      uid: user.uid,
      email,
      displayName,
      ...(cleanPhoto ? { photoURL: cleanPhoto } : {}),
      ...(cleanNote ? { note: cleanNote } : {}),
      status: 'pending',
      requestedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function withdrawAdminAccessRequest(uid: string): Promise<void> {
  const path = `adminRequests/${uid}`;
  try {
    await deleteDoc(doc(db, 'adminRequests', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function approveAdminAccessRequest(
  reqItem: AdminAccessRequest,
  reviewerUid: string
): Promise<void> {
  const path = `adminRequests/${reqItem.uid}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'admins', reqItem.uid), {
      email: reqItem.email.slice(0, 160),
      ...(reqItem.displayName ? { displayName: reqItem.displayName.slice(0, 120) } : {}),
      ...(reqItem.photoURL && isSafeUrl(reqItem.photoURL)
        ? { photoURL: reqItem.photoURL.slice(0, 500) }
        : {}),
      addedAt: serverTimestamp(),
      addedBy: reviewerUid,
    });
    batch.update(doc(db, 'adminRequests', reqItem.uid), {
      status: 'approved',
      reviewedAt: serverTimestamp(),
      reviewedBy: reviewerUid,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function rejectAdminAccessRequest(uid: string, reviewerUid: string): Promise<void> {
  const path = `adminRequests/${uid}`;
  try {
    await updateDoc(doc(db, 'adminRequests', uid), {
      status: 'rejected',
      reviewedAt: serverTimestamp(),
      reviewedBy: reviewerUid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function revokeApprovedAdmin(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'admins', uid));
    batch.delete(doc(db, 'adminRequests', uid));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface SiteAnalyticsSummary {
  totalViews: number;
  updatedAt?: { seconds?: number; toMillis?: () => number } | null;
}

export type VisitorDeviceType = 'mobile' | 'tablet' | 'desktop';

export interface SitePresenceRecord {
  sessionId: string;
  device: VisitorDeviceType;
  path: string;
  startedAt?: { seconds?: number; toMillis?: () => number } | null;
  lastSeen?: { seconds?: number; toMillis?: () => number } | null;
}

export async function recordPortfolioVisit(): Promise<void> {
  const ref = doc(db, 'analytics', 'summary');
  try {
    await updateDoc(ref, {
      totalViews: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    try {
      await setDoc(ref, {
        totalViews: 1,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-fatal if blocked or offline
    }
  }
}

export async function upsertVisitorPresence(
  sessionId: string,
  device: VisitorDeviceType,
  currentPath: string,
  isUpdate: boolean
): Promise<void> {
  const safePath = (currentPath || '/').slice(0, 120) || '/';
  const ref = doc(db, 'sitePresence', sessionId);
  try {
    if (isUpdate) {
      await updateDoc(ref, {
        lastSeen: serverTimestamp(),
        device,
        path: safePath,
      });
    } else {
      await setDoc(ref, {
        startedAt: serverTimestamp(),
        lastSeen: serverTimestamp(),
        device,
        path: safePath,
      });
    }
  } catch {
    if (isUpdate) {
      try {
        await setDoc(ref, {
          startedAt: serverTimestamp(),
          lastSeen: serverTimestamp(),
          device,
          path: safePath,
        });
      } catch {
        // Non-fatal
      }
    }
  }
}

export async function removeVisitorPresence(sessionId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'sitePresence', sessionId));
  } catch {
    // Best effort on unload
  }
}

export async function resetVisitorAnalytics(): Promise<void> {
  try {
    await deleteDoc(doc(db, 'analytics', 'summary'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'analytics/summary');
  }
  try {
    const snap = await getDocs(collection(db, 'sitePresence'));
    if (!snap.empty) {
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  } catch {
    // Non-fatal cleanup
  }
}

export interface ContactMessageRecord {
  id: string;
  senderName: string;
  senderEmail: string;
  senderPhone?: string;
  subject?: string;
  message: string;
  status: 'unread' | 'read';
  createdAt?: { seconds?: number; toMillis?: () => number } | null;
  readAt?: { seconds?: number; toMillis?: () => number } | null;
  readBy?: string;
}

export interface SubmitContactMessageInput {
  senderName: string;
  senderEmail: string;
  senderPhone?: string;
  subject?: string;
  message: string;
}

export async function submitContactMessage(input: SubmitContactMessageInput): Promise<void> {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '')
      : Math.random().toString(36).slice(2, 12);
  const messageId = `msg_${Date.now()}_${randomPart}`.slice(0, 120);
  const path = `contactMessages/${messageId}`;

  const senderName = input.senderName.trim().slice(0, 120);
  const senderEmail = input.senderEmail.trim().slice(0, 160);
  const senderPhone = (input.senderPhone || '').trim().slice(0, 40);
  const subject = (input.subject || '').trim().slice(0, 160);
  const message = input.message.trim().slice(0, 2000);

  try {
    await setDoc(doc(db, 'contactMessages', messageId), {
      senderName,
      senderEmail,
      ...(senderPhone ? { senderPhone } : {}),
      ...(subject ? { subject } : {}),
      message,
      status: 'unread',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markContactMessageStatus(
  messageId: string,
  status: 'read' | 'unread',
  adminUid: string
): Promise<void> {
  const path = `contactMessages/${messageId}`;
  try {
    await updateDoc(doc(db, 'contactMessages', messageId), {
      status,
      readAt: serverTimestamp(),
      readBy: adminUid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteContactMessage(messageId: string): Promise<void> {
  const path = `contactMessages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'contactMessages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}


