"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import { Pause, Play } from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";
import { usePreferences } from "./site-content";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void) {
  const preference = window.matchMedia(reducedMotionQuery);
  preference.addEventListener("change", onChange);
  return () => preference.removeEventListener("change", onChange);
}

function readReducedMotion() {
  return window.matchMedia(reducedMotionQuery).matches;
}

function serverReducedMotion() { return false; }

/** Decorative identity drawing. Its pointer response is disabled for reduced motion. */
export function OrbitMark({ initials = "BK", animate = false }: { initials?: string; animate?: boolean }) {
  const reduceMotion = useSyncExternalStore(subscribeToReducedMotion, readReducedMotion, serverReducedMotion);
  const { locale } = usePreferences();
  const [animation, setAnimation] = useState<"auto" | "playing" | "paused">("auto");
  const playing = animation === "playing" || (animation === "auto" && !reduceMotion);
  const bounds = useRef<DOMRect | null>(null);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, { stiffness: 110, damping: 22 });
  const y = useSpring(pointerY, { stiffness: 110, damping: 22 });

  return <div className={animate ? "orbit-panel" : undefined}>
    <div className="orbit-mark" aria-hidden="true" data-animation={animation}>
      <motion.div
        className="orbit-graphic h-full w-full"
        style={reduceMotion || !playing ? undefined : { x, y }}
        onPointerEnter={(event) => { bounds.current = event.currentTarget.getBoundingClientRect(); }}
        onPointerMove={(event) => {
          if (reduceMotion || !playing || event.pointerType !== "mouse" || !bounds.current) return;
          pointerX.set(((event.clientX - bounds.current.left) / bounds.current.width - 0.5) * 28);
          pointerY.set(((event.clientY - bounds.current.top) / bounds.current.height - 0.5) * 28);
        }}
        onPointerLeave={() => { bounds.current = null; pointerX.set(0); pointerY.set(0); }}
      >
        <svg viewBox="0 0 600 600" fill="none" className={`h-full w-full text-accent${animate ? " orbit-animated" : ""}`}>
          <g stroke="currentColor" strokeWidth="0.8">
            <circle cx="300" cy="300" r="262" strokeDasharray="1 7" opacity="0.65" />
            <circle cx="300" cy="300" r="222" opacity="0.4" className="orbit-ring orbit-ring-outer" />
            <circle cx="300" cy="300" r="194" opacity="0.65" className="orbit-ring orbit-ring-inner" />
            <ellipse cx="300" cy="300" rx="108" ry="194" opacity="0.35" />
            <ellipse cx="300" cy="300" rx="194" ry="65" strokeDasharray="2 5" opacity="0.55" className="orbit-track" />
            <ellipse cx="300" cy="300" rx="194" ry="139" opacity="0.25" />
            <path d="M300 10v182m0 216v182M10 300h182m216 0h182M78 522l444-444" opacity="0.65" />
            <circle cx="300" cy="300" r="93" className="orbit-core" />
            <path d="M260 265h-12v70h12m80-70h12v70h-12" strokeWidth="1.5" />
            <path d="M186 294v12m-6-6h12m222-6v12m-6-6h12M294 186h12m-6-6v12m-6 222h12m-6-6v12" />
          </g>
          <g fill="currentColor">
            <g className="orbit-satellites">
              {animate && <path d="M522 300a222 222 0 0 1-17 85M78 300a222 222 0 0 1 17-85" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".7" />}
              <rect x="451" y="143" width="8" height="8" /><rect x="140" y="448" width="8" height="8" />
            </g>
            <g className="orbit-signals"><circle cx="300" cy="38" r="3" /><circle cx="78" cy="300" r="3" /></g>
          </g>
          <text x="300" y="314" fill="currentColor" textAnchor="middle" className="font-mono" fontSize="38" letterSpacing="-2">{initials}</text>
        </svg>
      </motion.div>
    </div>
    {animate && <button type="button" className="orbit-control btn-ghost"
      onClick={() => {
        pointerX.set(0);
        pointerY.set(0);
        setAnimation(playing ? "paused" : "playing");
      }}>
      {playing ? <Pause aria-hidden="true" className="h-3.5 w-3.5" /> : <Play aria-hidden="true" className="h-3.5 w-3.5" />}
      {locale === "fr" ? (playing ? "Mettre en pause" : "Lancer l’animation") : (playing ? "Pause animation" : "Play animation")}
    </button>}
  </div>;
}
