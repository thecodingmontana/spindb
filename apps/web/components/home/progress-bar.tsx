import { useScroll, motion, useSpring } from "motion/react";
import * as React from "react";

interface ProgressBarProps {
  ref: React.RefObject<null>;
}

export default function ProgressBar({ ref }: ProgressBarProps) {
  const { scrollYProgress } = useScroll({ target: ref });
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });

  return (
    <motion.div
      className="fixed top-0 left-0 right-0 h-0.5 bg-emerald-500 z-50 origin-left"
      style={{ scaleX }}
    />
  );
}
