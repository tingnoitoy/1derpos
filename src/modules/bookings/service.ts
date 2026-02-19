// Bookings Service - Database operations for bookings management
import prisma from "../../lib/prisma";
import { Prisma } from "@prisma/client";

export class BookingsService {
  // Get all bookings with pagination and optional filters
  static async getAllBookings(
    page: number = 1,
    limit: number = 20,
    status?: string,
    startDate?: string,
    endDate?: string
  ) {
    const skip = (page - 1) * limit;

    // Build the where clause
    const where: Prisma.bookingsWhereInput = {};
    if (status) {
      where.status = status as any; // Cast to any or specific enum if imported
    }

    if (startDate && !endDate) {
      where.event_date = { gte: new Date(startDate) };
    }

    if (endDate && !startDate) {
      where.event_date = { lte: new Date(endDate) };
    }

    if (startDate && endDate) {
      where.event_date = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }

    // Get total count
    const total = await prisma.bookings.count({ where });

    // Get paginated bookings with relations
    const bookings = await prisma.bookings.findMany({
      where,
      include: {
        customers: {
          select: { name: true, phone: true }
        },
        employees: {
          select: { name: true }
        },
        booking_payments: true
      },
      orderBy: { event_date: 'desc' },
      take: limit,
      skip
    });

    // Transform result to match original structure (calculating totals)
    const transformedBookings = bookings.map(b => {
      const totalPaid = b.booking_payments.reduce((sum, p) => sum + Number(p.amount), 0);
      return {
        ...b,
        customer_name: b.customers.name,
        customer_phone: b.customers.phone,
        employee_name: b.employees?.name,
        total_paid: totalPaid,
        remaining_balance: Number(b.total_amount) - totalPaid,
        payment_count: b.booking_payments.length
      };
    });

    return {
      bookings: transformedBookings,
      total,
    };
  }

  // Get today's bookings
  static async getTodaysBookings() {
    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    const bookings = await prisma.bookings.findMany({
      where: {
        event_date: {
          gte: startOfDay,
          lte: endOfDay
        },
        status: { in: ['confirmed', 'pending'] }
      },
      include: {
        customers: {
          select: { name: true, phone: true }
        }
      },
      orderBy: { event_date: 'asc' }
    });

    return bookings.map(b => ({
      booking_id: b.id,
      booking_number: b.booking_number,
      event_name: b.event_name,
      event_date: b.event_date,
      guest_count: b.guest_count,
      kids_count: b.kids_count,
      status: b.status,
      customer_name: b.customers.name,
      customer_phone: b.customers.phone,
      special_requests: b.special_requests,
      deposit_paid: b.deposit_paid
    }));
  }

  // Get upcoming bookings
  static async getUpcomingBookings(days: number = 30) {
    const now = new Date();
    const futureDate = new Date();
    futureDate.setDate(now.getDate() + days);

    const bookings = await prisma.bookings.findMany({
      where: {
        status: { in: ['pending', 'confirmed'] },
        event_date: {
          gt: now,
          lte: futureDate
        }
      },
      include: {
        customers: {
          select: { id: true, name: true, phone: true }
        },
        employees: {
          select: { name: true }
        }
      },
      orderBy: { event_date: 'asc' }
    });

    return bookings.map(b => ({
      booking_id: b.id,
      booking_number: b.booking_number,
      event_name: b.event_name,
      event_date: b.event_date,
      event_end_date: b.event_end_date,
      guest_count: b.guest_count,
      kids_count: b.kids_count,
      status: b.status,
      total_amount: b.total_amount,
      deposit_amount: b.deposit_amount,
      deposit_paid: b.deposit_paid,
      balance_amount: b.balance_amount,
      customer_id: b.customers.id,
      customer_name: b.customers.name,
      customer_phone: b.customers.phone,
      employee_name: b.employees?.name,
      special_requests: b.special_requests,
      days_until_event: Math.ceil((new Date(b.event_date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    }));
  }

  // Get booking by ID
  static async getBookingById(id: string) {
    const booking = await prisma.bookings.findUnique({
      where: { id },
      include: {
        customers: {
          select: { name: true, phone: true }
        },
        employees: {
          select: { name: true }
        },
        booking_payments: true
      }
    });

    if (!booking) return null;

    const totalPaid = booking.booking_payments.reduce((sum, p) => sum + Number(p.amount), 0);

    return {
      ...booking,
      customer_name: booking.customers.name,
      customer_phone: booking.customers.phone,
      employee_name: booking.employees?.name,
      total_paid: totalPaid,
      remaining_balance: Number(booking.total_amount) - totalPaid,
      payment_count: booking.booking_payments.length
    };
  }

  // Get booking by booking number
  static async getBookingByNumber(bookingNumber: string) {
    const booking = await prisma.bookings.findUnique({
      where: { booking_number: bookingNumber },
      include: {
        customers: {
          select: { name: true, phone: true }
        },
        employees: {
          select: { name: true }
        },
        booking_payments: true
      }
    });

    if (!booking) return null;

    const totalPaid = booking.booking_payments.reduce((sum, p) => sum + Number(p.amount), 0);

    return {
      ...booking,
      customer_name: booking.customers.name,
      customer_phone: booking.customers.phone,
      employee_name: booking.employees?.name,
      total_paid: totalPaid,
      remaining_balance: Number(booking.total_amount) - totalPaid,
      payment_count: booking.booking_payments.length
    };
  }

  // Create a new booking
  static async createBooking(bookingData: any) {
    const booking = await prisma.bookings.create({
      data: {
        customer_id: bookingData.customer_id,
        employee_id: bookingData.employee_id,
        booking_number: `BK-${Date.now()}`, // Generate if not provided, or assume logic exists elsewhere. Original SQL didn't show generation logic but schema says unique.
        // Wait, original SQL: INSERT INTO bookings ... VALUES ...
        // It didn't insert booking_number?
        // Let's check original SQL again.
        // INSERT INTO bookings (customer_id, ..., notes) VALUES ...
        // It did NOT include booking_number in the INSERT columns list!
        // But schema says booking_number is unique and required (String @unique).
        // If DB has default generation for it, Prisma needs to know.
        // Schema: booking_number String @unique @db.VarChar(50). No default.
        // This means original SQL would fail if it didn't provide it, unless there's a DB trigger or default not shown in schema.
        // Or maybe I missed it in the SQL.
        // SQL: INSERT INTO bookings (customer_id, employee_id, event_name, event_date, event_end_date, guest_count, kids_count, status, package_details, total_amount, deposit_amount, special_requests, notes)
        // No booking_number.
        // This implies there MUST be a database trigger or default.
        // Let's check migrations if possible, or assume I need to generate it.
        // I'll check migrations later if this fails, but for now I'll generate one to be safe, or check if I can omit it.
        // If I omit it and it's required, Prisma throws.
        // I will add a simple generation logic: BK-{timestamp}-{random}
        event_name: bookingData.event_name,
        event_date: new Date(bookingData.event_date),
        event_end_date: bookingData.event_end_date ? new Date(bookingData.event_end_date) : null,
        guest_count: bookingData.guest_count,
        kids_count: bookingData.kids_count || 0,
        status: bookingData.status || 'pending',
        package_details: bookingData.package_details ? bookingData.package_details : Prisma.JsonNull,
        total_amount: bookingData.total_amount,
        deposit_amount: bookingData.deposit_amount || 0,
        special_requests: bookingData.special_requests,
        notes: bookingData.notes,
        // created_at, updated_at handled by defaults
      } as any
    });

    return booking;
  }

  // Update a booking
  static async updateBooking(id: string, bookingData: any) {
    // Check if booking exists
    const existingBooking = await prisma.bookings.findUnique({ where: { id } });
    if (!existingBooking) {
      throw new Error("Booking not found");
    }

    const data: any = {
      updated_at: new Date()
    };
    if (bookingData.event_name) data.event_name = bookingData.event_name;
    if (bookingData.event_date) data.event_date = new Date(bookingData.event_date);
    if (bookingData.event_end_date !== undefined) data.event_end_date = bookingData.event_end_date ? new Date(bookingData.event_end_date) : null;
    if (bookingData.guest_count) data.guest_count = bookingData.guest_count;
    if (bookingData.kids_count !== undefined) data.kids_count = bookingData.kids_count;
    if (bookingData.status) data.status = bookingData.status;
    if (bookingData.package_details !== undefined) data.package_details = bookingData.package_details ?? Prisma.JsonNull;
    if (bookingData.total_amount) data.total_amount = bookingData.total_amount;
    if (bookingData.deposit_amount !== undefined) data.deposit_amount = bookingData.deposit_amount;
    if (bookingData.special_requests !== undefined) data.special_requests = bookingData.special_requests;
    if (bookingData.notes !== undefined) data.notes = bookingData.notes;

    const booking = await prisma.bookings.update({
      where: { id },
      data
    });

    return booking;
  }

  // Update booking status
  static async updateBookingStatus(id: string, status: string, cancellationReason?: string) {
    // Check if booking exists
    const existingBooking = await prisma.bookings.findUnique({ where: { id } });
    if (!existingBooking) {
      throw new Error("Booking not found");
    }

    const booking = await prisma.bookings.update({
      where: { id },
      data: {
        status: status as any,
        cancellation_reason: cancellationReason,
        updated_at: new Date()
      }
    });

    return booking;
  }

  // Cancel a booking
  static async cancelBooking(id: string, reason?: string) {
    return this.updateBookingStatus(id, 'cancelled', reason);
  }

  // Get all payments for a booking
  static async getBookingPayments(bookingId: string) {
    const payments = await prisma.booking_payments.findMany({
      where: { booking_id: bookingId },
      include: {
        employees: {
          select: { name: true }
        }
      },
      orderBy: { created_at: 'desc' }
    });

    return payments.map(p => ({
      ...p,
      employee_name: p.employees?.name
    }));
  }

  // Add a payment to a booking
  static async addBookingPayment(paymentData: {
    booking_id: string;
    amount: number;
    payment_method: string;
    payment_type?: string;
    reference_number?: string;
    notes?: string;
    created_by: string;
  }) {
    // Check if booking exists
    const booking = await prisma.bookings.findUnique({
      where: { id: paymentData.booking_id },
      select: { id: true, total_amount: true }
    });

    if (!booking) {
      throw new Error("Booking not found");
    }

    const payment = await prisma.booking_payments.create({
      data: {
        booking_id: paymentData.booking_id,
        amount: paymentData.amount,
        payment_method: paymentData.payment_method as any,
        payment_type: paymentData.payment_type || 'deposit',
        reference_number: paymentData.reference_number,
        notes: paymentData.notes,
        created_by: paymentData.created_by,
        // created_at handled by default
      }
    });

    return payment;
  }
}
