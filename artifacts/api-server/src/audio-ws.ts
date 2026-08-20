import { WebSocketServer, WebSocket } from "ws";
import type { Server } from "node:http";
import type { IncomingMessage } from "node:http";

// roomId → set of connected sockets
const rooms = new Map<string, Set<WebSocket>>();

export function setupAudioWS(server: Server) {
  const wss = new WebSocketServer({ server, path: "/ws/audio" });

  wss.on("connection", (ws: WebSocket, req: IncomingMessage) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const roomId = url.searchParams.get("roomId") ?? "";

    if (!roomId) {
      ws.close(1008, "roomId required");
      return;
    }

    if (!rooms.has(roomId)) rooms.set(roomId, new Set());
    rooms.get(roomId)!.add(ws);

    ws.on("message", (data, isBinary) => {
      // Relay raw audio bytes to every other peer in the same room
      const peers = rooms.get(roomId);
      if (!peers) return;
      peers.forEach((peer) => {
        if (peer !== ws && peer.readyState === WebSocket.OPEN) {
          peer.send(data, { binary: isBinary });
        }
      });
    });

    ws.on("close", () => {
      const set = rooms.get(roomId);
      if (set) {
        set.delete(ws);
        if (set.size === 0) rooms.delete(roomId);
      }
    });

    ws.on("error", () => ws.terminate());
  });
}
