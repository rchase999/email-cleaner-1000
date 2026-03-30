#!/usr/bin/env tsx
/**
 * Yahoo Email Cleanup — Test Account Flooder
 *
 * Injects test emails directly into a Yahoo mailbox via IMAP APPEND.
 * No SMTP needed — creates RFC822 messages and appends them to folders.
 *
 * Usage:
 *   npx tsx scripts/flood-test-account.ts <email> <app-password> [count]
 *
 * Examples:
 *   npx tsx scripts/flood-test-account.ts test@yahoo.com abcd-efgh-ijkl-mnop
 *   npx tsx scripts/flood-test-account.ts test@yahoo.com abcd-efgh-ijkl-mnop 500
 */

import { ImapFlow } from 'imapflow';

// ─── CONFIG ────────────────────────────────────────────────────────

const DEFAULT_COUNT = 200;
const BATCH_SIZE = 20; // append this many before pausing
const BATCH_DELAY_MS = 500; // pause between batches to avoid rate limits

// ─── FAKE DATA ─────────────────────────────────────────────────────

const SOCIAL_SENDERS = [
  { name: 'LinkedIn', email: 'notifications@linkedin.com', domain: 'linkedin.com', subjects: [
    'John Smith has endorsed you for Python', 'You have 3 new connection requests',
    'Your weekly professional update', '15 people viewed your profile this week',
    'New job alert: Software Engineer at Google', 'Sarah Jones liked your post',
    'You appeared in 42 searches this week', 'Congratulations on your work anniversary!',
  ]},
  { name: 'Facebook', email: 'notification@facebookmail.com', domain: 'facebookmail.com', subjects: [
    'You have 5 new notifications', 'John tagged you in a photo',
    'Sarah commented on your post', 'You have a new friend request from Mike',
    'Memories: See what you shared 3 years ago', 'Your friend Alex is nearby',
  ]},
  { name: 'Twitter', email: 'info@x.com', domain: 'x.com', subjects: [
    'You have new followers!', '@elonmusk mentioned you in a tweet',
    'Popular in your network', 'Daily digest: Top tweets for you',
    '5 people liked your reply', 'New message from @techguru',
  ]},
  { name: 'Instagram', email: 'no-reply@instagram.com', domain: 'instagram.com', subjects: [
    'You have new likes on your photo', 'Someone started following you',
    'Check out popular Reels near you', 'Your story was seen by 45 people',
  ]},
  { name: 'Reddit', email: 'noreply@redditmail.com', domain: 'redditmail.com', subjects: [
    'Trending on r/programming', 'Your comment got 50 upvotes',
    'New reply in "Best practices for email cleanup"', 'Popular posts in your communities',
  ]},
  { name: 'Discord', email: 'noreply@discord.com', domain: 'discord.com', subjects: [
    'You have 12 unread messages', 'New event in Tech Community',
    'Someone mentioned you in #general', 'Weekly recap from your servers',
  ]},
];

const NEWSLETTER_SENDERS = [
  { name: 'Morning Brew', email: 'newsletter@morningbrew.com', domain: 'morningbrew.com', subjects: [
    'Daily Brew: Markets rally on Fed news', 'Your morning business roundup',
    'This week in tech: AI breakthroughs', 'Weekend edition: Best reads of the week',
  ]},
  { name: 'TechCrunch', email: 'newsletters@techcrunch.com', domain: 'techcrunch.com', subjects: [
    'TechCrunch Daily: Startup funding hits new high', 'Week in Review: AI dominates',
    'The latest in venture capital', 'Breaking: Major acquisition announced',
  ]},
  { name: 'The Hustle', email: 'digest@thehustle.co', domain: 'thehustle.co', subjects: [
    'The Hustle Daily: Why everyone is talking about AI', 'Business trends you need to know',
    'Weekend reads: Founders share their secrets', 'The data behind the headlines',
  ]},
  { name: 'Substack Weekly', email: 'digest@substackmail.com', domain: 'substackmail.com', subjects: [
    'Your weekly Substack digest', 'New post from your favorite writer',
    'Trending on Substack this week', 'Recommended reads for you',
  ]},
  { name: 'Product Hunt', email: 'hello@producthunt.com', domain: 'producthunt.com', subjects: [
    'Top products of the day', 'Weekly digest: Most upvoted launches',
    'New launches you might like', 'Product Hunt Daily',
  ]},
  { name: 'Hacker Newsletter', email: 'kale@hackernewsletter.com', domain: 'hackernewsletter.com', subjects: [
    'Hacker Newsletter #621', 'This week on HN: Best stories',
    'Hacker Newsletter #622: AI special', 'Top HN posts you missed',
  ]},
];

const PROMOTION_SENDERS = [
  { name: 'Amazon', email: 'store-news@amazon.com', domain: 'amazon.com', subjects: [
    'Deal of the day: 50% off electronics', 'Your recommendations are here',
    'Lightning deals ending soon!', 'Prime Day is coming — sneak peek inside',
    'New arrivals in your favorite categories', 'Save big on household essentials',
    'Your wishlist items are on sale!', 'Black Friday deals start early',
  ]},
  { name: 'Best Buy', email: 'deals@bestbuy.com', domain: 'bestbuy.com', subjects: [
    'Weekend sale: Up to 40% off laptops', 'New: iPhone 16 available now',
    'Flash sale: TVs starting at $199', 'Member exclusive: Extra 10% off',
  ]},
  { name: 'Nike', email: 'news@nike.com', domain: 'nike.com', subjects: [
    'New drops: Air Max collection', 'Members get 20% off everything',
    'Just in: Spring collection 2025', 'Your exclusive member reward is here',
  ]},
  { name: 'Target', email: 'deals@target.com', domain: 'target.com', subjects: [
    'This week at Target: BOGO free', 'Circle Week savings inside',
    'New arrivals for your home', 'Back to school deals start now',
  ]},
  { name: 'Walmart', email: 'savings@walmart.com', domain: 'walmart.com', subjects: [
    'Rollback prices on thousands of items', 'Grocery savings this week',
    'Free shipping on orders over $35', 'Flash deals: Limited time only',
  ]},
  { name: 'DoorDash', email: 'no-reply@doordash.com', domain: 'doordash.com', subjects: [
    'Free delivery on your next order', '$10 off your next 3 orders',
    'New restaurants near you', 'Your DashPass benefits are waiting',
  ]},
  { name: 'Groupon', email: 'noreply@groupon.com', domain: 'groupon.com', subjects: [
    'Deals near you: Up to 70% off', 'Last chance: These deals expire today',
    'New: Local experiences you\'ll love', 'Flash sale: Extra 20% off',
  ]},
];

const FINANCE_SENDERS = [
  { name: 'Chase', email: 'no-reply@chase.com', domain: 'chase.com', subjects: [
    'Your statement is ready', 'Payment received — thank you',
    'Fraud alert: Unusual activity detected', 'Your credit score update',
    'New: Earn 5% cash back on travel', 'Account summary for December',
  ]},
  { name: 'PayPal', email: 'service@paypal.com', domain: 'paypal.com', subjects: [
    'You sent $45.00 to Amazon', 'Receipt for your payment to Netflix',
    'Your PayPal account summary', 'Money received from John Smith',
    'Important: Verify your identity', 'Your annual tax document is ready',
  ]},
  { name: 'Venmo', email: 'venmo@venmo.com', domain: 'venmo.com', subjects: [
    'Sarah paid you $25.00', 'You paid Mike $15.00 for lunch',
    'Weekly spending summary', 'Your friend joined Venmo!',
  ]},
  { name: 'Robinhood', email: 'notifications@robinhood.com', domain: 'robinhood.com', subjects: [
    'Your portfolio is up 3.2% today', 'Dividend received: $12.45',
    'Market update: S&P hits new high', 'Your monthly statement is ready',
  ]},
  { name: 'Capital One', email: 'alerts@capitalone.com', domain: 'capitalone.com', subjects: [
    'Your balance update', 'Payment due reminder',
    'Your credit score increased!', 'New card benefits available',
  ]},
];

const TRAVEL_SENDERS = [
  { name: 'United Airlines', email: 'united@united.com', domain: 'united.com', subjects: [
    'Flight confirmation: LAX to JFK', 'Check in now for your flight tomorrow',
    'Your boarding pass is ready', 'Flight delay notification: UA 1234',
    'Earn double miles this month', 'Your MileagePlus statement',
  ]},
  { name: 'Airbnb', email: 'automated@airbnb.com', domain: 'airbnb.com', subjects: [
    'Reservation confirmed in Tokyo', 'Your host has a message for you',
    'Explore homes in Paris', 'Your trip is coming up — packing list inside',
  ]},
  { name: 'Booking.com', email: 'noreply@booking.com', domain: 'booking.com', subjects: [
    'Booking confirmation #12345678', 'Deals for your next trip',
    'Last-minute hotel deals near you', 'Your stay in London is confirmed',
  ]},
  { name: 'Uber', email: 'noreply@uber.com', domain: 'uber.com', subjects: [
    'Your trip receipt', 'Rate your driver', 'Your Uber ride summary',
    'Save 20% on your next ride', 'Your monthly Uber summary',
  ]},
];

const TRANSACTIONAL_SENDERS = [
  { name: 'Netflix', email: 'info@account.netflix.com', domain: 'account.netflix.com', subjects: [
    'Your payment was received', 'New sign-in to your account',
    'Your plan has been updated', 'Password reset request',
  ]},
  { name: 'Spotify', email: 'no-reply@spotify.com', domain: 'spotify.com', subjects: [
    'Your receipt from Spotify', 'New login from Chrome on Windows',
    'Your Spotify Wrapped is here', 'Account security alert',
  ]},
  { name: 'Apple', email: 'noreply@apple.com', domain: 'apple.com', subjects: [
    'Your Apple ID was used to sign in', 'Receipt from Apple',
    'Your iCloud storage is almost full', 'Verify your email address',
  ]},
  { name: 'Google', email: 'no-reply@accounts.google.com', domain: 'accounts.google.com', subjects: [
    'Security alert: New sign-in', 'Verify your recovery email',
    'Your Google Account activity', 'Storage space running low',
  ]},
  { name: 'Amazon Orders', email: 'order-update@amazon.com', domain: 'amazon.com', subjects: [
    'Your order has shipped!', 'Delivery arriving tomorrow',
    'Order confirmed #112-3456789', 'Your package was delivered',
    'Return authorized for order #112-3456789', 'Rate your recent purchase',
  ]},
];

const WORK_SENDERS = [
  { name: 'Slack', email: 'feedback@slack.com', domain: 'slack.com', subjects: [
    'You have 8 unread messages', 'New message in #engineering',
    'Reminder: Team standup in 15 minutes', 'Weekly activity digest',
  ]},
  { name: 'GitHub', email: 'notifications@github.com', domain: 'github.com', subjects: [
    'New pull request: Fix authentication bug', 'Issue #234 was closed',
    'Review requested on PR #567', 'CI/CD pipeline failed for main',
    'Dependabot: 3 security updates available', 'New release: v2.1.0',
  ]},
  { name: 'Jira', email: 'jira@atlassian.net', domain: 'atlassian.net', subjects: [
    'PROJ-123 assigned to you', 'Sprint 42 has started',
    'Comment on PROJ-456: "Looks good to me"', 'PROJ-789 moved to Done',
  ]},
  { name: 'Notion', email: 'notify@notion.so', domain: 'notion.so', subjects: [
    'Sarah mentioned you in "Q4 Planning"', 'New comment on your page',
    'Your weekly Notion digest', 'Page updated: Team Roadmap',
  ]},
];

const AUTOMATED_SENDERS = [
  { name: 'Sentry', email: 'noreply@sentry.io', domain: 'sentry.io', subjects: [
    '[Error] TypeError in production: Cannot read property', 'Weekly error report',
    'New issue: Unhandled promise rejection', 'Issue resolved: API timeout',
  ]},
  { name: 'Datadog', email: 'alert@datadog.com', domain: 'datadog.com', subjects: [
    '[Alert] CPU usage > 90% on web-server-01', 'Monitor recovered: API latency',
    'Weekly infrastructure report', '[Warning] Disk usage approaching limit',
  ]},
  { name: 'CircleCI', email: 'builds@circleci.com', domain: 'circleci.com', subjects: [
    'Build succeeded: main branch', 'Build failed: feature/auth-fix',
    'Deploy succeeded to production', 'Build #1234 passed all tests',
  ]},
];

const PERSONAL_SENDERS = [
  { name: 'Mom', email: 'mom1965@yahoo.com', domain: 'yahoo.com', subjects: [
    'Hope you\'re doing well!', 'Thanksgiving plans?',
    'Grandma says hi', 'Photos from the family reunion',
    'Call me when you get a chance', 'Happy Birthday sweetheart!',
  ]},
  { name: 'Dad', email: 'dad_smith@yahoo.com', domain: 'yahoo.com', subjects: [
    'Check out this article', 'How\'s the new job going?',
    'Weekend plans?', 'Car maintenance reminder',
  ]},
  { name: 'Mike Johnson', email: 'mike.j@gmail.com', domain: 'gmail.com', subjects: [
    'Hey, are we still on for Friday?', 'Check out this restaurant',
    'Game tonight?', 'Forwarding that thing we talked about',
  ]},
  { name: 'Sarah Williams', email: 'sarah.w@outlook.com', domain: 'outlook.com', subjects: [
    'Photos from last weekend', 'Book recommendation',
    'Catching up soon?', 'Happy holidays!',
  ]},
  { name: 'College Alumni', email: 'alumni@university.edu', domain: 'university.edu', subjects: [
    'Class of 2015 reunion', 'Alumni newsletter',
    'Homecoming weekend is coming!', 'Donate to your alma mater',
  ]},
];

// All sender groups with their weights (how many emails to generate proportionally)
const SENDER_GROUPS = [
  { senders: SOCIAL_SENDERS, weight: 20 },
  { senders: NEWSLETTER_SENDERS, weight: 25 },
  { senders: PROMOTION_SENDERS, weight: 25 },
  { senders: FINANCE_SENDERS, weight: 8 },
  { senders: TRAVEL_SENDERS, weight: 5 },
  { senders: TRANSACTIONAL_SENDERS, weight: 7 },
  { senders: WORK_SENDERS, weight: 5 },
  { senders: AUTOMATED_SENDERS, weight: 3 },
  { senders: PERSONAL_SENDERS, weight: 2 },
];

// ─── HELPERS ───────────────────────────────────────────────────────

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Generate a random date between `daysAgoMax` and `daysAgoMin` days ago */
function randomDate(daysAgoMin: number = 0, daysAgoMax: number = 2000): Date {
  const daysAgo = randomInt(daysAgoMin, daysAgoMax);
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(randomInt(0, 23), randomInt(0, 59), randomInt(0, 59));
  return d;
}

function formatRfc2822(d: Date): string {
  return d.toUTCString().replace('GMT', '+0000');
}

function generateMessageId(domain: string): string {
  const rand = Math.random().toString(36).substring(2, 18);
  return `<${rand}@${domain}>`;
}

/** Build a raw RFC822 email message */
function buildEmail(opts: {
  from: { name: string; email: string };
  to: string;
  subject: string;
  date: Date;
  hasAttachment: boolean;
  hasUnsubscribe: boolean;
  unsubscribeDomain?: string;
  body?: string;
  xMailer?: string;
}): string {
  const boundary = `----=_Part_${Math.random().toString(36).substring(2, 12)}`;
  const messageId = generateMessageId(opts.from.email.split('@')[1]);

  let headers = [
    `From: "${opts.from.name}" <${opts.from.email}>`,
    `To: ${opts.to}`,
    `Subject: ${opts.subject}`,
    `Date: ${formatRfc2822(opts.date)}`,
    `Message-ID: ${messageId}`,
    `MIME-Version: 1.0`,
  ];

  if (opts.hasUnsubscribe) {
    const domain = opts.unsubscribeDomain || opts.from.email.split('@')[1];
    headers.push(`List-Unsubscribe: <https://${domain}/unsubscribe?id=${Math.random().toString(36).substring(2, 10)}>`);
    headers.push(`List-Unsubscribe-Post: List-Unsubscribe=One-Click`);
  }

  if (opts.xMailer) {
    headers.push(`X-Mailer: ${opts.xMailer}`);
  }

  const bodyText = opts.body || generateBody(opts.from.name, opts.subject);

  if (opts.hasAttachment) {
    headers.push(`Content-Type: multipart/mixed; boundary="${boundary}"`);
    // Generate a fake attachment (small text file to keep size down)
    const attachContent = Buffer.from('This is a test attachment file for the Yahoo Email Cleanup testing tool.\n'.repeat(randomInt(10, 200))).toString('base64');
    const attachName = randomItem(['report.pdf', 'photo.jpg', 'document.docx', 'spreadsheet.xlsx', 'archive.zip', 'presentation.pptx', 'image.png', 'data.csv', 'notes.txt', 'invoice.pdf']);
    const attachType = attachName.endsWith('.pdf') ? 'application/pdf' :
      attachName.endsWith('.jpg') || attachName.endsWith('.png') ? 'image/jpeg' :
      attachName.endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' :
      attachName.endsWith('.xlsx') ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' :
      attachName.endsWith('.zip') ? 'application/zip' :
      attachName.endsWith('.csv') ? 'text/csv' :
      'application/octet-stream';

    return [
      headers.join('\r\n'),
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: 7bit',
      '',
      bodyText,
      '',
      `--${boundary}`,
      `Content-Type: ${attachType}; name="${attachName}"`,
      `Content-Disposition: attachment; filename="${attachName}"`,
      'Content-Transfer-Encoding: base64',
      '',
      attachContent,
      '',
      `--${boundary}--`,
    ].join('\r\n');
  } else {
    headers.push(`Content-Type: text/plain; charset="UTF-8"`);
    headers.push(`Content-Transfer-Encoding: 7bit`);
    return [headers.join('\r\n'), '', bodyText].join('\r\n');
  }
}

function generateBody(senderName: string, subject: string): string {
  const greetings = ['Hi there,', 'Hello,', 'Hey,', 'Dear user,', 'Greetings,', ''];
  const bodies = [
    `This is an email from ${senderName} regarding: ${subject}.\n\nThank you for being a valued customer.`,
    `${subject}\n\nWe wanted to let you know about some exciting updates.\n\nBest regards,\n${senderName}`,
    `Just a quick note about ${subject.toLowerCase()}.\n\nLet us know if you have any questions.\n\nThanks,\n${senderName} Team`,
    `We hope you're having a great day!\n\n${subject}\n\nClick here to learn more.\n\nCheers,\n${senderName}`,
    `Important update regarding your account.\n\n${subject}\n\nIf you didn't request this, please ignore this email.\n\n${senderName} Support`,
  ];
  return `${randomItem(greetings)}\n\n${randomItem(bodies)}\n`;
}

// ─── MAIN ──────────────────────────────────────────────────────────

async function main() {
  const [,, email, appPassword, countStr] = process.argv;

  if (!email || !appPassword) {
    console.error('Usage: npx tsx scripts/flood-test-account.ts <email> <app-password> [count]');
    console.error('');
    console.error('Example:');
    console.error('  npx tsx scripts/flood-test-account.ts test@yahoo.com abcd-efgh-ijkl-mnop 200');
    process.exit(1);
  }

  const count = parseInt(countStr || String(DEFAULT_COUNT), 10);
  console.log(`\n📧 Yahoo Email Cleanup — Test Account Flooder`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`Target:  ${email}`);
  console.log(`Count:   ${count} emails`);
  console.log(`Batches: ${Math.ceil(count / BATCH_SIZE)} x ${BATCH_SIZE}\n`);

  // Connect via IMAP
  console.log('Connecting to imap.mail.yahoo.com:993...');
  const client = new ImapFlow({
    host: 'imap.mail.yahoo.com',
    port: 993,
    secure: true,
    auth: { user: email, pass: appPassword },
    logger: false,
  });

  try {
    await client.connect();
    console.log('Connected!\n');
  } catch (err: any) {
    console.error(`Connection failed: ${err.message}`);
    if (err.message.includes('auth')) {
      console.error('Check your email and App Password. Make sure 2FA is enabled and you\'re using an App Password.');
    }
    process.exit(1);
  }

  // Calculate how many emails per category based on weights
  const totalWeight = SENDER_GROUPS.reduce((s, g) => s + g.weight, 0);
  const plan: { sender: typeof SOCIAL_SENDERS[0]; group: string }[] = [];

  for (const group of SENDER_GROUPS) {
    const groupCount = Math.round((group.weight / totalWeight) * count);
    for (let i = 0; i < groupCount; i++) {
      plan.push({ sender: randomItem(group.senders), group: '' });
    }
  }

  // Shuffle the plan for realistic interleaving
  for (let i = plan.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [plan[i], plan[j]] = [plan[j], plan[i]];
  }

  // Trim or pad to exact count
  while (plan.length > count) plan.pop();
  while (plan.length < count) plan.push({ sender: randomItem(randomItem(SENDER_GROUPS).senders), group: '' });

  // Append emails
  let appended = 0;
  let errors = 0;
  const startTime = Date.now();
  const categoryStats: Record<string, number> = {};
  const mailers = ['Mailchimp', 'SendGrid', 'Amazon SES', 'Postmark', ''];

  for (let batch = 0; batch < plan.length; batch += BATCH_SIZE) {
    const batchItems = plan.slice(batch, batch + BATCH_SIZE);

    for (const item of batchItems) {
      const { sender } = item;
      const subject = randomItem(sender.subjects);
      const date = randomDate(0, 2500); // up to ~7 years ago
      const isRead = Math.random() > 0.35; // 65% read
      const isFlagged = Math.random() > 0.92; // 8% flagged
      const hasAttachment = Math.random() > 0.82; // 18% have attachments
      const isNewsletter = sender.email.includes('newsletter') || sender.email.includes('digest') || sender.email.includes('noreply');
      const hasUnsubscribe = isNewsletter || Math.random() > 0.5; // newsletters always, 50% of others

      const raw = buildEmail({
        from: { name: sender.name, email: sender.email },
        to: email,
        subject,
        date,
        hasAttachment,
        hasUnsubscribe,
        unsubscribeDomain: sender.domain,
        xMailer: Math.random() > 0.6 ? randomItem(mailers) : undefined,
      });

      const flags: string[] = [];
      if (isRead) flags.push('\\Seen');
      if (isFlagged) flags.push('\\Flagged');

      try {
        await client.append('INBOX', raw, flags, date);
        appended++;

        // Track category
        const cat = sender.domain.includes('linkedin') || sender.domain.includes('facebook') || sender.domain.includes('x.com') || sender.domain.includes('instagram') || sender.domain.includes('reddit') || sender.domain.includes('discord') ? 'social' :
          sender.domain.includes('morningbrew') || sender.domain.includes('techcrunch') || sender.domain.includes('substack') || sender.domain.includes('producthunt') || sender.domain.includes('hackernewsletter') || sender.domain.includes('thehustle') ? 'newsletter' :
          sender.domain.includes('amazon') && !sender.email.includes('order') || sender.domain.includes('bestbuy') || sender.domain.includes('nike') || sender.domain.includes('target') || sender.domain.includes('walmart') || sender.domain.includes('doordash') || sender.domain.includes('groupon') ? 'promotion' :
          sender.domain.includes('chase') || sender.domain.includes('paypal') || sender.domain.includes('venmo') || sender.domain.includes('robinhood') || sender.domain.includes('capitalone') ? 'finance' :
          sender.domain.includes('united') || sender.domain.includes('airbnb') || sender.domain.includes('booking') || sender.domain.includes('uber') ? 'travel' :
          sender.domain.includes('slack') || sender.domain.includes('github') || sender.domain.includes('atlassian') || sender.domain.includes('notion') ? 'work' :
          sender.domain.includes('sentry') || sender.domain.includes('datadog') || sender.domain.includes('circleci') ? 'automated' :
          sender.domain.includes('netflix') || sender.domain.includes('spotify') || sender.domain.includes('apple') || sender.domain.includes('google') || sender.email.includes('order') ? 'transactional' :
          'personal';
        categoryStats[cat] = (categoryStats[cat] || 0) + 1;
      } catch (err: any) {
        errors++;
        if (errors <= 3) console.error(`  Error appending: ${err.message}`);
        if (errors === 4) console.error(`  (suppressing further error messages)`);
      }
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    const pct = Math.min(100, Math.round((appended / count) * 100));
    const bar = '█'.repeat(Math.round(pct / 2.5)) + '░'.repeat(40 - Math.round(pct / 2.5));
    process.stdout.write(`\r  ${bar} ${pct}%  ${appended}/${count} emails  (${elapsed}s)`);

    // Rate limit pause
    if (batch + BATCH_SIZE < plan.length) {
      await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
    }
  }

  console.log('\n');

  // Summary
  const totalTime = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`✅ Done! Appended ${appended} emails in ${totalTime}s`);
  if (errors > 0) console.log(`⚠️  ${errors} errors occurred`);
  console.log(`\nCategory breakdown:`);
  Object.entries(categoryStats)
    .sort(([, a], [, b]) => b - a)
    .forEach(([cat, count]) => {
      const bar = '█'.repeat(Math.round((count / appended) * 30));
      console.log(`  ${cat.padEnd(14)} ${bar} ${count} (${Math.round((count / appended) * 100)}%)`);
    });

  console.log(`\nDate range: ~7 years ago to today`);
  console.log(`Read/unread: ~65% / ~35%`);
  console.log(`Flagged: ~8%`);
  console.log(`With attachments: ~18%`);
  console.log(`With List-Unsubscribe: ~70%`);

  await client.logout();
  console.log('\nDisconnected. You can now scan this account with the app! 🚀\n');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
