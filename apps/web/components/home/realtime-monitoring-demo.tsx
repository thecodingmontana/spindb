import { useEffect, useState } from "react";
import { motion } from "motion/react";

interface RealtimeMonitoringDemoProps {
  memoryData: number[];
}

export default function RealtimeMonitoringDemo({
  memoryData,
}: RealtimeMonitoringDemoProps) {
  const [metrics, setMetrics] = useState({
    cpu: 45,
    memory: 62,
    connections: 12,
    queries: 234,
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics({
        cpu: Math.random() * 80 + 20,
        memory: Math.random() * 70 + 30,
        connections: Math.floor(Math.random() * 20),
        queries: Math.floor(Math.random() * 300),
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-4">
      <div className="text-xs flex justify-between items-center mb-3">
        <span className="text-white">Real-time Metrics</span>
        <motion.span
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{
            duration: 2,
            repeat: Number.POSITIVE_INFINITY,
          }}
          className="text-white flex items-center gap-1"
        >
          <span className="w-2 h-2 bg-white rounded-full" />
          Live
        </motion.span>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-3">
        {[
          {
            label: "CPU",
            value: metrics.cpu,
            unit: "%",
          },
          {
            label: "Memory",
            value: metrics.memory,
            unit: "%",
          },
          {
            label: "Connections",
            value: metrics.connections,
            unit: "",
          },
          {
            label: "Queries/s",
            value: metrics.queries,
            unit: "",
          },
        ].map((metric, idx) => (
          <motion.div
            key={metric.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="p-3 bg-slate-800/50 rounded-lg border border-white/10 overflow-hidden relative"
          >
            <div className={`absolute inset-0 bg-linear-to-r`} />
            <div className="relative">
              <div className="text-xs text-white mb-1">{metric.label}</div>
              <motion.div
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Number.POSITIVE_INFINITY }}
                className={`text-lg font-bold text-white`}
              >
                {Math.round(metric.value)}
                {metric.unit}
              </motion.div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Memory Usage Chart */}
      <div className="p-3 bg-slate-800/30 rounded-lg border border-white/5">
        <div className="text-xs text-white mb-2">Memory Usage Timeline</div>
        <div className="h-16 flex items-end justify-between gap-1">
          {memoryData.map((height, idx) => (
            <motion.div
              key={idx}
              initial={{ height: 0 }}
              animate={{ height: `${height}%` }}
              transition={{
                duration: 0.5,
                ease: "easeOut",
              }}
              className="flex-1 bg-white rounded-t opacity-80 hover:opacity-100 transition-opacity"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
