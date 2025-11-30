"use client";

import { motion } from "motion/react";
import { useState, useEffect } from "react";

const ports = [
  {
    port: 5432,
    service: "PostgreSQL",
    status: "available",
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    border: "border-blue-500/50",
  },
  {
    port: 3306,
    service: "MySQL",
    status: "in-use",
    color: "text-orange-400",
    bg: "bg-orange-500/10",
    border: "border-orange-500/50",
  },
  {
    port: 27017,
    service: "MongoDB",
    status: "conflict",
    color: "text-red-400",
    bg: "bg-red-500/10",
    border: "border-red-500/50",
  },
  {
    port: 6379,
    service: "Redis",
    status: "available",
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/50",
  },
];

const PORTS_LENGTH = ports.length;

export default function PortManagementDemo() {
  const [activePort, setActivePort] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActivePort((prev) => (prev + 1) % PORTS_LENGTH);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  const activePortData = ports[activePort];
  const hasConflict = activePortData?.status === "conflict";

  if (!activePortData) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {ports.map((p, idx) => {
          const isActive = idx === activePort;
          return (
            <motion.div
              key={p.port}
              animate={{
                scale: isActive ? 1.05 : 0.95,
                opacity: isActive ? 1 : 0.6,
              }}
              className={`p-3 rounded-lg transition-all ${
                isActive
                  ? hasConflict
                    ? "bg-destructive"
                    : "border-white border"
                  : "border-white/10 bg-slate-800/50 border"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-white">{p.port}</div>
                  <div className="text-xs text-zinc-200">{p.service}</div>
                </div>
                <motion.div
                  animate={{
                    scale: isActive ? [1, 1.2, 1] : 1,
                  }}
                  transition={{
                    duration: 2,
                    repeat: isActive ? Number.POSITIVE_INFINITY : 0,
                  }}
                >
                  {hasConflict && isActive ? (
                    <svg
                      className="w-4 h-4 text-red-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 9v2m0 4v2m0 4v2M8.228 5.228a3 3 0 10-4.242 4.242M19.772 19.772a3 3 0 11-4.242 4.242M8.228 18.772a3 3 0 10-4.242-4.242M19.772 4.228a3 3 0 11-4.242-4.242"
                      />
                    </svg>
                  ) : p.status === "in-use" ? (
                    <svg
                      className="w-4 h-4 text-blue-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 12h14M12 5l7 7-7 7"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-4 h-4 text-emerald-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  )}
                </motion.div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <motion.div
        key={activePort}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-lg p-4 ${
          hasConflict ? "bg-rose-800" : "border-white border"
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold text-white">
            Port: {activePortData.port}
          </span>
          <motion.span
            animate={{
              scale: [1, 1.1, 1],
            }}
            transition={{
              duration: 1.5,
              repeat: Number.POSITIVE_INFINITY,
            }}
            className={`px-2 py-1 rounded text-xs font-semibold ${
              hasConflict
                ? "bg-destructive text-white"
                : "bg-emerald-500 text-white"
            }`}
          >
            {hasConflict ? "⚠️ Conflict" : "✓ Available"}
          </motion.span>
        </div>

        {hasConflict && (
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-xs text-white flex items-center gap-2"
          >
            Auto-reassigning to port 27018...
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
