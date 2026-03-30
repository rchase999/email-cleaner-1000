import { PROVIDERS, type EmailProvider } from './constants';

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function detectProvider(email: string): EmailProvider {
  const domain = email.split('@')[1]?.toLowerCase();
  if (!domain) return 'other';
  for (const [id, config] of Object.entries(PROVIDERS)) {
    if (id === 'other') continue;
    if (config.domains.some(d => domain === d || domain.endsWith('.' + d))) {
      return id as EmailProvider;
    }
  }
  return 'other';
}

export function getProviderForDomain(domain: string): EmailProvider {
  const lower = domain.toLowerCase();
  for (const [id, config] of Object.entries(PROVIDERS)) {
    if (id === 'other') continue;
    if (config.domains.some(d => lower === d || lower.endsWith('.' + d))) {
      return id as EmailProvider;
    }
  }
  return 'other';
}
