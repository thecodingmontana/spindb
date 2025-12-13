"use client";

import { useEffect, useState } from "react";
// import { User } from "@repo/shared/types/index";
import MainSidebar from "./navigations/main-sidebar";
// import MainHeader from "./navigations/main-header";

interface Props {
  children: React.ReactNode;
  // user: User;
}

export default function ConsoleLayoutWrapper({ children }: Props) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkIsMobile();
    window.addEventListener("resize", checkIsMobile);

    return () => window.removeEventListener("resize", checkIsMobile);
  }, []);

  // const toggleSidebar = () => {
  //   setIsSidebarOpen(!isSidebarOpen);
  // };

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  return (
    <main className="flex h-screen overflow-hidden">
      <MainSidebar
        isOpen={isMobile ? isSidebarOpen : true}
        onClose={closeSidebar}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        {/*<MainHeader onToggleSidebar={toggleSidebar} user={user} />*/}
        <div className="flex-1 overflow-hidden">{children}</div>
      </div>
    </main>
  );
}
