import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const ADMIN_EMAIL = '1legendlaurence@gmail.com';
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const IP_WINDOW_MS = 15 * 60 * 1000;
const IP_MAX_ATTEMPTS = 25;

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as {
  apiKey: string;
  projectId: string;
};

interface LockEntry {
  attempts: number;
  lockedUntil: number;
}

interface IpEntry {
  count: number;
  resetAt: number;
}

const phoneLocks = new Map<string, LockEntry>();
const ipHits = new Map<string, IpEntry>();

function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const digits = raw.replace(/\D/g, '');
  if (/^6\d{8}$/.test(digits)) return `237${digits}`;
  if (/^2376\d{8}$/.test(digits)) return digits;
  return null;
}

function isValidPin(raw: unknown): raw is string {
  return typeof raw === 'string' && /^\d{4}$/.test(raw);
}

function deriveOwnerEmail(phone: string): string {
  return `${phone}@owners.yoyoeats.local`;
}

function deriveOwnerPassword(pinSecret: string, phone: string, pin: string): string {
  return crypto
    .createHmac('sha256', pinSecret)
    .update(`${phone}:${pin}`)
    .digest('base64url');
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function checkIpLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || now > entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + IP_WINDOW_MS });
    return true;
  }
  if (entry.count >= IP_MAX_ATTEMPTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

function getLockStatus(phone: string): { locked: boolean; remainingSeconds: number; attempts: number } {
  const now = Date.now();
  const entry = phoneLocks.get(phone);
  if (!entry) return { locked: false, remainingSeconds: 0, attempts: 0 };
  if (entry.lockedUntil > now) {
    return {
      locked: true,
      remainingSeconds: Math.ceil((entry.lockedUntil - now) / 1000),
      attempts: entry.attempts,
    };
  }
  if (entry.lockedUntil > 0 && entry.lockedUntil <= now) {
    phoneLocks.delete(phone);
    return { locked: false, remainingSeconds: 0, attempts: 0 };
  }
  return { locked: false, remainingSeconds: 0, attempts: entry.attempts };
}

function recordFailedAttempt(phone: string): { locked: boolean; remainingSeconds: number; remainingAttempts: number } {
  const now = Date.now();
  const current = phoneLocks.get(phone);
  const nextAttempts = (current && current.lockedUntil <= now ? 0 : current?.attempts || 0) + 1;

  if (nextAttempts >= MAX_ATTEMPTS) {
    phoneLocks.set(phone, {
      attempts: nextAttempts,
      lockedUntil: now + LOCKOUT_MS,
    });
    return {
      locked: true,
      remainingSeconds: Math.ceil(LOCKOUT_MS / 1000),
      remainingAttempts: 0,
    };
  }

  phoneLocks.set(phone, {
    attempts: nextAttempts,
    lockedUntil: 0,
  });
  return {
    locked: false,
    remainingSeconds: 0,
    remainingAttempts: MAX_ATTEMPTS - nextAttempts,
  };
}

function clearAttempts(phone: string): void {
  phoneLocks.delete(phone);
}

async function verifyAdminBearerToken(req: Request): Promise<boolean> {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return false;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return false;
    const data = (await resp.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    return Boolean(user && user.emailVerified === true && user.email === ADMIN_EMAIL);
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8kb' }));

  // Verify owner phone + 4-digit PIN using server-side secret and 15-min lockout after 5 wrong tries
  app.post('/api/owner-auth/pin-signin', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkIpLimit(ip)) {
      res.status(429).json({
        error: 'locked',
        remainingSeconds: Math.ceil(IP_WINDOW_MS / 1000),
      });
      return;
    }

    const phone = normalizePhone(req.body?.phone);
    const pin = req.body?.pin;

    if (!phone || !isValidPin(pin)) {
      res.status(400).json({ error: 'invalid_input' });
      return;
    }

    const lock = getLockStatus(phone);
    if (lock.locked) {
      res.status(429).json({
        error: 'locked',
        remainingSeconds: lock.remainingSeconds,
      });
      return;
    }

    const pinSecret = (process.env.PIN_SECRET || '').trim();
    if (!pinSecret) {
      res.status(503).json({ error: 'pin_secret_missing' });
      return;
    }

    const email = deriveOwnerEmail(phone);
    const derivedPassword = deriveOwnerPassword(pinSecret, phone, pin);

    try {
      const fbResp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            password: derivedPassword,
            returnSecureToken: true,
          }),
        }
      );

      if (!fbResp.ok) {
        const failure = recordFailedAttempt(phone);
        if (failure.locked) {
          res.status(429).json({
            error: 'locked',
            remainingSeconds: failure.remainingSeconds,
          });
          return;
        }
        res.status(401).json({
          error: 'invalid_credentials',
          remainingAttempts: failure.remainingAttempts,
        });
        return;
      }

      clearAttempts(phone);
      res.status(200).json({ email, derivedPassword });
    } catch {
      res.status(502).json({ error: 'auth_unavailable' });
    }
  });

  // Admin-only helper to generate the Firebase Auth email + derived password for creating/resetting an owner PIN
  app.post('/api/owner-auth/admin-derive', async (req: Request, res: Response) => {
    const isAdminUser = await verifyAdminBearerToken(req);
    if (!isAdminUser) {
      res.status(403).json({ error: 'forbidden' });
      return;
    }

    const phone = normalizePhone(req.body?.phone);
    const pin = req.body?.pin;
    if (!phone || !isValidPin(pin)) {
      res.status(400).json({ error: 'invalid_input' });
      return;
    }

    const pinSecret = (process.env.PIN_SECRET || '').trim();
    if (!pinSecret) {
      res.status(503).json({ error: 'pin_secret_missing' });
      return;
    }

    clearAttempts(phone);
    res.status(200).json({
      email: deriveOwnerEmail(phone),
      derivedPassword: deriveOwnerPassword(pinSecret, phone, pin),
    });
  });

  // Admin-only route to create a restaurant owner PIN account directly from the app
  app.post('/api/owner-auth/admin-create-owner', async (req: Request, res: Response) => {
    const isAdminUser = await verifyAdminBearerToken(req);
    if (!isAdminUser) {
      res.status(403).json({ error: 'forbidden' });
      return;
    }

    const phone = normalizePhone(req.body?.phone);
    const pin = req.body?.pin;
    if (!phone || !isValidPin(pin)) {
      res.status(400).json({ error: 'invalid_input' });
      return;
    }

    const pinSecret = (process.env.PIN_SECRET || '').trim();
    if (!pinSecret) {
      res.status(503).json({ error: 'pin_secret_missing' });
      return;
    }

    const email = deriveOwnerEmail(phone);
    const password = deriveOwnerPassword(pinSecret, phone, pin);

    try {
      const fbResp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            password,
            returnSecureToken: false,
          }),
        }
      );

      const data = (await fbResp.json().catch(() => ({}))) as {
        localId?: string;
        email?: string;
        error?: { message?: string };
      };

      if (!fbResp.ok || !data.localId) {
        const msg = data.error?.message || '';
        if (msg.includes('EMAIL_EXISTS')) {
          res.status(409).json({ error: 'owner_exists' });
          return;
        }
        res.status(502).json({ error: 'create_failed' });
        return;
      }

      clearAttempts(phone);
      res.status(201).json({ uid: data.localId, email });
    } catch {
      res.status(502).json({ error: 'auth_unavailable' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Vite 8 client unconditionally calls transport.connect() even with hmr/ws disabled.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) return next();
        const code = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR/WS disabled in preview */'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(code);
      } catch {
        next();
      }
    });
    app.get('/@vite-plugin-pwa/pwa-entry-point-loaded', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send('export default function registerDevSW() {}');
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

void startServer();
