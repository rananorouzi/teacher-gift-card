import { motion } from "framer-motion";
import type { BirthdayStat } from "../../lib/birthdayStats";
import { fadeUpItemVariants } from "../../lib/motionVariants";

type StatCardProps = {
  stat: BirthdayStat;
};

export function StatCard({ stat }: StatCardProps) {
  return (
    <motion.article variants={fadeUpItemVariants} className="glass-panel gold-glow px-5 py-6">
      <p className="font-body text-xs font-semibold uppercase tracking-widest text-gold/85">
        {stat.label}
      </p>
      <p className="mt-2 font-display text-3xl text-snow">{stat.value}</p>
      <p className="mt-2 font-body text-sm leading-relaxed text-snow/70">{stat.hint}</p>
    </motion.article>
  );
}
