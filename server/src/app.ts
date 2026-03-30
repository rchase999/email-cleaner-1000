import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { connectionRouter } from './routes/connection';
import { oauthRouter } from './routes/oauth';
import { foldersRouter } from './routes/folders';
import { scanRouter } from './routes/scan';
import { searchRouter } from './routes/search';
import { actionsRouter } from './routes/actions';
import { subscriptionsRouter } from './routes/subscriptions';
import { exportRouter } from './routes/export';
import { previewRouter } from './routes/preview';
import { errorHandler } from './middleware/errorHandler';
import { sessionAuth } from './middleware/sessionAuth';
import path from 'path';

export function createApp() {
  const app = express();

  // Security
  app.use(helmet({
    contentSecurityPolicy: false, // We handle CSP manually for the SPA
  }));

  // CORS
  app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
    exposedHeaders: ['X-Session-Id'],
  }));

  // Logging
  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  // Rate limiting
  app.use('/api/', rateLimit({
    windowMs: 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
  }));

  // Body parsing
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    const mem = process.memoryUsage();
    res.json({
      status: 'healthy',
      uptime: process.uptime(),
      version: '1.0.0',
      memoryUsage: {
        heapUsed: mem.heapUsed,
        heapTotal: mem.heapTotal,
        rss: mem.rss,
      },
    });
  });

  // Public routes (no auth required)
  app.use('/api', connectionRouter);
  app.use('/api', oauthRouter);

  // Protected routes (session auth required)
  app.use('/api', sessionAuth, foldersRouter);
  app.use('/api', sessionAuth, scanRouter);
  app.use('/api', sessionAuth, searchRouter);
  app.use('/api', sessionAuth, actionsRouter);
  app.use('/api', sessionAuth, subscriptionsRouter);
  app.use('/api', sessionAuth, exportRouter);
  app.use('/api', sessionAuth, previewRouter);

  // Serve frontend in production
  if (process.env.NODE_ENV === 'production') {
    const clientPath = path.join(__dirname, '../../client/dist');
    app.use(express.static(clientPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(clientPath, 'index.html'));
    });
  }

  // Error handler
  app.use(errorHandler);

  return app;
}
