import { Router, Request, Response } from 'express';
import { createImapClient, type ImapConnectionOptions } from '../services/imapService';
import { sessionStore } from '../services/sessionStore';
import { PROVIDERS, type EmailProvider } from '@email-cleanup/shared';

export const connectionRouter = Router();

connectionRouter.post('/connect', async (req: Request, res: Response) => {
  try {
    const { provider = 'yahoo', email, appPassword, oauthToken, authMethod = 'app-password', imapHost, imapPort } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, error: 'MISSING_EMAIL', message: 'Email address is required.' });
    }

    if (authMethod === 'app-password' && !appPassword) {
      return res.status(400).json({ success: false, error: 'MISSING_PASSWORD', message: 'App Password is required.' });
    }

    if (authMethod === 'oauth2' && !oauthToken) {
      return res.status(400).json({ success: false, error: 'MISSING_TOKEN', message: 'OAuth token is required. Please authenticate via OAuth first.' });
    }

    if (authMethod === 'password' && !appPassword) {
      return res.status(400).json({ success: false, error: 'MISSING_PASSWORD', message: 'Password is required.' });
    }

    const providerConfig = PROVIDERS[provider as EmailProvider] || PROVIDERS.other;

    const options: ImapConnectionOptions = {
      provider: provider as EmailProvider,
      email,
      authMethod: authMethod as any,
      password: appPassword,
      oauthAccessToken: oauthToken,
      imapHost: provider === 'other' ? imapHost : undefined,
      imapPort: provider === 'other' ? imapPort : undefined,
    };

    const client = await createImapClient(options);
    const session = sessionStore.create(email, provider as EmailProvider, client);

    res.json({
      success: true,
      sessionId: session.id,
      connectedAt: new Date(session.connectedAt).toISOString(),
      provider: provider,
      serverInfo: {
        host: options.imapHost || providerConfig.imapHost,
        port: options.imapPort || providerConfig.imapPort,
        tls: providerConfig.secure,
      },
    });
  } catch (err: any) {
    const isAuthError = err.authenticationFailed || err.message?.includes('auth') || err.responseCode === 'AUTHENTICATIONFAILED';
    const status = isAuthError ? 401 : 503;
    const errorCode = isAuthError ? 'AUTHENTICATION_FAILED' : 'CONNECTION_FAILED';

    const provider = req.body?.provider || 'yahoo';
    const providerConfig = PROVIDERS[provider as EmailProvider] || PROVIDERS.other;

    const message = isAuthError
      ? `Authentication failed. Please check your email and ${req.body?.authMethod === 'oauth2' ? 'try re-authenticating with OAuth' : 'App Password'}.`
      : `Could not connect to ${providerConfig.name}'s IMAP server. Please check your internet connection.`;

    res.status(status).json({
      success: false,
      error: errorCode,
      message,
      ...(isAuthError && provider === 'yahoo' && { help: 'To generate an App Password: Yahoo Mail → Settings → Account Info → Account Security → Generate App Password' }),
      ...(isAuthError && provider === 'gmail' && { help: 'For Gmail, use OAuth sign-in or generate an App Password at https://myaccount.google.com/apppasswords (requires 2FA enabled)' }),
      ...(isAuthError && provider === 'outlook' && { help: 'For Outlook, use the OAuth sign-in button to authenticate securely.' }),
    });
  }
});

connectionRouter.get('/status', (req: Request, res: Response) => {
  const sessionId = req.headers['x-session-id'] as string;
  if (!sessionId) return res.status(401).json({ connected: false, error: 'MISSING_SESSION' });

  const session = sessionStore.get(sessionId);
  if (!session) return res.status(401).json({ connected: false, error: 'SESSION_NOT_FOUND', message: 'No active session.' });

  const now = Date.now();
  const timeoutMs = parseInt(process.env.SESSION_TIMEOUT_MS || '900000', 10);
  const timeSinceActivity = now - session.lastActivity;

  res.json({
    connected: true,
    email: session.email,
    provider: session.provider,
    connectedAt: new Date(session.connectedAt).toISOString(),
    uptime: now - session.connectedAt,
    lastActivity: new Date(session.lastActivity).toISOString(),
    inactivityTimeout: timeoutMs,
    timeUntilTimeout: Math.max(0, timeoutMs - timeSinceActivity),
    scanStatus: session.scan.status,
    activeOperation: session.action.status === 'running' ? session.action.actionId : null,
  });
});

connectionRouter.delete('/disconnect', (req: Request, res: Response) => {
  const sessionId = req.headers['x-session-id'] as string;
  if (sessionId) sessionStore.destroy(sessionId);
  res.json({ success: true, message: 'Disconnected successfully. All session data has been cleared.' });
});
