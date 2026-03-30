import { Request, Response, NextFunction } from 'express';
import { sessionStore } from '../services/sessionStore';

export function sessionAuth(req: Request, res: Response, next: NextFunction) {
  const sessionId = (req.headers['x-session-id'] as string) || (req.query.sessionId as string);

  if (!sessionId) {
    return res.status(401).json({
      success: false,
      error: 'MISSING_SESSION',
      message: 'X-Session-Id header is required. Please connect first.',
    });
  }

  const session = sessionStore.get(sessionId);
  if (!session) {
    return res.status(401).json({
      success: false,
      error: 'SESSION_NOT_FOUND',
      message: 'Session not found or expired. Please reconnect.',
    });
  }

  sessionStore.updateActivity(sessionId);
  (req as any).session = session;
  (req as any).sessionId = sessionId;
  next();
}
