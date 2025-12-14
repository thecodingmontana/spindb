CREATE TYPE "public"."database_backup_status" AS ENUM('inprogress', 'completed', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."database_status" AS ENUM('creating', 'running', 'stopped', 'failed');--> statement-breakpoint
CREATE TYPE "public"."database_type" AS ENUM('postgres', 'mysql', 'mongodb', 'redis');--> statement-breakpoint
CREATE TYPE "public"."job_status" AS ENUM('pending', 'running', 'completed', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."job_type" AS ENUM('database_create', 'database_start', 'database_stop', 'database_delete', 'backup_create', 'backup_restore');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('owner', 'collaborator', 'guest');--> statement-breakpoint
CREATE TABLE "app_workspace" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"owner_id" varchar(16) NOT NULL,
	"name" varchar(200) NOT NULL,
	"image_url" text NOT NULL,
	"invite_code" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_workspace_invite_code_unique" UNIQUE("invite_code")
);
--> statement-breakpoint
CREATE TABLE "app_workspace_members" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"user_id" varchar(16) NOT NULL,
	"workspace_id" varchar(16) NOT NULL,
	"role" "user_role" DEFAULT 'collaborator',
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "workspace_members_user_workspace_unique" UNIQUE("user_id","workspace_id")
);
--> statement-breakpoint
CREATE TABLE "app_admin" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"email" varchar(255) NOT NULL,
	"username" varchar(255) NOT NULL,
	"avatar" text NOT NULL,
	"password" text,
	"email_verified" boolean DEFAULT false NOT NULL,
	"registered_2fa" boolean DEFAULT false NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_admin_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "app_admin_oauth_account" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"admin_id" text NOT NULL,
	"provider" text NOT NULL,
	"provider_admin_id" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_admin_session" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"admin_id" text NOT NULL,
	"two_factor_verified" boolean DEFAULT false NOT NULL,
	"ip_address" varchar(100),
	"location" text,
	"device" text,
	"browser" text,
	"os" text,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_admin_unique_code" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"code" varchar(6) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "code_exact_length" CHECK (LENGTH("app_admin_unique_code"."code") = 6)
);
--> statement-breakpoint
CREATE TABLE "app_oauth_account" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"provider" text NOT NULL,
	"provider_user_id" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_session" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"two_factor_verified" boolean DEFAULT false NOT NULL,
	"ip_address" varchar(100),
	"location" text,
	"device" text,
	"browser" text,
	"os" text,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_unique_code" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"code" varchar(6) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "code_exact_length" CHECK (LENGTH("app_unique_code"."code") = 6)
);
--> statement-breakpoint
CREATE TABLE "app_user" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"email" varchar(255) NOT NULL,
	"username" varchar(255) NOT NULL,
	"avatar" text NOT NULL,
	"password" text,
	"email_verified" boolean DEFAULT false NOT NULL,
	"registered_2fa" boolean DEFAULT false NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "app_database" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"workspace_id" varchar(16) NOT NULL,
	"name" varchar(200) NOT NULL,
	"type" "database_type" NOT NULL,
	"version" varchar(50) NOT NULL,
	"container_id" text,
	"port" integer,
	"database_name" text,
	"user" text,
	"password" text,
	"connection_string" text,
	"remote_connection_string" text,
	"status" "database_status" DEFAULT 'creating' NOT NULL,
	"metrics" json,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_database_container_id_unique" UNIQUE("container_id")
);
--> statement-breakpoint
CREATE TABLE "app_database_backup" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"database_id" varchar(16) NOT NULL,
	"name" varchar(200) NOT NULL,
	"file_path" text NOT NULL,
	"file_size" integer,
	"status" "database_backup_status" DEFAULT 'inprogress' NOT NULL,
	"error_message" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_database_logs" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"database_id" varchar(16) NOT NULL,
	"message" text NOT NULL,
	"level" varchar(20) DEFAULT 'info' NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_job" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"workspace_id" varchar(16) NOT NULL,
	"database_id" varchar(16),
	"type" "job_type" NOT NULL,
	"status" "job_status" DEFAULT 'pending' NOT NULL,
	"metadata" json,
	"result" json,
	"error_message" text,
	"started_at" timestamp,
	"completed_at" timestamp,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app_workspace" ADD CONSTRAINT "app_workspace_owner_id_app_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_workspace_members" ADD CONSTRAINT "app_workspace_members_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_workspace_members" ADD CONSTRAINT "app_workspace_members_workspace_id_app_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."app_workspace"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_admin_oauth_account" ADD CONSTRAINT "app_admin_oauth_account_admin_id_app_admin_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."app_admin"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_admin_session" ADD CONSTRAINT "app_admin_session_admin_id_app_admin_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."app_admin"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_oauth_account" ADD CONSTRAINT "app_oauth_account_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_session" ADD CONSTRAINT "app_session_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_database" ADD CONSTRAINT "app_database_workspace_id_app_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."app_workspace"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_database_backup" ADD CONSTRAINT "app_database_backup_database_id_app_database_id_fk" FOREIGN KEY ("database_id") REFERENCES "public"."app_database"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_database_logs" ADD CONSTRAINT "app_database_logs_database_id_app_database_id_fk" FOREIGN KEY ("database_id") REFERENCES "public"."app_database"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_job" ADD CONSTRAINT "app_job_workspace_id_app_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."app_workspace"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_job" ADD CONSTRAINT "app_job_database_id_app_database_id_fk" FOREIGN KEY ("database_id") REFERENCES "public"."app_database"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "workspace_owner_idx" ON "app_workspace" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "admin_email_index" ON "app_admin" USING btree ("email");--> statement-breakpoint
CREATE INDEX "email_index" ON "app_user" USING btree ("email");--> statement-breakpoint
CREATE INDEX "database_workspace_idx" ON "app_database" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "database_status_idx" ON "app_database" USING btree ("status");--> statement-breakpoint
CREATE INDEX "backup_database_idx" ON "app_database_backup" USING btree ("database_id");--> statement-breakpoint
CREATE INDEX "backup_status_idx" ON "app_database_backup" USING btree ("status");--> statement-breakpoint
CREATE INDEX "database_logs_database_idx" ON "app_database_logs" USING btree ("database_id");--> statement-breakpoint
CREATE INDEX "database_logs_created_at_idx" ON "app_database_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "job_workspace_idx" ON "app_job" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "job_database_idx" ON "app_job" USING btree ("database_id");--> statement-breakpoint
CREATE INDEX "job_status_idx" ON "app_job" USING btree ("status");--> statement-breakpoint
CREATE INDEX "job_type_idx" ON "app_job" USING btree ("type");--> statement-breakpoint
CREATE INDEX "job_created_at_idx" ON "app_job" USING btree ("created_at");