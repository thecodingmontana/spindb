import { useSyncExternalStore } from "react";

const MOBILE_BREAKPOINT = 768;

function getMobileMediaQuery() {
  return window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
}

function getIsMobile() {
  return window.innerWidth < MOBILE_BREAKPOINT;
}

function subscribeToMobileChange(callback: () => void) {
  const mql = getMobileMediaQuery();
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

export function useIsMobile() {
  const isMobile = useSyncExternalStore(
    subscribeToMobileChange,
    getIsMobile,
    () => false,
  );
  return isMobile;
}
