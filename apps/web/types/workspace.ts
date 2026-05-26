export type ModalType = "createWorkspace" | "createDatabase";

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
