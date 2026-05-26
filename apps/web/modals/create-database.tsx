import CreateDatabaseForm from "@/components/workspace/console/databases/create-database-form";
import { modalStore } from "@/hooks/use-modal-store";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@repo/ui/components/ui/sheet";
import { IconDatabase } from "@repo/ui/svgs/icons/database";
import { useStore } from "@tanstack/react-store";
import { useState } from "react";

export default function CreateDatabase() {
  const { isOpen, type } = useStore(modalStore, (state) => state);
  const [isCreatingDatabase, setIsCreatingDatabase] = useState(false);

  const isModalOpen = isOpen && type === "createDatabase";

  const onCloseModal = () => {
    if (isCreatingDatabase) return;

    modalStore.setState((state) => ({
      ...state,
      isOpen: false,
      type: null,
      data: null,
    }));
  };

  return (
    <>
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/5 backdrop-blur-xs"
          aria-hidden="true"
        />
      )}
      <Sheet open={isModalOpen} onOpenChange={onCloseModal}>
        <SheetContent className="m-0 flex h-screen w-full flex-col border-0 p-0 shadow-2xl sm:m-2 sm:h-[calc(100vh-1rem)] sm:max-w-sm sm:rounded-xl">
          <SheetHeader className="px-4 pt-4 pb-0">
            <SheetTitle className="flex items-center gap-x-2">
              <IconDatabase />
              New Database
            </SheetTitle>
            <SheetDescription>
              Create a new database for your workspace.
            </SheetDescription>
          </SheetHeader>
          <CreateDatabaseForm
            isCreatingDatabase={isCreatingDatabase}
            setIsCreatingDatabase={setIsCreatingDatabase}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
