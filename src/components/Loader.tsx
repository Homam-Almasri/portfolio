import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const LINES = [
  { text: "$ curl -i homam-almasri.github.io/portfolio", cls: "cmd" },
  { text: "*  Resolving host … ok", cls: "dim" },
  { text: "*  TLS handshake · h2 · 12 ms", cls: "dim" },
  { text: "> GET /portfolio HTTP/2", cls: "req" },
  { text: "< HTTP/2 200 OK", cls: "ok" },
];

export default function Loader({ calm, onDone }: { calm: boolean; onDone: () => void }) {
  const [shown, setShown] = useState(0);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const step = calm ? 40 : 90;
    const timers = LINES.map((_, i) => window.setTimeout(() => setShown(i + 1), 60 + i * step));
    const end = window.setTimeout(() => setOpen(false), 60 + LINES.length * step + (calm ? 60 : 160));
    const skip = () => setOpen(false);
    window.addEventListener("keydown", skip, { once: true });
    window.addEventListener("pointerdown", skip, { once: true });
    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(end);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
    };
  }, [calm]);

  // the page moves in while the loader fades, not after it
  useEffect(() => {
    if (!open) onDone();
  }, [open, onDone]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, filter: "blur(8px)" }}
          transition={{ duration: 0.4, ease: [0.7, 0, 0.3, 1] }}
        >
          <div className="loader__term">
            {LINES.slice(0, shown).map((l) => (
              <motion.p
                key={l.text}
                className={`loader__line loader__line--${l.cls}`}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.15 }}
              >
                {l.text}
              </motion.p>
            ))}
            <span className="loader__caret" />
          </div>
          <div className="loader__bar">
            <motion.span
              initial={{ scaleX: 0 }}
              animate={{ scaleX: shown / LINES.length }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
