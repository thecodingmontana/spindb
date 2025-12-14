export type ModalType = "createWorkspace";

export interface ModalData {
  workspaceId?: string;
}

export interface ModalStore {
  type: ModalType | null;
  isOpen: boolean;
  data: ModalData | null;
}

export interface SpinDBStore {
  currentRoute: string;
}
