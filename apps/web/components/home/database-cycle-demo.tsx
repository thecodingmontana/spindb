import { databases } from "@/types/home";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

export default function DatabaseCycleDemo() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % databases.length);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const activeDb = databases[activeIndex];

  if (!activeDb) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-3">
        <AnimatePresence>
          {databases.map((db, index) => {
            const isActive = index === activeIndex;
            const IconComponent = db.Icon;
            return (
              <motion.div
                key={db.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="relative"
              >
                <motion.div
                  animate={{
                    scale: isActive ? 1.1 : 0.9,
                    opacity: isActive ? 1 : 0.5,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 300,
                    damping: 30,
                  }}
                  className={`flex flex-col items-center justify-center p-3 rounded-lg transition-all ${
                    isActive
                      ? `bg-white`
                      : "bg-slate-800/50 border-white/5 text-white"
                  }`}
                >
                  <motion.div
                    animate={{
                      y: isActive ? -3 : 0,
                    }}
                    transition={{
                      type: "spring",
                      stiffness: 300,
                      damping: 30,
                    }}
                  >
                    <IconComponent className="w-7 h-auto" />
                  </motion.div>
                  <span className="text-xs font-bold text-center">
                    {db.name}
                  </span>

                  {isActive && (
                    <motion.div
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{
                        duration: 1.5,
                        repeat: Number.POSITIVE_INFINITY,
                      }}
                      className="absolute top-1 right-1 w-1.5 h-1.5 bg-emerald-500 rounded-full"
                    />
                  )}
                </motion.div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-emerald-400 rounded-lg border border-white/10 p-3"
      >
        <div className="flex justify-between items-center mb-2">
          <div className="flex items-center gap-2">
            <motion.div
              animate={{ scale: [1, 1.3, 1] }}
              transition={{
                duration: 0.8,
                repeat: Number.POSITIVE_INFINITY,
              }}
              className={`w-1.5 h-1.5 rounded-full bg-white`}
            />
            <div className="text-white text-xs font-semibold">Active</div>
          </div>
          <span className="text-white text-xs">256MB / 1GB</span>
        </div>

        <motion.div
          key={activeDb.id}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20 }}
          transition={{ duration: 0.4 }}
          className={`p-2 rounded flex justify-between items-center group`}
        >
          <code className={`text-xs font-mono text-white truncate`}>
            {activeDb.connectionString}
          </code>
        </motion.div>
      </motion.div>
    </div>
  );
}
