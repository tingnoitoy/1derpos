/* eslint-disable react-refresh/only-export-components */
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { Box, CircularProgress, Typography } from "@mui/material";
import type { DynamicRole, DynamicPermission } from "../types";
import { API_BASE_URL } from "../config/api";
import { apiLogin } from "../services";

// Define User interface
interface User {
  id: string;
  username: string;
  role: "admin" | "cashier" | "kitchen" | "staff";
  name: string;
  emoji?: string;
  password?: string;
  employee_id?: string;
}

// Interfaces imported from ../../types

interface AuthContextType {
  user: User | null;
  login: (userData: User, token?: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  hasPermission: (page: string) => boolean;
  checkPermission: (page: string) => Promise<boolean>;
  loading: boolean;
  dynamicRoles: DynamicRole[];
  dynamicPermissions: DynamicPermission[];
  allDynamicPermissions: DynamicPermission[];
  userDynamicRoles: DynamicRole[];
  loadDynamicRoles: () => Promise<void>;
  loadDynamicPermissions: () => Promise<void>;
  loadAllDynamicPermissions: () => Promise<void>;
  loadUserDynamicRoles: (userId?: string) => Promise<void>;
  createDynamicRole: (data: {
    role_name: string;
    description: string;
  }) => Promise<void>;
  updateDynamicRole: (
    roleId: string,
    data: { role_name?: string; description?: string },
  ) => Promise<void>;
  deleteDynamicRole: (roleId: string) => Promise<void>;
  createDynamicPermission: (data: {
    permission_name: string;
    permission_identifier: string;
    description: string;
    category?: string;
  }) => Promise<void>;
  updateDynamicPermission: (
    permissionId: string,
    data: { permission_name?: string; description?: string; category?: string },
  ) => Promise<void>;
  deleteDynamicPermission: (permissionId: string) => Promise<void>;
  assignDynamicRole: (roleId: string) => Promise<void>;
  removeDynamicRole: (roleId: string) => Promise<void>;
  updateRolePermissions: (
    roleId: string,
    permissionIds: string[],
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Default role permissions
const defaultRolePermissions: Record<string, string[]> = {
  admin: [
    "home",
    "pos",
    "menu",
    "play-area",
    "bookings",
    "reports",
    "profile",
    "orders",
    "kitchen",
    "members",
    "user-management",
    "permissions",
  ],
  cashier: [
    "home",
    "pos",
    "menu",
    "play-area",
    "bookings",
    "profile",
    "orders",
    "kitchen",
    "members",
  ],
  kitchen: ["home", "menu", "profile", "orders", "kitchen"],
  staff: ["home", "play-area", "menu", "profile", "members", "pos", "kitchen"],
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [dynamicRoles, setDynamicRoles] = useState<DynamicRole[]>([]);
  const [dynamicPermissions, setDynamicPermissions] = useState<
    DynamicPermission[]
  >([]);
  const [allDynamicPermissions, setAllDynamicPermissions] = useState<
    DynamicPermission[]
  >([]);
  const [userDynamicRoles, setUserDynamicRoles] = useState<DynamicRole[]>([]);
  const [dynamicDataLoading, setDynamicDataLoading] = useState(false);

  // Load permissions from API
  const loadPermissions = React.useCallback(
    async (role: string): Promise<string[]> => {
      // Skip API call for cashier role and use default permissions
      if (role === "cashier") {
        return defaultRolePermissions[role] || [];
      }

      // Check if permissions are already loading or loaded
      if (permissionsLoading || permissions.length > 0) {
        return permissions.length > 0
          ? permissions
          : defaultRolePermissions[role] || [];
      }

      setPermissionsLoading(true);
      console.log(`Loading permissions for role: ${role}`);

      try {
        const token = localStorage.getItem("token");
        if (!token) {
          setPermissionsLoading(false);
          return [];
        }

        const response = await fetch(
          `${API_BASE_URL}/auth/permissions/${role}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        if (response.ok) {
          const data = await response.json();
          const permissionsList = data.permissions.map(
            (p: any) => p.page_identifier,
          );
          console.log(
            `Successfully loaded ${permissionsList.length} permissions for ${role}`,
          );
          setPermissionsLoading(false);
          return permissionsList;
        } else {
          // Fallback to default permissions
          console.log(`Using default permissions for ${role}`);
          setPermissionsLoading(false);
          return defaultRolePermissions[role] || [];
        }
      } catch (error) {
        console.error("Error loading permissions:", error);
        console.log(`Using default permissions for ${role} due to error`);
        setPermissionsLoading(false);
        return defaultRolePermissions[role] || [];
      }
    },
    [],
  );

  // Initialize auth state on mount
  useEffect(() => {
    const initAuth = async () => {
      const storedUser = localStorage.getItem("user");
      const token = localStorage.getItem("token");

      console.log("Initializing auth with stored data:", {
        hasUser: !!storedUser,
        hasToken: !!token,
      });

      if (storedUser && token) {
        try {
          const parsedUser = JSON.parse(storedUser);
          setUser(parsedUser);
          console.log("User set from localStorage:", parsedUser);

          // Load permissions for user
          const loadedPermissions = await loadPermissions(parsedUser.role);
          setPermissions(loadedPermissions);
          console.log(
            "Permissions loaded from localStorage:",
            loadedPermissions,
          );

          // Load dynamic roles, permissions and user roles
          await Promise.all([loadDynamicRoles(), loadDynamicPermissions()]);

          // Only load user dynamic roles if we have a user ID
          // If no ID, try to get it from another field or skip
          const userId = parsedUser.id || parsedUser.employee_id;
          if (userId) {
            const userRoles = await loadUserDynamicRoles(userId);

            if (userRoles.length > 0) {
              console.log("Loading permissions for user roles...");
              // Use the new endpoint to get current user's permissions
              loadRolePermissions().then((permissions) => {
                setDynamicPermissions(permissions);
                console.log("User permissions loaded:", permissions);
              });
            }
          } else {
            console.warn("No user ID found, skipping dynamic roles loading");
            console.log("User data:", parsedUser);
          }
        } catch (error) {
          console.error("Error parsing stored user:", error);
          localStorage.removeItem("user");
          localStorage.removeItem("token");
        }
      }
      setLoading(false);
      console.log("Auth initialization complete, loading set to false");
    };

    initAuth();
  }, []);

  // Login function
  const login = async (userData: User, token?: string) => {
    try {
      console.log("Login function called with:", userData);

      // Skip if user is already logged in (to avoid duplicate calls)
      if (user && user.username === userData.username) {
        console.log("User already logged in, skipping login");
        return;
      }

      // If token is not provided, get it from API
      let responseToken = token;
      let fullUserData = userData;

      if (!responseToken) {
        console.log("No token provided, making API call");
        const response = await apiLogin(userData.username, userData.password || "");
        responseToken = response.token;
        // Use the full employee data from the API response which includes id
        fullUserData = {
          id: response.employee.id,
          username: userData.username,
          name: response.employee.name,
          role: response.employee.role,
        };
      } else {
        console.log("Using provided token");
        // If we have a token but no user data, we need to ensure we have an id
        if (!fullUserData.id) {
          // For existing tokens without id, we need to handle this differently
          // This might happen with existing sessions
          console.warn("User data missing id field, this may cause issues");
        }
      }

      // Store token and user data
      if (responseToken) {
        localStorage.setItem("token", responseToken);
      }
      localStorage.setItem("user", JSON.stringify(fullUserData));
      console.log("Token and user stored in localStorage");

      // Ensure user data has both id and employee_id
      const userData2 = {
        ...fullUserData,
        id: fullUserData.id || fullUserData.employee_id || "",
        employee_id: fullUserData.employee_id || fullUserData.id || "",
      };

      // Set user data in context
      setUser(userData2);
      console.log("User set in context with ID:", userData2.id);

      // Load permissions for user
      const loadedPermissions = await loadPermissions(userData2.role);
      setPermissions(loadedPermissions);
      console.log("Static permissions loaded and set");

      // Load dynamic roles, permissions and user roles
      const userId = userData2.id || userData2.employee_id;
      await Promise.all([
        loadDynamicRoles(),
        loadDynamicPermissions(),
        loadUserDynamicRoles(userId),
      ]);
      console.log("Dynamic permissions loaded");

      setLoading(false);
      console.log("Login function completed successfully");
    } catch (error) {
      console.error("Login error:", error);
      setLoading(false);
      throw error;
    }
  };

  // Logout function
  const logout = async () => {
    return new Promise<void>((resolve) => {
      // Clear localStorage first
      localStorage.removeItem("user");
      localStorage.removeItem("token");

      // Update state
      setUser(null);
      setPermissions([]);
      setLoading(false);

      // Use a timeout to ensure state updates are complete
      setTimeout(resolve, 100);
    });
  };

  // Load permissions for a specific role
  // Load current user's role permissions
  const loadRolePermissions = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/auth/my-permissions`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        return data.permissions || [];
      } else {
        throw new Error("Failed to load role permissions");
      }
    } catch (error) {
      console.error("Error loading role permissions:", error);
      return [];
    }
  }, []);

  // Check if user has permission for a page
  const hasPermission = React.useCallback(
    (page: string): boolean => {
      if (!user) return false;

      // Debug logging for all permissions checking
      console.log(`Checking permissions for '${page}' page:`);
      console.log("User:", user);
      console.log("User role:", user.role);
      console.log("User dynamic roles:", userDynamicRoles);
      console.log("Dynamic permissions:", dynamicPermissions);

      // If user has dynamic roles or dynamic role ID, check permissions from those roles
      if (
        userDynamicRoles.length > 0 ||
        (user?.role && user.role.includes("-"))
      ) {
        // Admin with admin legacy role always has access
        if (user.role === "admin") {
          return true;
        }

        // Allow access to basic pages for all authenticated users
        const basicPages = ["home", "profile"];
        if (basicPages.includes(page)) {
          return true;
        }

        // Get user's role IDs
        const userRoleIds =
          userDynamicRoles.length > 0
            ? userDynamicRoles.map((ur) => ur.id)
            : [user.role]; // If roles not loaded yet, use user.role as fallback

        // Check if page matches any of the user's permission identifiers
        const hasDynamicPermission = dynamicPermissions.some(
          (dp) => dp.permission_identifier === page,
        );

        console.log(
          "Available permission identifiers:",
          dynamicPermissions.map((dp) => dp.permission_identifier).join(", "),
        );

        if (hasDynamicPermission) {
          console.log(`✅ User has dynamic permission for page: ${page}`);
          return true;
        } else {
          console.log(`❌ User does NOT have permission for page: ${page}`);
          return false;
        }
      }

      // If permissions are loaded, use them (fallback to static permissions)
      if (permissions.length > 0) {
        console.log(
          `Using static permissions for ${page}:`,
          permissions.includes(page),
        );
        return permissions.includes(page);
      }

      // Fallback to default permissions
      const defaultPerms =
        defaultRolePermissions[user.role]?.includes(page) || false;
      console.log(`Using default permissions for ${page}:`, defaultPerms);

      // For test user fallback
      if (user.id === "c2674d98-7597-4f3b-a8ae-a05d7131ce20") {
        const allowedPages = [
          "pos",
          "menu",
          "orders",
          "kitchen",
          "play-area",
          "bookings",
          "members",
          "home",
          "profile",
        ];
        return allowedPages.includes(page);
      }

      return defaultPerms;
    },
    [user, permissions, userDynamicRoles, dynamicPermissions],
  );

  // Check permission by calling API
  const checkPermission = React.useCallback(
    async (page: string): Promise<boolean> => {
      if (!user) return false;

      // Use the hasPermission function directly as it already checks dynamic permissions
      return hasPermission(page);
    },
    [hasPermission],
  );

  // Dynamic roles and permissions functions
  const loadDynamicRoles = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      console.log("AuthContext: Loading dynamic roles...");
      console.log(
        "AuthContext: Token from localStorage:",
        token ? "exists" : "not found",
      );
      console.log("AuthContext: Current user:", user);
      console.log("AuthContext: User role:", user?.role);
      console.log("AuthContext: Is authenticated:", !!user);
      const response = await fetch(`${API_BASE_URL}/auth/dynamic-roles`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setDynamicRoles(data.roles || []);
        console.log("Loaded dynamic roles:", data.roles);
      } else {
        const errorText = await response.text();
        console.error("API Error:", response.status, errorText);

        // Try to parse as JSON if possible
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { error: errorText };
        }

        throw new Error(
          `Failed to load dynamic roles: ${errorData.error || "Unknown error"}`,
        );
      }
    } catch (error) {
      console.error("Error loading dynamic roles:", error);
    }
  }, []);

  const loadDynamicPermissions = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/auth/my-permissions`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();

        console.log("AAAAA DynamicPermission =>", data);
        setDynamicPermissions(data.permissions || []);
        console.log("Loaded user permissions:", data.permissions);
      } else {
        throw new Error("Failed to load user permissions");
      }
    } catch (error) {
      console.error("Error loading user permissions:", error);
    }
  }, []);

  const loadAllDynamicPermissions = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/auth/dynamic-permissions`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();

        console.log("AAAAA All Dynamic Permissions =>", data);
        setAllDynamicPermissions(data.permissions || []);
        console.log("Loaded all dynamic permissions:", data.permissions);
      } else {
        throw new Error("Failed to load all dynamic permissions");
      }
    } catch (error) {
      console.error("Error loading all dynamic permissions:", error);
    }
  }, []);

  const loadUserDynamicRoles = useCallback(async (userId?: string) => {
    if (!userId) {
      // If no userId provided, try to use current user's ID
      if (user?.id) {
        userId = user.id;
      } else {
        console.log("No user ID available to load dynamic roles");
        return;
      }
    }
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/auth/user-dynamic-roles/${userId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        const data = await response.json();
        setUserDynamicRoles(data.roles || []);
        console.log("Loaded user dynamic roles:", data.roles);
        return data.roles || []; // Return the roles for further processing
      } else {
        // Handle 404 or other errors - user might not have any roles
        console.warn(
          "Failed to load user dynamic roles, user may not have any assigned",
        );
        setUserDynamicRoles([]);
        return []; // Return empty array
      }
    } catch (error) {
      console.error("Error loading user dynamic roles:", error);
      setUserDynamicRoles([]);
      return []; // Return empty array
    }
  }, []);

  // Load role permissions when user changes but permissions aren't loaded yet
  React.useEffect(() => {
    if (user && user.id && dynamicPermissions.length === 0) {
      console.log(
        "User is logged in but permissions not loaded, checking if user has roles...",
      );

      // Check if we already have user roles
      if (userDynamicRoles.length > 0) {
        console.log("User roles already loaded:", userDynamicRoles);

        // Load permissions for each role
        // Load user's permissions directly using the new endpoint
        loadRolePermissions().then((permissions) => {
          setDynamicPermissions(permissions);
          console.log("User permissions loaded:", permissions);
        });
      }
    }
  }, [
    user,
    userDynamicRoles.length,
    dynamicPermissions.length,
    loadRolePermissions,
  ]);

  const createDynamicRole = useCallback(
    async (data: { role_name: string; description: string }) => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(`${API_BASE_URL}/auth/dynamic-roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(data),
        });

        if (response.ok) {
          await loadDynamicRoles();
        } else {
          throw new Error("Failed to create dynamic role");
        }
      } catch (error) {
        console.error("Error creating dynamic role:", error);
        throw error;
      }
    },
    [],
  );

  const updateDynamicRole = useCallback(
    async (
      roleId: string,
      data: { role_name?: string; description?: string },
    ) => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          `${API_BASE_URL}/auth/dynamic-roles/${roleId}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(data),
          },
        );

        if (response.ok) {
          await loadDynamicRoles();
        } else {
          throw new Error("Failed to update dynamic role");
        }
      } catch (error) {
        console.error("Error updating dynamic role:", error);
        throw error;
      }
    },
    [],
  );

  const deleteDynamicRole = useCallback(async (roleId: string) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/auth/dynamic-roles/${roleId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        await loadDynamicRoles();
      } else {
        throw new Error("Failed to delete dynamic role");
      }
    } catch (error) {
      console.error("Error deleting dynamic role:", error);
      throw error;
    }
  }, []);

  const createDynamicPermission = useCallback(
    async (data: {
      permission_name: string;
      permission_identifier: string;
      description: string;
      category?: string;
    }) => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          `${API_BASE_URL}/auth/dynamic-permissions`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(data),
          },
        );

        if (response.ok) {
          await loadAllDynamicPermissions();
        } else {
          throw new Error("Failed to create dynamic permission");
        }
      } catch (error) {
        console.error("Error creating dynamic permission:", error);
        throw error;
      }
    },
    [],
  );

  const updateDynamicPermission = useCallback(
    async (
      permissionId: string,
      data: {
        permission_name?: string;
        description?: string;
        category?: string;
      },
    ) => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          `${API_BASE_URL}/auth/dynamic-permissions/${permissionId}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(data),
          },
        );

        if (response.ok) {
          await loadAllDynamicPermissions();
        } else {
          throw new Error("Failed to update dynamic permission");
        }
      } catch (error) {
        console.error("Error updating dynamic permission:", error);
        throw error;
      }
    },
    [],
  );

  const deleteDynamicPermission = useCallback(async (permissionId: string) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/auth/dynamic-permissions/${permissionId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        await loadAllDynamicPermissions();
      } else {
        throw new Error("Failed to delete dynamic permission");
      }
    } catch (error) {
      console.error("Error deleting dynamic permission:", error);
      throw error;
    }
  }, []);

  const assignDynamicRole = useCallback(
    async (roleId: string) => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          `${API_BASE_URL}/auth/user-dynamic-roles/assign`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ role_id: roleId }),
          },
        );

        if (response.ok) {
          if (user) {
            await loadUserDynamicRoles(user.id);
          }
        } else {
          throw new Error("Failed to assign dynamic role");
        }
      } catch (error) {
        console.error("Error assigning dynamic role:", error);
        throw error;
      }
    },
    [user],
  );

  const removeDynamicRole = useCallback(
    async (roleId: string) => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          `${API_BASE_URL}/auth/user-dynamic-roles/remove`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ role_id: roleId }),
          },
        );

        if (response.ok) {
          if (user) {
            await loadUserDynamicRoles(user.id);
          }
        } else {
          throw new Error("Failed to remove dynamic role");
        }
      } catch (error) {
        console.error("Error removing dynamic role:", error);
        throw error;
      }
    },
    [user],
  );

  const updateRolePermissions = useCallback(
    async (roleId: string, permissionIds: string[]) => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          `${API_BASE_URL}/auth/dynamic-roles/${roleId}/permissions`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ permission_ids: permissionIds }),
          },
        );

        if (response.ok) {
          await loadAllDynamicPermissions();
        } else {
          throw new Error("Failed to update role permissions");
        }
      } catch (error) {
        console.error("Error updating role permissions:", error);
        throw error;
      }
    },
    [],
  );

  const value: AuthContextType = {
    user,
    login,
    logout,
    isAuthenticated: !!user,
    hasPermission,
    checkPermission,
    loading: loading || permissionsLoading || dynamicDataLoading,
    dynamicRoles,
    dynamicPermissions,
    allDynamicPermissions,
    userDynamicRoles,
    loadDynamicRoles,
    loadDynamicPermissions,
    loadAllDynamicPermissions,
    loadUserDynamicRoles,
    createDynamicRole,
    updateDynamicRole,
    deleteDynamicRole,
    createDynamicPermission,
    updateDynamicPermission,
    deleteDynamicPermission,
    assignDynamicRole,
    removeDynamicRole,
    updateRolePermissions,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export default AuthContext;
