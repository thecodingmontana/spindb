import React, { useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X } from "lucide-react";
import { Button } from "@repo/ui/components/ui/button";
import { Label } from "@repo/ui/components/ui/label";
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@repo/ui/components/ui/avatar";
import { toast } from "sonner";

const ALLOWED_FILE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
];
const ALLOWED_EXTENSIONS = ".png, .jpeg, .jpg, .webp";
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB in bytes

interface WorkspaceAvatarProps {
  disabled?: boolean;
  onFileChange?: (file: File | null) => void;
}

const WorkspaceAvatar = React.forwardRef<HTMLDivElement, WorkspaceAvatarProps>(
  ({ disabled, onFileChange }, ref) => {
    const [preview, setPreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
          if (!ALLOWED_FILE_TYPES.includes(file.type)) {
            toast.warning(
              `Please upload an image in one of these formats: ${ALLOWED_EXTENSIONS}`,
              {
                position: "top-center",
              },
            );
            if (fileInputRef.current) {
              fileInputRef.current.value = "";
            }
            return;
          }

          if (file.size > MAX_FILE_SIZE) {
            toast.warning("Please upload an image that is less than 5MB", {
              position: "top-center",
            });
            if (fileInputRef.current) {
              fileInputRef.current.value = "";
            }
            return;
          }

          const reader = new FileReader();
          reader.onload = () => {
            setPreview(reader.result as string);
          };
          reader.readAsDataURL(file);

          // Expose file to parent
          onFileChange?.(file);
        }
      },
      [onFileChange],
    );

    const handleRemove = useCallback(() => {
      setPreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      // Notify parent that file was removed
      onFileChange?.(null);
    }, [onFileChange]);

    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="flex flex-col items-center"
      >
        <div className="relative">
          <div className="h-24 w-24 overflow-hidden rounded-full">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: 180 }}
              transition={{ duration: 0.2 }}
            >
              <Avatar className="h-full w-full border">
                <AvatarImage
                  src={
                    preview ||
                    "https://res.cloudinary.com/dfa1yoc1v/image/upload/v1743189693/avatars/thumbs-1743189589089_sfuswl.svg"
                  }
                  alt="Workspace avatar"
                  className="h-full w-full object-cover border-2 border-brand/20"
                />
                <AvatarFallback>WS</AvatarFallback>
              </Avatar>
            </motion.div>
          </div>
          <AnimatePresence>
            {preview && (
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0, rotate: 180 }}
                transition={{ duration: 0.2 }}
                className="absolute right-1 top-1"
              >
                <Button
                  type="button"
                  size="icon"
                  variant="destructive"
                  onClick={handleRemove}
                  className="h-6 w-6 rounded-full"
                >
                  <X className="h-3 w-3 text-white" />
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <Label
          htmlFor="avatar-upload"
          className="mt-3 cursor-pointer text-sm font-medium transition-colors hover:text-muted-foreground"
        >
          Choose image
          <input
            id="avatar-upload"
            ref={fileInputRef}
            type="file"
            accept=".png,.jpeg,.jpg,.webp"
            className="hidden"
            disabled={disabled}
            onChange={handleFileChange}
          />
        </Label>
      </motion.div>
    );
  },
);

WorkspaceAvatar.displayName = "WorkspaceAvatar";

export default WorkspaceAvatar;
