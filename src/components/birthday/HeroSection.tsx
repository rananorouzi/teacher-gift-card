import { motion } from "framer-motion";

export function HeroSection() {
  return (
    <motion.header
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="text-center"
    >
      <p className="mb-3 font-body text-xs font-semibold uppercase tracking-[0.35em] text-gold/90">
        Oppilailta opettajalle — synttärimuisto 🎂
      </p>
      <h1 className="font-display text-5xl font-semibold leading-[1.5] tracking-tight sm:text-6xl sm:leading-[1.2] md:text-7xl md:leading-[1.15]">
        <span className="bg-gradient-to-r from-snow via-snow to-gold/90 bg-clip-text text-transparent">
          Hyvää syntymäpäivää, Ági!
        </span>{" "}
        <span className="inline-block" aria-hidden>
          🎉
        </span>
      </h1>
      <p className="mx-auto mt-5 max-w-2xl font-body text-lg leading-relaxed text-snow/85 sm:text-xl">
        Sinulle, opettajalle joka ei vain opeta, vaan innostaa, kannustaa ja jättää jäljen.
        Jokainen oppilas tällä seinällä on pieni todiste siitä, kuinka paljon sinä merkitset.
        Toivomme sinulle kaikkein lämpimimmän ja iloisimman syntymäpäivän. olet ansainnut jokaisen
        hymyn, kukat ja huudahdukset tänään. Onnea, Ági! 🎂🌟💛
      </p>
      <motion.div
        className="mx-auto mt-8 h-1 w-24 rounded-full bg-gold/80"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: 0.35, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      />
    </motion.header>
  );
}
