import { motion } from "framer-motion";
import { staggerContainerVariants } from "../../lib/motionVariants";
import type { WallMessage } from "../../types/message";
import { MessageListItem } from "./MessageListItem";

type MessageWallProps = {
  messages: WallMessage[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void | Promise<void>;
};

export function MessageWall({ messages, loading, error, onRefresh }: MessageWallProps) {
  return (
    <div className="flex h-full min-h-0 flex-col lg:col-span-3">
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 className="font-display text-2xl text-snow sm:text-3xl">Viestiseinä</h2>
        <button
          type="button"
          onClick={() => void onRefresh()}
          className="rounded-full border border-white/25 bg-white/5 px-4 py-2 font-body text-sm text-snow/90 backdrop-blur transition hover:border-gold/50 hover:text-snow"
        >
          Päivitä
        </button>
      </div>

      {error && (
        <p
          className="mb-4 rounded-xl border border-red-300/30 bg-red-500/10 px-4 py-3 font-body text-sm text-red-100"
          role="status"
        >
          {error}
        </p>
      )}

      <div className="custom-scrollbar glass-panel min-h-[320px] overflow-y-auto p-4 sm:p-5 lg:h-full lg:min-h-0 lg:max-h-none">
        {loading ? (
          <p className="font-body text-snow/70">Ladataan viestejä…</p>
        ) : messages.length === 0 ? (
          <p className="font-body text-snow/75">
            Ei vielä yhtään viestiä — oot ensimmäinen, jos uskallat. Ei painetta. (Vähän painetta.)
          </p>
        ) : (
          <motion.ul
            className="space-y-4"
            variants={staggerContainerVariants}
            initial="hidden"
            animate="show"
          >
            {messages.map((msg) => (
              <MessageListItem key={msg.id} message={msg} />
            ))}
          </motion.ul>
        )}
      </div>
    </div>
  );
}
