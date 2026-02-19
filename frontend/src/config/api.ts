// API Base URL
// Use environment variable if provided, otherwise fallback to relative /api path
// Relative paths ensure it works regardless of the domain/IP used to access the app
// Use current origin for API calls to avoid localhost:3000 hardcoding issues
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

// API Endpoints
export const API_ENDPOINTS = {
  // Auth
  AUTH: {
    LOGIN: "/auth/login",
    REGISTER: "/auth/register",
    LOGOUT: "/auth/logout",
    ME: "/auth/me",
    REFRESH: "/auth/refresh",
  },

  // Customers
  CUSTOMERS: {
    LIST: "/customers",
    GET: (id: string) => `/customers/${id}`,
    CREATE: "/customers",
    UPDATE: (id: string) => `/customers/${id}`,
    DELETE: (id: string) => `/customers/${id}`,
    SEARCH: "/customers/search",
    CREDIT: (id: string) => `/customers/${id}/credit`,
  },

  // Play Area
  PLAY_AREA: {
    LIST: "/play",
    GET: (id: string) => `/play/${id}`,
    CHECK_IN: "/play/check-in",
    CHECK_OUT: (id: string) => `/play/${id}/check-out`,
    ACTIVE: "/play/active",
    HISTORY: "/play/history",
    NEXT_QR_NUMBER: (areaId: string) => `/play/next-qr-number/${areaId}`,
  },

  // Menu (TODO)
  MENU: {
    LIST: "/menu",
    GET: (id: string) => `/menu/${id}`,
    CREATE: "/menu",
    UPDATE: (id: string) => `/menu/${id}`,
    DELETE: (id: string) => `/menu/${id}`,
    CATEGORIES: "/menu/categories",
  },

  // Orders (TODO)
  ORDERS: {
    LIST: "/orders",
    GET: (id: string) => `/orders/${id}`,
    CREATE: "/orders",
    UPDATE: (id: string) => `/orders/${id}`,
    DELETE: (id: string) => `/orders/${id}`,
    CANCEL: (id: string) => `/orders/${id}/cancel`,
  },

  // Kitchen
  KITCHEN: {
    ORDERS: "/kitchen/orders",
    START: (id: string) => `/kitchen/orders/${id}/start`,
    COMPLETE: (id: string) => `/kitchen/orders/${id}/complete`,
    STATUS: (id: string) => `/kitchen/orders/${id}/status`,
  },

  // Inventory
  INVENTORY: {
    LIST: "/inventory",
    GET: (id: string) => `/inventory/${id}`,
    RECIPES: (menuItemId: string) => `/inventory/recipes/${menuItemId}`,
    SAVE_RECIPE: "/inventory/recipes",
    DELETE_RECIPE: (id: string) => `/inventory/recipes/${id}`,
  },

  // Health Check
  HEALTH: "/health",
};

// Helper function to build full URL
export const buildUrl = (endpoint: string): string => {
  return `${API_BASE_URL}${endpoint}`;
};

// Export configuration
export const config = {
  API_BASE_URL,
  isDevelopment: import.meta.env.DEV,
  isProduction: import.meta.env.PROD,
};

export default config;
