import { User } from "@repo/shared/types/index";
import { SpinDBLogo } from "@repo/ui/svgs/spindb-logo";
import { motion } from "motion/react";
import OnboardingUser from "./onboarding-user";

interface OnboardingProgressProps {
  progressWidth: number;
  currentStep: number;
  user: User;
}

export default function OnboardingProgress({
  progressWidth,
  currentStep,
  user,
}: OnboardingProgressProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between"
    >
      <div className="flex w-full items-center justify-between font-semibold">
        <div className="flex items-center gap-x-2">
          <SpinDBLogo className="mr-3 size-10" />
          <div className="flex flex-col justify-center">
            <div className="text-sm font-medium">{currentStep} of 2 steps</div>
            <div className="mx-1 my-0.5 flex w-40 items-center justify-center lg:w-52">
              <div className="relative h-1.5 w-full rounded-full bg-purple-100">
                <div
                  className="absolute left-0 h-1.5 rounded-full bg-brand"
                  style={{ width: `${progressWidth}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="shrink-0">
        <OnboardingUser user={user} />
      </div>
    </motion.div>
  );
}
