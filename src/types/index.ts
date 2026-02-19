// Type definitions for 1derland POS system

// ============================================================================
// Employee & Auth Types
// ============================================================================

export type EmployeeRole = "admin" | "cashier" | "kitchen" | "staff";

export interface Employee {
  id: string;
  name: string;
  username: string;
  pin_code?: string; // Legacy field, may be null for new accounts
  password?: string;
  role: EmployeeRole;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface AuthPayload {
  employee_id: string;
  name: string;
  role: EmployeeRole;
}

// ============================================================================
// Customer & CRM Types
// ============================================================================

export interface Customer {
  id: string;
  name: string;
  phone: string;
  line_id?: string;
  email?: string;
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Kid {
  id: string;
  customer_id: string;
  name: string;
  birthdate?: Date;
  allergies?: string[];
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

export interface CustomerCredit {
  id: string;
  customer_id: string;
  source_session_id?: string;
  initial_amount: number;
  remaining_amount: number;
  expires_at: Date;
  is_used: boolean;
  created_at: Date;
  updated_at: Date;
}

// ============================================================================
// Play Area Types
// ============================================================================

export interface PlayPackage {
  id: string;
  name: string;
  description?: string;
  price: number;
  duration_minutes?: number; // null = unlimited
  credit_conversion_amount: number;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export type PlaySessionStatus = "active" | "completed" | "cancelled";

export interface PlaySession {
  id: string;
  customer_id: string;
  status: PlaySessionStatus;
  total_amount: number;
  created_at: Date;
  updated_at: Date;
  completed_at?: Date;
}

export interface PlaySessionKid {
  id: string;
  play_session_id: string;
  kid_id: string;
  play_package_id: string;
  tracker_id: string;
  qr_code_data: string;
  check_in_time: Date;
  check_out_time?: Date;
  expected_check_out_time?: Date;
  overtime_minutes: number;
  overtime_fee: number;
  package_price: number;
  created_at: Date;
  updated_at: Date;
}

// ============================================================================
// Menu & POS Types
// ============================================================================

export interface Category {
  id: string;
  name: string;
  description?: string;
  display_order: number;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface MenuItem {
  id: string;
  category_id: string;
  name: string;
  description?: string;
  price: number;
  cost?: number;
  image_url?: string;
  is_available: boolean;
  stock_managed: boolean;
  current_stock: number;
  low_stock_threshold: number;
  display_order: number;
  preparation_time_minutes: number;
  created_at: Date;
  updated_at: Date;
}

export type TableStatus = "available" | "occupied" | "reserved" | "maintenance";

export interface Table {
  id: string;
  name: string;
  seats: number;
  status: TableStatus;
  qr_code_data?: string;
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

// ============================================================================
// Order Types
// ============================================================================

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "paid"
  | "cancelled";
export type PaymentMethod = "cash" | "qr_promptpay" | "card" | "credit";
export type KitchenStatus = "pending" | "preparing" | "ready" | "served";

export interface Order {
  id: string;
  table_id?: string;
  customer_id?: string;
  employee_id: string;
  order_number: string;
  status: OrderStatus;
  sub_total: number;
  tax_amount: number;
  service_charge: number;
  discount_amount: number;
  credit_used_amount: number;
  final_total: number;
  notes?: string;
  created_at: Date;
  updated_at: Date;
  confirmed_at?: Date;
  paid_at?: Date;
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  modifiers?: Record<string, any>;
  special_instructions?: string;
  kitchen_status: KitchenStatus;
  created_at: Date;
  updated_at: Date;
  kitchen_started_at?: Date;
  kitchen_ready_at?: Date;
  served_at?: Date;
}

export interface Payment {
  id: string;
  order_id: string;
  amount: number;
  method: PaymentMethod;
  reference_number?: string;
  notes?: string;
  created_at: Date;
  created_by?: string;
}

// ============================================================================
// Inventory Types
// ============================================================================

export type InventoryUnit =
  | "kg"
  | "g"
  | "l"
  | "ml"
  | "piece"
  | "pack"
  | "bottle"
  | "can"
  | "box";
export type StockTransactionType =
  | "stock_in"
  | "stock_out"
  | "adjustment"
  | "waste"
  | "order_deduction";

export interface InventoryItem {
  id: string;
  name: string;
  description?: string;
  unit: InventoryUnit;
  current_stock: number;
  minimum_stock: number;
  maximum_stock?: number;
  unit_cost?: number;
  supplier_name?: string;
  supplier_contact?: string;
  notes?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Recipe {
  id: string;
  menu_item_id: string;
  inventory_item_id: string;
  quantity_used: number;
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

export interface StockTransaction {
  id: string;
  inventory_item_id: string;
  transaction_type: StockTransactionType;
  quantity: number;
  previous_stock: number;
  new_stock: number;
  unit_cost?: number;
  total_cost?: number;
  reference_id?: string;
  reference_type?: string;
  notes?: string;
  created_by?: string;
  created_at: Date;
}

// ============================================================================
// Booking Types
// ============================================================================

export type BookingStatus =
  | "pending"
  | "confirmed"
  | "cancelled"
  | "completed"
  | "no_show";

export interface Booking {
  id: string;
  customer_id: string;
  employee_id?: string;
  booking_number: string;
  event_name: string;
  event_date: Date;
  event_end_date?: Date;
  guest_count: number;
  kids_count: number;
  status: BookingStatus;
  package_details?: Record<string, any>;
  total_amount: number;
  deposit_amount: number;
  deposit_paid: boolean;
  deposit_paid_at?: Date;
  balance_amount: number;
  special_requests?: string;
  notes?: string;
  created_at: Date;
  updated_at: Date;
  confirmed_at?: Date;
  cancelled_at?: Date;
  cancellation_reason?: string;
}

export interface BookingPayment {
  id: string;
  booking_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_type: string;
  reference_number?: string;
  notes?: string;
  created_at: Date;
  created_by?: string;
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  employee: Omit<Employee, "password" | "pin_code">;
}

export interface FindOrCreateCustomerRequest {
  phone: string;
  name: string;
}

export interface AddKidRequest {
  name: string;
  birthdate?: string;
  allergies?: string[];
  notes?: string;
}

export interface CheckInRequest {
  customer_phone: string;
  kid_ids: string[];
  package_id: string;
}

export interface CheckInResponse {
  session_id: string;
  trackers: {
    kid_id: string;
    kid_name: string;
    tracker_id: string;
    qr_code_data: string;
    package_name: string;
    expected_check_out_time?: Date;
  }[];
  customer_credit_created: {
    credit_id: string;
    amount: number;
    expires_at: Date;
  };
}

export interface CheckOutRequest {
  tracker_id: string;
}

export interface CheckOutResponse {
  kid_name: string;
  parent_name: string;
  check_in_time: Date;
  check_out_time: Date;
  duration_minutes: number;
  overtime_minutes: number;
  overtime_fee: number;
  package_name: string;
}

export interface CreateOrderRequest {
  table_id?: string;
  customer_id?: string;
  items: {
    menu_item_id: string;
    quantity: number;
    modifiers?: Record<string, any>;
    special_instructions?: string;
  }[];
  notes?: string;
}

export interface CheckoutOrderRequest {
  customer_id?: string;
  payment_method: PaymentMethod;
  amount_paid: number;
  use_credits?: boolean;
}

export interface CheckoutOrderResponse {
  order: Order;
  payment: Payment;
  credit_used: number;
  change: number;
  receipt: {
    order_number: string;
    items: OrderItem[];
    sub_total: number;
    credit_used: number;
    final_total: number;
    amount_paid: number;
    change: number;
  };
}

export interface StockInRequest {
  item_id: string;
  quantity: number;
  unit_cost?: number;
  notes?: string;
}

export interface CreateBookingRequest {
  customer_id: string;
  event_name: string;
  event_date: string;
  event_end_date?: string;
  guest_count: number;
  kids_count?: number;
  package_details?: Record<string, any>;
  total_amount: number;
  deposit_amount?: number;
  special_requests?: string;
  notes?: string;
}

// ============================================================================
// Report Types
// ============================================================================

export interface SalesReportParams {
  start_date: string;
  end_date: string;
}

export interface SalesReportResponse {
  summary: {
    total_sales: number;
    total_orders: number;
    total_customers: number;
    average_order_value: number;
  };
  by_category: {
    category_name: string;
    total_sales: number;
    total_items: number;
    percentage: number;
  }[];
  by_payment_method: {
    method: PaymentMethod;
    total: number;
    count: number;
    percentage: number;
  }[];
  play_area_revenue: {
    total_revenue: number;
    total_sessions: number;
    total_kids: number;
    average_per_session: number;
  };
  top_items: {
    menu_item_name: string;
    quantity_sold: number;
    revenue: number;
  }[];
}

export interface CreditUsageReportResponse {
  total_credits_issued: number;
  total_credits_used: number;
  total_credits_expired: number;
  active_credits_value: number;
  credits_by_source: {
    source: string;
    count: number;
    total_amount: number;
    used_amount: number;
  }[];
}

export interface PlayAreaStatsResponse {
  total_kids_checkin: number;
  average_duration_minutes: number;
  peak_hours: {
    hour: number;
    kids_count: number;
  }[];
  popular_packages: {
    package_name: string;
    usage_count: number;
    revenue: number;
  }[];
  overtime_stats: {
    total_overtime_sessions: number;
    total_overtime_minutes: number;
    total_overtime_revenue: number;
  };
}

// ============================================================================
// Error Response
// ============================================================================

export interface ErrorResponse {
  error: string;
  message: string;
  details?: any;
}

// ============================================================================
// Pagination
// ============================================================================

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

// ============================================================================
// Permission Types
// ============================================================================

export interface Permission {
  id: string;
  name: string;
  description: string;
  page_identifier: string;
  created_at: Date;
}

export interface RolePermission {
  id: string;
  role: EmployeeRole;
  permission_id: string;
  created_at: Date;
}

// ============================================================================
// Dynamic RBAC Types
// ============================================================================

export interface DynamicRole {
  id: string;
  role_name: string;
  description: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface DynamicPermission {
  id: string;
  permission_name: string;
  permission_identifier: string;
  description: string;
  category: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface RoleDynamicPermission {
  id: string;
  role_id: string;
  permission_id: string;
  created_at: Date;
}

export interface UserDynamicRole {
  id: string;
  user_id: string;
  role_id: string;
  created_at: Date;
}
