"use client";

import { motion } from "motion/react";
import { useState, useEffect } from "react";
import { AnimatePresence } from "motion/react";

export default function EasyInstallationDemo() {
  const [step, setStep] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);

  const steps = [
    { title: "Initialize", command: "spin init" },
    { title: "Configure", command: "spin config" },
    { title: "Deploy", command: "spin deploy" },
    { title: "Running", command: "Ready!" },
  ];

  useEffect(() => {
    const stepInterval = setInterval(() => {
      setStep((prev) => (prev + 1) % steps.length);
      if (step === steps.length - 1) {
        setCompleted([]);
      }
    }, 3500);

    return () => clearInterval(stepInterval);
  }, [step, steps.length]);

  useEffect(() => {
    if (step > 0 && !completed.includes(step - 1)) {
      setCompleted((prev) => [...prev, step - 1]);
    }
  }, [step, completed]);

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <AnimatePresence>
          {steps.map((s, idx) => {
            const isActive = idx === step;
            const isCompleted = completed.includes(idx);

            return (
              <motion.div
                key={idx}
                animate={{
                  opacity: isActive || isCompleted ? 1 : 0.4,
                  x: isActive ? 5 : 0,
                }}
                className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                  isActive
                    ? "border-white"
                    : isCompleted
                      ? "border-white/10 bg-slate-800/50"
                      : "border-white/10 bg-slate-800/30"
                }`}
              >
                <motion.div
                  animate={{
                    scale: isActive ? 1.2 : 1,
                    rotate: isCompleted ? 360 : 0,
                  }}
                  transition={{
                    duration: isActive ? 0.6 : 0.3,
                    repeat: isActive ? Number.POSITIVE_INFINITY : 0,
                  }}
                  className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                    isCompleted
                      ? "bg-emerald-500 text-white"
                      : isActive
                        ? "bg-violet-500 text-white"
                        : "bg-slate-600 text-white"
                  }`}
                >
                  {isCompleted ? "✓" : isActive ? "⚡" : idx + 1}
                </motion.div>

                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-white">
                    {s.title}
                  </div>
                  <code className="text-xs text-zinc-200 font-mono truncate">
                    {s.command}
                  </code>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex items-center justify-between text-xs text-zinc-200 px-3 py-2 border-t border-white/5"
      >
        <span>Estimated time:</span>
        <motion.span
          animate={{
            color:
              step === steps.length - 1
                ? ["#10b981", "#f59e0b", "#10b981"]
                : "#64748b",
          }}
          transition={{
            duration: 1.5,
            repeat: step === steps.length - 1 ? Number.POSITIVE_INFINITY : 0,
          }}
          className="font-semibold"
        >
          {step === steps.length - 1 ? "Done! 🎉" : "~2 min"}
        </motion.span>
      </motion.div>

      <div className="grid grid-cols-3 gap-2">
        <div className="p-2 bg-slate-800/50 rounded-lg text-center border border-white/5">
          <div className="text-lg font-bold text-white">
            {completed.length + (step > 0 ? 1 : 0)}
          </div>
          <div className="text-xs text-zinc-200">Done</div>
        </div>
        <div className="p-2 bg-slate-800/50 rounded-lg text-center border border-white/5">
          <div className="text-lg font-bold text-white">{steps.length}</div>
          <div className="text-xs text-zinc-200">Total</div>
        </div>
        <div className="p-2 bg-slate-800/50 rounded-lg text-center border border-white/5">
          <div className="text-lg font-bold text-white">
            {Math.round(
              ((completed.length + (step > 0 ? 1 : 0)) / steps.length) * 100,
            )}
            %
          </div>
          <div className="text-xs text-zinc-200">Progress</div>
        </div>
      </div>
    </div>
  );
}
