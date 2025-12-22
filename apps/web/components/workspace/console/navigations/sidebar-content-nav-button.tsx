import { cn } from "@repo/ui/lib/utils";
import { motion, useAnimation } from "motion/react";
import type { NavItem } from "@/types/sidebar";
import { TooltipWrapper } from "./tooltip-wrapper";

export default function NavButton({
  item,
  pathname,
  sidebarCollapsed,
  onNavigateToRoute,
  closeSidebar,
  workspaceId,
}: {
  item: NavItem;
  pathname: string;
  sidebarCollapsed: boolean;
  onNavigateToRoute: (path: string) => void;
  closeSidebar: () => void;
  workspaceId: string;
}) {
  const controls = useAnimation();
  const IconComponent = item.icon;

  const handleHoverStart = async () => {
    await controls.start({
      rotate: [0, -10, 10, -10, 10, 0],
      transition: { duration: 0.4, ease: "easeInOut" },
    });
  };

  const itemPath = `/workspaces/${workspaceId}/console/${item.label.toLowerCase()}`;
  const isActive = pathname.startsWith(itemPath);

  return (
    <TooltipWrapper content={item.label} disabled={!sidebarCollapsed}>
      <motion.button
        className={cn(
          "text-muted-foreground flex w-full cursor-pointer items-center gap-x-2 rounded-md p-2 transition-colors duration-500 ease-in-out",
          isActive
            ? "bg-background text-primary dark:bg-[#313131]"
            : "hover:bg-background hover:text-primary dark:hover:bg-[#313131]",
          sidebarCollapsed && "justify-center",
        )}
        onClick={closeSidebar}
        onClickCapture={() => onNavigateToRoute(item.path)}
        type="button"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onHoverStart={handleHoverStart}
      >
        <motion.div animate={controls}>
          <IconComponent className="size-6 shrink-0" />
        </motion.div>
        {!sidebarCollapsed && (
          <motion.p
            animate={{ opacity: 1 }}
            initial={{ opacity: 0 }}
            transition={{ delay: 0.3 }}
          >
            {item.label}
          </motion.p>
        )}
      </motion.button>
    </TooltipWrapper>
  );
}
