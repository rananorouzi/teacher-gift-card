import { motion } from "framer-motion";
import type { FormEvent } from "react";
import { useState } from "react";
import { postWallMessage } from "../../lib/messagesApi";
import { MAX_VOICE_BASE64_CHARS } from "../../lib/voiceLimits";
import { VoiceRecorder, type VoiceAttachment } from "./VoiceRecorder";

type MessageFormProps = {
  onPosted: () => void | Promise<void>;
  /** Override for tests. */
  fetchFn?: typeof fetch;
};

export function MessageForm({ onPosted, fetchFn }: MessageFormProps) {
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [voice, setVoice] = useState<VoiceAttachment | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formOk, setFormOk] = useState<string | null>(null);

  const doFetch = fetchFn ?? globalThis.fetch.bind(globalThis);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormOk(null);
    const n = name.trim();
    const m = text.trim();
    const hasText = m.length > 0;
    const hasVoice = Boolean(voice?.base64 && voice.mime);

    if (!n) {
      setFormError("Nimi puuttuu.");
      return;
    }
    if (!hasText && !hasVoice) {
      setFormError("Tarvitaan teksti tai ääniviesti (tai molemmat).");
      return;
    }
    if (voice && voice.base64.length > MAX_VOICE_BASE64_CHARS) {
      setFormError("Äänite on liian iso — nauhoita lyhyempi klippi.");
      return;
    }

    setSubmitting(true);
    try {
      await postWallMessage(
        {
          name: n,
          message: m,
          ...(hasVoice && voice ? { voice_mime: voice.mime, voice_base64: voice.base64 } : {}),
        },
        doFetch,
      );
      setFormOk("Heh, meni seinälle! Kiitos äänestäsi kansanrintamasta.");
      setName("");
      setText("");
      setVoice(null);
      await onPosted();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Jokin meni rikki.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="lg:col-span-2">
      <h2 className="mb-4 font-display text-2xl text-snow sm:text-3xl">Heitä viesti</h2>
      <form
        onSubmit={onSubmit}
        className="glass-panel space-y-4 p-5 sm:p-6"
        aria-label="Uusi viesti"
      >
        <div>
          <label htmlFor="name" className="block font-body text-sm font-medium text-snow/90">
            Nimi (tai lempinimi)
          </label>
          <input
            id="name"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={200}
            autoComplete="nickname"
            className="mt-2 w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 font-body text-snow placeholder:text-snow/40 outline-none ring-gold/40 transition focus:ring-2"
            placeholder="Esim. “Se yks tyyppi takarivistä”"
          />
        </div>
        <div>
          <label htmlFor="message" className="block font-body text-sm font-medium text-snow/90">
            Viesti (valinnainen jos lähetät äänen)
          </label>
          <textarea
            id="message"
            name="message"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            maxLength={4000}
            className="mt-2 w-full resize-y rounded-xl border border-white/20 bg-white/10 px-4 py-3 font-body text-snow placeholder:text-snow/40 outline-none ring-gold/40 transition focus:ring-2"
            placeholder="Kiitos siitä, kun… / Paras biisi tunnilla oli… / Oot legenda, koska…"
          />
        </div>

        <VoiceRecorder value={voice} onChange={setVoice} disabled={submitting} />

        {formError && (
          <p className="rounded-lg border border-red-300/30 bg-red-500/10 px-3 py-2 font-body text-sm text-red-100">
            {formError}
          </p>
        )}
        {formOk && (
          <p className="rounded-lg border border-emerald-300/25 bg-emerald-500/10 px-3 py-2 font-body text-sm text-emerald-100">
            {formOk}
          </p>
        )}

        <motion.button
          type="submit"
          disabled={submitting}
          whileHover={{ scale: submitting ? 1 : 1.02 }}
          whileTap={{ scale: submitting ? 1 : 0.98 }}
          className="w-full rounded-xl bg-gold px-4 py-3 font-body text-sm font-semibold text-suomi shadow-lg transition disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Lähetetään…" : "Julkaise seinälle"}
        </motion.button>
        <p className="font-body text-xs leading-relaxed text-snow/55">
          Pidetään kiva meininki: kehut ja lämmin huumori plussaa. Spämmi jää historiaan.
        </p>
      </form>
    </div>
  );
}
