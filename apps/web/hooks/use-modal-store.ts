import { Store } from "@tanstack/react-store";
import type { ModalStore } from "@/types/workspace";

export const modalStore = new Store<ModalStore>({
  isOpen: false,
  type: null,
  data: null,
});
