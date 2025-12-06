"use client";

import Link from "next/link";
import { Button } from "@repo/ui/components/ui/button";
import "./glitch.css";
// import { IconStore } from "@repo/ui/svgs/icons/store";
import { ThemeToggle } from "@repo/ui/components/common/theme-toggle";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      <ThemeToggle className="absolute top-5 right-5 rounded-full" />
      <div className="mx-auto max-w-2xl space-y-8 text-center">
        {/* Glitchy 404 Text */}
        <div className="relative">
          <h1 className="glitch-text text-9xl font-black text-transparent select-none md:text-[12rem]">
            404
          </h1>
          <h1 className="glitch-text-shadow absolute inset-0 text-9xl font-black text-slate-100 select-none md:text-[12rem]">
            404
          </h1>
          <h1 className="glitch-text-shadow-2 text-brand absolute inset-0 text-9xl font-black select-none md:text-[12rem]">
            404
          </h1>
        </div>

        {/* Glitchy Message */}
        <div className="space-y-4">
          <p className="glitch-message text-xl font-extralight md:text-2xl">
            This page fell into the void.
          </p>
          <p className="glitch-subtitle text-sm font-extralight text-red-600 md:text-base">
            {"// ERROR: Reality.exe has stopped working"}
          </p>
        </div>

        {/* Glitchy Button */}
        <div className="pt-4">
          <Button
            asChild
            size="lg"
            className="hover:bg-brand-secondary bg-brand text-white"
          >
            <Link href="/my-stores" className="flex items-center gap-2">
              {/*<IconStore className="h-4 w-4 transition-transform group-hover:scale-110" />*/}
              View Stores
            </Link>
          </Button>
        </div>

        {/* Glitch Lines */}
        <div className="pointer-events-none absolute inset-0">
          <div className="glitch-line glitch-line-1"></div>
          <div className="glitch-line glitch-line-2"></div>
        </div>
      </div>
    </div>
  );
}
