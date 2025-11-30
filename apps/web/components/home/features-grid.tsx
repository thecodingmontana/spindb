"use client";

import { motion } from "motion/react";
import PortManagementDemo from "./port-management-demo";
import VersionManagementDemo from "./version-management-demo";
import EasyInstallationDemo from "./easy-installation-demo";
import DatabaseCycleDemo from "./database-cycle-demo";
import RealtimeMonitoringDemo from "./realtime-monitoring-demo";
import MaximumControlDemo from "./maximum-control-demo";
import { features } from "@/types/home";

interface FeaturesCardProps {
  memoryData: number[];
}

export default function FeaturesGrid({ memoryData }: FeaturesCardProps) {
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
