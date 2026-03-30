import dotenv from 'dotenv';
import path from 'path';
// Load .env from monorepo root (parent of server/ workspace)
dotenv.config({ path: path.resolve(process.cwd(), '..', '.env'), override: true });
dotenv.config({ path: path.resolve(process.cwd(), '.env'), override: true });

import { createApp } from './app';

const PORT = parseInt(process.env.PORT || '3001', 10);
const HOST = process.env.HOST || '0.0.0.0';

async function main() {
  const app = createApp();

  app.listen(PORT, HOST, () => {
    console.log(`[server] Email Cleaner 1000 API running at http://${HOST}:${PORT}`);
    console.log(`[server] Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

main().catch((err) => {
  console.error('[server] Failed to start:', err);
  process.exit(1);
});
