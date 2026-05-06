import { motion } from "framer-motion";
import type { BirthdayStat } from "../../lib/birthdayStats";
import { staggerContainerVariants } from "../../lib/motionVariants";
import { StatCard } from "./StatCard";

type StatsSectionProps = {
  stats: BirthdayStat[];
};

export function StatsSection({ stats }: StatsSectionProps) {
  return (
    <motion.section
      variants={staggerContainerVariants}
      initial="hidden"
      animate="show"
      className="grid gap-4 sm:grid-cols-3"
      aria-label="Tilastot"
    >
      {stats.map((stat) => (
        <StatCard key={stat.label} stat={stat} />
      ))}
    </motion.section>
  );
}
