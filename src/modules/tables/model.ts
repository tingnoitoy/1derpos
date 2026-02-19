// Tables Model - Validation schemas for table management
import { t } from "elysia";

export const TableModel = {
  // Request models
  createTableBody: t.Object({
    name: t.String({ minLength: 1 }),
    seats: t.Optional(t.Integer({ minimum: 1 })),
    status: t.Optional(t.Union([
      t.Literal("available"),
      t.Literal("occupied"),
      t.Literal("reserved"),
      t.Literal("maintenance")
    ])),
    qr_code_data: t.Optional(t.String()),
    notes: t.Optional(t.String()),
  }),

  updateTableBody: t.Object({
    name: t.Optional(t.String({ minLength: 1 })),
    seats: t.Optional(t.Integer({ minimum: 1 })),
    status: t.Optional(t.Union([
      t.Literal("available"),
      t.Literal("occupied"),
      t.Literal("reserved"),
      t.Literal("maintenance")
    ])),
    qr_code_data: t.Optional(t.String()),
    notes: t.Optional(t.String()),
  }),

  updateTableStatusBody: t.Object({
    status: t.Union([
      t.Literal("available"),
      t.Literal("occupied"),
      t.Literal("reserved"),
      t.Literal("maintenance")
    ]),
  }),

  idParam: t.Object({
    id: t.String(),
  }),

  // Response models
  tableResponse: t.Object({
    success: t.Boolean(),
    data: t.Object({
      id: t.String(),
      name: t.String(),
      seats: t.Integer(),
      status: t.Union([
        t.Literal("available"),
        t.Literal("occupied"),
        t.Literal("reserved"),
        t.Literal("maintenance")
      ]),
      qr_code_data: t.Union([t.String(), t.Null()]),
      notes: t.Union([t.String(), t.Null()]),
      created_at: t.String(),
      updated_at: t.String(),
    }),
    message: t.Optional(t.String()),
  }),

  tablesResponse: t.Object({
    success: t.Boolean(),
    data: t.Array(
      t.Object({
        id: t.String(),
        name: t.String(),
        seats: t.Integer(),
        status: t.Union([
          t.Literal("available"),
          t.Literal("occupied"),
          t.Literal("reserved"),
          t.Literal("maintenance")
        ]),
        qr_code_data: t.Union([t.String(), t.Null()]),
        notes: t.Union([t.String(), t.Null()]),
        created_at: t.String(),
        updated_at: t.String(),
      })
    ),
    count: t.Integer(),
  }),

  // Error response models
  errorResponse: t.Object({
    success: t.Boolean(),
    error: t.String(),
    message: t.String(),
  }),
};

// Export TypeScript types from the models for use in services
export type CreateTableBody = typeof TableModel.createTableBody.static;
export type UpdateTableBody = typeof TableModel.updateTableBody.static;
export type UpdateTableStatusBody = typeof TableModel.updateTableStatusBody.static;
export type IdParam = typeof TableModel.idParam.static;
