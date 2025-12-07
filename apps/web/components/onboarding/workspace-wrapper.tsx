import { motion } from "motion/react";
import { Dispatch, SetStateAction } from "react";
import WorkspaceForm from "./workspace-form";

interface Workspace {
  id: string;
  name: string;
  image_url: string;
  invite_code: string;
  owner_id: string;
  created_at: string;
  updated_at: string | null;
}

interface WorkspaceWrapperProps {
  setStep: Dispatch<SetStateAction<number>>;
  onWorkspaceCreated?: (workspace: Workspace) => void;
}

export default function WorkspaceWrapper({
  setStep,
  onWorkspaceCreated,
}: WorkspaceWrapperProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.4 }}
      className="animate-content flex w-full flex-col items-center justify-center p-8"
    >
      <div className="mx-auto space-y-1 py-4 text-center">
        <h3 className="text-onboarding-text-100 text-3xl font-bold">
          Create your workspace
        </h3>
        <p className="max-w-sm text-balance font-medium text-muted-foreground">
          To start using SpinDB, you need to create or join a workspace.
        </p>
      </div>
      <WorkspaceForm onNext={setStep} onWorkspaceCreated={onWorkspaceCreated} />
    </motion.div>
  );
}
