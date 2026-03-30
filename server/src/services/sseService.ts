import { Response } from 'express';

class SSEManager {
  private clients: Map<string, Response[]> = new Map();

  addClient(sessionId: string, res: Response): void {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    res.write(`event: connected\ndata: ${JSON.stringify({ sessionId, timestamp: Date.now() })}\n\n`);

    if (!this.clients.has(sessionId)) {
      this.clients.set(sessionId, []);
    }
    this.clients.get(sessionId)!.push(res);

    const keepAlive = setInterval(() => {
      try { res.write(': keepalive\n\n'); } catch { clearInterval(keepAlive); }
    }, 30000);

    res.on('close', () => {
      clearInterval(keepAlive);
      const clients = this.clients.get(sessionId);
      if (clients) {
        const idx = clients.indexOf(res);
        if (idx !== -1) clients.splice(idx, 1);
        if (clients.length === 0) this.clients.delete(sessionId);
      }
    });
  }

  sendEvent(sessionId: string, eventType: string, data: any): void {
    const clients = this.clients.get(sessionId);
    if (!clients) return;
    const message = `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of clients) {
      try { client.write(message); } catch {}
    }
  }

  removeClient(sessionId: string): void {
    const clients = this.clients.get(sessionId);
    if (clients) {
      for (const client of clients) {
        try { client.end(); } catch {}
      }
      this.clients.delete(sessionId);
    }
  }
}

export const sseManager = new SSEManager();
