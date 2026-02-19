import { API_BASE_URL, API_ENDPOINTS } from "../config/api";

// Play area types
export interface PlayArea {
  id: string;
  name: string;
  area_type: "small_kids" | "big_kids";
  description?: string;
  capacity: number;
  current_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PlayAreaWithCapacity extends PlayArea {
  available_slots?: number;
  status?: string;
  occupancy_percentage?: number;
}

export interface PlayPackage {
  id: string;
  name: string;
  description?: string;
  price: number;
  duration_minutes?: number;
  credit_conversion_amount: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  area_type?: "small_kids" | "big_kids";
}

export interface PlaySession {
  id: string;
  customer_id: string;
  status: "active" | "completed" | "cancelled";
  total_amount: number;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  kid_name?: string;
  package_name?: string;
  check_in_time?: string;
  remaining_time?: number;
  overtime_fee?: number;
  check_out_time?: string;
}

export interface CustomerPlayHistory {
  id: string;
  customer_id: string;
  check_in_time: string;
  check_out_time?: string;
  package_id: string;
  package_name?: string;
  total_amount: number;
  overtime_fee?: number;
  status: "active" | "completed" | "cancelled";
  created_at: string;
  updated_at: string;
}

export interface ActiveSession {
  id: string;
  tracker_id: string;
  kid_name: string;
  parent_name: string;
  check_in_time: string;
  expected_check_out_time?: string;
  package_name: string;
  package_duration_minutes?: number;
  area_name?: string;
  area_id?: string;
  area_type?: string;
}

export interface CheckInRequest {
  customer_phone: string;
  kid_ids: string[];
  package_id: string;
  area_id?: string;
}

export interface CheckOutRequest {
  tracker_id: string;
}

// Define the structure for the login response from the backend
// This should match what the backend's auth.service.ts returns
type BackendEmployee = {
  id: string;
  name: string;
  role: "admin" | "cashier" | "staff" | "kitchen";
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type LoginApiResponse = {
  token: string;
  employee: BackendEmployee;
};

// Customer types
export type Kid = {
  id: string;
  customer_id: string;
  name: string;
  birthdate: string;
  allergies: string[];
  created_at: string;
  updated_at: string;
};

export type CustomerCredit = {
  id: string;
  customer_id: string;
  amount: number;
  initial_amount?: number;
  remaining_amount?: number;
  expires_at: string;
  created_at: string;
  source_type: string;
  source_id: string;
  is_used?: boolean;
  notes?: string;
};

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  kids?: Kid[];
  credits?: CustomerCredit[];
  total_credits?: number;
  points?: number;
  total_balance?: number;
};

/**
 * Handles the login API call.
 * @param username The employee's username.
 * @param password The employee's password.
 * @returns The login response data including token and employee info.
 */
export const apiLogin = async (
  username: string,
  password: string,
): Promise<LoginApiResponse> => {
  const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.AUTH.LOGIN}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    mode: "cors",
    body: JSON.stringify({ username, password }), // Backend now expects 'username' and 'password'
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({})); // Catch if body is not json
    throw new Error(
      errorData.message ||
      "Login failed. Please check your username and password and try again.",
    );
  }

  return response.json();
};

/**
 * Fetches data from a protected endpoint.
 * @param endpoint The API endpoint to fetch from.
 * @returns The response data.
 */
export const getProtectedData = async <T>(endpoint: string): Promise<T> => {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("No authentication token found.");
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    credentials: "include",
    mode: "cors",
  });

  if (!response.ok) {
    if (response.status === 401) {
      // Handle token expiration or invalid token, e.g., by logging out the user
      window.location.href = "/login"; // Force redirect to login
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to fetch data.");
  }

  return response.json();
};

// Type for the kitchen order items from the backend view
export type KitchenOrderItem = {
  order_item_id: string;
  order_id: string; // Added order_id
  order_number: string;
  table_name: string | null;
  menu_item_id: string; // Added menu_item_id
  menu_item_name: string;
  image_url?: string | null;
  table_id?: string | null;
  category_name: string;
  quantity: number;
  unit_price?: number;
  base_price?: number;
  modifiers: {
    temperature?: "hot" | "cold" | "blended";
    sweetness?: number;
    notes?: string;
    addons?: string[];
  } | null; // JSONB - includes sweetness level for drinks
  special_instructions: string | null;
  kitchen_status: "pending" | "preparing" | "ready";
  order_status: "PENDING" | "CONFIRMED" | "PREPARING" | "READY" | "PAID" | "CANCELLED"; // Added order_status
  total_amount?: number; // Added total_amount
  preparation_time_minutes: number | null;
  created_at: string;
  minutes_since_ordered: number;

  recipe?: string;
  ingredients?: Array<{
    name: string;
    quantity: number;
    unit: string;
  }>;
};

/**
 * Fetches active orders for the kitchen display.
 */
export const getKitchenOrders = async (): Promise<KitchenOrderItem[]> => {
  const response = await getProtectedData<{
    success: boolean;
    data: KitchenOrderItem[];
  }>("/orders/kitchen");
  if (response && response.success) {
    return response.data;
  }
  return [];
};

// Type for available menu items from the backend
export type AvailableMenuItem = {
  menu_item_id: string;
  menu_item_name: string;
  category_id: string; // Added category_id
  category_name: string;
  price: string;
  image_url: string | null;
  description: string | null;
};

export type Category = {
  id: string;
  name: string;
};

/**
 * Fetches all categories.
 */
export const getAllCategories = async (): Promise<Category[]> => {
  const response = await getProtectedData<{
    success: boolean;
    data: Category[];
  }>("/menu/categories");
  if (response && response.success) {
    return response.data;
  }
  return [];
};

/**
 * Creates a new category.
 */
export const createCategory = async (name: string): Promise<any> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/menu/categories`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ name }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to create category");
  }

  return response.json();
};

/**
 * Updates an existing category.
 */
export const updateCategory = async (id: string, name: string): Promise<any> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/menu/categories/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ name }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to update category");
  }

  return response.json();
};

/**
 * Deletes a category.
 */
export const deleteCategory = async (id: string): Promise<any> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/menu/categories/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to delete category");
  }

  return response.json();
};

/**
 * Fetches all available menu items.
 */
export const getAvailableMenu = async (): Promise<AvailableMenuItem[]> => {
  const response = await getProtectedData<{
    success: boolean;
    data: AvailableMenuItem[];
  }>("/menu");
  if (response && response.success) {
    return response.data;
  }
  return [];
};

/**
 * Creates a new menu item.
 */
export const createMenuItem = async (data: any): Promise<any> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/menu`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to create menu item");
  }

  return response.json();
};

/**
 * Updates an existing menu item.
 */
export const updateMenuItem = async (id: string, data: any): Promise<any> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/menu/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to update menu item");
  }

  return response.json();
};

/**
 * Deletes a menu item.
 */
export const deleteMenuItem = async (id: string): Promise<any> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/menu/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to delete menu item");
  }

  return response.json();
};

// Type for the create order payload
export type CreateOrderPayload = {
  table_id?: string;
  customer_id?: string;
  dining_option?: "dine-in" | "takeaway";
  notes?: string;
  items: {
    menu_item_id: string;
    quantity: number;
    modifiers?: {
      temperature?: "hot" | "cold" | "blended";
      sweetness?: number;
      notes?: string;
      addons?: string[];
    };
    special_instructions?: string;
  }[];
  total_amount?: number;
};

/**
 * Creates a new order.
 */
export const createOrder = async (
  payload: CreateOrderPayload,
): Promise<{ success: boolean; message: string; orderId: string }> => {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("No authentication token found.");
  }

  const response = await fetch(`${API_BASE_URL}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    credentials: "include",
    mode: "cors",
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to create order.");
  }

  return response.json();
};

/**
 * Starts preparation of an order item (Kitchen API).
 */
export const startOrderItem = async (
  orderItemId: string,
): Promise<{ success: boolean; message: string }> => {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("No authentication token found.");
  }

  const response = await fetch(
    `${API_BASE_URL}/kitchen/orders/${orderItemId}/start`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      credentials: "include",
      mode: "cors",
    },
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || "Failed to start order item preparation.",
    );
  }

  return response.json();
};

/**
 * Completes preparation of an order item (Kitchen API).
 */
export const completeOrderItem = async (
  orderItemId: string,
): Promise<{ success: boolean; message: string }> => {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("No authentication token found.");
  }

  const response = await fetch(
    `${API_BASE_URL}/kitchen/orders/${orderItemId}/complete`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      credentials: "include",
      mode: "cors",
    },
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || "Failed to complete order item preparation.",
    );
  }

  return response.json();
};

export interface OrderDetailsItem {
  order_item_id: string;
  menu_item_name: string;
  category_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  modifiers: {
    temperature?: "hot" | "cold" | "blended";
    sweetness?: number;
    notes?: string;
    addons?: string[];
  } | null;
  special_instructions: string | null;
}

export interface OrderDetails {
  order_id: string;
  order_number: string;
  table_name: string | null;
  customer_name: string | null;
  status: string;
  sub_total: number;
  tax_amount: number;
  service_charge: number;
  discount_amount: number;
  final_total: number;
  notes: string | null;
  created_at: string;
  items: OrderDetailsItem[];
  payment_method?: string | null;
  amount_paid?: number | null;
  change_amount?: number | null;
}

/**
 * Fetches order details with prices for receipt printing.
 */
export const getOrderDetails = async (
  orderNumber: string,
): Promise<OrderDetails> => {
  const response = await getProtectedData<{
    success: boolean;
    data: OrderDetails;
  }>(`/orders/${orderNumber}/details`);
  if (response && response.success) {
    return response.data;
  }
  throw new Error("Failed to fetch order details");
};

/**
 * Fetches all order items (including completed ones) for the Orders page.
 */
export const getAllOrderItems = async (
  startDate?: string,
  endDate?: string
): Promise<KitchenOrderItem[]> => {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("No authentication token found.");
  }

  let url = `${API_BASE_URL}/orders/all-items`;
  if (startDate && endDate) {
    url += `?startDate=${startDate}&endDate=${endDate}`;
  }

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    credentials: "include",
    mode: "cors",
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to fetch all order items.");
  }

  const data = await response.json();
  return data.data || [];
};

/**
 * Updates the kitchen status of an order item.
 */
export const updateOrderItemStatus = async (
  orderItemId: string,
  status: "pending" | "preparing" | "ready",
): Promise<{ success: boolean; message: string }> => {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("No authentication token found.");
  }

  const response = await fetch(
    `${API_BASE_URL}/kitchen/orders/${orderItemId}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      credentials: "include",
      mode: "cors",
      body: JSON.stringify({ status }),
    },
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to update order item status.");
  }

  return response.json();
};

/**
 * Update basic info (table, notes) of an existing order.
 */
export const updateOrderBasicInfo = async (
  orderId: string,
  payload: { table_id?: string; notes?: string }
): Promise<{ success: boolean; message: string }> => {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("No authentication token found.");
  }

  const response = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    credentials: "include",
    mode: "cors",
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to update order basic info.");
  }

  return response.json();
};

/**
 * Add items to an existing order.
 */
export const addItemsToOrder = async (
  orderId: string,
  items: {
    menu_item_id: string;
    quantity: number;
    modifiers?: any;
    special_instructions?: string;
  }[]
): Promise<{ success: boolean; message: string }> => {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("No authentication token found.");
  }

  const response = await fetch(`${API_BASE_URL}/orders/${orderId}/items`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    credentials: "include",
    mode: "cors",
    body: JSON.stringify({ items }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to add items to order.");
  }

  return response.json();
};

/**
 * Update the quantity of an order item.
 */
export const updateOrderItem = async (
  orderId: string,
  orderItemId: string,
  quantity?: number,
  modifiers?: any
): Promise<{ success: boolean; message: string }> => {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("No authentication token found.");
  }

  const response = await fetch(
    `${API_BASE_URL}/orders/${orderId}/items/${orderItemId}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      credentials: "include",
      mode: "cors",
      body: JSON.stringify({ quantity, modifiers }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to update item quantity.");
  }

  return response.json();
};

/**
 * Remove an item from an order.
 */
export const removeOrderItem = async (
  orderId: string,
  orderItemId: string
): Promise<{ success: boolean; message: string }> => {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("No authentication token found.");
  }

  const response = await fetch(
    `${API_BASE_URL}/orders/${orderId}/items/${orderItemId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      credentials: "include",
      mode: "cors",
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to remove item from order.");
  }

  return response.json();
};

/**
 * Process payment for an order.
 */
export const processPayment = async (
  orderId: string,
  paymentDetails: {
    paymentMethod: string;
    amountTendered: number;
    discount?: number;
  }
): Promise<{ success: boolean; message: string; change: number }> => {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("No authentication token found.");
  }

  const response = await fetch(`${API_BASE_URL}/orders/${orderId}/pay`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    credentials: "include",
    mode: "cors",
    body: JSON.stringify(paymentDetails),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to process payment.");
  }

  return response.json();
};

// Customer API Functions
export const getAllCustomers = async (): Promise<Customer[]> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/customers`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch customers");
  }

  const data = await response.json();
  return data.customers || [];
};

// Alias for backward compatibility
export const getCustomers = getAllCustomers;

export const searchCustomers = async (query: string): Promise<Customer[]> => {
  const token = localStorage.getItem("token");
  const response = await fetch(
    `${API_BASE_URL}/customers/search?q=${encodeURIComponent(query)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error("Failed to search customers");
  }

  const data = await response.json();
  return data.customers || [];
};

export const getCustomerById = async (id: string): Promise<Customer> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/customers/${id}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch customer");
  }

  const data = await response.json();
  return data.customer;
};

export const getCustomerByPhone = async (phone: string): Promise<Customer> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/customers/phone/${phone}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch customer");
  }

  const data = await response.json();
  return data.customer;
};

export const createOrFindCustomer = async (
  phone: string,
  name: string,
): Promise<Customer> => {
  const response = await fetch(`${API_BASE_URL}/customers/find-or-create`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ phone, name }),
  });

  if (!response.ok) {
    throw new Error("Failed to create customer");
  }

  const data = await response.json();
  return data.customer;
};

export const updateCustomer = async (
  id: string,
  data: Partial<Customer>,
): Promise<Customer> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/customers/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error("Failed to update customer");
  }

  const result = await response.json();
  return result.customer;
};

export const addKidToCustomer = async (
  customerId: string,
  kidData: { name: string; birthdate: string; allergies?: string[] },
): Promise<Kid> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/customers/${customerId}/kids`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(kidData),
  });

  if (!response.ok) {
    throw new Error("Failed to add kid");
  }

  const data = await response.json();
  return data.kid;
};

export const getCustomerPlayHistory = async (
  customerId: string,
): Promise<CustomerPlayHistory[]> => {
  const token = localStorage.getItem("token");
  const response = await fetch(
    `${API_BASE_URL}/play/customer/${customerId}/history`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error("Failed to fetch play history");
  }

  const data = await response.json();
  return data.sessions || [];
};

// Credit Management API Functions
export const addCreditToCustomer = async (
  customerId: string,
  amount: number,
  expiresHours?: number,
  sourceType?: string,
  notes?: string,
): Promise<CustomerCredit> => {
  const token = localStorage.getItem("token");
  const response = await fetch(
    `${API_BASE_URL}/customers/${customerId}/credits`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        amount,
        expires_hours: expiresHours || 24,
        source_type: sourceType || "manual",
        notes,
      }),
    },
  );

  if (!response.ok) {
    throw new Error("Failed to add credit");
  }

  const data = await response.json();
  return data.credit;
};

export const updateCreditExpiry = async (
  customerId: string,
  creditId: string,
  expiresAt: string,
): Promise<CustomerCredit> => {
  const token = localStorage.getItem("token");
  const response = await fetch(
    `${API_BASE_URL}/customers/${customerId}/credits/${creditId}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ expires_at: expiresAt }),
    },
  );

  if (!response.ok) {
    throw new Error("Failed to update credit expiry");
  }

  const data = await response.json();
  return data.credit;
};

export const deleteCredit = async (
  customerId: string,
  creditId: string,
): Promise<void> => {
  const token = localStorage.getItem("token");
  const response = await fetch(
    `${API_BASE_URL}/customers/${customerId}/credits/${creditId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error("Failed to delete credit");
  }
};

// Inventory Management API Functions
export interface InventoryItem {
  id: string;
  name: string;
  description?: string;
  unit: string;
  current_stock: number;
  minimum_stock: number;
  maximum_stock?: number;
  unit_cost?: number;
  supplier_name?: string;
  supplier_contact?: string;
  notes?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StockTransaction {
  id: string;
  inventory_item_id: string;
  transaction_type: string;
  quantity: number;
  previous_stock: number;
  new_stock: number;
  unit_cost?: number;
  total_cost?: number;
  reference_id?: string;
  reference_type?: string;
  notes?: string;
  created_by?: string;
  created_at: string;
  employee_name?: string;
  item_name?: string;
}

export const getAllInventoryItems = async (): Promise<InventoryItem[]> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/inventory`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error("Failed to fetch inventory items");
  const data = await response.json();
  return data.items;
};

export const getInventoryItem = async (id: string): Promise<InventoryItem> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/inventory/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error("Failed to fetch inventory item");
  const data = await response.json();
  return data.item;
};

export const createInventoryItem = async (data: {
  name: string;
  description?: string;
  unit: string;
  current_stock: number;
  minimum_stock: number;
  maximum_stock?: number;
  unit_cost?: number;
  supplier_name?: string;
  supplier_contact?: string;
  notes?: string;
}): Promise<InventoryItem> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/inventory`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to create inventory item");
  const result = await response.json();
  return result.item;
};

export const updateInventoryItem = async (
  id: string,
  data: Partial<InventoryItem>,
): Promise<InventoryItem> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/inventory/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to update inventory item");
  const result = await response.json();
  return result.item;
};

export const deleteInventoryItem = async (id: string): Promise<void> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/inventory/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error("Failed to delete inventory item");
};

export const addStock = async (
  id: string,
  quantity: number,
  unitCost?: number,
  notes?: string,
): Promise<StockTransaction> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/inventory/${id}/stock-in`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ quantity, unit_cost: unitCost, notes }),
  });
  if (!response.ok) throw new Error("Failed to add stock");
  const data = await response.json();
  return data.transaction;
};

export const removeStock = async (
  id: string,
  quantity: number,
  notes?: string,
): Promise<StockTransaction> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/inventory/${id}/stock-out`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ quantity, notes }),
  });
  if (!response.ok) throw new Error("Failed to remove stock");
  const data = await response.json();
  return data.transaction;
};

export const adjustStock = async (
  id: string,
  newQuantity: number,
  notes?: string,
): Promise<StockTransaction> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/inventory/${id}/adjust`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ new_quantity: newQuantity, notes }),
  });
  if (!response.ok) throw new Error("Failed to adjust stock");
  const data = await response.json();
  return data.transaction;
};

export const recordWaste = async (
  id: string,
  quantity: number,
  notes?: string,
): Promise<StockTransaction> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/inventory/${id}/waste`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ quantity, notes }),
  });
  if (!response.ok) throw new Error("Failed to record waste");
  const data = await response.json();
  return data.transaction;
};

export const getStockTransactions = async (
  id: string,
  limit?: number,
): Promise<StockTransaction[]> => {
  const token = localStorage.getItem("token");
  const url = limit
    ? `${API_BASE_URL}/inventory/${id}/transactions?limit=${limit}`
    : `${API_BASE_URL}/inventory/${id}/transactions`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error("Failed to fetch transactions");
  const data = await response.json();
  return data.transactions;
};

export const getLowStockItems = async (): Promise<InventoryItem[]> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/inventory/low-stock`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error("Failed to fetch low stock items");
  const data = await response.json();
  return data.items;
};

export const getInventoryValue = async (): Promise<{
  total_items: number;
  total_value: number;
  low_stock_count: number;
}> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/inventory/value`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error("Failed to fetch inventory value");
  const data = await response.json();
  return {
    total_items: data.total_items,
    total_value: data.total_value,
    low_stock_count: data.low_stock_count,
  };
};

// ============================================
// Credit Management Functions
// ============================================

/**
 * Get customer credit balance
 */
export const getCustomerCreditBalance = async (
  customerId: string,
): Promise<{ total_balance: number; credits: CustomerCredit[] }> => {
  const token = localStorage.getItem("token");
  const response = await fetch(
    `${API_BASE_URL}/customers/${customerId}/credits/balance`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  if (!response.ok) throw new Error("Failed to fetch credit balance");
  const data = await response.json();
  return {
    total_balance: data.total_balance,
    credits: data.credits,
  };
};

/**
 * Use credit in order
 */
export const useCreditInOrder = async (
  orderId: string,
  customerId: string,
  creditAmount: number,
): Promise<{ success: boolean; total_used: number }> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/orders/${orderId}/use-credit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      customer_id: customerId,
      credit_amount: creditAmount,
    }),
  });
  if (!response.ok) throw new Error("Failed to use credit");
  const data = await response.json();
  return data;
};

// ============================================
// Play Area Functions
// ============================================

export const getTodayQRCode = async (includeCompleted: boolean = true) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/play/today-qrcodes?include_completed=${includeCompleted}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.json();
};

export const getSalesReports = async (startDate?: string, endDate?: string) => {
  const token = localStorage.getItem("token");
  let url = `${API_BASE_URL}/orders/reports`;

  if (startDate && endDate) {
    url += `?startDate=${startDate}&endDate=${endDate}`;
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error("Failed to fetch sales reports");
  return response.json();
};

export const getPlayDailyReport = async (startDate?: string, endDate?: string) => {
  const token = localStorage.getItem("token");
  let url = `${API_BASE_URL}/play/reports/daily`;

  if (startDate && endDate) {
    url += `?startDate=${startDate}&endDate=${endDate}`;
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.json();
};

/**
 * Get all play areas
 */
export const getPlayAreas = async (): Promise<PlayArea[]> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/play/areas`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error("Failed to fetch play areas");
  const data = await response.json();
  return data.areas || [];
};

/**
 * Get play areas with capacity
 */
export const getPlayAreasCapacity = async (): Promise<
  PlayAreaWithCapacity[]
> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/play/areas/capacity`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error("Failed to fetch play areas capacity");
  const data = await response.json();
  return data.areas || [];
};

/**
 * Get play packages
 */
export const getPlayPackages = async (areaType?: string): Promise<PlayPackage[]> => {
  const token = localStorage.getItem("token");
  const url = areaType
    ? `${API_BASE_URL}/play/packages?area_type=${areaType}`
    : `${API_BASE_URL}/play/packages`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error("Failed to fetch play packages");
  const data = await response.json();
  return data.packages || [];
};

/**
 * Create play package
 */
export const createPlayPackage = async (data: Partial<PlayPackage>): Promise<PlayPackage> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/play/packages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to create play package");
  const result = await response.json();
  return result.package;
};

/**
 * Update play package
 */
export const updatePlayPackage = async (id: string, data: Partial<PlayPackage>): Promise<PlayPackage> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/play/packages/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to update play package");
  const result = await response.json();
  return result.package;
};

/**
 * Check-in to play area
 */
export const playCheckIn = async (
  data: CheckInRequest,
): Promise<{ success: boolean; message?: string }> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/play/check-in`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to check-in");
  const result = await response.json();
  return result;
};

/**
 * Check-in to play area using QR code
 */
export const playCheckInWithQR = async (data: {
  qr_code: string;
  customer_name?: string;
  customer_phone?: string;
  duration_minutes?: number;
  checkin_time?: string;
}): Promise<{ success: boolean; message?: string }> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/play/check-in-qr`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to check-in with QR");
  const result = await response.json();
  return result;
};

/**
 * Check-out from play area
 */
export const playCheckOut = async (
  session_id: string,
): Promise<{ success: boolean; message?: string }> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/play/check-out`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ session_id }),
  });
  if (!response.ok) throw new Error("Failed to check-out");
  const result = await response.json();
  return result;
};

/**
 * Get active play sessions
 */
export const getActivePlaySessions = async (): Promise<ActiveSession[]> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/play/active`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error("Failed to fetch active sessions");
  const data = await response.json();
  return data.sessions || [];
};

/**
 * Get session by tracker ID
 */
export const getSessionByTracker = async (
  tracker_id: string,
): Promise<ActiveSession | null> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/play/tracker/${tracker_id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error("Failed to get session by tracker");
  const data = await response.json();
  return data || null;
};

/**
 * Create a new kid for a customer
 */
export const createKid = async (
  customerId: string,
  data: {
    name: string;
    birthdate?: string;
    allergies?: string[];
  },
): Promise<{ success: boolean; kid?: any; message?: string }> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/customers/${customerId}/kids`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to create kid");
  const result = await response.json();
  return result;
};

// QR Code type definitions
export interface PlayQRCode {
  id: string;
  code: string;
  play_area_id: string;
  package_id?: string;
  customer_name?: string;
  customer_phone?: string;
  is_used: boolean;
  created_at: string;
  updated_at: string;
  package_name?: string;
  area_name?: string;
}

export interface PlayQRCodeCreate {
  code: string;
  play_area_id: string;
  package_id?: string;
  customer_name?: string;
  customer_phone?: string;
}

export interface PlayQRCodeResponse extends PlayQRCodeCreate {
  id: string;
  is_used: boolean;
  created_at: string;
  updated_at: string;
}

export const createPlayAreaQrCode = async (
  code: string,
  playAreaId: string,
  options?: {
    customer_name?: string;
    customer_phone?: string;
    package_id?: string;
    duration_minutes?: number;
  },
): Promise<PlayQRCodeResponse> => {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("Authentication token not found");
  }

  const payload: any = { code, play_area_id: playAreaId };
  if (options?.customer_name) payload.customer_name = options.customer_name;
  if (options?.customer_phone) payload.customer_phone = options.customer_phone;
  if (options?.package_id) payload.package_id = options.package_id;
  if (options?.duration_minutes) payload.duration_minutes = options.duration_minutes;

  const response = await fetch(`${API_BASE_URL}/play/qrcodes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  console.log("API Response status:", response.status);

  if (!response.ok) {
    let errorMessage = "Failed to create QR code in DB";
    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorData.error || errorMessage;
      console.error("API Error:", errorData);
    } catch (parseError) {
      console.error("Failed to parse error response:", parseError);
      errorMessage = `Server error (${response.status})`;
    }
    throw new Error(errorMessage);
  }

  const result = await response.json();
  console.log("QR Code creation successful:", result);

  // Map the response to our interface
  const qrCode: PlayQRCodeResponse = {
    id: result.id,
    code: result.code,
    play_area_id: result.play_area_id,
    package_id: result.package_id,
    customer_name: result.customer_name,
    customer_phone: result.customer_phone,
    is_used: result.is_used,
    created_at: result.created_at,
    updated_at: result.updated_at,
  };

  return qrCode;
};

export const deletePlayAreaQrCode = async (id: string): Promise<any> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/play/qrcodes/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to delete QR code");
  }

  return response.json();
};

/**
 * Get the next available QR code number for an area
 */
export const getNextQRNumber = async (areaId: string): Promise<{ success: boolean; suggestedCode: string; nextNumber: number }> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.PLAY_AREA.NEXT_QR_NUMBER(areaId)}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error("Failed to get next QR number");
  return response.json();
};

/**
 * Find or create a customer
 */
export const findOrCreateCustomer = async (
  phone: string,
  name?: string,
): Promise<{ success: boolean; customer?: any; message?: string }> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/customers/find-or-create`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ phone, name: name || "Guest" }),
  });
  if (!response.ok) throw new Error("Failed to find or create customer");
  const result = await response.json();
  return result;
};

// ============================================
// Table Functions
// ============================================

export interface Table {
  id: string;
  name: string;
  seats: number;
  status: "available" | "occupied" | "reserved" | "maintenance";
  is_active: boolean;
}

/**
 * Get all available tables
 */
export const getTables = async (): Promise<Table[]> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/tables`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error("Failed to fetch tables");
  const data = await response.json();
  return data.data || [];
};

// --- Addon Services ---

export type MenuAddon = {
  id: string;
  name: string;
  price: number;
  is_active: boolean;
};

/**
 * Fetches all menu addons.
 */
export const getAllAddons = async (onlyActive = false): Promise<MenuAddon[]> => {
  const response = await getProtectedData<{
    success: boolean;
    data: MenuAddon[];
  }>(`/menu/addons${onlyActive ? "?active=true" : ""}`);
  if (response && response.success) {
    return response.data;
  }
  return [];
};

/**
 * Creates a new addon.
 */
export const createAddon = async (data: { name: string; price: number; is_active?: boolean }): Promise<any> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/menu/addons`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to create addon");
  }

  return response.json();
};

/**
 * Updates an existing addon.
 */
export const updateAddon = async (id: string, data: { name?: string; price?: number; is_active?: boolean }): Promise<any> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/menu/addons/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to update addon");
  }

  return response.json();
};

/**
 * Deletes an addon.
 */
export const deleteAddon = async (id: string): Promise<any> => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/menu/addons/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to delete addon");
  }

  return response.json();
};
