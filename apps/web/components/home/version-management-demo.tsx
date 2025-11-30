"use client";

import { motion } from "motion/react";
import { useState } from "react";

export default function VersionManagementDemo() {
  const [activeVersion, setActiveVersion] = useState(0);

  const versions = [
    { db: "PostgreSQL", versions: ["16.0", "15.3", "14.8"], latest: true },
    { db: "MySQL", versions: ["8.0", "5.7", "5.6"], latest: false },
    { db: "MongoDB", versions: ["7.0", "6.3", "5.0"], latest: true },
    { db: "Redis", versions: ["7.2", "6.2", "5.0"], latest: true },
  ];

  const activeData = versions[activeVersion];

  if (!activeData) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {versions.map((v, idx) => (
          <motion.button
            key={v.db}
            onClick={() => setActiveVersion(idx)}
            animate={{
              scale: idx === activeVersion ? 1 : 0.95,
              opacity: idx === activeVersion ? 1 : 0.6,
            }}
            className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all border-2 ${
              idx === activeVersion
                ? "border-white text-white"
                : "border-white/10 bg-slate-800/50 text-zinc-200 hover:text-white"
            }`}
          >
            {v.db}
          </motion.button>
        ))}
      </div>

      <motion.div
        key={activeVersion}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-2"
      >
        {activeData.versions.map((version, idx) => (
          <motion.div
            key={version}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="flex items-center justify-between p-2 bg-slate-800/50 rounded-lg border border-white/5"
          >
            <div>
              <div className="text-sm font-semibold text-white">
                {activeData.db}
              </div>
              <div className="text-xs text-zinc-200">v{version}</div>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
