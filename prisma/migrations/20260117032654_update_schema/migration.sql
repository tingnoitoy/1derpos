-- CreateEnum
CREATE TYPE "KitchenStatus" AS ENUM ('PENDING', 'PREPARING', 'READY', 'SERVED');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'PAID', 'CANCELLED');

-- CreateEnum
CREATE TYPE "booking_status" AS ENUM ('pending', 'confirmed', 'cancelled', 'completed', 'no_show');

-- CreateEnum
CREATE TYPE "inventory_unit" AS ENUM ('kg', 'g', 'l', 'ml', 'piece', 'pack', 'bottle', 'can', 'box');

-- CreateEnum
CREATE TYPE "payment_method" AS ENUM ('cash', 'qr_promptpay', 'card', 'credit');

-- CreateEnum
CREATE TYPE "play_area_type" AS ENUM ('small_kids', 'big_kids');

-- CreateEnum
CREATE TYPE "play_session_status" AS ENUM ('active', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "stock_transaction_type" AS ENUM ('stock_in', 'stock_out', 'adjustment', 'waste', 'order_deduction');

-- CreateTable
CREATE TABLE "booking_payments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "booking_id" UUID NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "payment_method" "payment_method" NOT NULL,
    "payment_type" VARCHAR(50) DEFAULT 'deposit',
    "reference_number" VARCHAR(255),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID,

    CONSTRAINT "booking_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bookings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "customer_id" UUID NOT NULL,
    "employee_id" UUID,
    "booking_number" VARCHAR(50) NOT NULL,
    "event_name" VARCHAR(255) NOT NULL,
    "event_date" TIMESTAMPTZ(6) NOT NULL,
    "event_end_date" TIMESTAMPTZ(6),
    "guest_count" INTEGER NOT NULL DEFAULT 1,
    "kids_count" INTEGER DEFAULT 0,
    "status" "booking_status" DEFAULT 'pending',
    "package_details" JSONB,
    "total_amount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "deposit_amount" DECIMAL(10,2) DEFAULT 0,
    "deposit_paid" BOOLEAN DEFAULT false,
    "deposit_paid_at" TIMESTAMPTZ(6),
    "balance_amount" DECIMAL(10,2) DEFAULT 0,
    "special_requests" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "confirmed_at" TIMESTAMPTZ(6),
    "cancelled_at" TIMESTAMPTZ(6),
    "cancellation_reason" TEXT,

    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_credits" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "customer_id" UUID NOT NULL,
    "source_session_id" UUID,
    "initial_amount" DECIMAL(10,2) NOT NULL,
    "remaining_amount" DECIMAL(10,2) NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "is_used" BOOLEAN DEFAULT false,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_credits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "line_id" VARCHAR(255),
    "email" VARCHAR(255),
    "notes" TEXT,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dynamic_permissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "permission_name" VARCHAR(200) NOT NULL,
    "permission_identifier" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "category" VARCHAR(50) NOT NULL DEFAULT 'general',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dynamic_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dynamic_roles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "role_name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dynamic_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employees" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "pin_code" TEXT,
    "password" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "role" TEXT DEFAULT 'staff',

    CONSTRAINT "employees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "unit" "inventory_unit" NOT NULL,
    "current_stock" DECIMAL(10,3) NOT NULL DEFAULT 0,
    "minimum_stock" DECIMAL(10,3) DEFAULT 0,
    "maximum_stock" DECIMAL(10,3),
    "unit_cost" DECIMAL(10,2),
    "supplier_name" VARCHAR(255),
    "supplier_contact" VARCHAR(255),
    "notes" TEXT,
    "is_active" BOOLEAN DEFAULT true,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kids" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "customer_id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "birthdate" DATE,
    "allergies" TEXT[],
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kids_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "category_id" UUID NOT NULL,
    "description" TEXT,
    "image_url" TEXT,
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "menu_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_id" UUID NOT NULL,
    "menu_item_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit_price" DOUBLE PRECISION NOT NULL,
    "subtotal" DOUBLE PRECISION NOT NULL,
    "kitchen_status" "KitchenStatus" NOT NULL DEFAULT 'PENDING',
    "kitchen_started_at" TIMESTAMP(3),
    "kitchen_ready_at" TIMESTAMP(3),
    "modifiers" JSONB,
    "special_instructions" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "table_id" UUID,
    "customer_id" UUID,
    "employee_id" UUID NOT NULL,
    "order_number" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
    "sub_total" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "tax_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "service_charge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "discount_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "final_total" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "credit_used_amount" DECIMAL(10,2) DEFAULT 0,
    "payment_method" "payment_method",
    "amount_paid" DECIMAL(10,2),
    "change_amount" DECIMAL(10,2),

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "permission_name" TEXT NOT NULL,
    "permission_identifier" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL DEFAULT 'general',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "play_area_qrcodes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" VARCHAR(20) NOT NULL,
    "play_area_id" UUID NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'generated',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "checkin_time" TIMESTAMPTZ(6),
    "checkout_time" TIMESTAMPTZ(6),
    "duration_minutes" INTEGER,

    CONSTRAINT "play_area_qrcodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "play_areas" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(255) NOT NULL,
    "area_type" "play_area_type" NOT NULL,
    "description" TEXT,
    "capacity" INTEGER NOT NULL DEFAULT 20,
    "current_count" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN DEFAULT true,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "play_areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "play_packages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "price" DECIMAL(10,2) NOT NULL,
    "duration_minutes" INTEGER,
    "credit_conversion_amount" DECIMAL(10,2) NOT NULL,
    "is_active" BOOLEAN DEFAULT true,
    "area_type" "play_area_type",
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "play_packages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "play_session_kids" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "play_session_id" UUID NOT NULL,
    "kid_id" UUID NOT NULL,
    "play_package_id" UUID,
    "tracker_id" VARCHAR(50) NOT NULL,
    "qr_code_data" TEXT NOT NULL,
    "check_in_time" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "check_out_time" TIMESTAMPTZ(6),
    "expected_check_out_time" TIMESTAMPTZ(6),
    "overtime_minutes" INTEGER DEFAULT 0,
    "overtime_fee" DECIMAL(10,2) DEFAULT 0,
    "package_price" DECIMAL(10,2) DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "area_id" UUID,

    CONSTRAINT "play_session_kids_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "play_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "customer_id" UUID NOT NULL,
    "status" "play_session_status" DEFAULT 'active',
    "total_amount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(6),
    "check_out_time" TIMESTAMPTZ(6),
    "actual_check_out_time" TIMESTAMPTZ(6),
    "overtime_minutes" INTEGER DEFAULT 0,
    "overtime_fee" DECIMAL(10,2) DEFAULT 0,

    CONSTRAINT "play_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recipes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "menu_item_id" UUID NOT NULL,
    "inventory_item_id" UUID NOT NULL,
    "quantity_used" DECIMAL(10,3) NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recipes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_dynamic_permissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_dynamic_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "role_name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_transactions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "inventory_item_id" UUID NOT NULL,
    "transaction_type" "stock_transaction_type" NOT NULL,
    "quantity" DECIMAL(10,3) NOT NULL,
    "previous_stock" DECIMAL(10,3) NOT NULL,
    "new_stock" DECIMAL(10,3) NOT NULL,
    "unit_cost" DECIMAL(10,2),
    "total_cost" DECIMAL(10,2),
    "reference_id" UUID,
    "reference_type" VARCHAR(50),
    "notes" TEXT,
    "created_by" UUID,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tables" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "seats" INTEGER NOT NULL DEFAULT 4,
    "status" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "qr_code_data" TEXT,

    CONSTRAINT "tables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_dynamic_roles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_dynamic_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_order_counters" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "date_part" VARCHAR(10) NOT NULL,
    "sequence" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_order_counters_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_booking_payments_booking_id" ON "booking_payments"("booking_id");

-- CreateIndex
CREATE INDEX "idx_booking_payments_created_at" ON "booking_payments"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "bookings_booking_number_key" ON "bookings"("booking_number");

-- CreateIndex
CREATE INDEX "idx_bookings_booking_number" ON "bookings"("booking_number");

-- CreateIndex
CREATE INDEX "idx_bookings_created_at" ON "bookings"("created_at");

-- CreateIndex
CREATE INDEX "idx_bookings_customer_id" ON "bookings"("customer_id");

-- CreateIndex
CREATE INDEX "idx_bookings_employee_id" ON "bookings"("employee_id");

-- CreateIndex
CREATE INDEX "idx_bookings_event_date" ON "bookings"("event_date");

-- CreateIndex
CREATE INDEX "idx_bookings_status" ON "bookings"("status");

-- CreateIndex
CREATE INDEX "idx_customer_credits_customer_id" ON "customer_credits"("customer_id");

-- CreateIndex
CREATE INDEX "idx_customer_credits_expires_at" ON "customer_credits"("expires_at");

-- CreateIndex
CREATE INDEX "idx_customer_credits_is_used" ON "customer_credits"("is_used");

-- CreateIndex
CREATE INDEX "idx_customer_credits_source_session_id" ON "customer_credits"("source_session_id");

-- CreateIndex
CREATE UNIQUE INDEX "customers_phone_key" ON "customers"("phone");

-- CreateIndex
CREATE INDEX "idx_customers_line_id" ON "customers"("line_id");

-- CreateIndex
CREATE INDEX "idx_customers_phone" ON "customers"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "dynamic_permissions_permission_identifier_key" ON "dynamic_permissions"("permission_identifier");

-- CreateIndex
CREATE INDEX "idx_dynamic_permissions_category" ON "dynamic_permissions"("category");

-- CreateIndex
CREATE INDEX "idx_dynamic_permissions_identifier" ON "dynamic_permissions"("permission_identifier");

-- CreateIndex
CREATE UNIQUE INDEX "dynamic_roles_role_name_key" ON "dynamic_roles"("role_name");

-- CreateIndex
CREATE INDEX "idx_dynamic_roles_name" ON "dynamic_roles"("role_name");

-- CreateIndex
CREATE UNIQUE INDEX "employees_username_key" ON "employees"("username");

-- CreateIndex
CREATE INDEX "idx_inventory_items_current_stock" ON "inventory_items"("current_stock");

-- CreateIndex
CREATE INDEX "idx_inventory_items_is_active" ON "inventory_items"("is_active");

-- CreateIndex
CREATE INDEX "idx_inventory_items_name" ON "inventory_items"("name");

-- CreateIndex
CREATE INDEX "idx_kids_customer_id" ON "kids"("customer_id");

-- CreateIndex
CREATE UNIQUE INDEX "orders_order_number_key" ON "orders"("order_number");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_permission_identifier_key" ON "permissions"("permission_identifier");

-- CreateIndex
CREATE INDEX "permissions_category_idx" ON "permissions"("category");

-- CreateIndex
CREATE INDEX "permissions_permission_identifier_idx" ON "permissions"("permission_identifier");

-- CreateIndex
CREATE UNIQUE INDEX "play_area_qrcodes_code_key" ON "play_area_qrcodes"("code");

-- CreateIndex
CREATE INDEX "idx_play_area_qrcodes_checkin_time" ON "play_area_qrcodes"("checkin_time");

-- CreateIndex
CREATE INDEX "idx_play_area_qrcodes_checkout_time" ON "play_area_qrcodes"("checkout_time");

-- CreateIndex
CREATE INDEX "idx_play_area_qrcodes_code" ON "play_area_qrcodes"("code");

-- CreateIndex
CREATE INDEX "idx_play_area_qrcodes_play_area_id" ON "play_area_qrcodes"("play_area_id");

-- CreateIndex
CREATE INDEX "idx_play_area_qrcodes_status" ON "play_area_qrcodes"("status");

-- CreateIndex
CREATE INDEX "idx_play_areas_area_type" ON "play_areas"("area_type");

-- CreateIndex
CREATE INDEX "idx_play_areas_is_active" ON "play_areas"("is_active");

-- CreateIndex
CREATE INDEX "idx_play_packages_is_active" ON "play_packages"("is_active");

-- CreateIndex
CREATE INDEX "idx_play_packages_area_type" ON "play_packages"("area_type");

-- CreateIndex
CREATE UNIQUE INDEX "play_session_kids_tracker_id_key" ON "play_session_kids"("tracker_id");

-- CreateIndex
CREATE INDEX "idx_play_session_kids_area_id" ON "play_session_kids"("area_id");

-- CreateIndex
CREATE INDEX "idx_play_session_kids_check_in_time" ON "play_session_kids"("check_in_time");

-- CreateIndex
CREATE INDEX "idx_play_session_kids_check_out_time" ON "play_session_kids"("check_out_time");

-- CreateIndex
CREATE INDEX "idx_play_session_kids_kid_id" ON "play_session_kids"("kid_id");

-- CreateIndex
CREATE INDEX "idx_play_session_kids_session_id" ON "play_session_kids"("play_session_id");

-- CreateIndex
CREATE INDEX "idx_play_session_kids_tracker_id" ON "play_session_kids"("tracker_id");

-- CreateIndex
CREATE INDEX "idx_play_sessions_created_at" ON "play_sessions"("created_at");

-- CreateIndex
CREATE INDEX "idx_play_sessions_customer_id" ON "play_sessions"("customer_id");

-- CreateIndex
CREATE INDEX "idx_play_sessions_status" ON "play_sessions"("status");

-- CreateIndex
CREATE INDEX "idx_recipes_inventory_item_id" ON "recipes"("inventory_item_id");

-- CreateIndex
CREATE INDEX "idx_recipes_menu_item_id" ON "recipes"("menu_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "recipes_menu_item_id_inventory_item_id_key" ON "recipes"("menu_item_id", "inventory_item_id");

-- CreateIndex
CREATE INDEX "idx_role_dynamic_permissions_role" ON "role_dynamic_permissions"("role_id");

-- CreateIndex
CREATE UNIQUE INDEX "role_dynamic_permissions_role_id_permission_id_key" ON "role_dynamic_permissions"("role_id", "permission_id");

-- CreateIndex
CREATE INDEX "role_permissions_permission_id_idx" ON "role_permissions"("permission_id");

-- CreateIndex
CREATE INDEX "role_permissions_role_id_idx" ON "role_permissions"("role_id");

-- CreateIndex
CREATE UNIQUE INDEX "role_permissions_role_id_permission_id_key" ON "role_permissions"("role_id", "permission_id");

-- CreateIndex
CREATE UNIQUE INDEX "roles_role_name_key" ON "roles"("role_name");

-- CreateIndex
CREATE INDEX "roles_role_name_idx" ON "roles"("role_name");

-- CreateIndex
CREATE INDEX "idx_stock_transactions_created_at" ON "stock_transactions"("created_at");

-- CreateIndex
CREATE INDEX "idx_stock_transactions_inventory_item_id" ON "stock_transactions"("inventory_item_id");

-- CreateIndex
CREATE INDEX "idx_stock_transactions_reference" ON "stock_transactions"("reference_id", "reference_type");

-- CreateIndex
CREATE INDEX "idx_stock_transactions_type" ON "stock_transactions"("transaction_type");

-- CreateIndex
CREATE UNIQUE INDEX "tables_name_key" ON "tables"("name");

-- CreateIndex
CREATE INDEX "idx_user_dynamic_roles_user" ON "user_dynamic_roles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_dynamic_roles_user_id_role_id_key" ON "user_dynamic_roles"("user_id", "role_id");

-- CreateIndex
CREATE INDEX "user_roles_role_id_idx" ON "user_roles"("role_id");

-- CreateIndex
CREATE INDEX "user_roles_user_id_idx" ON "user_roles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_roles_user_id_role_id_key" ON "user_roles"("user_id", "role_id");

-- CreateIndex
CREATE UNIQUE INDEX "daily_order_counters_date_part_key" ON "daily_order_counters"("date_part");

-- CreateIndex
CREATE INDEX "daily_order_counters_date_part_idx" ON "daily_order_counters"("date_part");

-- AddForeignKey
ALTER TABLE "booking_payments" ADD CONSTRAINT "booking_payments_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "booking_payments" ADD CONSTRAINT "booking_payments_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "customer_credits" ADD CONSTRAINT "customer_credits_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "customer_credits" ADD CONSTRAINT "fk_customer_credits_source_session" FOREIGN KEY ("source_session_id") REFERENCES "play_sessions"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "kids" ADD CONSTRAINT "kids_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "menu_items" ADD CONSTRAINT "menu_items_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_menu_item_id_fkey" FOREIGN KEY ("menu_item_id") REFERENCES "menu_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_table_id_fkey" FOREIGN KEY ("table_id") REFERENCES "tables"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "play_area_qrcodes" ADD CONSTRAINT "play_area_qrcodes_play_area_id_fkey" FOREIGN KEY ("play_area_id") REFERENCES "play_areas"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "play_session_kids" ADD CONSTRAINT "play_session_kids_area_id_fkey" FOREIGN KEY ("area_id") REFERENCES "play_areas"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "play_session_kids" ADD CONSTRAINT "play_session_kids_kid_id_fkey" FOREIGN KEY ("kid_id") REFERENCES "kids"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "play_session_kids" ADD CONSTRAINT "play_session_kids_play_package_id_fkey" FOREIGN KEY ("play_package_id") REFERENCES "play_packages"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "play_session_kids" ADD CONSTRAINT "play_session_kids_play_session_id_fkey" FOREIGN KEY ("play_session_id") REFERENCES "play_sessions"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "play_sessions" ADD CONSTRAINT "play_sessions_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "recipes" ADD CONSTRAINT "recipes_inventory_item_id_fkey" FOREIGN KEY ("inventory_item_id") REFERENCES "inventory_items"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "recipes" ADD CONSTRAINT "recipes_menu_item_id_fkey" FOREIGN KEY ("menu_item_id") REFERENCES "menu_items"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "role_dynamic_permissions" ADD CONSTRAINT "role_dynamic_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "dynamic_permissions"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "role_dynamic_permissions" ADD CONSTRAINT "role_dynamic_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "dynamic_roles"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transactions" ADD CONSTRAINT "stock_transactions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "stock_transactions" ADD CONSTRAINT "stock_transactions_inventory_item_id_fkey" FOREIGN KEY ("inventory_item_id") REFERENCES "inventory_items"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_dynamic_roles" ADD CONSTRAINT "user_dynamic_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "dynamic_roles"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_dynamic_roles" ADD CONSTRAINT "user_dynamic_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;
