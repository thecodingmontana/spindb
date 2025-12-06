CREATE TYPE "public"."billing_cyle_enum" AS ENUM('monthly', 'yearly', 'trial_period');--> statement-breakpoint
CREATE TYPE "public"."category_status" AS ENUM('active', 'inactive');--> statement-breakpoint
CREATE TYPE "public"."category_visibility" AS ENUM('public', 'internal');--> statement-breakpoint
CREATE TYPE "public"."currency_enum" AS ENUM('USD', 'KES');--> statement-breakpoint
CREATE TYPE "public"."ledger_entry_type_enum" AS ENUM('credit', 'debit');--> statement-breakpoint
CREATE TYPE "public"."license_key_status" AS ENUM('available', 'reserved', 'sold', 'revoked', 'expired');--> statement-breakpoint
CREATE TYPE "public"."media_entity_type" AS ENUM('product', 'variant', 'category', 'collection', 'store');--> statement-breakpoint
CREATE TYPE "public"."media_source" AS ENUM('upload', 'url', 'import');--> statement-breakpoint
CREATE TYPE "public"."media_type" AS ENUM('image', 'video', 'document', 'audio');--> statement-breakpoint
CREATE TYPE "public"."payment_channel_enum" AS ENUM('card', 'mobile_money', 'bank_transfer', 'ussd', 'qr');--> statement-breakpoint
CREATE TYPE "public"."payment_status_enum" AS ENUM('pending', 'success', 'failed', 'refunded', 'disputed');--> statement-breakpoint
CREATE TYPE "public"."product_status" AS ENUM('draft', 'active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."product_type" AS ENUM('physical', 'digital', 'license_key');--> statement-breakpoint
CREATE TYPE "public"."subscription_plan" AS ENUM('trial', 'starter', 'growth', 'enterprise');--> statement-breakpoint
CREATE TYPE "public"."subscription_status_enum" AS ENUM('trialing', 'active', 'past_due', 'canceled', 'expired');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('owner', 'manager', 'staff');--> statement-breakpoint
CREATE TYPE "public"."withdrawal_status_enum" AS ENUM('pending', 'processing', 'completed', 'failed', 'canceled');--> statement-breakpoint
CREATE TABLE "app_subs_transactions" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"subscription_id" text NOT NULL,
	"amount" integer NOT NULL,
	"paystack_reference" varchar(255) NOT NULL,
	"paystack_trxref" varchar(255) NOT NULL,
	"currency" "currency_enum" DEFAULT 'KES' NOT NULL,
	"paystack_transaction_id" varchar(255) NOT NULL,
	"created_at" timestamp (3) DEFAULT now() NOT NULL,
	"updated_at" timestamp (3)
);
--> statement-breakpoint
CREATE TABLE "app_subscriptions" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"status" "subscription_status_enum" DEFAULT 'trialing' NOT NULL,
	"current_period_start" timestamp DEFAULT now() NOT NULL,
	"subscription_plan" "subscription_plan" DEFAULT 'trial' NOT NULL,
	"billing_cycle" "billing_cyle_enum" DEFAULT 'trial_period' NOT NULL,
	"current_period_end" timestamp NOT NULL,
	"created_at" timestamp (3) DEFAULT now() NOT NULL,
	"updated_at" timestamp (3)
);
--> statement-breakpoint
CREATE TABLE "app_stores" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"owner_id" varchar(16) NOT NULL,
	"name" varchar(200) NOT NULL,
	"url" text NOT NULL,
	"currency" "currency_enum" DEFAULT 'KES' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp (3) DEFAULT now() NOT NULL,
	"updated_at" timestamp (3),
	CONSTRAINT "app_stores_url_unique" UNIQUE("url")
);
--> statement-breakpoint
CREATE TABLE "app_store_members" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"user_id" varchar(16) NOT NULL,
	"store_id" varchar(16) NOT NULL,
	"role" "user_role" DEFAULT 'staff',
	"created_at" timestamp (3) DEFAULT now() NOT NULL,
	"updated_at" timestamp (3),
	CONSTRAINT "store_members_user_store_unique" UNIQUE("user_id","store_id")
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
CREATE TABLE "app_customer" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"email" varchar(255) NOT NULL,
	"username" varchar(255) NOT NULL,
	"avatar" text NOT NULL,
	"password" text,
	"email_verified" boolean DEFAULT false NOT NULL,
	"registered_2fa" boolean DEFAULT false NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_customer_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "app_customer_oauth_account" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"provider" text NOT NULL,
	"provider_customer_id" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_customer_session" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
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
CREATE TABLE "app_customer_unique_code" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"code" varchar(6) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "code_exact_length" CHECK (LENGTH("app_customer_unique_code"."code") = 6)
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
	"subscription_id" varchar(16),
	"email_verified" boolean DEFAULT false NOT NULL,
	"registered_2fa" boolean DEFAULT false NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "app_category" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"title" varchar(100) NOT NULL,
	"description" text,
	"handle" text NOT NULL,
	"status" "category_status" DEFAULT 'active' NOT NULL,
	"visibility" "category_visibility" DEFAULT 'public' NOT NULL,
	"parent_id" varchar(16),
	"store_id" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "category_store_handle_unique" UNIQUE("store_id","handle"),
	CONSTRAINT "category_store_title_unique" UNIQUE("store_id","title")
);
--> statement-breakpoint
CREATE TABLE "app_collection" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"title" varchar(100) NOT NULL,
	"handle" text NOT NULL,
	"store_id" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "collection_store_handle_unique" UNIQUE("store_id","handle"),
	CONSTRAINT "collection_store_title_unique" UNIQUE("store_id","title")
);
--> statement-breakpoint
CREATE TABLE "app_digital_product" (
	"product_id" varchar(16) PRIMARY KEY NOT NULL,
	"file_type" varchar(10),
	"auto_deliver" boolean DEFAULT true NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_digital_product_file" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"product_id" varchar(16) NOT NULL,
	"variant_id" varchar(16),
	"filename" varchar(255) NOT NULL,
	"file_size" integer,
	"mime_type" varchar(100),
	"download_limit" integer,
	"minio_bucket" varchar(100) NOT NULL,
	"minio_object_key" text NOT NULL,
	"file_url" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_license_key" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"product_id" varchar(16) NOT NULL,
	"variant_id" varchar(16) NOT NULL,
	"key" text NOT NULL,
	"status" "license_key_status" DEFAULT 'available' NOT NULL,
	"batch_id" varchar(16),
	"notes" text,
	"expires_at" timestamp (3),
	"store_id" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "license_key_unique" UNIQUE("variant_id","key")
);
--> statement-breakpoint
CREATE TABLE "app_license_key_assignment" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"license_key_id" varchar(16) NOT NULL,
	"order_id" text NOT NULL,
	"order_item_id" text,
	"customer_id" text,
	"customer_email" text,
	"assigned_at" timestamp (3) DEFAULT now() NOT NULL,
	"download_count" integer DEFAULT 0 NOT NULL,
	"download_limit" integer,
	"last_downloaded_at" timestamp (3),
	"revoked" boolean DEFAULT false NOT NULL,
	"revoked_at" timestamp (3),
	"revoked_reason" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "license_key_assignment_unique" UNIQUE("license_key_id")
);
--> statement-breakpoint
CREATE TABLE "app_license_key_batch" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"product_id" varchar(16) NOT NULL,
	"variant_id" varchar(16) NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"total_keys" integer NOT NULL,
	"store_id" text NOT NULL,
	"imported_by" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_license_product" (
	"product_id" varchar(16) PRIMARY KEY NOT NULL,
	"auto_deliver_license" boolean DEFAULT true NOT NULL,
	"download_limit" integer,
	"duration_days" integer,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_media" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"filename" varchar(255) NOT NULL,
	"original_filename" varchar(255) NOT NULL,
	"title" varchar(255),
	"alt_text" text,
	"caption" text,
	"file_url" text NOT NULL,
	"file_size" integer NOT NULL,
	"mime_type" varchar(100) NOT NULL,
	"media_type" "media_type" NOT NULL,
	"source" "media_source" DEFAULT 'upload' NOT NULL,
	"width" integer,
	"height" integer,
	"duration" integer,
	"minio_bucket" varchar(100) NOT NULL,
	"minio_object_key" text NOT NULL,
	"minio_etag" text,
	"variants" jsonb,
	"folder_id" varchar(16),
	"metadata" jsonb,
	"download_count" integer DEFAULT 0 NOT NULL,
	"view_count" integer DEFAULT 0 NOT NULL,
	"usage_count" integer DEFAULT 0 NOT NULL,
	"store_id" text NOT NULL,
	"uploaded_by" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_media_association" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"media_id" varchar(16) NOT NULL,
	"entity_type" "media_entity_type" NOT NULL,
	"entity_id" varchar(16) NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"is_thumbnail" boolean DEFAULT false NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_association_unique" UNIQUE("media_id","entity_type","entity_id")
);
--> statement-breakpoint
CREATE TABLE "app_media_folder" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"parent_id" varchar(16),
	"store_id" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_folder_store_name_unique" UNIQUE("store_id","name","parent_id")
);
--> statement-breakpoint
CREATE TABLE "app_media_tag" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"name" varchar(50) NOT NULL,
	"color" varchar(7),
	"store_id" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_tag_store_name_unique" UNIQUE("store_id","name")
);
--> statement-breakpoint
CREATE TABLE "app_media_tag_assignment" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"media_id" varchar(16) NOT NULL,
	"tag_id" varchar(16) NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_tag_assignment_unique" UNIQUE("media_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "app_physical_product" (
	"product_id" varchar(16) PRIMARY KEY NOT NULL,
	"weight" numeric(10, 2),
	"weight_unit" varchar(10) DEFAULT 'kg',
	"requires_shipping" boolean DEFAULT true NOT NULL,
	"dimensions" jsonb,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_product" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"handle" text NOT NULL,
	"description" text,
	"price" numeric(10, 2) NOT NULL,
	"compare_at_price" numeric(10, 2),
	"cost_price" numeric(10, 2),
	"product_type" "product_type" DEFAULT 'physical' NOT NULL,
	"status" "product_status" DEFAULT 'draft' NOT NULL,
	"sku" varchar(100),
	"barcode" varchar(100),
	"has_variants" boolean DEFAULT false NOT NULL,
	"inventory_quantity" integer DEFAULT 0 NOT NULL,
	"track_inventory" boolean DEFAULT true NOT NULL,
	"allow_backorder" boolean DEFAULT false NOT NULL,
	"taxable" boolean DEFAULT true NOT NULL,
	"metadata" jsonb,
	"store_id" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_store_handle_unique" UNIQUE("store_id","handle"),
	CONSTRAINT "product_store_sku_unique" UNIQUE("store_id","sku")
);
--> statement-breakpoint
CREATE TABLE "app_product_category" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"product_id" varchar(16) NOT NULL,
	"category_id" varchar(16) NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_category_unique" UNIQUE("product_id","category_id")
);
--> statement-breakpoint
CREATE TABLE "app_product_collection" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"product_id" varchar(16) NOT NULL,
	"collection_id" varchar(16) NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_collection_unique" UNIQUE("product_id","collection_id")
);
--> statement-breakpoint
CREATE TABLE "app_product_image" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"product_id" varchar(16) NOT NULL,
	"url" text NOT NULL,
	"urls" jsonb,
	"alt_text" text,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_product_variant" (
	"id" varchar(16) PRIMARY KEY NOT NULL,
	"product_id" varchar(16) NOT NULL,
	"title" varchar(100) NOT NULL,
	"sku" varchar(100),
	"barcode" varchar(100),
	"price" numeric(10, 2) NOT NULL,
	"compare_at_price" numeric(10, 2),
	"cost_price" numeric(10, 2),
	"inventory_quantity" integer DEFAULT 0 NOT NULL,
	"weight" numeric(10, 2),
	"position" integer DEFAULT 0 NOT NULL,
	"download_limit" integer,
	"access_duration" integer,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "variant_product_sku_unique" UNIQUE("product_id","sku")
);
--> statement-breakpoint
ALTER TABLE "app_subs_transactions" ADD CONSTRAINT "app_subs_transactions_subscription_id_app_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."app_subscriptions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_subscriptions" ADD CONSTRAINT "app_subscriptions_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_stores" ADD CONSTRAINT "app_stores_owner_id_app_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_store_members" ADD CONSTRAINT "app_store_members_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_store_members" ADD CONSTRAINT "app_store_members_store_id_app_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."app_stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_admin_oauth_account" ADD CONSTRAINT "app_admin_oauth_account_admin_id_app_admin_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."app_admin"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_admin_session" ADD CONSTRAINT "app_admin_session_admin_id_app_admin_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."app_admin"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_customer_oauth_account" ADD CONSTRAINT "app_customer_oauth_account_customer_id_app_admin_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."app_admin"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_customer_session" ADD CONSTRAINT "app_customer_session_customer_id_app_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."app_customer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_oauth_account" ADD CONSTRAINT "app_oauth_account_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_session" ADD CONSTRAINT "app_session_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_category" ADD CONSTRAINT "app_category_parent_id_app_category_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."app_category"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_category" ADD CONSTRAINT "app_category_store_id_app_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."app_stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_collection" ADD CONSTRAINT "app_collection_store_id_app_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."app_stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_digital_product" ADD CONSTRAINT "app_digital_product_product_id_app_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."app_product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_digital_product_file" ADD CONSTRAINT "app_digital_product_file_product_id_app_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."app_product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_digital_product_file" ADD CONSTRAINT "app_digital_product_file_variant_id_app_product_variant_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."app_product_variant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_license_key" ADD CONSTRAINT "app_license_key_product_id_app_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."app_product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_license_key" ADD CONSTRAINT "app_license_key_variant_id_app_product_variant_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."app_product_variant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_license_key" ADD CONSTRAINT "app_license_key_store_id_app_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."app_stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_license_key_assignment" ADD CONSTRAINT "app_license_key_assignment_license_key_id_app_license_key_id_fk" FOREIGN KEY ("license_key_id") REFERENCES "public"."app_license_key"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_license_key_batch" ADD CONSTRAINT "app_license_key_batch_product_id_app_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."app_product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_license_key_batch" ADD CONSTRAINT "app_license_key_batch_variant_id_app_product_variant_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."app_product_variant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_license_key_batch" ADD CONSTRAINT "app_license_key_batch_store_id_app_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."app_stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_license_product" ADD CONSTRAINT "app_license_product_product_id_app_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."app_product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_media" ADD CONSTRAINT "app_media_folder_id_app_media_folder_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."app_media_folder"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_media" ADD CONSTRAINT "app_media_store_id_app_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."app_stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_media_association" ADD CONSTRAINT "app_media_association_media_id_app_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."app_media"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_media_folder" ADD CONSTRAINT "app_media_folder_parent_id_app_media_folder_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."app_media_folder"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_media_folder" ADD CONSTRAINT "app_media_folder_store_id_app_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."app_stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_media_tag" ADD CONSTRAINT "app_media_tag_store_id_app_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."app_stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_media_tag_assignment" ADD CONSTRAINT "app_media_tag_assignment_media_id_app_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."app_media"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_media_tag_assignment" ADD CONSTRAINT "app_media_tag_assignment_tag_id_app_media_tag_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."app_media_tag"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_physical_product" ADD CONSTRAINT "app_physical_product_product_id_app_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."app_product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_product" ADD CONSTRAINT "app_product_store_id_app_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."app_stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_product_category" ADD CONSTRAINT "app_product_category_product_id_app_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."app_product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_product_category" ADD CONSTRAINT "app_product_category_category_id_app_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."app_category"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_product_collection" ADD CONSTRAINT "app_product_collection_product_id_app_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."app_product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_product_collection" ADD CONSTRAINT "app_product_collection_collection_id_app_collection_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."app_collection"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_product_image" ADD CONSTRAINT "app_product_image_product_id_app_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."app_product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_product_variant" ADD CONSTRAINT "app_product_variant_product_id_app_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."app_product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_subscriptions_user_idx" ON "app_subscriptions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "stores_owner_idx" ON "app_stores" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "admin_email_index" ON "app_admin" USING btree ("email");--> statement-breakpoint
CREATE INDEX "customer_email_index" ON "app_customer" USING btree ("email");--> statement-breakpoint
CREATE INDEX "email_index" ON "app_user" USING btree ("email");--> statement-breakpoint
CREATE INDEX "category_store_idx" ON "app_category" USING btree ("store_id");--> statement-breakpoint
CREATE INDEX "category_handle_idx" ON "app_category" USING btree ("handle");--> statement-breakpoint
CREATE INDEX "category_parent_idx" ON "app_category" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "collection_store_idx" ON "app_collection" USING btree ("store_id");--> statement-breakpoint
CREATE INDEX "collection_handle_idx" ON "app_collection" USING btree ("handle");--> statement-breakpoint
CREATE INDEX "digital_product_idx" ON "app_digital_product" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "digital_file_product_idx" ON "app_digital_product_file" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "digital_file_variant_idx" ON "app_digital_product_file" USING btree ("variant_id");--> statement-breakpoint
CREATE INDEX "license_key_product_idx" ON "app_license_key" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "license_key_variant_idx" ON "app_license_key" USING btree ("variant_id");--> statement-breakpoint
CREATE INDEX "license_key_status_idx" ON "app_license_key" USING btree ("status");--> statement-breakpoint
CREATE INDEX "license_key_store_idx" ON "app_license_key" USING btree ("store_id");--> statement-breakpoint
CREATE INDEX "license_key_batch_idx" ON "app_license_key" USING btree ("batch_id");--> statement-breakpoint
CREATE INDEX "license_key_assignment_key_idx" ON "app_license_key_assignment" USING btree ("license_key_id");--> statement-breakpoint
CREATE INDEX "license_key_assignment_order_idx" ON "app_license_key_assignment" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "license_key_assignment_customer_idx" ON "app_license_key_assignment" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "license_key_assignment_email_idx" ON "app_license_key_assignment" USING btree ("customer_email");--> statement-breakpoint
CREATE INDEX "license_key_batch_product_idx" ON "app_license_key_batch" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "license_key_batch_variant_idx" ON "app_license_key_batch" USING btree ("variant_id");--> statement-breakpoint
CREATE INDEX "license_key_batch_store_idx" ON "app_license_key_batch" USING btree ("store_id");--> statement-breakpoint
CREATE INDEX "license_product_idx" ON "app_license_product" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "media_store_idx" ON "app_media" USING btree ("store_id");--> statement-breakpoint
CREATE INDEX "media_folder_idx" ON "app_media" USING btree ("folder_id");--> statement-breakpoint
CREATE INDEX "media_type_idx" ON "app_media" USING btree ("media_type");--> statement-breakpoint
CREATE INDEX "media_filename_idx" ON "app_media" USING btree ("filename");--> statement-breakpoint
CREATE INDEX "media_uploaded_by_idx" ON "app_media" USING btree ("uploaded_by");--> statement-breakpoint
CREATE INDEX "media_created_at_idx" ON "app_media" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "media_minio_key_idx" ON "app_media" USING btree ("minio_object_key");--> statement-breakpoint
CREATE INDEX "media_association_media_idx" ON "app_media_association" USING btree ("media_id");--> statement-breakpoint
CREATE INDEX "media_association_entity_idx" ON "app_media_association" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "media_association_position_idx" ON "app_media_association" USING btree ("entity_id","position");--> statement-breakpoint
CREATE INDEX "media_folder_store_idx" ON "app_media_folder" USING btree ("store_id");--> statement-breakpoint
CREATE INDEX "media_folder_parent_idx" ON "app_media_folder" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "media_tag_store_idx" ON "app_media_tag" USING btree ("store_id");--> statement-breakpoint
CREATE INDEX "media_tag_assignment_media_idx" ON "app_media_tag_assignment" USING btree ("media_id");--> statement-breakpoint
CREATE INDEX "media_tag_assignment_tag_idx" ON "app_media_tag_assignment" USING btree ("tag_id");--> statement-breakpoint
CREATE INDEX "physical_product_idx" ON "app_physical_product" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "product_store_idx" ON "app_product" USING btree ("store_id");--> statement-breakpoint
CREATE INDEX "product_handle_idx" ON "app_product" USING btree ("handle");--> statement-breakpoint
CREATE INDEX "product_status_idx" ON "app_product" USING btree ("status");--> statement-breakpoint
CREATE INDEX "product_type_idx" ON "app_product" USING btree ("product_type");--> statement-breakpoint
CREATE INDEX "product_category_product_idx" ON "app_product_category" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "product_category_category_idx" ON "app_product_category" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "product_collection_product_idx" ON "app_product_collection" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "product_collection_collection_idx" ON "app_product_collection" USING btree ("collection_id");--> statement-breakpoint
CREATE INDEX "product_image_product_idx" ON "app_product_image" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "product_image_position_idx" ON "app_product_image" USING btree ("product_id","position");--> statement-breakpoint
CREATE INDEX "product_variant_product_idx" ON "app_product_variant" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "product_variant_sku_idx" ON "app_product_variant" USING btree ("sku");