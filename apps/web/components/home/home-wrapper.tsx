"use client";

import { useEffect, useRef, useState } from "react";
import ProgressBar from "./progress-bar";
import Hero from "./hero";
import FeaturesGrid from "./features-grid";
import LiveInstanceCard from "./live-instance-card";
import CTA from "./cta";

export default function HomeWrapper() {
  const ref = useRef(null);
  const [memoryData, setMemoryData] = useState([20, 25, 30, 28, 35, 40, 38]);

  useEffect(() => {
    const interval = setInterval(() => {
      setMemoryData((prev = []) => {
        const lastValue =
          (prev && prev.length > 0 ? prev[prev.length - 1] : 30) ?? 30;
        const newVal = lastValue + (Math.random() - 0.5) * 10;
        return [...prev.slice(1), Math.max(15, Math.min(50, newVal))];
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div ref={ref} className="min-h-screen overflow-x-hidden">
      <ProgressBar ref={ref} />
      <Hero />
      <FeaturesGrid memoryData={memoryData} />
      <LiveInstanceCard memoryData={memoryData} />
      <CTA />
    </div>
  );
}
