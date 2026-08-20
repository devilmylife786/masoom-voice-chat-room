/**
 * useAudioRoom — real-time audio streaming via WebSocket.
 *
 * Web:    MediaRecorder captures 200 ms chunks → WS → AudioContext playback.
 * Native: expo-av records 800 ms m4a chunks → base64 → WS → expo-av playback.
 *
 * Both paths relay audio through the /ws/audio endpoint on the API server.
 */

import { useEffect, useRef, useCallback, useState } from "react";
import { Platform } from "react-native";

export type AudioRoomState = "idle" | "connecting" | "live" | "error";

interface Options {
  roomId: string;
  /** null = listener only; number = seat index (speaker) */
  seatId: number | null;
  isMuted: boolean;
}

const WS_BASE =
  Platform.OS === "web"
    ? `wss://${process.env.EXPO_PUBLIC_DOMAIN ?? window.location.host}/ws/audio`
    : `wss://${process.env.EXPO_PUBLIC_DOMAIN ?? "localhost"}/ws/audio`;

// ─── Web helpers ─────────────────────────────────────────────────────────────

async function startWebCapture(
  ws: WebSocket,
  getMuted: () => boolean
): Promise<() => void> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream, {
    mimeType: MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : "audio/webm",
  });

  recorder.ondataavailable = (e) => {
    if (getMuted()) return;
    if (e.data.size > 0 && ws.readyState === WebSocket.OPEN) {
      ws.send(e.data);
    }
  };

  recorder.start(200); // 200 ms chunks

  return () => {
    recorder.stop();
    stream.getTracks().forEach((t) => t.stop());
  };
}

async function playWebChunk(data: Blob, ctx: AudioContext) {
  try {
    const buf = await data.arrayBuffer();
    const decoded = await ctx.decodeAudioData(buf);
    const src = ctx.createBufferSource();
    src.buffer = decoded;
    src.connect(ctx.destination);
    src.start();
  } catch {
    // Malformed chunk — ignore
  }
}

// ─── Native helpers (expo-av) ─────────────────────────────────────────────────

let Audio: any = null;
let FileSystem: any = null;

async function loadNativeModules() {
  if (Audio) return;
  try {
    const av = await import("expo-av");
    Audio = av.Audio;
    const fs = await import("expo-file-system");
    FileSystem = fs;
  } catch {
    // expo-av not available in this build
  }
}

async function startNativeCapture(
  ws: WebSocket,
  getMuted: () => boolean
): Promise<() => void> {
  await loadNativeModules();
  if (!Audio) return () => {};

  await Audio.requestPermissionsAsync();
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
  });

  let recording: any = null;
  let stopped = false;

  async function recordChunk() {
    if (stopped) return;
    recording = new Audio.Recording();
    await recording.prepareToRecordAsync(
      Audio.RecordingOptionsPresets.LOW_QUALITY
    );
    await recording.startAsync();

    await new Promise<void>((res) => setTimeout(res, 800));

    if (stopped) {
      try { await recording.stopAndUnloadAsync(); } catch {}
      return;
    }

    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();

    if (!getMuted() && uri && ws.readyState === WebSocket.OPEN && FileSystem) {
      const b64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      ws.send(JSON.stringify({ type: "audio_chunk", b64, uri }));
    }

    recordChunk(); // recurse
  }

  recordChunk();

  return () => {
    stopped = true;
    try { recording?.stopAndUnloadAsync(); } catch {}
  };
}

async function playNativeChunk(b64: string) {
  await loadNativeModules();
  if (!Audio || !FileSystem) return;
  try {
    const path = `${FileSystem.cacheDirectory}rx_${Date.now()}.m4a`;
    await FileSystem.writeAsStringAsync(path, b64, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const { sound } = await Audio.Sound.createAsync({ uri: path });
    await sound.playAsync();
    sound.setOnPlaybackStatusUpdate((s: any) => {
      if (s.didJustFinish) sound.unloadAsync();
    });
  } catch {}
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAudioRoom({ roomId, seatId, isMuted }: Options) {
  const [audioState, setAudioState] = useState<AudioRoomState>("idle");
  const wsRef = useRef<WebSocket | null>(null);
  const stopCaptureRef = useRef<(() => void) | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const isMutedRef = useRef(isMuted);

  // Keep muted ref in sync so recorder callback always reads latest value
  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const connect = useCallback(async () => {
    if (wsRef.current) return; // already connected

    setAudioState("connecting");

    const url = `${WS_BASE}?roomId=${encodeURIComponent(roomId)}`;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.binaryType = "blob";

    ws.onopen = async () => {
      setAudioState("live");

      // Speaker: start capture
      if (seatId !== null) {
        try {
          if (Platform.OS === "web") {
            if (!audioCtxRef.current) {
              audioCtxRef.current = new AudioContext();
            }
            stopCaptureRef.current = await startWebCapture(
              ws,
              () => isMutedRef.current
            );
          } else {
            stopCaptureRef.current = await startNativeCapture(
              ws,
              () => isMutedRef.current
            );
          }
        } catch {
          // Mic permission denied — remain as listener
        }
      }
    };

    ws.onmessage = async (e) => {
      if (Platform.OS === "web") {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioContext();
        }
        if (e.data instanceof Blob) {
          await playWebChunk(e.data, audioCtxRef.current);
        }
      } else {
        try {
          const msg = JSON.parse(e.data);
          if (msg.type === "audio_chunk") {
            await playNativeChunk(msg.b64);
          }
        } catch {}
      }
    };

    ws.onerror = () => setAudioState("error");
    ws.onclose = () => {
      if (wsRef.current === ws) {
        wsRef.current = null;
        setAudioState("idle");
      }
    };
  }, [roomId, seatId]);

  const disconnect = useCallback(() => {
    stopCaptureRef.current?.();
    stopCaptureRef.current = null;
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    wsRef.current?.close();
    wsRef.current = null;
    setAudioState("idle");
  }, []);

  // Auto-connect when entering a seat, disconnect when leaving
  useEffect(() => {
    if (seatId !== null) {
      connect();
    } else {
      disconnect();
    }
    return () => {
      // On unmount always disconnect
      stopCaptureRef.current?.();
      wsRef.current?.close();
    };
  }, [seatId]);

  // When mute toggles while capturing (web): MediaRecorder already checks
  // isMutedRef, so no recorder restart needed. Native recorder also checks ref.

  return { audioState, connect, disconnect };
}
