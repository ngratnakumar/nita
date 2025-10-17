const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const { Pool } = require('pg');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret';

app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true,
    credentials: true,
  }),
);
app.use(express.json());

const dbConfig = {
  host: process.env.PGHOST || '127.0.0.1',
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || 'postgres',
  database: process.env.PGDATABASE || 'nitadb',
};

if (process.env.PGPASSWORD !== undefined) {
  dbConfig.password = String(process.env.PGPASSWORD);
}

const pool = new Pool(dbConfig);

const activeRefreshTokens = new Map();

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL error:', err.message);
});

async function ensureUsersTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      username TEXT,
      role TEXT NOT NULL DEFAULT 'user',
      status TEXT NOT NULL DEFAULT 'pending',
      password_hash TEXT NOT NULL,
      validity_date TIMESTAMPTZ,
      profile_details JSONB DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
}

async function bootstrap() {
  try {
    await ensureUsersTable();
    console.log('Connected to PostgreSQL and ensured users table.');
  } catch (error) {
    console.error('Failed to initialise PostgreSQL:', error.message);
    process.exit(1);
  }
}

bootstrap();

function toProfile(details) {
  if (!details) return {};
  if (typeof details === 'object') return details;
  try {
    return JSON.parse(details);
  } catch (error) {
    return {};
  }
}

function mapUser(row) {
  const profile = toProfile(row.profile_details);
  return {
    id: row.id,
    email: row.email,
    username: row.username,
    role: row.role,
    displayName: profile.displayName || row.username || row.email,
    assignedDepartments: profile.assignedDepartments || [],
    resourceScopes: profile.resourceScopes || [],
    escalationContact: profile.escalationContact || null,
  };
}

async function findUserByIdentifier(identifier) {
  if (!identifier) return null;
  const value = identifier.trim().toLowerCase();
  const { rows } = await pool.query(
    'SELECT * FROM users WHERE lower(email) = $1 OR lower(username) = $1 LIMIT 1',
    [value],
  );
  return rows[0] || null;
}

async function findUserById(id) {
  if (!id) return null;
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [id]);
  return rows[0] || null;
}

function issueTokens(user) {
  const accessToken = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '15m' });
  const refreshToken = crypto.randomUUID();
  activeRefreshTokens.set(refreshToken, { userId: user.id, issuedAt: Date.now() });
  return { accessToken, refreshToken };
}

function revokeRefreshToken(token) {
  activeRefreshTokens.delete(token);
}

function revokeUserTokens(userId) {
  for (const [token, meta] of activeRefreshTokens.entries()) {
    if (meta.userId === userId) {
      activeRefreshTokens.delete(token);
    }
  }
}

function authenticateToken(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Missing bearer token.' });
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.auth = { userId: payload.sub, role: payload.role || 'user' };
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
}

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return res.status(403).json({ message: 'Insufficient privileges.' });
    }
    return next();
  };
}

app.post('/api/v1/user/login', async (req, res) => {
  const { identifier, password, method = 'email' } = req.body || {};
  if (!identifier || !password) {
    return res.status(400).json({ message: 'Identifier and password are required.' });
  }
  if (method === 'ldap') {
    return res
      .status(501)
      .json({ message: 'LDAP login is not configured in this prototype backend.' });
  }

  try {
    const userRow = await findUserByIdentifier(identifier);
    if (!userRow) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }
    const valid = await bcrypt.compare(password, userRow.password_hash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }
    const tokens = issueTokens(userRow);
    return res.json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: mapUser(userRow),
      onboardingStatus: userRow.status,
    });
  } catch (error) {
    console.error('Login error:', error.message);
    return res.status(500).json({ message: 'Unable to sign in at the moment.' });
  }
});

app.post('/api/v1/user/register', (req, res) => {
  return res.status(501).json({ message: 'Registration API is not yet available.' });
});

app.post('/api/v1/user/verify-email', (req, res) => {
  return res.status(501).json({ message: 'Email verification is not yet implemented.' });
});

app.post('/api/v1/auth/token', async (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken) {
    return res.status(400).json({ message: 'Refresh token is required.' });
  }
  const meta = activeRefreshTokens.get(refreshToken);
  if (!meta) {
    return res.status(401).json({ message: 'Refresh token is invalid or expired.' });
  }
  try {
    const userRow = await findUserById(meta.userId);
    if (!userRow) {
      revokeRefreshToken(refreshToken);
      return res.status(401).json({ message: 'User no longer exists.' });
    }
    revokeRefreshToken(refreshToken);
    const tokens = issueTokens(userRow);
    return res.json({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
  } catch (error) {
    console.error('Token refresh error:', error.message);
    return res.status(500).json({ message: 'Unable to refresh token.' });
  }
});

app.get('/api/v1/auth/session', authenticateToken, async (req, res) => {
  try {
    const userRow = await findUserById(req.auth.userId);
    if (!userRow) {
      return res.status(401).json({ message: 'Session user not found.' });
    }
    return res.json({ user: mapUser(userRow), onboardingStatus: userRow.status });
  } catch (error) {
    console.error('Session error:', error.message);
    return res.status(500).json({ message: 'Unable to retrieve session.' });
  }
});

app.post('/api/v1/auth/logout', authenticateToken, (req, res) => {
  revokeUserTokens(req.auth.userId);
  return res.json({ success: true });
});

app.get('/api/v1/user/profile', authenticateToken, async (req, res) => {
  try {
    const userRow = await findUserById(req.auth.userId);
    if (!userRow) {
      return res.status(404).json({ message: 'Profile not found.' });
    }
    return res.json({ user: mapUser(userRow), onboardingStatus: userRow.status });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to load profile.' });
  }
});

app.get('/api/v1/user/onboarding-timeline', authenticateToken, (req, res) => {
  return res.json({ events: [] });
});

app.post('/api/v1/user/resend-verification', authenticateToken, (req, res) => {
  return res.json({ success: true, message: 'Verification email queued.' });
});

app.get('/api/v1/user/resources/overview', authenticateToken, (req, res) => {
  return res.json({
    machines: [],
    vpn: [],
    disk: [],
    resourceProgress: { account: 'complete', resources: 'pending', tokens: 'pending' },
  });
});

app.get('/api/v1/resource/requests', authenticateToken, (req, res) => {
  return res.json({ machines: [], vpn: [], disk: [] });
});

app.post('/api/v1/resource/request', authenticateToken, (req, res) => {
  return res.json({ success: true, requestId: crypto.randomUUID() });
});

app.get('/api/v1/notifications', authenticateToken, (req, res) => {
  return res.json({ notifications: [] });
});

app.post('/api/v1/notifications/mark-read', authenticateToken, (req, res) => {
  return res.json({ success: true });
});

app.get('/api/v1/admin/overview', authenticateToken, requireRoles('admin'), (req, res) => {
  return res.json({
    pendingOnboarding: [],
    pendingResources: [],
    ldap: null,
    auditHighlights: [],
  });
});

app.get('/api/v1/admin/settings', authenticateToken, requireRoles('admin'), (req, res) => {
  return res.json({
    ldap: {
      host: 'ldap.ncra.tifr.res.in',
      port: 389,
      baseDn: 'dc=ncra,dc=tifr,dc=res,dc=in',
      bindDn: 'cn=admin,dc=ncra,dc=tifr,dc=res,dc=in',
    },
    tokenPolicies: { defaultExpiry: 8, enableMfa: true },
    email: { sender: 'no-reply@ncra.tifr.res.in', approvals: true, onboarding: true },
  });
});

app.post('/api/v1/admin/settings', authenticateToken, requireRoles('admin'), (req, res) => {
  return res.json({ success: true });
});

app.post('/api/v1/admin/resource/approve', authenticateToken, requireRoles('admin'), (req, res) => {
  return res.json({ success: true });
});

app.get('/api/v1/authority/queue', authenticateToken, requireRoles('authority', 'admin'), (req, res) => {
  return res.json({ queue: [] });
});

app.post('/api/v1/authority/decision', authenticateToken, requireRoles('authority', 'admin'), (req, res) => {
  return res.json({ success: true });
});

app.get('/api/v1/audit/logs', authenticateToken, requireRoles('authority', 'admin'), (req, res) => {
  return res.json({ logs: [] });
});

app.use((req, res) => {
  return res.status(404).json({ message: 'Not found' });
});

app.listen(PORT, () => {
  console.log(`NCRA access prototype server running on http://localhost:${PORT}`);
});
