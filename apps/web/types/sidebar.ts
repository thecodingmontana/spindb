import type { Variants } from "motion/react";
import { IconSettings } from "@repo/ui/svgs/icons/settings";
import { IconAddTeam } from "@repo/ui/svgs/icons/add-team";
import { IconCustomerSupport } from "@repo/ui/svgs/icons/customer-support";
import { IconHome } from "@repo/ui/svgs/icons/home";
import { IconDatabase } from "@repo/ui/svgs/icons/database";
import { IconActivity } from "@repo/ui/svgs/icons/activity";

export interface NavItem {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  label: string;
  path: string;
}

export const navItems: NavItem[] = [
  {
    icon: IconHome,
    label: "Dashboard",
    path: "dashboard",
  },
  { icon: IconDatabase, label: "Databases", path: "products/physical" },
  { icon: IconActivity, label: "Jobs", path: "orders/list" },
  { icon: IconAddTeam, label: "Team", path: "team/users" },
];

export const bottomNavItems: NavItem[] = [
  { icon: IconCustomerSupport, label: "Support", path: "support/request" },
  { icon: IconSettings, label: "Settings", path: "settings/store" },
];

export const sidebarVariants: Variants = {
  open: {
    x: 0,
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 30,
    },
  },
  closed: {
    x: "-100%",
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 30,
    },
  },
};

export const backdropVariants: Variants = {
  open: {
    opacity: 1,
    transition: {
      duration: 0.2,
    },
  },
  closed: {
    opacity: 0,
    transition: {
      duration: 0.2,
      delay: 0.1,
    },
  },
};
