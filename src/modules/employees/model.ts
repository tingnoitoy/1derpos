// Employees Model - Validation schemas for employees management
import { t } from "elysia";

export const EmployeesModel = {
  // Request models
  createEmployeeBody: t.Object({
    name: t.String({ minLength: 2 }),
    pin_code: t.String({ minLength: 4 }),
    role: t.Union([
      t.Literal("admin"),
      t.Literal("cashier"),
      t.Literal("staff"),
      t.Literal("kitchen")
    ]),
    is_active: t.Optional(t.Boolean()),
  }),

  updateEmployeeBody: t.Object({
    name: t.Optional(t.String({ minLength: 2 })),
    role: t.Optional(t.Union([
      t.Literal("admin"),
      t.Literal("cashier"),
      t.Literal("staff"),
      t.Literal("kitchen")
    ])),
    is_active: t.Optional(t.Boolean()),
  }),

  updateEmployeeStatusBody: t.Object({
    is_active: t.Boolean(),
  }),

  updatePinBody: t.Object({
    current_pin: t.String({ minLength: 4 }),
    new_pin: t.String({ minLength: 4 }),
  }),

  resetPinBody: t.Object({
    currentPin: t.String({ minLength: 4 }),
    newPin: t.String({ minLength: 4 }),
  }),

  employeeIdParam: t.Object({
    id: t.String(),
  }),

  // Response models
  employeeResponse: t.Object({
    success: t.Boolean(),
    data: t.Object({
      id: t.String(),
      name: t.String(),
      role: t.Union([
        t.Literal("admin"),
        t.Literal("cashier"),
        t.Literal("staff"),
        t.Literal("kitchen")
      ]),
      is_active: t.Boolean(),
      created_at: t.String(),
      updated_at: t.String(),
    }),
    message: t.Optional(t.String()),
  }),

  employeesResponse: t.Object({
    success: t.Boolean(),
    data: t.Array(
      t.Object({
        id: t.String(),
        name: t.String(),
        role: t.Union([
          t.Literal("admin"),
          t.Literal("cashier"),
          t.Literal("staff"),
          t.Literal("kitchen")
        ]),
        is_active: t.Boolean(),
        created_at: t.String(),
        updated_at: t.String(),
      })
    ),
    count: t.Integer(),
    total: t.Optional(t.Integer()),
    page: t.Optional(t.Integer()),
    limit: t.Optional(t.Integer()),
  }),

  rolesResponse: t.Object({
    success: t.Boolean(),
    data: t.Array(
      t.Union([
        t.Literal("admin"),
        t.Literal("cashier"),
        t.Literal("staff"),
        t.Literal("kitchen")
      ])
    ),
  }),

  // Error response models
  errorResponse: t.Object({
    success: t.Boolean(),
    error: t.String(),
    message: t.String(),
  }),
};

// Export TypeScript types from the models for use in services
export type CreateEmployeeBody = typeof EmployeesModel.createEmployeeBody.static;
export type UpdateEmployeeBody = typeof EmployeesModel.updateEmployeeBody.static;
export type UpdateEmployeeStatusBody = typeof EmployeesModel.updateEmployeeStatusBody.static;
export type UpdatePinBody = typeof EmployeesModel.updatePinBody.static;
export type ResetPinBody = typeof EmployeesModel.resetPinBody.static;
export type EmployeeIdParam = typeof EmployeesModel.employeeIdParam.static;
