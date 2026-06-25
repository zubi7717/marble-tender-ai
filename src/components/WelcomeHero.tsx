import { motion } from "framer-motion";
import { VeinMark } from "./VeinMark";
import { UploadZone } from "./UploadZone";
import { useApp } from "../hooks/AppContext";
import { t } from "../i18n/translations";

export function WelcomeHero() {
  const { lang } = useApp();
  return (
    <div className="h-full overflow-y-auto stone-grain">
      <div className="max-w-2xl mx-auto px-6 py-12 sm:py-16 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="text-vein-gold mb-6"
        >
          <VeinMark className="w-16 h-16" animated />
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15, ease: "easeOut" }}
          className="font-display text-3xl sm:text-4xl text-ink-high text-balance leading-tight"
        >
          {t(lang, "welcomeTitle")}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.28, ease: "easeOut" }}
          className="text-ink-mid mt-4 max-w-lg leading-relaxed"
        >
          {t(lang, "welcomeBody")}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4, ease: "easeOut" }}
          className="w-full max-w-md mt-9"
        >
          <UploadZone />
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.55 }}
          className="text-xs text-ink-low mt-5"
        >
          {t(lang, "poweredOffline")}
        </motion.p>
      </div>
    </div>
  );
}
