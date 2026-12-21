"use client";
import { MotionConfig } from "motion/react";
import { useEffect } from "react";
import Lenis from "lenis";
import { BagProvider } from "@/lib/bag";

export default function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.1, allowNestedScroll: true });
    return () => lenis.destroy();
  }, []);
  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 260, damping: 30 }}>
      <BagProvider>{children}</BagProvider>
    </MotionConfig>
  );
}
