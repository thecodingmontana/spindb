import { motion } from "motion/react";
import WorkspaceMembersForm from "./workspace-members";

interface Workspace {
  id: string;
  name: string;
  image_url: string;
  invite_code: string;
  owner_id: string;
  created_at: string;
  updated_at: string | null;
}

interface WorkspaceMembersWrapperProps {
  workspace: Workspace;
  onComplete?: () => void;
  onSkip?: () => void;
}

export default function WorkspaceMembersWrapper({
  workspace,
  onComplete,
  onSkip,
}: WorkspaceMembersWrapperProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.4 }}
      className="animate-content flex w-full flex-col items-center justify-center p-8"
    >
      <div className="mx-auto space-y-1 py-4 text-center">
        <h3 className="text-onboarding-text-100 text-3xl font-bold">
          Invite members to {workspace.name}
        </h3>
        <p className="mx-auto max-w-sm text-balance font-medium text-muted-foreground">
          Add team members to collaborate on databases, queries, and projects
          together.
        </p>
      </div>
      <WorkspaceMembersForm
        workspaceId={workspace.id}
        onComplete={onComplete}
        onSkip={onSkip}
      />
    </motion.div>
  );
}
