"use client";

import { useState, useMemo, useCallback } from "react";
import {
  useForm,
  useWatch,
  Controller,
  Control,
  FieldErrors,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "motion/react";
import { Loader2, Plus, X } from "lucide-react";
import { Button } from "@repo/ui/components/ui/button";
import { Input } from "@repo/ui/components/ui/input";
import { Label } from "@repo/ui/components/ui/label";
import { Alert, AlertDescription } from "@repo/ui/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/ui/select";
import { UserRole } from "@repo/db/schema/enums";
import { membersSchema } from "@/types";
import api from "@/lib/api";

type MembersFormValues = z.infer<typeof membersSchema>;

interface MemberRowProps {
  index: number;
  control: Control<MembersFormValues>;
  errors: FieldErrors<MembersFormValues>;
  onRemove: () => void;
  canRemove: boolean;
  isLoading: boolean;
  placeholder?: string;
}

const MemberRow = ({
  index,
  control,
  errors,
  onRemove,
  canRemove,
  isLoading,
  placeholder,
}: MemberRowProps) => {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20, transition: { duration: 0.2 } }}
      transition={{ duration: 0.3 }}
      className="grid grid-cols-[1fr_140px_40px] gap-2 items-start"
    >
      <div className="space-y-1">
        <Controller
          name={`members.${index}.email`}
          control={control}
          render={({ field }) => (
            <Input
              {...field}
              type="email"
              placeholder={placeholder}
              disabled={isLoading}
              className={
                errors.members?.[index]?.email ? "border-destructive" : ""
              }
            />
          )}
        />
        {errors.members?.[index]?.email && (
          <p className="text-xs text-destructive">
            {errors.members[index]?.email?.message}
          </p>
        )}
      </div>

      <Controller
        name={`members.${index}.role`}
        control={control}
        render={({ field }) => (
          <Select
            value={field.value}
            onValueChange={field.onChange}
            disabled={isLoading}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={UserRole.COLLABORATOR}>
                Collaborator
              </SelectItem>
              <SelectItem value={UserRole.GUEST}>Guest</SelectItem>
            </SelectContent>
          </Select>
        )}
      />

      <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onRemove}
          disabled={!canRemove || isLoading}
          className="text-muted-foreground hover:text-destructive"
        >
          <X className="h-4 w-4" />
        </Button>
      </motion.div>
    </motion.div>
  );
};

interface WorkspaceMembersFormProps {
  workspaceId: string;
  onComplete?: () => void;
  onSkip?: () => void;
}

const WorkspaceMembersForm = ({
  workspaceId,
  onComplete,
  onSkip,
}: WorkspaceMembersFormProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState("");

  const emailPlaceholders = useMemo(
    () => [
      "alex@example.com",
      "sophia@example.com",
      "mike@workmail.com",
      "emma@company.io",
      "john.doe@biz.net",
      "lucas@startup.dev",
    ],
    [],
  );

  const {
    control,
    handleSubmit,
    formState: { errors },
    getValues,
    setValue,
  } = useForm<MembersFormValues>({
    resolver: zodResolver(membersSchema),
    defaultValues: {
      members: [{ id: 1, email: "", role: UserRole.COLLABORATOR }],
    },
  });

  const members = useWatch({ control, name: "members" }) ?? [];

  // Check if at least one valid email is entered
  const hasValidEmails = members.some(
    (member) => member.email && member.email.trim().length > 0,
  );

  const addMember = useCallback(() => {
    const currentMembers = getValues("members");
    setValue("members", [
      ...currentMembers,
      { id: Date.now(), email: "", role: UserRole.COLLABORATOR },
    ]);
  }, [getValues, setValue]);

  const removeMember = useCallback(
    (index: number) => {
      const currentMembers = getValues("members");
      setValue(
        "members",
        currentMembers.filter((_, i) => i !== index),
      );
    },
    [getValues, setValue],
  );

  const onSubmit = async (values: MembersFormValues) => {
    setIsLoading(true);
    setMessage("");

    try {
      const invites = values.members.map((member) => ({
        email: member.email,
        role: member.role,
      }));

      await api.post(`/workspaces/${workspaceId}/invites`, { invites });
      setMessage("Invitations sent successfully!");

      setTimeout(() => {
        onComplete?.();
      }, 1500);
    } catch {
      setMessage("Failed to send invites. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = useCallback(() => {
    onSkip?.();
  }, [onSkip]);

  return (
    <motion.div
      className="w-full max-w-xl space-y-3"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <motion.div
        className="grid grid-cols-[1fr_140px_40px] gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        <Label>Email</Label>
        <Label>Role</Label>
        <div />
      </motion.div>

      <div className="space-y-3">
        <div className="space-y-2">
          <AnimatePresence mode="popLayout">
            {members.map((member, index) => (
              <MemberRow
                key={member.id}
                index={index}
                control={control}
                errors={errors}
                onRemove={() => removeMember(index)}
                canRemove={members.length > 1}
                isLoading={isLoading}
                placeholder={
                  emailPlaceholders[index % emailPlaceholders.length]
                }
              />
            ))}
          </AnimatePresence>
        </div>

        <motion.div whileHover={{ x: 5 }} whileTap={{ scale: 0.95 }}>
          <Button
            type="button"
            variant="ghost"
            onClick={addMember}
            className="text-primary hover:text-primary"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add another member
          </Button>
        </motion.div>

        <motion.div
          className="text-center text-sm text-muted-foreground space-y-1 py-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <p>
            <span className="font-semibold">Owner</span> – Full control over
            workspace settings and members.
          </p>
          <p>
            <span className="font-semibold">Collaborator</span> – Can manage
            projects, databases, and collaborate with the team.
          </p>
          <p>
            <span className="font-semibold">Guest</span> – Limited access to
            view and comment on shared items.
          </p>
        </motion.div>

        <AnimatePresence>
          {message && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <Alert
                variant={
                  message.includes("success") ? "success" : "destructive"
                }
              >
                <AlertDescription>{message}</AlertDescription>
              </Alert>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          className="flex flex-col items-center gap-2"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Button
            type="button"
            onClick={handleSubmit(onSubmit)}
            disabled={isLoading || !hasValidEmails}
            className={`w-full max-w-sm bg-brand hover:bg-brand-secondary text-white ${!hasValidEmails ? "opacity-50 cursor-not-allowed" : ""}`}
            size="lg"
          >
            {isLoading && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
            Send invites
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={handleSkip}
            disabled={isLoading}
            className="w-full max-w-sm"
          >
            I&apos;ll do it later
          </Button>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default WorkspaceMembersForm;
