import type { ReactNode } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@repo/ui/components/ui/tooltip";

interface TooltipWrapperProps {
  children: ReactNode;
  content: string;
  disabled?: boolean;
}

export const TooltipWrapper = ({
  children,
  content,
  disabled = false,
}: TooltipWrapperProps) => {
  if (disabled) {
    return <>{children}</>;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild className="border-0 outline-0">
        {children}
      </TooltipTrigger>
      <TooltipContent
        className="text-primary ml-2 bg-[#f3f4f8] dark:bg-[#171717]"
        side="right"
      >
        <p>{content}</p>
      </TooltipContent>
    </Tooltip>
  );
};
