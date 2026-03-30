import { Request, Response, NextFunction } from 'express';

export function requestLogger(req: Request, _res: Response, next: NextFunction) {
  const start = Date.now();
  const sessionId = req.headers['x-session-id'] as string;
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    level: 'info',
    method: req.method,
    path: req.path,
    sessionId: sessionId?.substring(0, 8) + '...',
  }));
  next();
}
