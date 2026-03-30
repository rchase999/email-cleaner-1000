import { Router, Request, Response } from 'express';
import { createImapClient } from '../services/imapService';
import { sessionStore } from '../services/sessionStore';
import type { EmailProvider } from '@email-cleanup/shared';

export const oauthRouter = Router();

// Store pending OAuth states in memory
const pendingOAuth = new Map<string, { provider: EmailProvider; email: string; createdAt: number }>();

// Clean up stale OAuth states (older than 10 minutes)
setInterval(() => {
  const now = Date.now();
  for (const [state, data] of pendingOAuth) {
    if (now - data.createdAt > 600000) pendingOAuth.delete(state);
  }
}, 60000);

/**
 * GET /api/oauth/:provider/start
 * Returns the OAuth authorization URL for the given provider.
 * The frontend should redirect the user to this URL.
 */
oauthRouter.get('/oauth/:provider/start', (req: Request, res: Response) => {
  const provider = req.params.provider as EmailProvider;
  const state = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  const redirectUri = `${process.env.OAUTH_REDIRECT_BASE || 'http://localhost:3001'}/api/oauth/${provider}/callback`;

  if (provider === 'gmail') {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(500).json({ success: false, error: 'OAUTH_NOT_CONFIGURED', message: 'Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET environment variables.' });
    }
    pendingOAuth.set(state, { provider, email: '', createdAt: Date.now() });
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
      `client_id=${encodeURIComponent(clientId)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=code` +
      `&scope=${encodeURIComponent('https://mail.google.com/ email profile openid')}` +
      `&access_type=offline` +
      `&prompt=consent` +
      `&state=${state}`;
    return res.json({ success: true, authUrl, state });
  }

  if (provider === 'outlook') {
    const clientId = process.env.MICROSOFT_CLIENT_ID;
    if (!clientId) {
      return res.status(500).json({ success: false, error: 'OAUTH_NOT_CONFIGURED', message: 'Microsoft OAuth is not configured. Set MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET environment variables.' });
    }
    pendingOAuth.set(state, { provider, email: '', createdAt: Date.now() });
    const authUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?` +
      `client_id=${encodeURIComponent(clientId)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=code` +
      `&scope=${encodeURIComponent('https://outlook.office365.com/IMAP.AccessAsUser.All offline_access openid email')}` +
      `&state=${state}`;
    return res.json({ success: true, authUrl, state });
  }

  res.status(400).json({ success: false, error: 'UNSUPPORTED_PROVIDER', message: `OAuth is not supported for provider: ${provider}` });
});

/**
 * GET /api/oauth/:provider/callback
 * Handles the OAuth callback, exchanges code for tokens, then redirects to frontend.
 */
oauthRouter.get('/oauth/:provider/callback', async (req: Request, res: Response) => {
  const provider = req.params.provider as EmailProvider;
  const { code, state, error: oauthError } = req.query;

  const frontendUrl = process.env.CORS_ORIGIN || 'http://localhost:5173';

  if (oauthError) {
    return res.redirect(`${frontendUrl}/?oauth_error=${encodeURIComponent(String(oauthError))}`);
  }

  if (!code || !state) {
    return res.redirect(`${frontendUrl}/?oauth_error=missing_code_or_state`);
  }

  const pending = pendingOAuth.get(String(state));
  if (!pending) {
    return res.redirect(`${frontendUrl}/?oauth_error=invalid_state`);
  }
  pendingOAuth.delete(String(state));

  const redirectUri = `${process.env.OAUTH_REDIRECT_BASE || 'http://localhost:3001'}/api/oauth/${provider}/callback`;

  try {
    let tokenData: any;

    if (provider === 'gmail') {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: String(code),
          client_id: process.env.GOOGLE_CLIENT_ID || '',
          client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      tokenData = await tokenRes.json();
    } else if (provider === 'outlook') {
      const tokenRes = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: String(code),
          client_id: process.env.MICROSOFT_CLIENT_ID || '',
          client_secret: process.env.MICROSOFT_CLIENT_SECRET || '',
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      tokenData = await tokenRes.json();
    }

    if (!tokenData?.access_token) {
      console.error('[oauth] Token exchange failed:', JSON.stringify(tokenData));
      const frontendUrl = process.env.CORS_ORIGIN || 'http://localhost:5173';
      return res.redirect(`${frontendUrl}/?oauth_error=token_exchange_failed`);
    }

    console.log('[oauth] Token exchange successful, fetching user info...');

    // Get user email
    let userEmail = '';
    if (provider === 'gmail') {
      try {
        const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        const userInfo = await userInfoRes.json();
        userEmail = userInfo.email || '';
        console.log(`[oauth] Gmail user: ${userEmail}`);
      } catch (e: any) { console.error('[oauth] Failed to get Gmail user info:', e.message); }
    } else if (provider === 'outlook') {
      try {
        const userInfoRes = await fetch('https://graph.microsoft.com/v1.0/me', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        const userInfo = await userInfoRes.json();
        userEmail = userInfo.mail || userInfo.userPrincipalName || '';
        console.log(`[oauth] Outlook user: ${userEmail}`);
      } catch (e: any) { console.error('[oauth] Failed to get Outlook user info:', e.message); }
    }

    if (!userEmail) {
      const frontendUrl = process.env.CORS_ORIGIN || 'http://localhost:5173';
      return res.redirect(`${frontendUrl}/?oauth_error=could_not_determine_email`);
    }

    // Connect to IMAP with OAuth token
    console.log(`[oauth] Connecting to IMAP for ${userEmail}...`);
    const client = await createImapClient({
      provider,
      email: userEmail,
      authMethod: 'oauth2',
      oauthAccessToken: tokenData.access_token,
    });

    const session = sessionStore.create(userEmail, provider, client);
    console.log(`[oauth] Session created for ${userEmail}`);

    // Redirect to frontend with session info
    const frontendUrl = process.env.CORS_ORIGIN || 'http://localhost:5173';
    res.redirect(`${frontendUrl}/?oauth_success=true&sessionId=${session.id}&email=${encodeURIComponent(userEmail)}&provider=${provider}`);
  } catch (err: any) {
    console.error('[oauth] Error:', err.message);
    const frontendUrl = process.env.CORS_ORIGIN || 'http://localhost:5173';
    res.redirect(`${frontendUrl}/?oauth_error=${encodeURIComponent(err.message || 'connection_failed')}`);
  }
});

/**
 * POST /api/oauth/:provider/token
 * Alternative: frontend sends the auth code, backend exchanges it and connects.
 * This avoids browser redirect flow for a more SPA-friendly experience.
 */
oauthRouter.post('/oauth/:provider/token', async (req: Request, res: Response) => {
  const provider = req.params.provider as EmailProvider;
  const { code, redirectUri } = req.body;

  if (!code) {
    return res.status(400).json({ success: false, error: 'MISSING_CODE', message: 'Authorization code is required.' });
  }

  try {
    let tokenData: any;

    if (provider === 'gmail') {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: process.env.GOOGLE_CLIENT_ID || '',
          client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
          redirect_uri: redirectUri || `${process.env.OAUTH_REDIRECT_BASE || 'http://localhost:3001'}/api/oauth/gmail/callback`,
          grant_type: 'authorization_code',
        }),
      });
      tokenData = await tokenRes.json();
    } else if (provider === 'outlook') {
      const tokenRes = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: process.env.MICROSOFT_CLIENT_ID || '',
          client_secret: process.env.MICROSOFT_CLIENT_SECRET || '',
          redirect_uri: redirectUri || `${process.env.OAUTH_REDIRECT_BASE || 'http://localhost:3001'}/api/oauth/outlook/callback`,
          grant_type: 'authorization_code',
        }),
      });
      tokenData = await tokenRes.json();
    }

    if (!tokenData?.access_token) {
      return res.status(401).json({ success: false, error: 'TOKEN_EXCHANGE_FAILED', message: 'Failed to exchange authorization code for token.', details: tokenData?.error_description });
    }

    // Get user email
    let userEmail = '';
    if (provider === 'gmail') {
      try {
        const r = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', { headers: { Authorization: `Bearer ${tokenData.access_token}` } });
        userEmail = (await r.json()).email || '';
      } catch {}
    } else if (provider === 'outlook') {
      try {
        const r = await fetch('https://graph.microsoft.com/v1.0/me', { headers: { Authorization: `Bearer ${tokenData.access_token}` } });
        const u = await r.json();
        userEmail = u.mail || u.userPrincipalName || '';
      } catch {}
    }

    const client = await createImapClient({
      provider,
      email: userEmail,
      authMethod: 'oauth2',
      oauthAccessToken: tokenData.access_token,
    });

    const session = sessionStore.create(userEmail, provider, client);

    res.json({
      success: true,
      sessionId: session.id,
      email: userEmail,
      provider,
      connectedAt: new Date(session.connectedAt).toISOString(),
      serverInfo: {
        host: provider === 'gmail' ? 'imap.gmail.com' : 'outlook.office365.com',
        port: 993,
        tls: true,
      },
    });
  } catch (err: any) {
    res.status(503).json({ success: false, error: 'CONNECTION_FAILED', message: err.message });
  }
});
