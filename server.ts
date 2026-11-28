import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Simple in-memory IP rate limiter for email notification endpoint
const ipRequests = new Map<string, number>();

const UPLOAD_DIR = path.resolve(process.cwd(), 'public_uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
const SITE_STATE_FILE = path.resolve(DATA_DIR, 'site-state.json');

const ADMIN_EMAIL = 'pratikumar9119@gmail.com';
const BLOCKED_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.xhtml',
  '.js',
  '.mjs',
  '.cjs',
  '.svg',
  '.php',
  '.exe',
  '.sh',
  '.bat'
]);
const INLINE_SAFE_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.mp4',
  '.webm',
  '.mov',
  '.mp3',
  '.wav',
  '.ogg',
  '.pdf'
]);

// In-memory HMAC signing secret (falls back to cryptographically random bytes)
const TOKEN_SIGNING_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface ClaimedAdminRecord {
  usernameNormalized: string;
  usernameDisplay: string;
  salt: string;
  hash: string;
}

let claimedAdminRecord: ClaimedAdminRecord | null = null;
const unlockAttempts = new Map<string, { count: number; resetAt: number }>();

function hashPasscode(passcode: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyHash(passcode: string, record: { salt: string; hash: string }): boolean {
  const derived = crypto.scryptSync(passcode, record.salt, 64);
  const stored = Buffer.from(record.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signPortalToken(username: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + 8 * 60 * 60 * 1000;
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin_log', username, exp: expiresAt })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', TOKEN_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifyPortalTokenPayload(
  authHeader = ''
): { valid: boolean; username?: string } {
  if (!authHeader.startsWith('Bearer ')) return { valid: false };
  const raw = authHeader.slice(7).trim();
  const parts = raw.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', TOKEN_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role?: string;
      username?: string;
      exp?: number;
    };
    const ok =
      (parsed.role === 'admin_log' || parsed.role === 'portal_admin') &&
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now();
    return ok ? { valid: true, username: parsed.username || 'Admin' } : { valid: false };
  } catch {
    return { valid: false };
  }
}

function verifyPortalToken(authHeader = ''): boolean {
  return verifyPortalTokenPayload(authHeader).valid;
}

function getFirebaseApiKey(): string {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { apiKey?: string };
      return parsed.apiKey || '';
    }
  } catch {
    // ignore
  }
  return '';
}

async function verifyAdminBearerToken(req: Request): Promise<boolean> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 8192) return false;

  const apiKey = getFirebaseApiKey();
  if (!apiKey) return false;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      }
    );
    if (!resp.ok) return false;
    const data = (await resp.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    return Boolean(user && user.email === ADMIN_EMAIL && user.emailVerified === true);
  } catch {
    return false;
  }
}

async function verifyAdminRequest(req: Request): Promise<boolean> {
  if (verifyPortalToken(req.headers.authorization || '')) return true;
  return verifyAdminBearerToken(req);
}

interface StoredSiteState {
  building?: Record<string, unknown>;
  flats?: unknown[];
  gallery?: unknown[];
  uploads?: unknown[];
  buildingUpdatedAtMs?: number;
  flatsUpdatedAtMs?: number;
  galleryUpdatedAtMs?: number;
  uploadsUpdatedAtMs?: number;
}

function readSiteState(): StoredSiteState {
  try {
    if (!SITE_STATE_FILE.startsWith(DATA_DIR + path.sep) || !fs.existsSync(SITE_STATE_FILE)) {
      return {};
    }
    const raw = fs.readFileSync(SITE_STATE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as StoredSiteState;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeSiteState(state: StoredSiteState): void {
  if (!SITE_STATE_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid state storage path');
  }
  const tmpFile = path.resolve(DATA_DIR, `site-state.${Date.now()}.tmp.json`);
  if (!tmpFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp path');
  }
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, SITE_STATE_FILE);
}

function escapeHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);

  // Serve admin-uploaded files safely with path confinement & nosniff
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const rawName = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9._-]+$/.test(rawName)) {
      res.status(400).send('Invalid file name');
      return;
    }
    const resolved = path.resolve(UPLOAD_DIR, rawName);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).send('File not found');
      return;
    }
    const ext = path.extname(rawName).toLowerCase();
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (!INLINE_SAFE_EXTENSIONS.has(ext)) {
      res.setHeader('Content-Disposition', `attachment; filename="${rawName}"`);
    }
    res.sendFile(resolved);
  });

  // Admin Log authenticated universal file upload (supports up to 25 MB)
  app.post(
    '/api/uploads',
    express.raw({ limit: '25mb', type: '*/*' }),
    async (req: Request, res: Response) => {
      const authorized = await verifyAdminRequest(req);
      if (!authorized) {
        res.status(403).json({ error: 'Admin Log authorization required' });
        return;
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: 'Empty file payload' });
        return;
      }

      const contentType = String(
        req.headers['content-type'] || 'application/octet-stream'
      ).toLowerCase();
      if (
        contentType.includes('text/html') ||
        contentType.includes('javascript') ||
        contentType.includes('image/svg')
      ) {
        res
          .status(400)
          .json({ error: 'Active web script files are not allowed for security.' });
        return;
      }

      const headerName = String(req.headers['x-file-name'] || 'upload.bin');
      const rawExt = path.extname(path.basename(headerName)).toLowerCase();
      const safeExt =
        /^[.a-z0-9]{1,12}$/.test(rawExt) && !BLOCKED_EXTENSIONS.has(rawExt)
          ? rawExt
          : '.bin';
      if (BLOCKED_EXTENSIONS.has(rawExt)) {
        res.status(400).json({ error: 'Executable or HTML/SVG files are blocked.' });
        return;
      }

      const storedName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${safeExt}`;
      const targetPath = path.resolve(UPLOAD_DIR, storedName);
      if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid target path' });
        return;
      }

      fs.writeFileSync(targetPath, req.body);
      res.status(200).json({
        url: `/uploads/${storedName}`,
        storagePath: storedName
      });
    }
  );

  app.delete('/api/uploads/:filename', async (req: Request, res: Response) => {
    const authorized = await verifyAdminRequest(req);
    if (!authorized) {
      res.status(403).json({ error: 'Admin Log authorization required' });
      return;
    }
    const rawName = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9._-]+$/.test(rawName)) {
      res.status(400).json({ error: 'Invalid file name' });
      return;
    }
    const resolved = path.resolve(UPLOAD_DIR, rawName);
    if (resolved.startsWith(UPLOAD_DIR + path.sep) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
    res.status(200).json({ deleted: true });
  });

  // Public website CMS overrides (building profile/text/images, flats, gallery, uploads)
  app.get('/api/site-data', (_req: Request, res: Response) => {
    res.status(200).json(readSiteState());
  });

  app.put(
    '/api/site-data',
    express.json({ limit: '1mb' }),
    async (req: Request, res: Response) => {
      const authorized = await verifyAdminRequest(req);
      if (!authorized) {
        res.status(403).json({ error: 'Admin Log sign-in required to save website changes.' });
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        res.status(400).json({ error: 'Invalid payload.' });
        return;
      }

      const current = readSiteState();
      const now = Date.now();
      const nextState: StoredSiteState = { ...current };

      if (body.building && typeof body.building === 'object' && !Array.isArray(body.building)) {
        nextState.building = body.building as Record<string, unknown>;
        nextState.buildingUpdatedAtMs = now;
      }
      if (Array.isArray(body.flats)) {
        nextState.flats = body.flats.slice(0, 100);
        nextState.flatsUpdatedAtMs = now;
      }
      if (Array.isArray(body.gallery)) {
        nextState.gallery = body.gallery.slice(0, 200);
        nextState.galleryUpdatedAtMs = now;
      }
      if (Array.isArray(body.uploads)) {
        nextState.uploads = body.uploads.slice(0, 200);
        nextState.uploadsUpdatedAtMs = now;
      }

      writeSiteState(nextState);
      res.status(200).json({ ok: true, state: nextState });
    }
  );

  app.delete('/api/site-data/reset', async (req: Request, res: Response) => {
    const authorized = await verifyAdminRequest(req);
    if (!authorized) {
      res.status(403).json({ error: 'Admin Log authorization required.' });
      return;
    }
    if (SITE_STATE_FILE.startsWith(DATA_DIR + path.sep) && fs.existsSync(SITE_STATE_FILE)) {
      fs.unlinkSync(SITE_STATE_FILE);
    }
    res.status(200).json({ reset: true });
  });

  app.use(express.json({ limit: '32kb' }));

  const getAuthStatusPayload = () => {
    const envUsername = (process.env.ADMIN_USERNAME || '').trim();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const hasEnvPair = Boolean(envUsername && envPasscode);
    if (hasEnvPair) {
      return {
        configured: true,
        mode: 'env' as const,
        hasEnvUsername: true,
        hasEnvPasscode: true
      };
    }
    if (claimedAdminRecord) {
      return {
        configured: true,
        mode: 'claimed' as const,
        hasEnvUsername: Boolean(envUsername),
        hasEnvPasscode: Boolean(envPasscode)
      };
    }
    return {
      configured: false,
      mode: 'unclaimed' as const,
      hasEnvUsername: Boolean(envUsername),
      hasEnvPasscode: Boolean(envPasscode)
    };
  };

  app.get('/api/admin/auth-status', (_req: Request, res: Response) => {
    res.status(200).json(getAuthStatusPayload());
  });

  app.get('/api/admin/passcode-status', (_req: Request, res: Response) => {
    res.status(200).json(getAuthStatusPayload());
  });

  app.get('/api/admin/verify-token', (req: Request, res: Response) => {
    const result = verifyPortalTokenPayload(req.headers.authorization || '');
    res.status(200).json(result);
  });

  app.post('/api/admin/setup-credentials', (req: Request, res: Response) => {
    const envUsername = (process.env.ADMIN_USERNAME || '').trim();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();

    if ((envUsername && envPasscode) || claimedAdminRecord) {
      res.status(409).json({ error: 'Admin Log credentials are already configured.' });
      return;
    }

    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';

    if (rawUsername.length < 3 || rawUsername.length > 60) {
      res.status(400).json({ error: 'Username must be between 3 and 60 characters.' });
      return;
    }

    if (envPasscode) {
      if (!timingSafeTextEqual(passcode, envPasscode)) {
        res.status(401).json({
          error: 'Password must match your configured ADMIN_PASSCODE secret to bind this username.'
        });
        return;
      }
    } else if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const hashed = hashPasscode(passcode);
    claimedAdminRecord = {
      usernameNormalized: rawUsername.toLowerCase(),
      usernameDisplay: rawUsername,
      salt: hashed.salt,
      hash: hashed.hash
    };
    const { token, expiresAt } = signPortalToken(claimedAdminRecord.usernameDisplay);
    res.status(200).json({
      token,
      expiresAt,
      mode: 'claimed',
      username: claimedAdminRecord.usernameDisplay
    });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    const now = Date.now();
    const record = unlockAttempts.get(clientIp);
    if (record && record.resetAt > now && record.count >= 8) {
      res
        .status(429)
        .json({ error: 'Too many failed login attempts. Please wait 5 minutes.' });
      return;
    }

    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const envUsername = (process.env.ADMIN_USERNAME || '').trim();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();

    if (!(envUsername && envPasscode) && !claimedAdminRecord) {
      res.status(400).json({ error: 'Admin Log credentials have not been set up yet.' });
      return;
    }

    let ok = false;
    let resolvedUsername = rawUsername;

    if (envUsername && envPasscode) {
      const userMatch = timingSafeTextEqual(
        rawUsername.toLowerCase(),
        envUsername.toLowerCase()
      );
      const passMatch = timingSafeTextEqual(passcode, envPasscode);
      ok = userMatch && passMatch;
      resolvedUsername = envUsername;
    } else if (claimedAdminRecord) {
      const userMatch = timingSafeTextEqual(
        rawUsername.toLowerCase(),
        claimedAdminRecord.usernameNormalized
      );
      const passMatch = envPasscode
        ? timingSafeTextEqual(passcode, envPasscode)
        : verifyHash(passcode, claimedAdminRecord);
      ok = userMatch && passMatch;
      resolvedUsername = claimedAdminRecord.usernameDisplay;
    }

    if (!ok) {
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      unlockAttempts.set(clientIp, {
        count: nextCount,
        resetAt: record && record.resetAt > now ? record.resetAt : now + 5 * 60 * 1000
      });
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    unlockAttempts.delete(clientIp);
    const { token, expiresAt } = signPortalToken(resolvedUsername);
    res.status(200).json({ token, expiresAt, username: resolvedUsername });
  });

  app.post('/api/admin/change-credentials', (req: Request, res: Response) => {
    if (!verifyPortalToken(req.headers.authorization || '')) {
      res.status(403).json({ error: 'Valid Admin Log session required.' });
      return;
    }
    const envUsername = (process.env.ADMIN_USERNAME || '').trim();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envUsername && envPasscode) {
      res.status(400).json({
        error:
          'Credentials are permanently managed via ADMIN_USERNAME and ADMIN_PASSCODE in Settings -> Secrets.'
      });
      return;
    }

    const currentUsername =
      typeof req.body?.currentUsername === 'string' ? req.body.currentUsername.trim() : '';
    const currentPasscode =
      typeof req.body?.currentPasscode === 'string' ? req.body.currentPasscode : '';
    const newUsername =
      typeof req.body?.newUsername === 'string' ? req.body.newUsername.trim() : '';
    const newPasscode =
      typeof req.body?.newPasscode === 'string' ? req.body.newPasscode : '';

    if (!claimedAdminRecord) {
      res.status(400).json({ error: 'No local credentials set.' });
      return;
    }

    const userMatch = timingSafeTextEqual(
      currentUsername.toLowerCase(),
      claimedAdminRecord.usernameNormalized
    );
    const passMatch = envPasscode
      ? timingSafeTextEqual(currentPasscode, envPasscode)
      : verifyHash(currentPasscode, claimedAdminRecord);

    if (!userMatch || !passMatch) {
      res.status(401).json({ error: 'Current username or password is incorrect.' });
      return;
    }

    const targetUsername = newUsername || claimedAdminRecord.usernameDisplay;
    if (targetUsername.length < 3 || targetUsername.length > 60) {
      res.status(400).json({ error: 'Username must be between 3 and 60 characters.' });
      return;
    }

    let nextSalt = claimedAdminRecord.salt;
    let nextHash = claimedAdminRecord.hash;
    if (!envPasscode && newPasscode) {
      if (newPasscode.length < 8 || newPasscode.length > 128) {
        res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
        return;
      }
      const hashed = hashPasscode(newPasscode);
      nextSalt = hashed.salt;
      nextHash = hashed.hash;
    }

    claimedAdminRecord = {
      usernameNormalized: targetUsername.toLowerCase(),
      usernameDisplay: targetUsername,
      salt: nextSalt,
      hash: nextHash
    };
    const { token, expiresAt } = signPortalToken(claimedAdminRecord.usernameDisplay);
    res.status(200).json({
      token,
      expiresAt,
      username: claimedAdminRecord.usernameDisplay
    });
  });

  app.post('/api/enquiries/notify', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    const now = Date.now();
    const last = ipRequests.get(clientIp) || 0;
    if (now - last < 15000) {
      res.status(429).json({ delivered: false, reason: 'rate_limited' });
      return;
    }
    ipRequests.set(clientIp, now);

    const {
      fullName,
      mobile,
      whatsapp,
      preferredFlatLabel,
      visitPreference,
      moveInDate,
      message
    } = req.body || {};

    if (
      typeof fullName !== 'string' ||
      fullName.trim().length < 2 ||
      typeof mobile !== 'string' ||
      mobile.trim().length < 10
    ) {
      res.status(400).json({ delivered: false, reason: 'invalid_payload' });
      return;
    }

    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const ownerEmail = process.env.OWNER_NOTIFICATION_EMAIL;

    if (!smtpHost || !smtpUser || !smtpPass || !ownerEmail) {
      res.status(200).json({ delivered: false, reason: 'smtp_not_configured' });
      return;
    }

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass
        }
      });

      await transporter.sendMail({
        from: `"Residential Leasing Portal" <${smtpUser}>`,
        to: ownerEmail,
        subject: `New Rental Enquiry: ${escapeHtml(preferredFlatLabel || 'Apartment')} - ${escapeHtml(fullName)}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1C1E1C;">
            <h2 style="border-bottom: 2px solid #B68D40; padding-bottom: 8px;">New Apartment Rental Enquiry</h2>
            <p><strong>Name:</strong> ${escapeHtml(fullName)}</p>
            <p><strong>Mobile:</strong> ${escapeHtml(mobile)}</p>
            <p><strong>WhatsApp:</strong> ${escapeHtml(whatsapp || 'Not provided')}</p>
            <p><strong>Preferred Flat:</strong> ${escapeHtml(preferredFlatLabel)}</p>
            <p><strong>Visit Preference:</strong> ${escapeHtml(visitPreference)}</p>
            <p><strong>Expected Move-In:</strong> ${escapeHtml(moveInDate)}</p>
            <p><strong>Message:</strong><br/>${escapeHtml(message || 'No additional message.')}</p>
          </div>
        `
      });

      res.status(200).json({ delivered: true });
    } catch {
      res.status(500).json({ delivered: false, reason: 'delivery_error' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
