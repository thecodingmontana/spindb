import { Copy, Cpu } from "lucide-react";
import { motion } from "motion/react";

interface LiveInstanceCardProps {
  memoryData: number[];
}

export default function LiveInstanceCard({
  memoryData,
}: LiveInstanceCardProps) {
  const currentMemory = memoryData[memoryData.length - 1] ?? 0;
  const cpuValue = 12.5;
  const connectionCount = 3;

  return (
    <section className="py-24 px-6">
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-linear-to-b from-emerald-950 to-emerald-950 rounded-3xl overflow-hidden backdrop-blur-sm"
        >
          <div className="p-8 border-b border-white/5">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-4">
                <motion.div
                  transition={{
                    duration: 8,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                >
                  <Cpu className="w-10 h-10 text-zinc-200" />
                </motion.div>
                <div>
                  <h3 className="text-2xl font-bold text-white">
                    Your Database Is Ready
                  </h3>
                  <p className="text-muted-foreground">
                    Spin up in seconds. Full control instantly.
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-white">Connection String</div>
                <div className="font-mono text-sm text-zinc-300 mt-1 flex items-center gap-2">
                  postgres://admin:...@pg-mhsa8uwg.spindb.io:5432
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>
            </div>
          </div>
          <div className="p-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div>
              <div className="text-sm text-zinc-200">Status</div>
              <motion.div
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="text-2xl font-bold mt-1 text-green-400 flex items-center justify-center gap-2"
              >
                <motion.span
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="w-2 h-2 bg-green-400 rounded-full"
                />
                Running
              </motion.div>
            </div>
            <div>
              <div className="text-sm text-zinc-200">Memory</div>
              <motion.div
                key={currentMemory}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-2xl font-bold mt-1 text-white"
              >
                {currentMemory.toFixed(1)} MB
              </motion.div>
            </div>
            <div>
              <div className="text-sm text-zinc-200">CPU</div>
              <motion.div
                key={cpuValue.toFixed(1)}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-2xl font-bold mt-1 text-white"
              >
                {cpuValue.toFixed(1)}%
              </motion.div>
            </div>
            <div>
              <div className="text-sm text-zinc-200">Connections</div>
              <motion.div
                key={connectionCount}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-2xl font-bold mt-1 text-white"
              >
                {connectionCount}
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
