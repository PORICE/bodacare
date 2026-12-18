import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import type { RawData } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const WALKIE_RADIUS_KM = 5.0;
const MAX_AUDIO_CHUNK_BYTES = 32768;

interface WalkieClient {
  ws: WebSocket;
  uid: string;
  name: string;
  stage: string;
  lat: number;
  lng: number;
  isSpeaking: boolean;
  lastHeartbeat: number;
}

function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

function isValidCoord(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function sanitizeText(val: unknown, maxLen: number, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed || fallback;
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function encodeAudioFrame(
  meta: { uid: string; name: string; stage: string; distanceKm: number; sr: number },
  pcmBuffer: Buffer
): Buffer {
  const metaBuf = Buffer.from(JSON.stringify(meta), 'utf8');
  const frame = Buffer.allocUnsafe(4 + metaBuf.length + pcmBuffer.length);
  frame.writeUInt32BE(metaBuf.length, 0);
  metaBuf.copy(frame, 4);
  pcmBuffer.copy(frame, 4 + metaBuf.length);
  return frame;
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  const wss = new WebSocketServer({ noServer: true });
  const clients = new Map<WebSocket, WalkieClient>();

  const broadcastPeersAll = () => {
    const activeClients = Array.from(clients.values());
    for (const listener of activeClients) {
      if (listener.ws.readyState !== WebSocket.OPEN) continue;

      const nearbyPeers = activeClients
        .filter((other) => other.ws !== listener.ws && other.uid !== listener.uid)
        .map((other) => ({
          uid: other.uid,
          name: other.name,
          stage: other.stage,
          isSpeaking: other.isSpeaking,
          distanceKm: calculateDistanceKm(
            listener.lat,
            listener.lng,
            other.lat,
            other.lng
          ),
        }))
        .filter((p) => p.distanceKm <= WALKIE_RADIUS_KM)
        .sort((a, b) => a.distanceKm - b.distanceKm);

      sendJson(listener.ws, {
        type: 'peers',
        peers: nearbyPeers,
      });
    }
  };

  const broadcastSpeakerState = (sender: WalkieClient) => {
    for (const listener of clients.values()) {
      if (listener.ws === sender.ws || listener.uid === sender.uid) continue;
      if (listener.ws.readyState !== WebSocket.OPEN) continue;
      const distanceKm = calculateDistanceKm(
        listener.lat,
        listener.lng,
        sender.lat,
        sender.lng
      );
      if (distanceKm <= WALKIE_RADIUS_KM) {
        sendJson(listener.ws, {
          type: 'speaker_state',
          uid: sender.uid,
          name: sender.name,
          stage: sender.stage,
          distanceKm,
          isSpeaking: sender.isSpeaking,
        });
      }
    }
  };

  server.on('upgrade', (req, socket, head) => {
    try {
      const host = req.headers.host || 'localhost';
      const url = new URL(req.url || '/', `http://${host}`);
      if (url.pathname === '/ws/walkie') {
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    ws.on('message', (data: RawData, isBinary: boolean) => {
      const client = clients.get(ws);

      if (isBinary) {
        if (!client || !client.isSpeaking) return;
        const pcmBuf = Buffer.isBuffer(data)
          ? data
          : Array.isArray(data)
          ? Buffer.concat(data)
          : Buffer.from(data);

        if (pcmBuf.length === 0 || pcmBuf.length > MAX_AUDIO_CHUNK_BYTES) {
          return;
        }
        client.lastHeartbeat = Date.now();

        for (const listener of clients.values()) {
          if (listener.ws === ws || listener.uid === client.uid) continue;
          if (listener.ws.readyState !== WebSocket.OPEN) continue;

          const distanceKm = calculateDistanceKm(
            listener.lat,
            listener.lng,
            client.lat,
            client.lng
          );
          if (distanceKm <= WALKIE_RADIUS_KM) {
            const framed = encodeAudioFrame(
              {
                uid: client.uid,
                name: client.name,
                stage: client.stage,
                distanceKm,
                sr: 16000,
              },
              pcmBuf
            );
            listener.ws.send(framed, { binary: true });
          }
        }
        return;
      }

      let msg: Record<string, unknown>;
      try {
        const text = typeof data === 'string' ? data : data.toString('utf8');
        msg = JSON.parse(text) as Record<string, unknown>;
      } catch {
        return;
      }

      if (msg.type === 'join') {
        const uid = sanitizeText(msg.uid, 128, '');
        if (!uid || !isValidCoord(msg.lat, msg.lng)) return;

        // Replace any stale socket with the same uid
        for (const [existingWs, existingClient] of clients.entries()) {
          if (existingClient.uid === uid && existingWs !== ws) {
            clients.delete(existingWs);
            try {
              existingWs.close(1000, 'Replaced by newer session');
            } catch {}
          }
        }

        const joined: WalkieClient = {
          ws,
          uid,
          name: sanitizeText(msg.name, 100, 'Ruiru Rider'),
          stage: sanitizeText(msg.stage, 100, ''),
          lat: msg.lat as number,
          lng: msg.lng as number,
          isSpeaking: false,
          lastHeartbeat: Date.now(),
        };
        clients.set(ws, joined);
        broadcastPeersAll();
        return;
      }

      if (!client) return;
      client.lastHeartbeat = Date.now();

      if (msg.type === 'location') {
        if (isValidCoord(msg.lat, msg.lng)) {
          client.lat = msg.lat as number;
          client.lng = msg.lng as number;
          if (typeof msg.stage === 'string') {
            client.stage = sanitizeText(msg.stage, 100, '');
          }
          if (typeof msg.name === 'string') {
            client.name = sanitizeText(msg.name, 100, client.name);
          }
          broadcastPeersAll();
        }
        return;
      }

      if (msg.type === 'ptt_start') {
        if (!client.isSpeaking) {
          client.isSpeaking = true;
          broadcastSpeakerState(client);
          broadcastPeersAll();
        }
        return;
      }

      if (msg.type === 'ptt_stop') {
        if (client.isSpeaking) {
          client.isSpeaking = false;
          broadcastSpeakerState(client);
          broadcastPeersAll();
        }
        return;
      }

      if (msg.type === 'ping') {
        sendJson(ws, { type: 'pong' });
      }
    });

    ws.on('close', () => {
      const removed = clients.get(ws);
      if (removed) {
        if (removed.isSpeaking) {
          removed.isSpeaking = false;
          broadcastSpeakerState(removed);
        }
        clients.delete(ws);
        broadcastPeersAll();
      }
    });

    ws.on('error', () => {
      const removed = clients.get(ws);
      if (removed) {
        clients.delete(ws);
        broadcastPeersAll();
      }
    });
  });

  // Periodic stale socket cleanup (every 30s, prune clients inactive > 90s)
  setInterval(() => {
    const now = Date.now();
    let changed = false;
    for (const [ws, client] of clients.entries()) {
      if (now - client.lastHeartbeat > 90000 || ws.readyState !== WebSocket.OPEN) {
        clients.delete(ws);
        changed = true;
        try {
          ws.terminate();
        } catch {}
      }
    }
    if (changed) {
      broadcastPeersAll();
    }
  }, 30000);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server },
        ...(hmrDisabled ? { hmr: false } : {}),
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Boda Care server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
