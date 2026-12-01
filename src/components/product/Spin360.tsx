"use client";
import Image from "next/image";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Rotate } from "@/components/Icons";

// 360° viewer. With `frames` (dashboard uploads an ordered turntable) drag steps
// through real frames; without them it falls back to a springy 3D tilt of the still
// so the interaction never looks broken while frames are being produced.
export default function Spin360({
  frames,
  image,
  alt,
  priority,
  sizes = "(min-width: 1024px) 52vw, 100vw",
}: {
  frames?: string[];
  image: string;
  alt: string;
  priority?: boolean;
  sizes?: string;
}) {
  const t = useTranslations("pdp");
  const count = frames?.length ?? 0;
  const hasFrames = count > 2;
  const [frame, setFrame] = useState(0);
  const [hint, setHint] = useState(true);
  const drag = useRef({ x: 0, start: 0, active: false });

  const tilt = useMotionValue(0);
  const smooth = useSpring(tilt, { stiffness: 150, damping: 22 });
  const rotateY = useTransform(smooth, [-1, 1], [-26, 26]);

  useEffect(() => {
    frames?.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
  }, [frames]);

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, start: frame, active: true };
    setHint(false);
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current.active) return;
    const width = e.currentTarget.getBoundingClientRect().width;
    const dx = e.clientX - drag.current.x;
    if (hasFrames) {
      const perFrame = Math.max(8, width / (count * 1.8));
      const step = Math.round(dx / perFrame);
      setFrame((((drag.current.start - step) % count) + count) % count);
    } else {
      tilt.set(Math.max(-1, Math.min(1, dx / (width * 0.45))));
    }
  };

  const end = () => {
    drag.current.active = false;
    if (!hasFrames) tilt.set(0);
  };

  return (
    <div
      role="img"
      aria-label={alt}
      className="relative aspect-[4/5] w-full touch-pan-y select-none overflow-hidden bg-white [perspective:1200px]"
      style={{ cursor: "grab" }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={end}
    >
      {hasFrames ? (
        <Image
          key={frame}
          src={frames![frame]}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          draggable={false}
          className="pointer-events-none select-none object-contain"
        />
      ) : (
        <motion.div style={{ rotateY }} className="absolute inset-0">
          <Image
            src={image}
            alt={alt}
            fill
            sizes={sizes}
            priority={priority}
            draggable={false}
            className="pointer-events-none select-none object-contain"
          />
        </motion.div>
      )}

      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_85%_at_50%_15%,transparent_58%,rgba(18,38,26,0.07))]" />

      {hint && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 bg-ink/85 px-3 py-2 text-[11px] text-sand">
          <Rotate className="size-3.5" />
          {t("spin")}
        </div>
      )}
    </div>
  );
}
