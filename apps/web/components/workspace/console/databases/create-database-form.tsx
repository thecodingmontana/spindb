import { faker } from "@faker-js/faker";
import { zodResolver } from "@hookform/resolvers/zod";
import { Badge } from "@repo/ui/components/ui/badge";
import { Button } from "@repo/ui/components/ui/button";
import { Input } from "@repo/ui/components/ui/input";
import { Label } from "@repo/ui/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/ui/select";
import { Info, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useParams, useRouter } from "next/navigation";
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useMemo,
  useState,
} from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { modalStore } from "@/hooks/use-modal-store";
import { createWorkspaceDatabaseApiCase } from "@/lib/api-clients/database";
import {
  createDatabaseFormSchema,
  type DatabaseConfig,
  type DatabasesConfig,
  type DatabaseType,
  type FormData,
  systemDatabases,
} from "@/types/databases";

interface Props {
  isCreatingDatabase: boolean;
  setIsCreatingDatabase: Dispatch<SetStateAction<boolean>>;
}

export default function CreateDatabaseForm({
  isCreatingDatabase,
  setIsCreatingDatabase,
}: Props) {
  const [selectedDb, setSelectedDb] = useState<DatabaseType | "">("");
  const { workspaceId } = useParams() as { workspaceId: string };
  const router = useRouter();

  // Memoize database config to prevent recreation
  const databases: DatabasesConfig = useMemo(
    () => ({
      ...systemDatabases,
    }),
    [],
  );

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isValid },
  } = useForm<FormData>({
    resolver: zodResolver(createDatabaseFormSchema),
    mode: "onChange",
    defaultValues: {
      dbType: "",
      dbName: "",
      version: "",
    },
  });

  const selectedDbData = useMemo(
    () => (selectedDb ? databases[selectedDb] : null),
    [selectedDb, databases],
  );

  // Generate faker database name
  const generateDbName = useCallback((dbType: string) => {
    const adjective = faker.word
      .adjective()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    const noun = faker.word
      .noun()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    return `${adjective}-${noun}-${dbType}-db`;
  }, []);

  const handleDatabaseChange = useCallback(
    (value: string) => {
      const dbType = value as DatabaseType;
      setSelectedDb(dbType);
      setValue("dbType", value, { shouldValidate: true });
      setValue("version", databases[dbType]?.versions[0] || "", {
        shouldValidate: true,
      });
      // Always generate a new database name when the database type changes
      setValue("dbName", generateDbName(value), { shouldValidate: true });
    },
    [databases, setValue, generateDbName],
  );

  const onSubmit = useCallback(
    async (data: FormData) => {
      setIsCreatingDatabase(true);
      try {
        console.log("Form submitted:", data);

        const dbType = data.dbType as DatabaseType;

        const res = await createWorkspaceDatabaseApiCase({
          workspaceId,
          type: dbType,
          name: data.dbName,
          version: data.version,
          config: {
            database: data.dbName,
          },
        });

        toast.success(res.message, {
          position: "top-center",
        });

        modalStore.setState((state) => ({
          ...state,
          isOpen: false,
          type: null,
        }));

        router.refresh();

        return router.push(
          `/workspaces/${workspaceId}/console/jobs/${res.jobId}/activity`,
        );
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (error: any) {
        const errorMessage = error.response
          ? error.response.data.error
          : error.message;

        toast.error(errorMessage, {
          position: "top-center",
        });
      } finally {
        setIsCreatingDatabase(false);
      }
    },
    [setIsCreatingDatabase, workspaceId, router],
  );

  // Memoize animation variants
  const containerVariants = useMemo(
    () => ({
      hidden: { opacity: 0, y: 20 },
      visible: {
        opacity: 1,
        y: 0,
        transition: {
          duration: 0.5,
          staggerChildren: 0.1,
        },
      },
    }),
    [],
  );

  const itemVariants = useMemo(
    () => ({
      hidden: { opacity: 0, y: 10 },
      visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.4 },
      },
    }),
    [],
  );

  return (
    <form className="flex h-full flex-col overflow-hidden">
      <div className="scrollbar-thin flex-1 overflow-y-auto px-5 pb-3">
        <motion.div
          className="space-y-6 py-4"
          initial="hidden"
          animate="visible"
          variants={containerVariants}
        >
          {/* Database Type Selection */}
          <motion.div className="space-y-3" variants={itemVariants}>
            <Label
              htmlFor="db-type"
              className="text-base font-semibold flex items-center gap-2"
            >
              Database Type *
            </Label>
            <Controller
              name="dbType"
              control={control}
              render={({ field }) => (
                <Select
                  onValueChange={handleDatabaseChange}
                  value={field.value}
                  disabled={isCreatingDatabase}
                >
                  <SelectTrigger className="h-[3.2rem] text-base border-2 hover:border-brand/20 cursor-pointer transition-all duration-300">
                    <SelectValue placeholder="Select a database type">
                      {selectedDb && selectedDbData && (
                        <motion.div
                          className="flex items-center gap-3"
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.3 }}
                        >
                          <motion.div
                            className="w-10 h-10 rounded-xl flex items-center justify-center"
                            whileHover={{ scale: 1.1, rotate: 5 }}
                          >
                            <selectedDbData.icon className="w-7 h-auto text-white" />
                          </motion.div>
                          <div className="text-left">
                            <div className="font-semibold">
                              {selectedDbData.name}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {selectedDbData.description}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(
                      Object.entries(databases) as [
                        DatabaseType,
                        DatabaseConfig,
                      ][]
                    ).map(([key, db], index) => {
                      const IconComponent = db.icon;
                      return (
                        <motion.div
                          key={key}
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05 }}
                        >
                          <SelectItem
                            value={key}
                            className="h-[3.2rem] cursor-pointer hover:bg-blue-50 transition-colors"
                          >
                            <div className="flex items-center gap-3 py-2">
                              <IconComponent className="w-8 h-auto text-white" />
                              <div>
                                <div className="font-semibold text-sm flex items-center gap-2">
                                  {db.name}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {db.description}
                                </div>
                              </div>
                            </div>
                          </SelectItem>
                        </motion.div>
                      );
                    })}
                  </SelectContent>
                </Select>
              )}
            />
            <AnimatePresence>
              {errors.dbType && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="text-sm text-red-500 font-medium"
                >
                  {errors.dbType.message}
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Show additional fields when database is selected */}
          <AnimatePresence mode="wait">
            {selectedDb && selectedDbData && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
                className="space-y-6 overflow-hidden"
              >
                {/* Database Name */}
                <motion.div
                  className="space-y-2"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <Label htmlFor="db-name" className="text-base font-semibold">
                    Database Name *
                  </Label>
                  <Controller
                    name="dbName"
                    control={control}
                    render={({ field }) => (
                      <Input
                        {...field}
                        id="db-name"
                        placeholder={generateDbName(selectedDb)}
                        className="h-12 border-2 hover:border-blue-300 focus:border-blue-500 transition-colors"
                        disabled={isCreatingDatabase}
                      />
                    )}
                  />
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Info className="w-3 h-3" />A friendly name to identify your
                    database
                  </p>
                  <AnimatePresence>
                    {errors.dbName && (
                      <motion.p
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="text-xs text-red-500 font-medium"
                      >
                        {errors.dbName.message}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </motion.div>

                {/* Version Selection */}
                <motion.div
                  className="space-y-2"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <Label htmlFor="version" className="text-base font-semibold">
                    Version *
                  </Label>
                  <Controller
                    name="version"
                    control={control}
                    render={({ field }) => (
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={isCreatingDatabase}
                      >
                        <SelectTrigger className="h-12 border-2 hover:border-blue-300 transition-colors">
                          <SelectValue placeholder="Select version" />
                        </SelectTrigger>
                        <SelectContent>
                          {selectedDbData.versions.map((version, index) => {
                            const IconComponent = selectedDbData.icon;
                            return (
                              <SelectItem
                                key={version}
                                value={version}
                                className="cursor-pointer hover:bg-blue-50 transition-colors"
                              >
                                <div className="flex items-center gap-2 py-1">
                                  <IconComponent className="w-4 h-4 text-white" />
                                  <span>
                                    {selectedDbData.name} {version}
                                  </span>
                                  {index === 0 && (
                                    <Badge
                                      variant="outline"
                                      className="text-xs"
                                    >
                                      Latest
                                    </Badge>
                                  )}
                                </div>
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Info className="w-3 h-3" />
                    Default port: {selectedDbData.defaultPort}
                  </p>
                  <AnimatePresence>
                    {errors.version && (
                      <motion.p
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="text-xs text-red-500 font-medium"
                      >
                        {errors.version.message}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      <div className="mt-auto shrink-0 space-y-2 rounded-b-xl border-t p-4">
        <Button
          type="submit"
          onClick={handleSubmit(onSubmit)}
          className="bg-brand hover:bg-brand-secondary w-full text-white disabled:cursor-not-allowed"
          disabled={isCreatingDatabase || !isValid}
        >
          {isCreatingDatabase && <Loader2 className="size-4 animate-spin" />}
          Create Database
        </Button>
        <Button type="button" className="w-full" variant="outline">
          Cancel
        </Button>
      </div>
    </form>
  );
}
