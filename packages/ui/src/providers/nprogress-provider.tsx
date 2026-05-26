/* eslint-disable @typescript-eslint/no-explicit-any */

import { usePathname, useRouter } from "next/navigation";
import NProgress from "nprogress";
import "nprogress/nprogress.css";
import { useEffect, useRef, useState } from "react";

NProgress.configure({
  showSpinner: false,
  speed: 400,
  minimum: 0.3,
  trickleSpeed: 150,
});

export default function NprogressProvider() {
  const pathname = usePathname();
  const router = useRouter();
  const pathnameRef = useRef(pathname);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const timersRef = useRef<{
    safety?: NodeJS.Timeout;
    complete?: NodeJS.Timeout;
    load?: NodeJS.Timeout;
    overlay?: NodeJS.Timeout;
  }>({});

  const clearTimers = () => {
    if (timersRef.current.safety) clearTimeout(timersRef.current.safety);
    if (timersRef.current.complete) clearTimeout(timersRef.current.complete);
    if (timersRef.current.load) clearTimeout(timersRef.current.load);
    if (timersRef.current.overlay) clearTimeout(timersRef.current.overlay);
    timersRef.current = {};
  };

  // Handle initial page load
  useEffect(() => {
    if (isInitialLoad) {
      NProgress.start();

      timersRef.current.load = setTimeout(() => {
        NProgress.done();
        setIsInitialLoad(false);
      }, 800);

      return () => {
        clearTimers();
        NProgress.done();
      };
    }
  }, [isInitialLoad]);

  // Handle route changes
  useEffect(() => {
    if (isInitialLoad) return;

    // Only start progress if the route actually changed
    if (pathnameRef.current !== pathname) {
      clearTimers();
      NProgress.start();

      // Safety timeout for very slow loads
      timersRef.current.safety = setTimeout(() => {
        NProgress.done();
      }, 8000);

      // Complete after navigation
      timersRef.current.complete = setTimeout(() => {
        NProgress.done();
        if (timersRef.current.safety) {
          clearTimeout(timersRef.current.safety);
          timersRef.current.safety = undefined;
        }
      }, 1200);

      // Hide overlay slightly after progress bar
      timersRef.current.overlay = setTimeout(() => {}, 1400);

      pathnameRef.current = pathname;

      return () => {
        clearTimers();
        NProgress.done();
      };
    }
  }, [pathname, isInitialLoad]);

  // Intercept router methods with same-route check
  /* eslint-disable react-hooks/immutability */
  useEffect(() => {
    const originalPush = router.push;
    const originalReplace = router.replace;
    const originalBack = router.back;
    const originalForward = router.forward;

    router.push = (href: any, options?: any) => {
      const targetPath = typeof href === "string" ? href : href?.pathname || "";

      // Only start progress if navigating to a different route
      if (targetPath !== pathname) {
        NProgress.start();
      }
      return originalPush(href, options);
    };

    router.replace = (href: any, options?: any) => {
      const targetPath = typeof href === "string" ? href : href?.pathname || "";

      // Only start progress if navigating to a different route
      if (targetPath !== pathname) {
        NProgress.start();
      }
      return originalReplace(href, options);
    };

    router.back = () => {
      NProgress.start();
      return originalBack.apply(router);
    };

    router.forward = () => {
      NProgress.start();
      return originalForward.apply(router);
    };

    return () => {
      router.push = originalPush;
      router.replace = originalReplace;
      router.back = originalBack;
      router.forward = originalForward;
    };
  }, [router, pathname]);
  /* eslint-enable react-hooks/immutability */

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimers();
      NProgress.done();
    };
  }, []);

  return null;
}
