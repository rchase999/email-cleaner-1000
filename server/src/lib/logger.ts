type LogLevel = 'error' | 'warn' | 'info' | 'debug';

export function log(level: LogLevel, service: string, action: string, data?: Record<string, any>) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service,
    action,
    ...data,
  };
  if (level === 'error') console.error(JSON.stringify(entry));
  else if (level === 'warn') console.warn(JSON.stringify(entry));
  else if (level === 'debug' && process.env.NODE_ENV !== 'production') console.debug(JSON.stringify(entry));
  else console.log(JSON.stringify(entry));
}
