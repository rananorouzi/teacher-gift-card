import { motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { blobToBase64 } from "../../lib/blobToBase64";
import { MAX_RECORDING_MS, MAX_VOICE_BASE64_CHARS } from "../../lib/voiceLimits";

export type VoiceAttachment = {
  mime: string;
  base64: string;
};

type VoiceRecorderProps = {
  value: VoiceAttachment | null;
  onChange: (next: VoiceAttachment | null) => void;
  disabled?: boolean;
};

function pickMimeType(): string {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/ogg"];
  for (const c of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(c)) return c;
  }
  return "audio/webm";
}

export function VoiceRecorder({ value, onChange, disabled }: VoiceRecorderProps) {
  const [phase, setPhase] = useState<"idle" | "recording" | "processing">("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const chunksRef = useRef<Blob[]>([]);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const tickRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);
  const cancelStopRef = useRef(false);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const clearTick = useCallback(() => {
    if (tickRef.current != null) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
  }, []);

  const finalize = useCallback(
    async (blob: Blob, mime: string) => {
      setPhase("processing");
      setError(null);
      try {
        const base64 = await blobToBase64(blob);
        if (base64.length > MAX_VOICE_BASE64_CHARS) {
          throw new Error("Äänite on liian pitkä tai iso — yritä lyhyempää klippiä.");
        }
        onChange({ mime, base64 });
        setPhase("idle");
        setElapsedMs(0);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Äänen käsittely epäonnistui.");
        onChange(null);
        setPhase("idle");
        setElapsedMs(0);
      }
    },
    [onChange],
  );

  const stopRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (!rec || rec.state === "inactive") return;
    try {
      rec.stop();
    } catch {
      /* noop */
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTick();
      stopRecording();
      stopStream();
    };
  }, [clearTick, stopRecording, stopStream]);

  const startRecording = useCallback(async () => {
    if (disabled) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Selaimes ei tue mikrofonin käyttöä tässä tilassa.");
      return;
    }
    cancelStopRef.current = false;
    setError(null);
    onChange(null);
    chunksRef.current = [];
    const mime = pickMimeType();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;
      const rec = new MediaRecorder(stream, { mimeType: mime });
      recorderRef.current = rec;
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onerror = () => {
        setError("Nauhoitusvirhe.");
        clearTick();
        stopStream();
        setPhase("idle");
      };
      rec.onstop = () => {
        clearTick();
        stopStream();
        recorderRef.current = null;
        if (cancelStopRef.current) {
          cancelStopRef.current = false;
          chunksRef.current = [];
          setPhase("idle");
          setElapsedMs(0);
          return;
        }
        const usedMime = rec.mimeType || mime;
        const blob = new Blob(chunksRef.current, { type: usedMime });
        chunksRef.current = [];
        if (blob.size < 256) {
          setError("Äänite jäi liian lyhyeksi.");
          setPhase("idle");
          setElapsedMs(0);
          return;
        }
        void finalize(blob, usedMime);
      };
      startedAtRef.current = Date.now();
      setElapsedMs(0);
      setPhase("recording");
      rec.start(200);
      tickRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startedAtRef.current;
        setElapsedMs(elapsed);
        if (elapsed >= MAX_RECORDING_MS) {
          stopRecording();
        }
      }, 200);
    } catch {
      setError("Mikkiä ei saatu käyttöön — tarkista lupa selaimessa.");
      stopStream();
      setPhase("idle");
    }
  }, [clearTick, disabled, finalize, onChange, stopRecording, stopStream]);

  const discard = useCallback(() => {
    if (phase === "recording") {
      cancelStopRef.current = true;
      stopRecording();
    }
    onChange(null);
    setError(null);
    setElapsedMs(0);
    setPhase("idle");
  }, [onChange, phase, stopRecording]);

  const busy = disabled || phase === "processing";
  const recording = phase === "recording";

  const fmt = (ms: number) => {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r.toString().padStart(2, "0")}`;
  };

  return (
    <div className="rounded-xl border border-white/15 bg-white/5 p-4">
      <p className="font-body text-sm font-medium text-snow/90">Ääniviesti (valinnainen)</p>
      <p className="mt-1 font-body text-xs text-snow/55">
        Max ~{Math.round(MAX_RECORDING_MS / 1000)} s. Voit lähettää vain äänen, vain tekstin, tai
        molemmat.
      </p>

      {error && (
        <p className="mt-2 rounded-lg border border-red-300/30 bg-red-500/10 px-3 py-2 font-body text-xs text-red-100">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!recording && (
          <motion.button
            type="button"
            disabled={busy}
            whileTap={{ scale: busy ? 1 : 0.98 }}
            onClick={() => void startRecording()}
            className="rounded-full bg-gold px-4 py-2 font-body text-xs font-semibold text-suomi shadow disabled:opacity-50"
          >
            {phase === "processing" ? "Käsitellään…" : value ? "Korvaa ääni" : "Nauhoita"}
          </motion.button>
        )}
        {recording && (
          <>
            <span className="font-mono text-sm text-gold" aria-live="polite">
              ● {fmt(elapsedMs)}
            </span>
            <motion.button
              type="button"
              onClick={stopRecording}
              className="rounded-full border border-white/30 bg-white/10 px-4 py-2 font-body text-xs text-snow"
            >
              Lopeta
            </motion.button>
          </>
        )}
        {(value || recording) && (
          <button
            type="button"
            disabled={busy && !recording}
            onClick={discard}
            className="rounded-full border border-white/20 px-3 py-2 font-body text-xs text-snow/80 hover:text-snow disabled:opacity-40"
          >
            Tyhjennä ääni
          </button>
        )}
      </div>

      {value && !recording && (
        <p className="mt-2 font-body text-xs text-emerald-200/90">Ääni valmiina lähetettäväksi.</p>
      )}
    </div>
  );
}
