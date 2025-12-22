/** eslint-disable @typescript-eslint/no-explicit-any */
"use client";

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
import { IconMongodb } from "@repo/ui/svgs/icons/mongodb";
import { IconMysql } from "@repo/ui/svgs/icons/mysql";
import { IconPostgresql } from "@repo/ui/svgs/icons/postgresql";
import { IconRedis } from "@repo/ui/svgs/icons/redis";
import { ChevronRight, Info, Loader2, Zap } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";
import { createWorkspaceDatabaseApiCase } from "@/lib/api-clients/database";

// Type definitions
interface DatabaseConfig {
  name: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon: React.ComponentType<any>;
  description: string;
  versions: string[];
  popular?: boolean;
  defaultPort: number;
}

type DatabaseType = "postgres" | "mysql" | "mongo" | "redis";

type DatabasesConfig = Record<DatabaseType, DatabaseConfig>;

interface FormData {
  dbType: string;
  dbName: string;
  version: string;
}

const formSchema = z.object({
  dbType: z.string().min(1, "Please select a database type"),
  dbName: z
    .string()
    .min(3, "Database name must be at least 3 characters")
    .max(50, "Database name must be less than 50 characters")
    .regex(
      /^[a-z0-9-]+$/,
      "Only lowercase letters, numbers, and hyphens allowed",
    ),
  version: z.string().min(1, "Please select a version"),
});

export default function CreateDatabaseForm() {
  const [selectedDb, setSelectedDb] = useState<DatabaseType | "">("");
  const { workspaceId } = useParams() as { workspaceId: string };
  const router = useRouter();
  const [isCreatingDatabase, setIsCreatingDatabase] = useState(false);

  // Memoize database config to prevent recreation
  const databases: DatabasesConfig = useMemo(
    () => ({
      postgres: {
        name: "PostgreSQL",
        icon: IconPostgresql,
        color: "from-blue-500 to-blue-600",
        description: "Advanced open-source relational database",
        versions: ["16", "15", "14", "13"],
        popular: true,
        defaultPort: 5432,
      },
      mysql: {
        name: "MySQL",
        icon: IconMysql,
        color: "from-orange-500 to-orange-600",
        description: "World's most popular open-source database",
        versions: ["8.2", "8.0", "5.7"],
        popular: true,
        defaultPort: 3306,
      },
      mongo: {
        name: "MongoDB",
        icon: IconMongodb,
        color: "from-green-500 to-green-600",
        description: "Document-oriented NoSQL database",
        versions: ["7.0", "6.0", "5.0"],
        defaultPort: 27017,
      },
      redis: {
        name: "Redis",
        icon: IconRedis,
        color: "from-red-500 to-red-600",
        description: "In-memory data structure store",
        versions: ["7.2", "7.0", "6.2"],
        defaultPort: 6379,
      },
    }),
    [],
  );

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isValid },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: {
      dbType: "",
      dbName: "",
      version: "",
    },
  });

  const selectedDbData = selectedDb ? databases[selectedDb] : null;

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

        return router.push(
          `/workspaces/${workspaceId}/console/databases/${res.id}/jobs/${res.jobId}/activity`,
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
    [workspaceId, router],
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
    <motion.div
      className="max-w-full mx-auto"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <motion.div
        className="bg-card backdrop-blur-sm border shadow-xl rounded-2xl p-6 space-y-6"
        variants={itemVariants}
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
                          className={`w-10 h-10 rounded-xl flex items-center justify-center`}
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
                                  <Badge variant="outline" className="text-xs">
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

              {/* Action Button */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <Button
                  onClick={handleSubmit(onSubmit)}
                  disabled={!isValid || isCreatingDatabase}
                  className="w-full h-14 bg-brand hover:bg-brand/90 disabled:bg-brand/50 disabled:opacity-50 text-white shadow-lg hover:shadow-2xl transition-all duration-300 group text-base font-semibold relative overflow-hidden disabled:cursor-not-allowed"
                >
                  {!isCreatingDatabase && (
                    <>
                      <motion.div
                        className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20"
                        initial={false}
                        animate={{ x: ["-100%", "100%"] }}
                        transition={{
                          duration: 1.5,
                          repeat: Infinity,
                          repeatDelay: 0.5,
                        }}
                      />
                      <Zap className="mr-2 w-5 h-5 relative z-10" />
                      <span className="relative z-10">Create Database</span>
                      <ChevronRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform relative z-10" />
                    </>
                  )}
                  {isCreatingDatabase && (
                    <>
                      <Loader2 className="mr-2 w-5 h-5 animate-spin" />
                      <span>Creating...</span>
                    </>
                  )}
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
