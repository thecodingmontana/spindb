import { Store } from "@tanstack/react-store";
import type { SpinDBStore } from "@/types/workspace";

export const spindbStore = new Store<SpinDBStore>({
  currentRoute: "Dashboard",
});
