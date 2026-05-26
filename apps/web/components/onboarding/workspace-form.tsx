"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, AlertDescription } from "@repo/ui/components/ui/alert";
import { Button } from "@repo/ui/components/ui/button";
import { Input } from "@repo/ui/components/ui/input";
import { Label } from "@repo/ui/components/ui/label";
import { Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useState,
} from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import api from "@/lib/api";
import { workspaceSchema } from "@/types";
import WorkspaceAvatar from "./workspace-avatar";

interface UploadResponse {
  message: string;
  data: {
    image_url: string;
    filename: string;
    size: number;
    mime_type: string;
  };
}

type WorkspaceFormValues = z.infer<typeof workspaceSchema>;

interface Workspace {
  id: string;
  name: string;
  image_url: string;
  invite_code: string;
  owner_id: string;
  created_at: string;
  updated_at: string | null;
}

interface WorkspaceFormProps {
  onNext: Dispatch<SetStateAction<number>>;
  onWorkspaceCreated?: (workspace: Workspace) => void;
}

const DEFAULT_WORKSPACE_IMAGE =
  "https://res.cloudinary.com/dfa1yoc1v/image/upload/v1743189693/avatars/thumbs-1743189589089_sfuswl.svg";

const WorkspaceForm = ({ onNext, onWorkspaceCreated }: WorkspaceFormProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileChange = useCallback((file: File | null) => {
    setSelectedFile(file);
  }, []);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<WorkspaceFormValues>({
    resolver: zodResolver(workspaceSchema),
    defaultValues: {
      name: "",
      image: "",
    },
  });

  const nameValue = useWatch({ control, name: "name" });
  const isNameEmpty = !nameValue?.trim();

  const onSubmit = async (values: WorkspaceFormValues) => {
    setIsLoading(true);

    try {
      let imageUrl = DEFAULT_WORKSPACE_IMAGE;

      // Upload image if one is selected
      if (selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("scope", "workspaces/avatars");

        const { data: uploadData } = await api.post<UploadResponse>(
          "/workspaces/images/upload",
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          },
        );

        imageUrl = uploadData.data.image_url;
      }

      const { data } = await api.post<{ message: string; data: Workspace }>(
        "/workspaces/create",
        {
          name: values.name,
          image_url: imageUrl,
        },
      );

      toast.success("Workspace created successfully!", {
        position: "top-center",
      });

      onWorkspaceCreated?.(data.data);
      onNext((prev) => prev + 1);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || error.message;
      toast.error(errorMessage, {
        position: "top-center",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      className="mx-auto mt-2 w-full max-w-md space-y-4"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1, duration: 0.4 }}
    >
      <WorkspaceAvatar disabled={isLoading} onFileChange={handleFileChange} />

      <motion.div
        className="space-y-4"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.3, duration: 0.4 }}
      >
        <div className="space-y-2">
          <Label htmlFor="workspace-name">
            Name your workspace <span className="text-destructive">*</span>
          </Label>
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <Input
                id="workspace-name"
                placeholder="Something familiar and recognizable is always best."
                disabled={isLoading}
                {...field}
              />
            )}
          />
          {errors.name && (
            <p className="text-sm text-destructive">{errors.name.message}</p>
          )}
        </div>

        <AnimatePresence>
          {errors.root && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
              <Alert variant="destructive">
                <AlertDescription>{errors.root.message}</AlertDescription>
              </Alert>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.4 }}
        >
          <Button
            type="button"
            onClick={handleSubmit(onSubmit)}
            disabled={isLoading || isNameEmpty}
            className={`w-full bg-brand hover:bg-brand-secondary text-white ${isNameEmpty ? "opacity-50 cursor-not-allowed" : ""}`}
            size="lg"
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create workspace
          </Button>
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default WorkspaceForm;
