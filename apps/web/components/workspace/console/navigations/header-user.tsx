import type { User as UserType } from "@repo/shared/types/index";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@repo/ui/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/components/ui/dropdown-menu";
import { Loader2, LogOut, Monitor, Moon, Sun, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useState } from "react";
import { toast } from "sonner";
import api from "@/lib/api";

interface Props {
  user: UserType;
}

export default function HeaderUser({ user }: Props) {
  const [isSignout, setIsSignout] = useState(false);
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  const onSignout = () => {
    toast.promise(
      (async () => {
        setIsSignout(true);
        await api.post("/auth/signout");
      })(),
      {
        loading: "Signing out...",
        success: "You've successfully signed out!",
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        error: (error: any) => {
          const errorMessage = error.response
            ? error.response.data.error
            : error.message;
          return errorMessage;
        },
        finally() {
          setIsSignout(false);
          router.push("/auth/signin");
        },
        position: "top-center",
      },
    );
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild className="cursor-pointer">
        <Avatar className="h-8 w-8 rounded-lg">
          <AvatarImage alt={user.username} src={user.avatar} />
          <AvatarFallback className="rounded-lg">
            {user.username.charAt(0).toUpperCase() || "CN"}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-64 rounded-lg p-2 dark:bg-[#1d1d1d]"
        sideOffset={8}
      >
        <DropdownMenuLabel className="p-0 font-normal">
          <div className="flex items-center gap-3 px-2 py-2.5">
            <Avatar className="h-10 w-10 rounded-lg">
              <AvatarImage alt={user.username} src={user.avatar} />
              <AvatarFallback className="rounded-lg">
                {user.username.charAt(0).toUpperCase() || "CN"}
              </AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-semibold">
                {user.username}
              </span>
              <span className="text-muted-foreground truncate text-xs">
                {user.email}
              </span>
            </div>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator className="my-2" />

        <DropdownMenuItem className="cursor-pointer rounded-md px-2 py-2">
          <User className="mr-2 h-4 w-4" />
          <span className="text-sm">Account settings</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator className="my-2" />

        <div className="flex items-center justify-between px-2">
          <div className="flex items-center justify-between">
            <span className="text-sm">Theme</span>
          </div>
          <div className="bg-muted/50 flex items-center gap-1 rounded-lg p-1">
            <button
              onClick={() => setTheme("system")}
              className={`flex flex-1 items-center justify-center rounded-md p-2 transition-all ${
                theme === "system"
                  ? "bg-background shadow-sm"
                  : "hover:bg-background/50"
              }`}
              title="System"
              type="button"
            >
              <Monitor className="h-4 w-4" />
            </button>
            <button
              onClick={() => setTheme("light")}
              className={`flex flex-1 items-center justify-center rounded-md p-2 transition-all ${
                theme === "light"
                  ? "bg-background shadow-sm"
                  : "hover:bg-background/50"
              }`}
              title="Light"
              type="button"
            >
              <Sun className="h-4 w-4" />
            </button>
            <button
              onClick={() => setTheme("dark")}
              className={`flex flex-1 items-center justify-center rounded-md p-2 transition-all ${
                theme === "dark"
                  ? "bg-background shadow-sm"
                  : "hover:bg-background/50"
              }`}
              title="Dark"
              type="button"
            >
              <Moon className="h-4 w-4" />
            </button>
          </div>
        </div>

        <DropdownMenuSeparator className="my-2" />

        <DropdownMenuItem
          className="text-destructive focus:text-destructive dark:bg-destructive/50 cursor-pointer rounded-md px-2 py-2 focus:bg-red-50 dark:text-white"
          onClick={() => onSignout()}
          disabled={isSignout}
        >
          {isSignout ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <LogOut className="mr-2 h-4 w-4 dark:text-white" />
          )}
          <span className="text-sm font-medium">Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
