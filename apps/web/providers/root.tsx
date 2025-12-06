"use client";

import { ThemeProvider } from "@repo/ui/providers/theme-provider";
import { QueryProvider } from "./query-client";
import NprogressProvider from "@repo/ui/providers/nprogress-provider";
import { Toaster } from "@repo/ui/components/ui/sonner";
import ModalProviders from "./modal-providers";

export default function Providers({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ThemeProvider>
      <NprogressProvider />
      <Toaster
        richColors
        closeButton
        style={{ fontFamily: "var(--font-bricolage)" }}
      />
      <QueryProvider>
        {children}
        <ModalProviders />
      </QueryProvider>
    </ThemeProvider>
  );
}
