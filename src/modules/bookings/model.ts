// Bookings Model - Validation schemas for bookings management
import { t } from "elysia";

export const BookingsModel = {
  // Request models
  createBookingBody: t.Object({
    customer_id: t.String(),
    event_name: t.String({ minLength: 1 }),
    event_date: t.String(),
    event_end_date: t.Optional(t.String()),
    guest_count: t.Integer({ minimum: 1 }),
    kids_count: t.Integer({ minimum: 0 }),
    package_details: t.Optional(t.Any()),
    total_amount: t.Number({ minimum: 0 }),
    deposit_amount: t.Optional(t.Number({ minimum: 0 })),
    special_requests: t.Optional(t.String()),
    notes: t.Optional(t.String()),
  }),

  updateBookingBody: t.Object({
    event_name: t.Optional(t.String({ minLength: 1 })),
    event_date: t.Optional(t.String()),
    event_end_date: t.Optional(t.String()),
    guest_count: t.Optional(t.Integer({ minimum: 1 })),
    kids_count: t.Optional(t.Integer({ minimum: 0 })),
    package_details: t.Optional(t.Any()),
    total_amount: t.Optional(t.Number({ minimum: 0 })),
    deposit_amount: t.Optional(t.Number({ minimum: 0 })),
    special_requests: t.Optional(t.String()),
    notes: t.Optional(t.String()),
  }),

  updateBookingStatusBody: t.Object({
    status: t.Union([
      t.Literal("pending"),
      t.Literal("confirmed"),
      t.Literal("cancelled"),
      t.Literal("completed"),
      t.Literal("no_show"),
    ]),
    cancellation_reason: t.Optional(t.String()),
  }),

  addPaymentBody: t.Object({
    amount: t.Number({ minimum: 0 }),
    payment_method: t.Union([
      t.Literal("cash"),
      t.Literal("qr_promptpay"),
      t.Literal("card"),
      t.Literal("credit"),
    ]),
    payment_type: t.Optional(t.String()),
    reference_number: t.Optional(t.String()),
    notes: t.Optional(t.String()),
  }),

  bookingIdParam: t.Object({
    id: t.String(),
  }),

  bookingNumberParam: t.Object({
    bookingNumber: t.String(),
  }),

  // Response models
  bookingResponse: t.Object({
    success: t.Boolean(),
    data: t.Object({
      id: t.String(),
      booking_number: t.String(),
      customer_id: t.String(),
      customer_name: t.String(),
      customer_phone: t.String(),
      employee_id: t.Union([t.String(), t.Null()]),
      employee_name: t.Union([t.String(), t.Null()]),
      event_name: t.String(),
      event_date: t.String(),
      event_end_date: t.Union([t.String(), t.Null()]),
      guest_count: t.Integer(),
      kids_count: t.Integer(),
      status: t.Union([
        t.Literal("pending"),
        t.Literal("confirmed"),
        t.Literal("cancelled"),
        t.Literal("completed"),
        t.Literal("no_show"),
      ]),
      package_details: t.Union([t.Any(), t.Null()]),
      total_amount: t.Number(),
      deposit_amount: t.Number(),
      deposit_paid: t.Boolean(),
      deposit_paid_at: t.Union([t.String(), t.Null()]),
      balance_amount: t.Number(),
      special_requests: t.Union([t.String(), t.Null()]),
      notes: t.Union([t.String(), t.Null()]),
      created_at: t.String(),
      updated_at: t.String(),
      confirmed_at: t.Union([t.String(), t.Null()]),
      cancelled_at: t.Union([t.String(), t.Null()]),
      cancellation_reason: t.Union([t.String(), t.Null()]),
      total_paid: t.Number(),
      remaining_balance: t.Number(),
      payment_count: t.Integer(),
    }),
    message: t.Optional(t.String()),
  }),

  bookingsResponse: t.Object({
    success: t.Boolean(),
    data: t.Array(
      t.Object({
        id: t.String(),
        booking_number: t.String(),
        customer_id: t.String(),
        customer_name: t.String(),
        customer_phone: t.String(),
        employee_id: t.Union([t.String(), t.Null()]),
        employee_name: t.Union([t.String(), t.Null()]),
        event_name: t.String(),
        event_date: t.String(),
        event_end_date: t.Union([t.String(), t.Null()]),
        guest_count: t.Integer(),
        kids_count: t.Integer(),
        status: t.Union([
          t.Literal("pending"),
          t.Literal("confirmed"),
          t.Literal("cancelled"),
          t.Literal("completed"),
          t.Literal("no_show"),
        ]),
        total_amount: t.Number(),
        deposit_amount: t.Number(),
        deposit_paid: t.Boolean(),
        balance_amount: t.Number(),
        special_requests: t.Union([t.String(), t.Null()]),
        notes: t.Union([t.String(), t.Null()]),
        created_at: t.String(),
        confirmed_at: t.Union([t.String(), t.Null()]),
        total_paid: t.Number(),
        remaining_balance: t.Number(),
        payment_count: t.Integer(),
      })
    ),
    count: t.Integer(),
    total: t.Integer(),
    page: t.Integer(),
    limit: t.Integer(),
  }),

  paymentResponse: t.Object({
    success: t.Boolean(),
    data: t.Object({
      id: t.String(),
      booking_id: t.String(),
      amount: t.Number(),
      payment_method: t.Union([
        t.Literal("cash"),
        t.Literal("qr_promptpay"),
        t.Literal("card"),
        t.Literal("credit"),
      ]),
      payment_type: t.String(),
      reference_number: t.Union([t.String(), t.Null()]),
      notes: t.Union([t.String(), t.Null()]),
      created_at: t.String(),
      created_by: t.Union([t.String(), t.Null()]),
      employee_name: t.Union([t.String(), t.Null()]),
    }),
    message: t.Optional(t.String()),
  }),

  paymentsResponse: t.Object({
    success: t.Boolean(),
    data: t.Array(
      t.Object({
        id: t.String(),
        booking_id: t.String(),
        amount: t.Number(),
        payment_method: t.Union([
          t.Literal("cash"),
          t.Literal("qr_promptpay"),
          t.Literal("card"),
          t.Literal("credit"),
        ]),
        payment_type: t.String(),
        reference_number: t.Union([t.String(), t.Null()]),
        notes: t.Union([t.String(), t.Null()]),
        created_at: t.String(),
        created_by: t.Union([t.String(), t.Null()]),
        employee_name: t.Union([t.String(), t.Null()]),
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
export type CreateBookingBody = typeof BookingsModel.createBookingBody.static;
export type UpdateBookingBody = typeof BookingsModel.updateBookingBody.static;
export type UpdateBookingStatusBody = typeof BookingsModel.updateBookingStatusBody.static;
export type AddPaymentBody = typeof BookingsModel.addPaymentBody.static;
export type BookingIdParam = typeof BookingsModel.bookingIdParam.static;
export type BookingNumberParam = typeof BookingsModel.bookingNumberParam.static;
