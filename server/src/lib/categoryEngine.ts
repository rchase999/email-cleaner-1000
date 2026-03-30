import type { EmailMetadata, EmailCategory } from '@email-cleanup/shared';

const DOMAIN_RULES: Record<string, EmailCategory> = {
  'facebookmail.com': 'social', 'facebook.com': 'social', 'instagram.com': 'social',
  'twitter.com': 'social', 'x.com': 'social', 'linkedin.com': 'social', 'linkedinmail.com': 'social',
  'tiktok.com': 'social', 'reddit.com': 'social', 'redditmail.com': 'social',
  'pinterest.com': 'social', 'snapchat.com': 'social', 'discord.com': 'social', 'discordapp.com': 'social',
  'youtube.com': 'social', 'twitch.tv': 'social', 'medium.com': 'social', 'quora.com': 'social',
  'nextdoor.com': 'social', 'meetup.com': 'social', 'threads.net': 'social',
  'substack.com': 'newsletter', 'substackmail.com': 'newsletter', 'mailchimp.com': 'newsletter',
  'list-manage.com': 'newsletter', 'sendgrid.net': 'newsletter', 'sendgrid.com': 'newsletter',
  'mailgun.net': 'newsletter', 'constantcontact.com': 'newsletter', 'convertkit.com': 'newsletter',
  'buttondown.email': 'newsletter', 'beehiiv.com': 'newsletter', 'ghost.io': 'newsletter',
  'campaignmonitor.com': 'newsletter', 'hubspot.com': 'newsletter', 'activecampaign.com': 'newsletter',
  'amazon.com': 'promotion', 'ebay.com': 'promotion', 'etsy.com': 'promotion', 'walmart.com': 'promotion',
  'target.com': 'promotion', 'bestbuy.com': 'promotion', 'apple.com': 'promotion', 'nike.com': 'promotion',
  'groupon.com': 'promotion', 'doordash.com': 'promotion', 'grubhub.com': 'promotion',
  'ubereats.com': 'promotion', 'instacart.com': 'promotion',
  'chase.com': 'finance', 'bankofamerica.com': 'finance', 'wellsfargo.com': 'finance',
  'citibank.com': 'finance', 'capitalone.com': 'finance', 'paypal.com': 'finance',
  'venmo.com': 'finance', 'robinhood.com': 'finance', 'fidelity.com': 'finance',
  'coinbase.com': 'finance', 'stripe.com': 'finance', 'wise.com': 'finance',
  'airbnb.com': 'travel', 'booking.com': 'travel', 'expedia.com': 'travel',
  'united.com': 'travel', 'delta.com': 'travel', 'southwest.com': 'travel',
  'hilton.com': 'travel', 'marriott.com': 'travel', 'uber.com': 'travel', 'lyft.com': 'travel',
  'slack.com': 'work', 'atlassian.com': 'work', 'atlassian.net': 'work',
  'jira.com': 'work', 'trello.com': 'work', 'asana.com': 'work', 'notion.so': 'work',
  'zoom.us': 'work', 'zoom.com': 'work', 'github.com': 'work', 'gitlab.com': 'work',
  'circleci.com': 'automated', 'travis-ci.com': 'automated', 'datadog.com': 'automated',
  'pagerduty.com': 'automated', 'sentry.io': 'automated',
};

const SENDER_PATTERNS: { pattern: RegExp; category: EmailCategory; confidence: number }[] = [
  { pattern: /^noreply@/i, category: 'automated', confidence: 0.7 },
  { pattern: /^no-reply@/i, category: 'automated', confidence: 0.7 },
  { pattern: /^notifications?@/i, category: 'automated', confidence: 0.6 },
  { pattern: /^alerts?@/i, category: 'automated', confidence: 0.6 },
  { pattern: /^newsletter@/i, category: 'newsletter', confidence: 0.8 },
  { pattern: /^digest@/i, category: 'newsletter', confidence: 0.7 },
  { pattern: /^marketing@/i, category: 'promotion', confidence: 0.8 },
  { pattern: /^promo(tions?)?@/i, category: 'promotion', confidence: 0.8 },
  { pattern: /^deals@/i, category: 'promotion', confidence: 0.8 },
  { pattern: /^orders?@/i, category: 'transactional', confidence: 0.8 },
  { pattern: /^billing@/i, category: 'finance', confidence: 0.8 },
  { pattern: /^receipts?@/i, category: 'transactional', confidence: 0.8 },
  { pattern: /^shipping@/i, category: 'transactional', confidence: 0.8 },
  { pattern: /^support@/i, category: 'transactional', confidence: 0.5 },
  { pattern: /^security@/i, category: 'transactional', confidence: 0.7 },
];

const SUBJECT_PATTERNS: { pattern: RegExp; category: EmailCategory; confidence: number }[] = [
  { pattern: /order\s*(confirm|placed|shipped)/i, category: 'transactional', confidence: 0.8 },
  { pattern: /password\s*(reset|change)/i, category: 'transactional', confidence: 0.9 },
  { pattern: /verify\s*your/i, category: 'transactional', confidence: 0.9 },
  { pattern: /statement\s*(ready|available)/i, category: 'finance', confidence: 0.8 },
  { pattern: /payment\s*(confirm|receiv)/i, category: 'finance', confidence: 0.8 },
  { pattern: /flight\s*(confirm|itinerary)/i, category: 'travel', confidence: 0.9 },
  { pattern: /hotel\s*(confirm|reservation)/i, category: 'travel', confidence: 0.9 },
  { pattern: /boarding\s*pass/i, category: 'travel', confidence: 0.95 },
  { pattern: /\d+%\s*off/i, category: 'promotion', confidence: 0.9 },
  { pattern: /sale\s*(ends?|starts?|now)/i, category: 'promotion', confidence: 0.8 },
  { pattern: /limited\s*time/i, category: 'promotion', confidence: 0.9 },
  { pattern: /free\s*shipping/i, category: 'promotion', confidence: 0.8 },
  { pattern: /coupon|promo\s*code/i, category: 'promotion', confidence: 0.9 },
  { pattern: /weekly\s*(digest|roundup|newsletter)/i, category: 'newsletter', confidence: 0.9 },
  { pattern: /daily\s*(digest|brief)/i, category: 'newsletter', confidence: 0.9 },
  { pattern: /new\s*(follower|connection)/i, category: 'social', confidence: 0.8 },
  { pattern: /liked?\s*your/i, category: 'social', confidence: 0.9 },
  { pattern: /mentioned?\s*you/i, category: 'social', confidence: 0.7 },
  { pattern: /build\s*(failed|succeeded)/i, category: 'automated', confidence: 0.9 },
  { pattern: /deploy(ment)?\s*(failed|complete)/i, category: 'automated', confidence: 0.9 },
  { pattern: /\[alert\]|\[warning\]/i, category: 'automated', confidence: 0.8 },
];

export function categorizeEmail(email: EmailMetadata): { category: EmailCategory; confidence: number; source: string } {
  // Priority 1: Domain rules
  const domain = email.from.domain.toLowerCase();
  if (DOMAIN_RULES[domain]) return { category: DOMAIN_RULES[domain], confidence: 0.9, source: 'domain' };

  // Priority 2: Sender pattern rules
  for (const rule of SENDER_PATTERNS) {
    if (rule.pattern.test(email.from.email)) return { category: rule.category, confidence: rule.confidence, source: 'sender_pattern' };
  }

  // Priority 3: Subject rules
  for (const rule of SUBJECT_PATTERNS) {
    if (rule.pattern.test(email.subject)) return { category: rule.category, confidence: rule.confidence, source: 'subject_pattern' };
  }

  // Priority 4: List-Unsubscribe fallback
  if (email.unsubscribe) return { category: 'newsletter', confidence: 0.2, source: 'unsubscribe_header' };

  return { category: 'unknown', confidence: 0, source: 'no_match' };
}
