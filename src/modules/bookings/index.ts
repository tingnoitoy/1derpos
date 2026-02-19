// Bookings Controller - HTTP routing and validation
import { Elysia, t } from "elysia";
import { BookingsService } from "./service";
import { authMiddleware } from "../../middleware/auth";
import { BookingsModel } from "./model";

export const bookings = new Elysia({ prefix: "/bookings" })
  .use(authMiddleware) // Protect all bookings routes

  // GET /bookings - Get all bookings with pagination
  .get(
    "/",
    async ({ query, set }) => {
      try {
        const { page, limit, status } = query as any;
        const pageNum = page ? parseInt(page) : 1;
        const limitNum = limit ? parseInt(limit) : 20;

        const result = await BookingsService.getAllBookings(
          pageNum,
          limitNum,
          status
        );

        return {
          success: true,
          data: result.bookings,
          count: result.bookings.length,
          total: result.total,
          page: pageNum,
          limit: limitNum,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to get bookings",
          message: error.message,
        };
      }
    },
    {
      query: t.Object({
        page: t.Optional(t.String()),
        limit: t.Optional(t.String()),
        status: t.Optional(
          t.Union([
            t.Literal("pending"),
            t.Literal("confirmed"),
            t.Literal("cancelled"),
            t.Literal("completed"),
            t.Literal("no_show"),
          ])
        ),
      }),
      detail: {
        summary: "Get All Bookings",
        tags: ["Bookings"],
        description: "Get all bookings with optional filtering and pagination",
      },
    },
  )

  // GET /bookings/today - Get today's bookings
  .get(
    "/today",
    async ({ set }) => {
      try {
        const bookings = await BookingsService.getTodaysBookings();

        return {
          success: true,
          data: bookings,
          count: bookings.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to get today's bookings",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get Today's Bookings",
        tags: ["Bookings"],
        description: "Get all bookings scheduled for today",
      },
    },
  )

  // GET /bookings/upcoming - Get upcoming bookings
  .get(
    "/upcoming",
    async ({ query, set }) => {
      try {
        const { days } = query as any;
        const daysNum = days ? parseInt(days) : 30; // Default to 30 days ahead

        const bookings = await BookingsService.getUpcomingBookings(daysNum);

        return {
          success: true,
          data: bookings,
          count: bookings.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to get upcoming bookings",
          message: error.message,
        };
      }
    },
    {
      query: t.Object({
        days: t.Optional(t.String()),
      }),
      detail: {
        summary: "Get Upcoming Bookings",
        tags: ["Bookings"],
        description: "Get all upcoming bookings within specified days",
      },
    },
  )

  // GET /bookings/:id - Get booking by ID
  .get(
    "/:id",
    async ({ params, set }) => {
      try {
        const booking = await BookingsService.getBookingById(params.id as string);

        if (!booking) {
          set.status = 404;
          return {
            success: false,
            error: "Booking not found",
            message: "Booking with specified ID does not exist",
          };
        }

        return {
          success: true,
          data: booking,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to get booking",
          message: error.message,
        };
      }
    },
    {
      params: BookingsModel.bookingIdParam,
      detail: {
        summary: "Get Booking by ID",
        tags: ["Bookings"],
        description: "Get a specific booking by its ID",
      },
    },
  )

  // GET /bookings/number/:bookingNumber - Get booking by booking number
  .get(
    "/number/:bookingNumber",
    async ({ params, set }) => {
      try {
        const booking = await BookingsService.getBookingByNumber(
          params.bookingNumber as string
        );

        if (!booking) {
          set.status = 404;
          return {
            success: false,
            error: "Booking not found",
            message: "Booking with specified number does not exist",
          };
        }

        return {
          success: true,
          data: booking,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to get booking",
          message: error.message,
        };
      }
    },
    {
      params: BookingsModel.bookingNumberParam,
      detail: {
        summary: "Get Booking by Number",
        tags: ["Bookings"],
        description: "Get a specific booking by its booking number",
      },
    },
  )

  // POST /bookings - Create a new booking
  .post(
    "/",
    async ({ body, employee_id, set }) => {
      try {
        const booking = await BookingsService.createBooking({
          ...body,
          employee_id: employee_id!,
        });

        set.status = 201;
        return {
          success: true,
          data: booking,
          message: "Booking created successfully",
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to create booking",
          message: error.message,
        };
      }
    },
    {
      body: BookingsModel.createBookingBody,
      detail: {
        summary: "Create Booking",
        tags: ["Bookings"],
        description: "Create a new booking",
      },
    },
  )

  // PATCH /bookings/:id - Update booking
  .patch(
    "/:id",
    async ({ params, body, set }) => {
      try {
        const booking = await BookingsService.updateBooking(
          params.id as string,
          body as any
        );

        return {
          success: true,
          data: booking,
          message: "Booking updated successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to update booking",
          message: error.message,
        };
      }
    },
    {
      params: BookingsModel.bookingIdParam,
      body: BookingsModel.updateBookingBody,
      detail: {
        summary: "Update Booking",
        tags: ["Bookings"],
        description: "Update booking information",
      },
    },
  )

  // PATCH /bookings/:id/status - Update booking status
  .patch(
    "/:id/status",
    async ({ params, body, set }) => {
      try {
        const { status, reason } = body as any;

        const booking = await BookingsService.updateBookingStatus(
          params.id as string,
          status,
          reason
        );

        return {
          success: true,
          data: booking,
          message: `Booking status updated to ${status}`,
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to update booking status",
          message: error.message,
        };
      }
    },
    {
      params: BookingsModel.bookingIdParam,
      body: BookingsModel.updateBookingStatusBody,
      detail: {
        summary: "Update Booking Status",
        tags: ["Bookings"],
        description: "Update the status of a booking",
      },
    },
  )

  // POST /bookings/:id/payments - Add a payment to a booking
  .post(
    "/:id/payments",
    async ({ params, body, employee_id, set }) => {
      try {
        const payment = await BookingsService.addBookingPayment({
          booking_id: params.id as string,
          amount: (body as any).amount,
          payment_method: (body as any).payment_method,
          payment_type: (body as any).payment_type || "deposit",
          reference_number: (body as any).reference_number,
          notes: (body as any).notes,
          created_by: employee_id!,
        });

        set.status = 201;
        return {
          success: true,
          data: payment,
          message: "Payment added successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to add payment",
          message: error.message,
        };
      }
    },
    {
      params: BookingsModel.bookingIdParam,
      body: BookingsModel.addPaymentBody,
      detail: {
        summary: "Add Payment to Booking",
        tags: ["Bookings"],
        description: "Add a payment record to a booking",
      },
    },
  )

  // GET /bookings/:id/payments - Get all payments for a booking
  .get(
    "/:id/payments",
    async ({ params, set }) => {
      try {
        const payments = await BookingsService.getBookingPayments(
          params.id as string
        );

        return {
          success: true,
          data: payments,
          count: payments.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to get payments",
          message: error.message,
        };
      }
    },
    {
      params: BookingsModel.bookingIdParam,
      detail: {
        summary: "Get Booking Payments",
        tags: ["Bookings"],
        description: "Get all payments for a specific booking",
      },
    },
  )

  // DELETE /bookings/:id - Delete booking (soft delete by status update)
  .delete(
    "/:id",
    async ({ params, set }) => {
      try {
        await BookingsService.cancelBooking(
          params.id as string,
          "Deleted by staff"
        );

        return {
          success: true,
          message: "Booking cancelled successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to cancel booking",
          message: error.message,
        };
      }
    },
    {
      params: BookingsModel.bookingIdParam,
      detail: {
        summary: "Cancel Booking",
        tags: ["Bookings"],
        description: "Cancel a booking (soft delete by status update)",
      },
    },
  );

export default bookings;
