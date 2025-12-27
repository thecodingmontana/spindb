"use client";

import { Button } from "@repo/ui/components/ui/button";
import { Plus } from "lucide-react";
import { modalStore } from "@/hooks/use-modal-store";

export default function CreateDatabaseButton() {
  const onCreateDatabase = () => {
    modalStore.setState((state) => ({
      ...state,
      isOpen: true,
      type: "createDatabase",
    }));
  };
  return (
    <Button
      onClick={() => onCreateDatabase()}
      className="bg-brand text-white hover:bg-brand-secondary"
    >
      <Plus />
      New Database
    </Button>
  );
}
