import {
  type Dispatch,
  type SetStateAction,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { cn } from "@repo/ui/lib/utils";
import { AuthFormData } from "@/types";
import api from "@/lib/api";

interface Props {
  setIsResendingOTPCode: Dispatch<SetStateAction<boolean>>;
  isResendOTPCode: boolean;
  formData: AuthFormData;
  isVerifyOTP: boolean;
}

export default function ResendOTPButton({
  setIsResendingOTPCode,
  isResendOTPCode,
  formData,
  isVerifyOTP,
}: Props) {
  const [timeElapsed, setTimeElapsed] = useState(30);
  const [isStopTimer, setIsStopTimer] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startTimer = () => {
    if (timerRef.current) return;
    setIsStopTimer(true);
    timerRef.current = setInterval(() => {
      setTimeElapsed((prev) => {
        if (prev > 1) {
          return prev - 1;
        }
        clearInterval(timerRef.current!);
        timerRef.current = null;
        setIsStopTimer(false);
        return 30;
      });
    }, 1000);
  };

  const resendOtpCode = async () => {
    setIsResendingOTPCode(true);
    try {
      const { data } = await api.post("/auth/resend-verification-code", {
        email: formData.email,
      });
      startTimer();
      return toast.success(data.message, { position: "top-center" });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      if (error.response?.status === 429) {
        const timeMessage =
          "Too many attempts. Please try again in a few moments.";

        return toast.error(timeMessage, {
          position: "top-center",
          duration: 5000,
        });
      }

      // Handle other errors
      const errorMessage =
        error.response?.data?.error ||
        error.response?.data?.message ||
        error.message ||
        "An error occurred";

      return toast.error(errorMessage, {
        position: "top-center",
      });
    } finally {
      setIsResendingOTPCode(false);
    }
  };

  return (
    <button
      className={cn(
        "font-medium",
        isResendOTPCode || (timeElapsed > 0 && isStopTimer)
          ? "text-muted-foreground cursor-not-allowed text-xs"
          : "text-brand hover:text-brand-secondary cursor-pointer text-sm",
      )}
      disabled={
        isResendOTPCode || (timeElapsed > 0 && isStopTimer) || isVerifyOTP
      }
      onClick={resendOtpCode}
      type="button"
    >
      {isResendOTPCode
        ? "Resending..."
        : isStopTimer
          ? `Resend in ${timeElapsed}s`
          : "Resend"}
    </button>
  );
}
