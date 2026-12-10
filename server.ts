import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp as initializeAdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');
const APPROVED_ADMINS_FILE = path.resolve(DATA_DIR, 'approved_admins.json');
const CONFIG_PATH = path.resolve(ROOT_DIR, 'firebase-applet-config.json');
const BOOTSTRAP_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'jahidhasanpciu@gmail.com')
  .trim()
  .toLowerCase();

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

interface ApprovedAdminEntry {
  uid: string;
  email: string;
}

function readApprovedAdmins(): ApprovedAdminEntry[] {
  try {
    if (!fs.existsSync(APPROVED_ADMINS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(APPROVED_ADMINS_FILE, 'utf8'));
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ApprovedAdminEntry =>
        item &&
        typeof item.uid === 'string' &&
        typeof item.email === 'string' &&
        /^[a-zA-Z0-9_-]{1,128}$/.test(item.uid)
    );
  } catch {
    return [];
  }
}

function writeApprovedAdmins(entries: ApprovedAdminEntry[]): void {
  fs.writeFileSync(APPROVED_ADMINS_FILE, JSON.stringify(entries, null, 2), 'utf8');
}

function readFirebaseProjectId(): string | null {
  try {
    if (!fs.existsSync(CONFIG_PATH)) return null;
    const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    const projectId = typeof cfg?.projectId === 'string' ? cfg.projectId.trim() : '';
    if (!projectId || projectId === 'remixed-project-id') return null;
    return projectId;
  } catch {
    return null;
  }
}

const firebaseProjectId = readFirebaseProjectId();
const adminApp = firebaseProjectId
  ? getApps().length > 0
    ? getApp()
    : initializeAdminApp({ projectId: firebaseProjectId })
  : null;

async function verifyCaller(req: Request) {
  if (!adminApp) {
    return { status: 503 as const, error: 'Firebase authentication is not configured.' };
  }
  const header = req.headers.authorization || '';
  const idToken = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!idToken) {
    return { status: 401 as const, error: 'Authentication required. Sign in with Google.' };
  }
  try {
    const decoded = await getAdminAuth(adminApp).verifyIdToken(idToken);
    const email = (decoded.email || '').trim().toLowerCase();
    if (!decoded.email_verified || !email) {
      return { status: 403 as const, error: 'Verified Google email required.' };
    }
    return { status: 200 as const, uid: decoded.uid, email };
  } catch {
    return { status: 401 as const, error: 'Invalid or expired Google sign-in session.' };
  }
}

async function requireFirebaseAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const caller = await verifyCaller(req);
  if (caller.status !== 200) {
    res.status(caller.status).json({ error: caller.error });
    return;
  }
  const isBootstrap = caller.email === BOOTSTRAP_ADMIN_EMAIL;
  const approved = readApprovedAdmins().some(
    (entry) => entry.uid === caller.uid && entry.email.toLowerCase() === caller.email
  );
  if (!isBootstrap && !approved) {
    res.status(403).json({ error: 'Only approved admins can upload files.' });
    return;
  }
  next();
}

async function requireBootstrapAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const caller = await verifyCaller(req);
  if (caller.status !== 200) {
    res.status(caller.status).json({ error: caller.error });
    return;
  }
  if (caller.email !== BOOTSTRAP_ADMIN_EMAIL) {
    res.status(403).json({ error: 'Only the primary admin can manage approved admins.' });
    return;
  }
  next();
}

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
  'application/x-pdf': 'pdf',
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (
      err &&
      typeof err === 'object' &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.too.large'
    ) {
      res.status(413).json({ error: 'Uploaded file exceeds the 10 MB server request limit.' });
      return;
    }
    next(err);
  });

  // Serve safely confined uploaded assets (images & PDF resumes)
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const rawName = path.basename(String(req.params.filename || ''));
    const resolved = path.resolve(UPLOAD_DIR, rawName);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    if (rawName.toLowerCase().endsWith('.pdf')) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline; filename="Kamrul_Hasan_CV.pdf"');
    }
    res.sendFile(resolved);
  });

  // Force download for Blogger XML theme (both direct path and /api path)
  app.get(['/kamrul-hasan-blogger-theme.xml', '/api/blogger-theme.xml'], (_req: Request, res: Response) => {
    const candidates = [
      path.resolve(ROOT_DIR, 'public', 'kamrul-hasan-blogger-theme.xml'),
      path.resolve(ROOT_DIR, 'dist', 'kamrul-hasan-blogger-theme.xml'),
    ];
    const target = candidates.find((p) => fs.existsSync(p));
    if (!target) {
      res.status(404).json({ error: 'Blogger theme file not found.' });
      return;
    }
    res.setHeader('Content-Type', 'application/octet-stream');
    res.download(target, 'kamrul-hasan-blogger-theme.xml');
  });

  // Sync approved secondary admins list for upload verification (primary admin only)
  app.post('/api/admin/sync-admins', requireBootstrapAdmin, (req: Request, res: Response) => {
    const incoming = req.body?.admins;
    if (!Array.isArray(incoming) || incoming.length > 50) {
      res.status(400).json({ error: 'Invalid admin list.' });
      return;
    }
    const sanitized: ApprovedAdminEntry[] = [];
    for (const item of incoming) {
      const uid = typeof item?.uid === 'string' ? item.uid.trim() : '';
      const email = typeof item?.email === 'string' ? item.email.trim().toLowerCase() : '';
      if (/^[a-zA-Z0-9_-]{1,128}$/.test(uid) && email.length >= 3 && email.length <= 160) {
        sanitized.push({ uid, email });
      }
    }
    writeApprovedAdmins(sanitized);
    res.json({ ok: true, count: sanitized.length });
  });

  // Protected media upload verified via Firebase Google Sign-In ID token
  app.post('/api/upload', requireFirebaseAdmin, (req: Request, res: Response) => {
    const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().toLowerCase() : '';
    const fileName = typeof req.body?.fileName === 'string' ? req.body.fileName.trim().toLowerCase() : '';
    const base64 = typeof req.body?.base64 === 'string' ? req.body.base64 : '';

    let ext = MIME_TO_EXT[rawMime];
    if (!ext && fileName.endsWith('.pdf') && (!rawMime || rawMime === 'application/octet-stream')) {
      ext = 'pdf';
    }
    if (!ext || !base64) {
      res.status(400).json({ error: 'Unsupported file type or empty payload.' });
      return;
    }
    const cleanBase64 = base64.includes(',') ? base64.split(',')[1] : base64;
    const buffer = Buffer.from(cleanBase64, 'base64');
    const maxBytes = ext === 'pdf' ? 10 * 1024 * 1024 : 6 * 1024 * 1024;
    if (buffer.length === 0 || buffer.length > maxBytes) {
      res.status(400).json({
        error:
          ext === 'pdf'
            ? 'PDF must be non-empty and under 10 MB.'
            : 'Image must be non-empty and under 6 MB.',
      });
      return;
    }
    if (ext === 'pdf' && buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
      res.status(400).json({ error: 'Invalid PDF file header. Please select a valid PDF document.' });
      return;
    }
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const safeFileName = `${crypto.randomUUID()}.${ext}`;
    const resolvedPath = path.resolve(UPLOAD_DIR, safeFileName);
    if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid file destination.' });
      return;
    }
    fs.writeFileSync(resolvedPath, buffer);
    res.json({ url: `/uploads/${safeFileName}` });
  });

  // Vite dev middleware or production static serving
  const distDir = path.resolve(ROOT_DIR, 'dist');
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
