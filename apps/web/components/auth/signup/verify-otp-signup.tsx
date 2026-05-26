import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft, InfoIcon, Loader2 } from "lucide-react";
import { type Dispatch, type SetStateAction, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@repo/ui/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@repo/ui/components/ui/form";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@repo/ui/components/ui/input-otp";
import { codeFormSchema } from "@repo/shared/zod-schema/auth";
import { AuthFormData } from "@/types";
import ResendOTPButton from "../shared/resend-otp";
import api from "@/lib/api";
import { useRouter } from "next/navigation";

interface Props {
  setFormData: Dispatch<SetStateAction<AuthFormData>>;
  setIsOTPSent: Dispatch<SetStateAction<boolean>>;
  formData: AuthFormData;
  isOTPSent: boolean;
}

export default function VerifyOTPSignup({ setIsOTPSent, formData }: Props) {
  const router = useRouter();
  const [isResendOtpCode, setIsResendingOtpCode] = useState(false);
  const [isVerifyOtp, setIsVerifyOtp] = useState(false);

  const form = useForm<z.infer<typeof codeFormSchema>>({
    resolver: zodResolver(codeFormSchema),
    defaultValues: {
      code: "",
    },
  });

  const codeValue = useWatch({ control: form.control, name: "code" });

  const isFormValid = form.formState.isValid;
  const hasCode = (codeValue ?? "").length === 6;

  async function onSubmit(values: z.infer<typeof codeFormSchema>) {
    setIsVerifyOtp(true);
    try {
      const { data } = await api.post("/auth/signup", {
        code: values.code,
        email: formData.email,
        password: formData.password,
      });

      console.log("Response received:", data);

      router.push("/my-stores");

      return toast.success(data.message, {
        position: "top-center",
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      if (error.response?.status === 429) {
        const timeMessage =
          "Too many attempts. Please try again in a few moments.";

        return toast.error(timeMessage, {
          position: "top-center",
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
      setIsVerifyOtp(false);
    }
  }

  const onCancel = () => {
    setIsOTPSent(false);
  };
  return (
    <Form {...form}>
      <form className="space-y-3" onSubmit={form.handleSubmit(onSubmit)}>
        <div className="mx-auto flex w-full justify-center">
          <FormField
            control={form.control}
            name="code"
            render={({ field }) => (
              <FormItem>
                <div className="mx-auto flex w-full justify-center">
                  <FormControl>
                    <InputOTP
                      maxLength={6}
                      {...field}
                      disabled={isVerifyOtp || isResendOtpCode}
                    >
                      <InputOTPGroup>
                        <InputOTPSlot index={0} />
                        <InputOTPSlot index={1} />
                        <InputOTPSlot index={2} />
                      </InputOTPGroup>
                      <InputOTPSeparator />
                      <InputOTPGroup>
                        <InputOTPSlot index={3} />
                        <InputOTPSlot index={4} />
                        <InputOTPSlot index={5} />
                      </InputOTPGroup>
                    </InputOTP>
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="flex w-full items-center justify-between pt-1">
          <p className="text-muted-foreground flex items-center gap-1 text-xs font-medium">
            <InfoIcon className="size-4" />
            Paste the verification code sent to your email
          </p>
          <ResendOTPButton
            formData={formData}
            isResendOTPCode={isResendOtpCode}
            isVerifyOTP={isVerifyOtp}
            setIsResendingOTPCode={setIsResendingOtpCode}
          />
        </div>
        <div className="space-y-2">
          <Button
            className="bg-brand hover:bg-brand-secondary w-full text-white"
            disabled={
              isVerifyOtp || isResendOtpCode || !isFormValid || !hasCode
            }
            type="submit"
          >
            {isVerifyOtp && <Loader2 className="size-4 animate-spin" />}
            Continue
          </Button>
          <Button
            className="w-full"
            disabled={isVerifyOtp || isResendOtpCode}
            onClick={() => onCancel()}
            type="button"
            mode="link"
          >
            <ChevronLeft />
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  );
}
