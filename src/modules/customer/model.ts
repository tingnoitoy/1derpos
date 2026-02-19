// Customer Model - Validation schemas for customer management
import { t } from "elysia";

export const CustomerModel = {
  // Request models
  findOrCreateBody: t.Object({
    phone: t.String({ minLength: 9, maxLength: 15 }),
    name: t.String({ minLength: 2 }),
  }),

  updateCustomerBody: t.Object({
    name: t.Optional(t.String({ minLength: 2 })),
    phone: t.Optional(t.String({ minLength: 9, maxLength: 15 })),
    line_id: t.Optional(t.String()),
    email: t.Optional(t.String()),
    notes: t.Optional(t.String()),
  }),

  addKidBody: t.Object({
    name: t.String({ minLength: 2 }),
    birthdate: t.Optional(t.String()),
    allergies: t.Optional(t.Array(t.String())),
    notes: t.Optional(t.String()),
  }),

  addCreditBody: t.Object({
    amount: t.Number({ minimum: 0 }),
    expires_hours: t.Optional(t.Number({ minimum: 1 })),
    source_type: t.Optional(t.String()),
    notes: t.Optional(t.String()),
  }),

  updateCreditExpiryBody: t.Object({
    expires_at: t.String(),
  }),

  // Param models
  customerIdParam: t.Object({
    id: t.String(),
  }),

  customerPhoneParam: t.Object({
    phone: t.String(),
  }),

  customerWithCreditIdParam: t.Object({
    id: t.String(),
    credit_id: t.String(),
  }),

  // Query models
  searchCustomersQuery: t.Object({
    q: t.String({ minLength: 1 }),
    limit: t.Optional(t.String()),
  }),

  paginationQuery: t.Object({
    page: t.Optional(t.String()),
    limit: t.Optional(t.String()),
  }),

  // Response models
  customerResponse: t.Object({
    success: t.Boolean(),
    customer: t.Object({
      id: t.String(),
      name: t.String(),
      phone: t.String(),
      line_id: t.Nullable(t.String()),
      email: t.Nullable(t.String()),
      notes: t.Nullable(t.String()),
      created_at: t.String(),
      updated_at: t.String(),
    }),
  }),

  customerWithKidsResponse: t.Object({
    success: t.Boolean(),
    customer: t.Object({
      id: t.String(),
      name: t.String(),
      phone: t.String(),
      line_id: t.Nullable(t.String()),
      email: t.Nullable(t.String()),
      notes: t.Nullable(t.String()),
      created_at: t.String(),
      updated_at: t.String(),
    }),
    kids: t.Array(t.Object({
      id: t.String(),
      name: t.String(),
      birthdate: t.Nullable(t.String()),
      allergies: t.Array(t.String()),
      notes: t.Nullable(t.String()),
      created_at: t.String(),
      updated_at: t.String(),
    })),
    credits: t.Array(t.Object({
      id: t.String(),
      customer_id: t.String(),
      source_session_id: t.Nullable(t.String()),
      initial_amount: t.Number(),
      remaining_amount: t.Number(),
      expires_at: t.String(),
      is_used: t.Boolean(),
      created_at: t.String(),
      updated_at: t.String(),
    })),
  }),

  kidResponse: t.Object({
    success: t.Boolean(),
    kid: t.Object({
      id: t.String(),
      customer_id: t.String(),
      name: t.String(),
      birthdate: t.Nullable(t.String()),
      allergies: t.Array(t.String()),
      notes: t.Nullable(t.String()),
      created_at: t.String(),
      updated_at: t.String(),
    }),
    message: t.String(),
  }),

  customersListResponse: t.Object({
    success: t.Boolean(),
    data: t.Array(t.Object({
      id: t.String(),
      name: t.String(),
      phone: t.String(),
      line_id: t.Nullable(t.String()),
      email: t.Nullable(t.String()),
      notes: t.Nullable(t.String()),
      created_at: t.String(),
      updated_at: t.String(),
    })),
    count: t.Number(),
    total: t.Number(),
    page: t.Number(),
    limit: t.Number(),
  }),

  creditResponse: t.Object({
    success: t.Boolean(),
    credit: t.Object({
      id: t.String(),
      customer_id: t.String(),
      source_session_id: t.Nullable(t.String()),
      initial_amount: t.Number(),
      remaining_amount: t.Number(),
      expires_at: t.String(),
      is_used: t.Boolean(),
      created_at: t.String(),
      updated_at: t.String(),
    }),
    message: t.String(),
  }),

  creditBalanceResponse: t.Object({
    success: t.Boolean(),
    total_balance: t.Number(),
    credits: t.Array(t.Object({
      id: t.String(),
      customer_id: t.String(),
      source_session_id: t.Nullable(t.String()),
      initial_amount: t.Number(),
      remaining_amount: t.Number(),
      expires_at: t.String(),
      is_used: t.Boolean(),
      created_at: t.String(),
      updated_at: t.String(),
    })),
  }),

  // Error response model
  errorResponse: t.Object({
    success: t.Boolean(),
    error: t.String(),
    message: t.String(),
  }),
};

// Export TypeScript types from the models for use in services
export type FindOrCreateBody = typeof CustomerModel.findOrCreateBody.static;
export type UpdateCustomerBody = typeof CustomerModel.updateCustomerBody.static;
export type AddKidBody = typeof CustomerModel.addKidBody.static;
export type AddCreditBody = typeof CustomerModel.addCreditBody.static;
export type UpdateCreditExpiryBody = typeof CustomerModel.updateCreditExpiryBody.static;
export type CustomerIdParam = typeof CustomerModel.customerIdParam.static;
export type CustomerPhoneParam = typeof CustomerModel.customerPhoneParam.static;
export type CustomerWithCreditIdParam = typeof CustomerModel.customerWithCreditIdParam.static;
export type SearchCustomersQuery = typeof CustomerModel.searchCustomersQuery.static;
export type PaginationQuery = typeof CustomerModel.paginationQuery.static;
