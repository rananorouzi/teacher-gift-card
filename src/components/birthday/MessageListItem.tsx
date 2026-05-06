import { motion, AnimatePresence } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatFiDateTime } from "../../lib/formatFi";
import { fadeUpItemVariants } from "../../lib/motionVariants";
import type { WallMessage } from "../../types/message";

type MessageListItemProps = {
  message: WallMessage;
};

const BAR_COUNT = 28;
const BAR_HEIGHTS = Array.from(
  { length: BAR_COUNT },
  (_, i) => 0.2 + 0.8 * Math.abs(Math.sin(i * 0.72 + 1.3)),
);

function formatDuration(s: number): string {
  if (!isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function VoicePlayer({ src }: { src: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0–1
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);

  const toggle = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
    } else {
      void a.play();
    }
  }, [playing]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnded = () => { setPlaying(false); setProgress(0); setCurrent(0); };
    const onMeta = () => setDuration(a.duration);
    const onTime = () => {
      setCurrent(a.currentTime);
      setProgress(a.duration > 0 ? a.currentTime / a.duration : 0);
    };
    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onPause);
    a.addEventListener("ended", onEnded);
    a.addEventListener("loadedmetadata", onMeta);
    a.addEventListener("timeupdate", onTime);
    return () => {
      a.removeEventListener("play", onPlay);
      a.removeEventListener("pause", onPause);
      a.removeEventListener("ended", onEnded);
      a.removeEventListener("loadedmetadata", onMeta);
      a.removeEventListener("timeupdate", onTime);
    };
  }, []);

  const seek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const a = audioRef.current;
    if (!a || !a.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    a.currentTime = ratio * a.duration;
  }, []);

  return (
    <div className="mt-3 flex items-center gap-3 rounded-2xl border border-gold/20 bg-white/5 px-3 py-3 backdrop-blur-sm">
      <audio ref={audioRef} src={src} preload="metadata" />

      {/* Play / Pause button */}
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause" : "Play"}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold/90 text-[#003580] shadow-md transition hover:bg-gold active:scale-95"
      >
        {playing ? (
          /* pause icon */
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
            <rect x="2" y="1" width="4" height="12" rx="1.5"/>
            <rect x="8" y="1" width="4" height="12" rx="1.5"/>
          </svg>
        ) : (
          /* play icon */
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
            <path d="M3 1.5l9 5.5-9 5.5V1.5z"/>
          </svg>
        )}
      </button>

      {/* Waveform bars + seek track */}
      <div className="flex flex-1 flex-col gap-1.5">
        {/* Bars */}
        <div
          className="flex cursor-pointer items-end gap-[2px]"
          style={{ height: 32 }}
          onClick={seek}
          role="slider"
          aria-valuenow={Math.round(progress * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          tabIndex={0}
          onKeyDown={(e) => {
            const a = audioRef.current;
            if (!a) return;
            if (e.key === "ArrowRight") a.currentTime = Math.min(a.duration, a.currentTime + 2);
            if (e.key === "ArrowLeft") a.currentTime = Math.max(0, a.currentTime - 2);
          }}
        >
          {BAR_HEIGHTS.map((h, i) => {
            const barPos = i / BAR_COUNT;
            const filled = barPos < progress;
            const isActive = playing && filled;
            return (
              <motion.div
                key={i}
                className="flex-1 rounded-full"
                style={{
                  height: `${Math.round(h * 100)}%`,
                  backgroundColor: filled ? "rgba(212,175,55,0.9)" : "rgba(248,250,252,0.2)",
                }}
                animate={isActive ? { scaleY: [1, 1.25, 0.85, 1.1, 1], opacity: [0.9, 1, 0.85, 1, 0.9] } : {}}
                transition={{ duration: 0.7, repeat: Infinity, delay: (i % 7) * 0.08 }}
              />
            );
          })}
        </div>

        {/* Time */}
        <div className="flex justify-between font-body text-[10px] text-snow/50 tabular-nums">
          <span>{formatDuration(current)}</span>
          <span>{formatDuration(duration)}</span>
        </div>
      </div>
    </div>
  );
}

export function MessageListItem({ message }: MessageListItemProps) {
  const hasVoice = Boolean(message.voice_mime && message.voice_base64);
  const audioSrc =
    message.voice_mime && message.voice_base64
      ? `data:${message.voice_mime};base64,${message.voice_base64}`
      : undefined;
  const hasText = Boolean(message.content?.trim());

  return (
    <motion.li
      layout
      variants={fadeUpItemVariants}
      className="rounded-xl border border-white/15 bg-white/5 p-4 shadow-inner"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <p className="font-display text-lg text-gold">{message.name}</p>
          {hasVoice && (
            <span className="rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 font-body text-[10px] font-semibold uppercase tracking-wider text-gold/80">
              🎙 voice
            </span>
          )}
        </div>
        <time className="font-body text-xs text-snow/55" dateTime={message.created_at}>
          {formatFiDateTime(message.created_at)}
        </time>
      </div>

      {hasText && (
        <p className="mt-2 whitespace-pre-wrap font-body text-sm leading-relaxed text-snow/90">
          {message.content}
        </p>
      )}

      <AnimatePresence>
        {hasVoice && audioSrc && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <VoicePlayer src={audioSrc} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
