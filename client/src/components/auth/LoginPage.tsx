import { useState, useEffect } from 'react';
import { useConnectionStore } from '../../stores/connectionStore';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { Mail, Lock, Eye, EyeOff, Shield, HelpCircle, Globe, ExternalLink, Server } from 'lucide-react';
import type { EmailProvider, AuthMethod } from '@shared/constants';
import { PROVIDERS } from '@shared/constants';
import { detectProvider } from '@shared/validation';
import { api } from '../../api';

const PROVIDER_ICONS: Record<EmailProvider, string> = {
  yahoo: '📮',
  gmail: '📧',
  outlook: '📨',
  other: '🔧',
};

export function LoginPage() {
  const { connect, connectFromOAuth, isConnecting, error, clearError } = useConnectionStore();
  const [provider, setProvider] = useState<EmailProvider>('gmail');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [oauthLoading, setOauthLoading] = useState(false);

  // Custom IMAP fields
  const [imapHost, setImapHost] = useState('');
  const [imapPort, setImapPort] = useState('993');

  // Auto-detect provider from email domain
  useEffect(() => {
    if (email.includes('@')) {
      const detected = detectProvider(email);
      if (detected !== 'other') setProvider(detected);
    }
  }, [email]);

  // Handle OAuth callback on page load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthSuccess = params.get('oauth_success');
    const sessionId = params.get('sessionId');
    const oauthEmail = params.get('email');
    const oauthProvider = params.get('provider') as EmailProvider;
    const oauthError = params.get('oauth_error');

    if (oauthSuccess === 'true' && sessionId && oauthEmail) {
      connectFromOAuth(sessionId, oauthEmail, oauthProvider || 'gmail');
      window.history.replaceState({}, '', '/');
    } else if (oauthError) {
      clearError();
      window.history.replaceState({}, '', '/');
    }
  }, []);

  const providerConfig = PROVIDERS[provider];
  const supportsOAuth = providerConfig.oauthSupported;
  const supportsAppPassword = providerConfig.authMethods.includes('app-password');
  const supportsPassword = providerConfig.authMethods.includes('password');

  const handleOAuth = async () => {
    setOauthLoading(true);
    clearError();
    try {
      const data = await api.get<any>(`/oauth/${provider}/start`);
      if (data.authUrl) {
        window.location.href = data.authUrl;
      }
    } catch (err: any) {
      setOauthLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError('');
    setPasswordError('');
    clearError();

    if (!email.trim()) { setEmailError('Email address is required'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setEmailError('Please enter a valid email address'); return; }
    if (!password.trim()) { setPasswordError(supportsAppPassword ? 'App Password is required' : 'Password is required'); return; }

    if (provider === 'other' && !imapHost.trim()) { setEmailError('IMAP host is required for custom servers'); return; }

    const authMethod: AuthMethod = supportsAppPassword ? 'app-password' : 'password';
    await connect(
      provider,
      email.trim(),
      authMethod,
      password,
      undefined,
      provider === 'other' ? imapHost : undefined,
      provider === 'other' ? parseInt(imapPort) || 993 : undefined,
    );
  };

  const getPasswordLabel = () => {
    if (provider === 'yahoo' || provider === 'gmail') return 'App Password';
    if (provider === 'other') return 'Password';
    return 'Password';
  };

  const getPasswordPlaceholder = () => {
    if (provider === 'yahoo' || provider === 'gmail') return 'xxxx-xxxx-xxxx-xxxx';
    return 'Enter your password';
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-primary p-4">
      <div className="w-full max-w-md">
        <div className="bg-bg-secondary border border-border rounded-2xl p-8 shadow-xl animate-slide-up">
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-accent/10 flex items-center justify-center">
              <Mail className="w-8 h-8 text-accent" />
            </div>
            <h1 className="text-2xl font-bold text-text-primary">Email Cleaner 1000</h1>
            <p className="text-sm text-text-secondary mt-1">Take control of your inbox.</p>
          </div>

          {/* Provider Selector */}
          <div className="grid grid-cols-4 gap-2 mb-6">
            {(Object.keys(PROVIDERS) as EmailProvider[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => { setProvider(p); clearError(); }}
                className={`flex flex-col items-center gap-1 p-2.5 rounded-lg border text-xs font-medium transition-all ${
                  provider === p
                    ? 'border-accent bg-accent/10 text-accent'
                    : 'border-border bg-bg-primary text-text-secondary hover:border-text-tertiary'
                }`}
              >
                <span className="text-lg">{PROVIDER_ICONS[p]}</span>
                <span className="truncate w-full text-center">{PROVIDERS[p].name.split(' ')[0]}</span>
              </button>
            ))}
          </div>

          {/* OAuth Button */}
          {supportsOAuth && (
            <div className="mb-4">
              <Button
                type="button"
                fullWidth
                size="lg"
                onClick={handleOAuth}
                loading={oauthLoading}
                icon={<ExternalLink className="w-4 h-4" />}
              >
                Sign in with {providerConfig.name}
              </Button>
              {(supportsAppPassword || supportsPassword) && (
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
                  <div className="relative flex justify-center text-xs"><span className="px-2 bg-bg-secondary text-text-tertiary">or use {supportsAppPassword ? 'App Password' : 'password'}</span></div>
                </div>
              )}
            </div>
          )}

          {/* Password Form */}
          {(supportsAppPassword || supportsPassword || !supportsOAuth) && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email address"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={emailError}
                icon={<Mail className="w-4 h-4" />}
                autoComplete="email"
                autoFocus={!supportsOAuth}
              />

              {provider === 'other' && (
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <Input
                      label="IMAP Host"
                      type="text"
                      placeholder="imap.example.com"
                      value={imapHost}
                      onChange={(e) => setImapHost(e.target.value)}
                      icon={<Server className="w-4 h-4" />}
                    />
                  </div>
                  <Input
                    label="Port"
                    type="number"
                    placeholder="993"
                    value={imapPort}
                    onChange={(e) => setImapPort(e.target.value)}
                  />
                </div>
              )}

              <div className="relative">
                <Input
                  label={getPasswordLabel()}
                  type={showPassword ? 'text' : 'password'}
                  placeholder={getPasswordPlaceholder()}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={passwordError}
                  icon={<Lock className="w-4 h-4" />}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-[38px] text-text-tertiary hover:text-text-primary transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {(provider === 'yahoo' || provider === 'gmail') && (
                <button
                  type="button"
                  onClick={() => setShowGuide(true)}
                  className="flex items-center gap-1.5 text-sm text-accent hover:text-accent-hover transition-colors"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  How to get an App Password
                </button>
              )}

              {error && (
                <div className="p-3 rounded-lg bg-[var(--color-error-bg)] border border-[var(--color-error)]/20">
                  <p className="text-sm text-[var(--color-error)] font-medium">{error.message}</p>
                  {error.help && <p className="text-xs text-text-secondary mt-1">{error.help}</p>}
                </div>
              )}

              <Button type="submit" fullWidth loading={isConnecting} size="lg">
                {isConnecting ? 'Connecting...' : 'Connect'}
              </Button>
            </form>
          )}

          <div className="mt-6 flex items-start gap-2 text-xs text-text-tertiary">
            <Shield className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <p>Your credentials are stored only in memory and never saved to disk. No data leaves your machine.</p>
          </div>
        </div>
      </div>

      {/* App Password Guide Modal */}
      <Modal isOpen={showGuide} onClose={() => setShowGuide(false)} title={`How to Generate an App Password`} size="md">
        <div className="space-y-4 text-sm text-text-secondary">
          {provider === 'yahoo' && (
            <ol className="list-decimal list-inside space-y-2">
              <li>Go to your <a href="https://login.yahoo.com/account/security" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">Yahoo Account Security</a> page.</li>
              <li>Enable two-step verification if not already enabled.</li>
              <li>Scroll to "Other ways to sign in" and click "Generate app password".</li>
              <li>Select "Other App" from the dropdown.</li>
              <li>Enter a name (e.g., "Email Cleaner 1000") and click "Generate".</li>
              <li>Copy the 16-character password and paste it into the App Password field.</li>
            </ol>
          )}
          {provider === 'gmail' && (
            <ol className="list-decimal list-inside space-y-2">
              <li>Go to your <a href="https://myaccount.google.com/security" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">Google Account Security</a> page.</li>
              <li>Enable 2-Step Verification if not already enabled.</li>
              <li>Go to <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">App Passwords</a>.</li>
              <li>Select "Mail" and your device, then click "Generate".</li>
              <li>Copy the 16-character password and paste it here.</li>
            </ol>
          )}
          <div className="p-3 rounded-lg bg-[var(--color-warning-bg)] border border-[var(--color-warning)]/20">
            <p className="text-sm text-[var(--color-warning)]">
              {provider === 'gmail' || provider === 'outlook'
                ? 'Tip: You can also use the "Sign in with" button above for a simpler OAuth login — no app password needed.'
                : 'App Passwords require two-step verification to be enabled on your account.'
              }
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
