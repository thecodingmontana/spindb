import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { cn } from "@repo/ui/lib/utils";
import { IconGoogle } from "@repo/ui/svgs/icons/google";
import { env } from "@/env";

type AuthProvider = "google";

interface OauthButtonProps {
  isAuthenticating: boolean;
}

interface OauthButton {
  provider: AuthProvider;
  text: string;
  icon: React.ReactNode;
}

export default function OauthProviders({ isAuthenticating }: OauthButtonProps) {
  const authProviders = useMemo<OauthButton[]>(
    () => [
      {
        provider: "google",
        text: "Continue with Google",
        icon: <IconGoogle />,
      },
    ],
    [],
  );

  const [isOauthAuthentication, setIsOauthAuthentication] = useState(false);

  const handleOauthLogin = useCallback(
    (provider: AuthProvider) => {
      if (isAuthenticating || isOauthAuthentication) return;

      setIsOauthAuthentication(true);

      if (provider === "google") {
        window.location.assign(`${env.NEXT_PUBLIC_API_URL}/auth/oauth/google`);
      }
    },
    [isAuthenticating, isOauthAuthentication],
  );

  useEffect(() => {
    const handleOauthResponse = (event: MessageEvent) => {
      if (event.data === "oauth-success") {
        setIsOauthAuthentication(false);
      } else if (event.data === "oauth-failure") {
        setIsOauthAuthentication(false);
      }
    };

    window.addEventListener("message", handleOauthResponse);

    return () => {
      window.removeEventListener("message", handleOauthResponse);
    };
  });

  return (
    <div className="grid gap-2 overflow-hidden">
      <div className="flex h-[42px] items-center overflow-hidden!">
        {authProviders.map((auth) => {
          const isButtonDisabled = isAuthenticating || isOauthAuthentication;

          return (
            <button
              aria-label={`${auth.text} - OAuth authentication`}
              className={cn(
                "flex h-[42px] w-full items-center justify-center gap-2 rounded-[10px] border px-2 text-sm font-medium transition-colors duration-200 hover:border-orange-200 focus:ring-2 focus:ring-orange-200 focus:ring-offset-1 focus:outline-none",
                isButtonDisabled
                  ? "cursor-not-allowed opacity-60"
                  : "cursor-pointer",
              )}
              disabled={isButtonDisabled}
              key={auth.provider}
              onClick={() => handleOauthLogin(auth.provider)}
              type="button"
            >
              {isOauthAuthentication ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                auth.icon
              )}
              {auth.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}
