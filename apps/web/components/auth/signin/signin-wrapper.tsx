"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { SpinDBLogo } from "@repo/ui/svgs/spindb-logo";
import SigninForm from "./signin-form";
import { useState } from "react";
import { AuthFormData } from "@/types";
import SigninVerifyOTPWrapper from "./signin-verify-otp-wrapper";

export default function SigninWrapper() {
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [formData, setFormData] = useState<AuthFormData>({
    email: "",
    password: "",
  });

  return (
    <>
      {isOtpSent ? (
        <SigninVerifyOTPWrapper
          setFormData={setFormData}
          formData={formData}
          setIsOtpSent={setIsOtpSent}
          isOtpSent={isOtpSent}
        />
      ) : (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto flex w-full max-w-[380px] flex-col gap-8 p-5"
          initial={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <motion.div
            animate={{ opacity: 1, scale: 1 }}
            initial={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            <Link href="/">
              <SpinDBLogo className="h-auto w-12" />
            </Link>
          </motion.div>
          <motion.div
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col gap-1"
            initial={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h1 className="text-2xl leading-8 font-medium text-zinc-950 dark:text-white/90">
              Sign in to SpinDB
            </h1>
            <div className="flex items-center gap-1">
              <p className="text-sm tracking-tight text-zinc-900/50 dark:text-white/50">
                Don&apos;t have an account?
              </p>
              <Link
                className="text-brand hover:text-brand-secondary dark:hover:text-brand-secondary flex items-center justify-center gap-1 text-sm font-medium outline-none disabled:pointer-events-none disabled:text-zinc-950/10 dark:disabled:text-white/20"
                href="/auth/signup"
              >
                <p>Get Started</p>
              </Link>
            </div>
          </motion.div>
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            initial={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <SigninForm setFormData={setFormData} setIsOtpSent={setIsOtpSent} />
          </motion.div>
        </motion.div>
      )}
    </>
  );
}
