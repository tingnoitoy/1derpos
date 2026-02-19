// Auth Model - Validation schemas for authentication
import { t } from "elysia";

export const AuthModel = {
  // Request models
  loginBody: t.Object({
    username: t.String({ minLength: 3, maxLength: 50 }),
    password: t.String({ minLength: 6 }),
  }),

  createEmployeeBody: t.Object({
    name: t.String({ minLength: 2 }),
    username: t.String({ minLength: 3, maxLength: 50 }),
    password: t.String({ minLength: 6 }),
    role: t.Union([
      t.Literal("admin"),
      t.Literal("cashier"),
      t.Literal("kitchen"),
      t.Literal("staff"),
      t.String() // Allow arbitrary string for dynamic roles
    ]),
  }),

  updateEmployeeBody: t.Object({
    name: t.Optional(t.String({ minLength: 2 })),
    username: t.Optional(t.String({ minLength: 3, maxLength: 50 })),
    password: t.Optional(t.String({ minLength: 6 })),
    role: t.Optional(
      t.Union([
        t.Literal("admin"),
        t.Literal("cashier"),
        t.Literal("kitchen"),
        t.Literal("staff"),
        t.String() // Allow arbitrary string for dynamic roles
      ]),
    ),
    is_active: t.Optional(t.Boolean()),
  }),

  paramsEmployeeId: t.Object({
    id: t.String(),
  }),

  paramsPermissionId: t.Object({
    id: t.String(),
  }),

  // Response models
  employeeResponse: t.Object({
    success: t.Boolean(),
    employee: t.Object({
      id: t.String(),
      name: t.String(),
      username: t.String(),
      role: t.String(), // Changed from union to string for compatibility
      is_active: t.Boolean(),
      created_at: t.String(),
      updated_at: t.String(),
    }),
  }),

  loginResponse: t.Object({
    success: t.Boolean(),
    token: t.String(),
    employee: t.Object({
      id: t.String(),
      name: t.String(),
      username: t.String(),
      role: t.String(), // Changed from union to string
      is_active: t.Boolean(),
      created_at: t.String(),
      updated_at: t.String(),
    }),
  }),

  employeesResponse: t.Object({
    success: t.Boolean(),
    employees: t.Array(
      t.Object({
        id: t.String(),
        name: t.String(),
        username: t.String(),
        role: t.String(), // Changed from union to string
        is_active: t.Boolean(),
        created_at: t.String(),
        updated_at: t.String(),
      }),
    ),
    count: t.Number(),
  }),

  // Permission models
  permissionResponse: t.Object({
    success: t.Boolean(),
    permissions: t.Array(
      t.Object({
        id: t.String(),
        name: t.String(),
        description: t.String(),
        page_identifier: t.String(),
        created_at: t.String(),
      }),
    ),
    count: t.Number(),
  }),

  singlePermissionResponse: t.Object({
    success: t.Boolean(),
    permission: t.Object({
      id: t.String(),
      name: t.String(),
      description: t.String(),
      page_identifier: t.String(),
      created_at: t.String(),
    }),
    message: t.String(),
  }),

  rolePermissionBody: t.Object({
    role: t.String(), // Allowed any string
    permission_ids: t.Array(t.String()),
  }),

  createPermissionBody: t.Object({
    name: t.String({ minLength: 2 }),
    description: t.String(),
    page_identifier: t.String({ minLength: 2 }),
  }),

  updatePermissionBody: t.Object({
    name: t.Optional(t.String({ minLength: 2 })),
    description: t.Optional(t.String()),
    page_identifier: t.Optional(t.String({ minLength: 2 })),
  }),

  rolePermissionResponse: t.Object({
    success: t.Boolean(),
    message: t.String(),
  }),

  // Error response models
  errorResponse: t.Object({
    success: t.Boolean(),
    error: t.String(),
    message: t.String(),
  }),
};

// Export TypeScript types from the models for use in services
export type LoginBody = typeof AuthModel.loginBody.static;
export type CreateEmployeeBody = typeof AuthModel.createEmployeeBody.static;
export type UpdateEmployeeBody = typeof AuthModel.updateEmployeeBody.static;
export type ParamsEmployeeId = typeof AuthModel.paramsEmployeeId.static;
export type ParamsPermissionId = typeof AuthModel.paramsPermissionId.static;
export type EmployeeResponse = typeof AuthModel.employeeResponse.static;
export type LoginResponse = typeof AuthModel.loginResponse.static;
export type CreatePermissionBody = typeof AuthModel.createPermissionBody.static;
export type UpdatePermissionBody = typeof AuthModel.updatePermissionBody.static;
export type SinglePermissionResponse =
  typeof AuthModel.singlePermissionResponse.static;
