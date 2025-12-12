"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import OnboardingProgress from "./onboarding-progress";
import { User } from "@repo/shared/types/index";
import WorkspaceWrapper from "./workspace-wrapper";
import WorkspaceMembersWrapper from "./workspace-members-wrapper";

interface Workspace {
  id: string;
  name: string;
  image_url: string;
  invite_code: string;
  owner_id: string;
  created_at: string;
  updated_at: string | null;
}

interface OnboardingWrapperProps {
  user: User;
}

export default function OnboardingWrapper({ user }: OnboardingWrapperProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);

  const progressWidth = useMemo(() => (step / 2) * 100, [step]);

  const handleWorkspaceCreated = useCallback((createdWorkspace: Workspace) => {
    setWorkspace(createdWorkspace);
  }, []);

  const handleComplete = useCallback(() => {
    if (workspace) {
      router.push(`/workspaces/${workspace.id}/getting-started`);
    }
  }, [router, workspace]);

  const handleSkip = useCallback(() => {
    if (workspace) {
      router.push(`/workspaces/${workspace.id}/getting-started`);
    }
  }, [router, workspace]);

  return (
    <div className="relative size-full overflow-hidden">
      <div className="flex size-full flex-col">
        <div className="flex size-full">
          <div className="size-full overflow-auto px-6 py-8 sm:px-7 md:px-14">
            <OnboardingProgress
              progressWidth={progressWidth}
              currentStep={step}
              user={user}
            />
            {step === 1 && (
              <WorkspaceWrapper
                setStep={setStep}
                onWorkspaceCreated={handleWorkspaceCreated}
              />
            )}
            {step === 2 && workspace && (
              <WorkspaceMembersWrapper
                workspace={workspace}
                onComplete={handleComplete}
                onSkip={handleSkip}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
