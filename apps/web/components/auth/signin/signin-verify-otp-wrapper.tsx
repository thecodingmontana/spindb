import { AuthFormData } from "@/types";
import { IconMailbox } from "@repo/ui/svgs/icons/mailbox";
import { motion } from "motion/react";
import { Dispatch, SetStateAction } from "react";
import VerifyOTPSignin from "./verify-otp-signin";

interface Props {
  setFormData: Dispatch<SetStateAction<AuthFormData>>;
  formData: AuthFormData;
  setIsOtpSent: Dispatch<SetStateAction<boolean>>;
  isOtpSent: boolean;
}

export default function SigninVerifyOTPWrapper({
  setFormData,
  formData,
  setIsOtpSent,
  isOtpSent,
}: Props) {
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto flex w-full max-w-[400px] flex-col gap-6 p-5"
      initial={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      <motion.div
        animate={{ opacity: 1, scale: 1 }}
        initial={{ opacity: 0, scale: 0.9 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="bg-brand/20 text-brand grid size-16 place-content-center rounded-2xl"
      >
        <IconMailbox className="size-9" />
      </motion.div>
      <motion.div
        animate={{ opacity: 1, x: 0 }}
        className="flex flex-col gap-1"
        initial={{ opacity: 0, x: -20 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <h1 className="text-2xl leading-8 font-medium text-zinc-950 dark:text-white/90">
          Let&apos;s verify OTP
        </h1>
        <p className="text-sm tracking-tight text-zinc-900/50 dark:text-white/50">
          We sent an OTP to <br />
          <strong>{formData.email}</strong>. <br />
          Kindly paste it below to continue.
        </p>
      </motion.div>
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        initial={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <VerifyOTPSignin
          formData={formData}
          isOTPSent={isOtpSent}
          setFormData={setFormData}
          setIsOTPSent={setIsOtpSent}
        />
      </motion.div>
    </motion.div>
  );
}
