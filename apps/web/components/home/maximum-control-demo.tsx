import { useState } from "react";
import { motion } from "motion/react";

export default function MaximumControlDemo() {
  const [activeConfig, setActiveConfig] = useState(0);
  const [isRunning, setIsRunning] = useState(true);

  const configs = [
    {
      name: "pg-mhsa8uwg",
      type: "PostgreSQL",
      port: 5432,
      memory: "512MB",
      status: "running",
    },
    {
      name: "mysql-prod-02",
      type: "MySQL",
      port: 3306,
      memory: "256MB",
      status: "idle",
    },
    {
      name: "mongo-cluster",
      type: "MongoDB",
      port: 27017,
      memory: "1GB",
      status: "running",
    },
  ];

  const active = configs[activeConfig];

  if (!active) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Config Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {configs.map((config, idx) => (
          <motion.button
            key={config.name}
            onClick={() => setActiveConfig(idx)}
            animate={{
              scale: idx === activeConfig ? 1 : 0.95,
              opacity: idx === activeConfig ? 1 : 0.6,
            }}
            className={`px-3 py-2 rounded-lg text-xs whitespace-nowrap border-2 font-semibold transition-all ${
              idx === activeConfig
                ? "text-white"
                : "bg-slate-800/50 text-slate-400 hover:text-white"
            }`}
          >
            {config.name}
          </motion.button>
        ))}
      </div>

      {/* Config Details */}
      <motion.div
        key={activeConfig}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-4 bg-slate-800/50 rounded-lg border border-white/10 space-y-3"
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="text-sm font-bold text-white">{active.name}</div>
            <div className="text-xs text-zinc-200">{active.type}</div>
          </div>
          <motion.div
            animate={{
              scale: isRunning ? [1, 1.1, 1] : 1,
            }}
            transition={{
              duration: 1.5,
              repeat: isRunning ? Number.POSITIVE_INFINITY : 0,
            }}
            className={`px-2 py-1 rounded text-xs font-semibold flex items-center gap-1 ${
              active.status === "running"
                ? "bg-emerald-500/20 text-emerald-400"
                : "bg-slate-500/20 text-zinc-200"
            }`}
          >
            <motion.span
              animate={{
                opacity: active.status === "running" ? [0.5, 1, 0.5] : 1,
              }}
              transition={{
                duration: 1.5,
                repeat:
                  active.status === "running" ? Number.POSITIVE_INFINITY : 0,
              }}
              className="w-1.5 h-1.5 bg-current rounded-full"
            />
            {active.status}
          </motion.div>
        </div>

        {/* Config Grid */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/5">
          {[
            { label: "Port", value: active.port },
            { label: "Memory", value: active.memory },
            { label: "Uptime", value: "24.5h" },
          ].map((item, idx) => (
            <div key={item.label} className="text-center">
              <div className="text-xs text-zinc-200 mb-1">{item.label}</div>
              <motion.div
                animate={{ y: [0, -2, 0] }}
                transition={{
                  duration: 3,
                  repeat: Number.POSITIVE_INFINITY,
                  delay: idx * 0.3,
                }}
                className="text-sm font-bold text-white"
              >
                {item.value}
              </motion.div>
            </div>
          ))}
        </div>

        {/* Control Buttons */}
        <div className="flex gap-2 pt-2 border-t border-white/5">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsRunning(!isRunning)}
            className="flex-1 px-3 py-2 bg-destructive rounded text-xs font-semibold text-white transition-colors"
          >
            {isRunning ? "Stop" : "Start"}
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex-1 px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded text-xs font-semibold text-slate-300 hover:bg-slate-700 transition-colors"
          >
            Settings
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
