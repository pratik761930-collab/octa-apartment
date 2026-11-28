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

const ADMIN_EMAIL = 'pratikumar9119@gmail.com';
const BLOCKED_EXTENSIONS = new Set(['.html', '.htm', '.xhtml', '.js', '.mjs', '.cjs', '.svg', '.php', '.exe', '.sh', '.bat']);
const INLINE_SAFE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp4', '.webm', '.mov', '.mp3', '.wav', '.ogg', '.pdf']);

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

  // Admin authenticated universal file upload fallback (supports up to 25 MB)
  app.post(
    '/api/uploads',
    express.raw({ limit: '25mb', type: '*/*' }),
    async (req: Request, res: Response) => {
      const authorized = await verifyAdminBearerToken(req);
      if (!authorized) {
        res.status(403).json({ error: 'Admin authorization required' });
        return;
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: 'Empty file payload' });
        return;
      }

      const contentType = String(req.headers['content-type'] || 'application/octet-stream').toLowerCase();
      if (
        contentType.includes('text/html') ||
        contentType.includes('javascript') ||
        contentType.includes('image/svg')
      ) {
        res.status(400).json({ error: 'Active web script files are not allowed for security.' });
        return;
      }

      const headerName = String(req.headers['x-file-name'] || 'upload.bin');
      const rawExt = path.extname(path.basename(headerName)).toLowerCase();
      const safeExt = /^[.a-z0-9]{1,12}$/.test(rawExt) && !BLOCKED_EXTENSIONS.has(rawExt) ? rawExt : '.bin';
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
    const authorized = await verifyAdminBearerToken(req);
    if (!authorized) {
      res.status(403).json({ error: 'Admin authorization required' });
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

  app.use(express.json({ limit: '32kb' }));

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
