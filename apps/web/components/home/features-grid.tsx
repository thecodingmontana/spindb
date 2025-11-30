"use client";

import { motion } from "motion/react";
import { useState, useEffect } from "react";
import { AnimatePresence } from "motion/react";
import PortManagementDemo from "./port-management-demo";
import VersionManagementDemo from "./version-management-demo";
import EasyInstallationDemo from "./easy-installation-demo";

interface FeaturesCardProps {
  memoryData: number[];
}

const DatabaseCycleDemo = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  const databases = [
    {
      id: "postgresql",
      name: "PostgreSQL",
      color: "text-blue-400",
      bg: "bg-blue-500/10",
      border: "border-blue-500/50",
      connectionString:
        "postgresql://admin:wks892@postgres.spindb.app:5432/main",
    },
    {
      id: "mysql",
      name: "MySQL",
      color: "text-orange-400",
      bg: "bg-orange-500/10",
      border: "border-orange-500/50",
      connectionString: "mysql://admin:wks892@mysql.spindb.app:3306/main",
    },
    {
      id: "mongodb",
      name: "MongoDB",
      color: "text-green-400",
      bg: "bg-green-500/10",
      border: "border-green-500/50",
      connectionString: "mongodb+srv://admin:wks892@mongodb.spindb.app/main",
    },
    {
      id: "redis",
      name: "Redis",
      color: "text-red-400",
      bg: "bg-red-500/10",
      border: "border-red-500/50",
      connectionString: "redis://admin:wks892@redis.spindb.app:6379",
    },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % databases.length);
    }, 2000);
    return () => clearInterval(interval);
  }, [databases.length]);

  const activeDb = databases[activeIndex];

  const copyToClipboard = () => {
    if (!activeDb) return;
    navigator.clipboard.writeText(activeDb.connectionString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!activeDb) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-3">
        <AnimatePresence>
          {databases.map((db, index) => {
            const isActive = index === activeIndex;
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
                    <svg
                      className="w-5 h-5 mb-1"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7m0 0c0 2.21-3.582 4-8 4s-8-1.79-8-4m0 0C4 4.79 7.582 3 12 3s8 1.79 8 4m-8 10c-4.418 0-8-1.79-8-4"
                      />
                    </svg>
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
              className={`w-1.5 h-1.5 rounded-full`}
            />
            <span className="text-white text-xs font-semibold">Active</span>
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
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={copyToClipboard}
            className="p-1 hover:bg-white/10 rounded text-slate-500 hover:text-white ml-2 shrink-0 transition-colors"
          >
            {copied ? (
              <svg
                className="w-3 h-3 text-emerald-500"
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
            ) : (
              <svg
                className="w-3 h-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            )}
          </motion.button>
        </motion.div>
      </motion.div>
    </div>
  );
};

const RealtimeMonitoringDemo = ({ memoryData }: { memoryData: number[] }) => {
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
};

const MaximumControlDemo = () => {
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
};

export default function FeaturesGrid({ memoryData }: FeaturesCardProps) {
  const features = [
    {
      title: "Multi-database support",
      desc: "Manage PostgreSQL, MySQL, MongoDB, and Redis in one place. Switch between different database types seamlessly with automatic configuration and connection management. Each database runs independently with its own isolated environment.",
      type: "databases",
    },
    {
      title: "Real-time monitoring",
      desc: "Monitor database status, metrics, and resource usage live. Track CPU usage, memory consumption, active connections, and query performance in real-time. Get instant insights into your database health with visual charts and alerts.",
      type: "monitoring",
    },
    {
      title: "Maximum Control",
      desc: "Full control over database configuration, ports, and lifecycle management. Start, stop, and restart databases with a single click. Configure memory limits, connection pools, and performance settings through an intuitive interface.",
      type: "control",
    },
    {
      title: "Port management",
      desc: "Automatic port conflict detection and resolution. SpinDB intelligently assigns available ports to your databases and prevents conflicts. Easily customize port assignments or let the system handle it automatically.",
      type: "ports",
    },
    {
      title: "Version management",
      desc: "Install and manage multiple versions of each database type. Run PostgreSQL 14 and 15 side by side, or test your app against different MySQL versions. Switch between versions instantly without data migration.",
      type: "versions",
    },
    {
      title: "Easy installation",
      desc: "Straightforward installation process with minimal or advanced configuration. Get started in seconds with smart defaults, or customize every aspect of your database setup. No complex setup scripts or dependency management required.",
      type: "installation",
    },
  ];

  return (
    <section className="py-20 px-6 bg-linear-to-b from-emerald-950 to-emerald-950 relative overflow-hidden">
      <div className="max-w-7xl mx-auto space-y-24 relative z-10">
        {features.map((feature, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{
              duration: 0.8,
              delay: i * 0.1,
              ease: [0.16, 1, 0.3, 1],
            }}
            className={`grid lg:grid-cols-2 gap-12 items-center ${
              i % 2 === 1 ? "lg:flex-row-reverse" : ""
            }`}
          >
            {/* Demo Section */}
            <motion.div
              initial={{
                opacity: 0,
                scale: 0.9,
                rotateY: i % 2 === 1 ? -15 : 15,
              }}
              whileInView={{ opacity: 1, scale: 1, rotateY: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{
                duration: 0.8,
                delay: 0.2,
                ease: [0.16, 1, 0.3, 1],
              }}
              className={`order-2 ${i % 2 === 1 ? "lg:order-1" : "lg:order-2"}`}
              style={{ perspective: "1000px" }}
            >
              <motion.div
                whileHover={{
                  scale: 1.05,
                  rotateY: i % 2 === 1 ? -5 : 5,
                  rotateX: -2,
                }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="relative"
              >
                <motion.div
                  className="relative bg-linear-to-br from-emerald-400 to-emerald-600 rounded-2xl p-8"
                  whileHover={{
                    borderColor: "rgba(16, 185, 129, 0.5)",
                    boxShadow: "0 0 40px rgba(16, 185, 129, 0.3)",
                  }}
                >
                  {feature.type === "databases" && <DatabaseCycleDemo />}
                  {feature.type === "monitoring" && (
                    <RealtimeMonitoringDemo memoryData={memoryData} />
                  )}
                  {feature.type === "control" && <MaximumControlDemo />}
                  {feature.type === "ports" && <PortManagementDemo />}
                  {feature.type === "versions" && <VersionManagementDemo />}
                  {feature.type === "installation" && <EasyInstallationDemo />}
                </motion.div>
              </motion.div>
            </motion.div>

            {/* Content Section */}
            <motion.div
              initial={{ opacity: 0, x: i % 2 === 1 ? 60 : -60 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{
                duration: 0.8,
                delay: 0.3,
                ease: [0.16, 1, 0.3, 1],
              }}
              className={`order-1 ${i % 2 === 1 ? "lg:order-2" : "lg:order-1"}`}
            >
              <div className="space-y-6">
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: 0.4 }}
                  className="flex items-center gap-4"
                >
                  <motion.span
                    className="text-6xl font-bold bg-linear-to-br from-emerald-400 to-emerald-600 bg-clip-text text-transparent"
                    whileHover={{ scale: 1.1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 10 }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </motion.span>
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: "100%" }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, delay: 0.5 }}
                    className="h-px flex-1 bg-linear-to-r from-emerald-500/50 to-transparent"
                  />
                </motion.div>

                <motion.h3
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: 0.5 }}
                  className="text-4xl lg:text-5xl font-bold text-white"
                >
                  {feature.title}
                </motion.h3>

                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: 0.6 }}
                  className="text-lg text-zinc-400 leading-relaxed"
                >
                  {feature.desc}
                </motion.p>
              </div>
            </motion.div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
