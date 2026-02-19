// Play Service - Business logic for play area operations
import prisma from "../../lib/prisma";
import { nanoid } from "nanoid";
import { Prisma, play_session_status } from "@prisma/client";
import { CustomerService } from "../customer/service";

// Define types locally based on existing types
export interface PlayPackage {
  id: string;
  name: string;
  description: string | null;
  price: number; // Decimal in Prisma
  duration_minutes: number | null;
  credit_conversion_amount: number | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface PlaySession {
  id: string;
  customer_id: string | null;
  customer_phone: string | null;
  kid_count: number;
  package_id: string | null;
  total_amount: number;
  status: string;
  session_status: string; // Seems redundant with status, check schema
  area_id: string | null;
  check_in_time: Date;
  check_out_time: Date | null;
  actual_check_out_time: Date | null;
  overtime_minutes: number | null;
  overtime_fee: number | null;
  overtime_fee_per_minute: number | null;
  notes: string | null;
  created_at: Date;
  updated_at: Date;
  cancelled_at: Date | null;
}

export interface PlaySessionKid {
  id: string;
  play_session_id: string;
  kid_id: string;
  play_package_id: string | null;
  tracker_id: string | null;
  qr_code_data: string | null;
  package_price: number;
  check_in_time: Date;
  expected_check_out_time: Date | null;
  check_out_time: Date | null;
  overtime_fee: number | null;
  status: string;
  area_id: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface CheckInRequest {
  customer_phone: string;
  kid_ids: string[];
  package_id: string;
  area_id?: string;
}

export interface CheckInResponse {
  success: boolean;
  session: any;
  message: string;
}

export interface CheckOutRequest {
  session_id: string;
  overtime_minutes?: number;
}

export interface CheckOutResponse {
  success: boolean;
  session: any;
  session_kids: any[];
  message: string;
}

export class PlayService {
  /**
   * Create a new QR code
   */
  static async createQrCode(body: { code: string; play_area_id: string; duration_minutes?: number }) {
    try {
      const qrCode = await prisma.play_area_qrcodes.create({
        data: {
          code: body.code,
          play_area_id: body.play_area_id,
          duration_minutes: body.duration_minutes,
          status: 'active'
        }
      });
      return qrCode;
    } catch (error) {
      console.error("Create QR code error:", error);
      throw error;
    }
  }

  /**
   * Check-in kids to play area
   */
  static async checkIn(data: CheckInRequest): Promise<CheckInResponse> {
    try {
      // Find or create customer
      let customer = await prisma.customers.findFirst({
        where: { phone: data.customer_phone }
      });

      if (!customer) {
        customer = await prisma.customers.create({
          data: {
            phone: data.customer_phone,
            name: 'Guest',
            created_at: new Date(),
            updated_at: new Date()
          } as any
        });
      }

      return await prisma.$transaction(async (tx) => {
        // 1. Validate package exists
        const playPackage = await tx.play_packages.findFirst({
          where: { id: data.package_id, is_active: true }
        });

        if (!playPackage) {
          throw new Error("Play package not found");
        }

        // 2. Calculate total amount
        const totalAmount = Number(playPackage.price) * data.kid_ids.length;

        // 3. Create play session
        const session = await tx.play_sessions.create({
          data: {
            customer_id: customer.id,
            total_amount: totalAmount,
            status: play_session_status.active
          }
        });

        // 4. Create session kids with individual check-in data
        for (const kidId of data.kid_ids) {
          const expectedCheckOutTime = playPackage.duration_minutes
            ? new Date(Date.now() + playPackage.duration_minutes * 60000)
            : null;

          await tx.play_session_kids.create({
            data: {
              play_session_id: session.id,
              kid_id: kidId,
              play_package_id: playPackage.id,
              package_price: playPackage.price,
              expected_check_out_time: expectedCheckOutTime,
              area_id: data.area_id,
              check_in_time: new Date(),
              tracker_id: nanoid(10),
              qr_code_data: `KID-${kidId}-${Date.now()}`
            }
          });
        }

        return {
          success: true,
          session: {
            ...session,
            kid_ids: data.kid_ids,
          },
          message: "Check-in successful",
        };
      });
    } catch (error) {
      console.error("Check-in error:", error);
      throw error;
    }
  }

  /**
   * Check-in with QR code
   */
  static async checkInWithQR(data: {
    qr_code: string;
    customer_name?: string;
    customer_phone?: string;
    duration_minutes?: number;
    checkin_time?: string;
  }) {
    try {
      return await prisma.$transaction(async (tx) => {
        // 1. Get QR code details
        const qrCode = await tx.play_area_qrcodes.findUnique({
          where: { code: data.qr_code },
          include: { play_areas: true }
        });

        if (!qrCode) {
          throw new Error("QR code not found");
        }

        // Check availability
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        if (new Date(qrCode.created_at) < startOfDay) {
          throw new Error("QR code has expired. QR codes are only valid for the day they are created.");
        }

        if (qrCode.status === 'completed') {
          throw new Error(`QR code "${data.qr_code}" has already been used.`);
        }

        const checkInTime = data.checkin_time ? new Date(data.checkin_time) : new Date();

        // Update QR code status and check-in time
        await tx.play_area_qrcodes.update({
          where: { id: qrCode.id },
          data: {
            status: 'active',
            checkin_time: checkInTime,
            duration_minutes: data.duration_minutes ?? qrCode.duration_minutes,
            updated_at: new Date()
          }
        });

        return {
          success: true,
          session: {
            id: qrCode.id, // Use QR ID as session ID
            status: 'active',
            customer_id: '',
            kid_ids: [qrCode.id],
            check_in_time: checkInTime,
          },
          session_kid: {
            id: qrCode.id,
            tracker_id: qrCode.code,
            qr_code_data: qrCode.code,
            check_in_time: checkInTime,
            play_package_id: null,
            package_price: 0
          },
          message: "Check-in successful with QR code",
        };
      });
    } catch (error) {
      console.error("Check-in with QR error:", error);
      throw error;
    }
  }

  /**
   * Check-out kids from play area
   */
  static async checkOut(data: CheckOutRequest): Promise<CheckOutResponse> {
    try {
      return await prisma.$transaction(async (tx) => {
        // Use session_id as qr code id
        const qrCode = await tx.play_area_qrcodes.findUnique({
          where: { id: data.session_id }
        });

        if (!qrCode) {
          throw new Error("Active QR code session not found");
        }

        const checkOutTime = new Date();

        // Update QR code status
        await tx.play_area_qrcodes.update({
          where: { id: qrCode.id },
          data: {
            checkout_time: checkOutTime,
            status: 'completed',
            updated_at: checkOutTime
          }
        });

        return {
          success: true,
          session: {
            id: qrCode.id,
            status: 'completed',
            check_out_time: checkOutTime,
            customer_id: '',
            total_amount: new Prisma.Decimal(0),
            created_at: qrCode.created_at,
            updated_at: checkOutTime,
          } as any,
          session_kids: [],
          message: "Check-out successful",
        };
      });
    } catch (error) {
      console.error("Check-out error:", error);
      throw error;
    }
  }

  /**
   * Get active sessions for an area
   */
  static async getActiveSessions(areaId?: string): Promise<PlaySession[]> {
    try {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const qrCodes = await prisma.play_area_qrcodes.findMany({
        where: {
          status: 'active',
          checkin_time: { gte: startOfDay },
          play_area_id: areaId || undefined
        },
        include: {
          play_areas: true
        },
        orderBy: { checkin_time: 'desc' }
      });

      return qrCodes.map(qr => ({
        id: qr.id,
        customer_id: '',
        status: 'active',
        created_at: qr.created_at,
        updated_at: qr.updated_at,
        total_amount: 0,
        check_in_time: qr.checkin_time,
        expected_check_out_time: qr.checkin_time && qr.duration_minutes ? new Date(qr.checkin_time.getTime() + qr.duration_minutes * 60000) : null,
        area_id: qr.play_area_id,
        area_name: qr.play_areas?.name,
        package_name: 'Standard',
        kid_name: qr.code, // Use code as name
        tracker_id: qr.code,
        check_out_time: null,
        completed_at: null,
        overtime_minutes: 0,
        overtime_fee: 0,
        overtime_fee_per_minute: 0
      })) as any;
    } catch (error) {
      console.error("Get active sessions error:", error);
      throw error;
    }
  }

  /**
   * Get session by ID
   */
  static async getSessionById(sessionId: string): Promise<PlaySession | null> {
    try {
      const qrCode = await prisma.play_area_qrcodes.findUnique({
        where: { id: sessionId },
        include: { play_areas: true }
      });

      if (!qrCode) return null;

      return {
        id: qrCode.id,
        customer_id: '',
        status: qrCode.status,
        created_at: qrCode.created_at,
        total_amount: 0,
        check_in_time: qrCode.checkin_time,
        area_name: qrCode.play_areas?.name,
        kid_name: qrCode.code,
        tracker_id: qrCode.code,
      } as any;
    } catch (error) {
      console.error("Get session by ID error:", error);
      throw error;
    }
  }

  /**
   * Get session by tracker ID
   */
  static async getSessionByTracker(trackerId: string): Promise<PlaySession | null> {
    try {
      const qrCode = await prisma.play_area_qrcodes.findUnique({
        where: { code: trackerId },
        include: { play_areas: true }
      });

      if (!qrCode || qrCode.status !== 'active') return null;

      return {
        id: qrCode.id,
        customer_id: '',
        status: 'active',
        created_at: qrCode.created_at,
        total_amount: 0,
        check_in_time: qrCode.checkin_time,
        area_name: qrCode.play_areas?.name,
        kid_name: qrCode.code,
        tracker_id: qrCode.code,
        // Mock session details
        play_session_kids: [
          {
            id: qrCode.id,
            tracker_id: qrCode.code,
            qr_code_data: qrCode.code,
            check_in_time: qrCode.checkin_time,
            play_areas: qrCode.play_areas
          }
        ]
      } as any;
    } catch (error) {
      console.error("Get session by tracker error:", error);
      throw error;
    }
  }

  /**
   * Get play session history for a customer
   */
  static async getCustomerPlayHistory(
    customerId: string,
    limit: number = 10,
  ): Promise<PlaySession[]> {
    try {
      const history = await prisma.play_sessions.findMany({
        where: { customer_id: customerId },
        include: {
          play_session_kids: {
            include: {
              play_areas: true,
              play_packages: true
            }
          }
        },
        orderBy: { created_at: 'desc' },
        take: limit
      });

      return history.map(s => {
        const firstKid = s.play_session_kids[0];
        return {
          ...s,
          area_name: firstKid?.play_areas?.name,
          package_name: firstKid?.play_packages?.name,
          total_amount: Number(s.total_amount)
        };
      }) as any;
    } catch (error) {
      console.error("Get customer play history error:", error);
      throw error;
    }
  }

  /**
   * Cancel a play session
   */
  static async cancelSession(sessionId: string): Promise<void> {
    try {
      await prisma.$transaction([
        prisma.play_sessions.update({
          where: { id: sessionId },
          data: {
            status: play_session_status.cancelled,
            completed_at: new Date()
          }
        }),
        prisma.play_session_kids.updateMany({
          where: { play_session_id: sessionId },
          data: { check_out_time: new Date() }
        })
      ]);
    } catch (error) {
      console.error("Cancel session error:", error);
      throw error;
    }
  }

  /**
   * Get all play packages
   */
  static async getAllPlayPackages(areaType?: string): Promise<PlayPackage[]> {
    try {
      const where: any = { is_active: true };
      if (areaType) {
        where.area_type = areaType;
      }

      const packages = await prisma.play_packages.findMany({
        where,
        orderBy: { price: 'asc' }
      });
      return packages.map(p => ({
        ...p,
        created_at: p.created_at || new Date(),
        updated_at: p.updated_at || new Date(),
        price: Number(p.price),
        is_active: p.is_active ?? false,
        credit_conversion_amount: p.credit_conversion_amount ? Number(p.credit_conversion_amount) : null,
        area_type: (p as any).area_type
      }));
    } catch (error) {
      console.error("Get all play packages error:", error);
      throw error;
    }
  }

  static async getAllQrCodes() {
    try {
      const qrCodes = await prisma.play_area_qrcodes.findMany({
        where: { status: 'active' },
        orderBy: { created_at: 'desc' }
      });
      return qrCodes;
    } catch (error) {
      console.error("Get all QR codes error:", error);
      throw error;
    }
  }

  static async getTodayQrCodes(includeCompleted: boolean = true) {
    try {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const whereClause: any = {
        created_at: { gte: startOfDay }
      };

      if (!includeCompleted) {
        whereClause.checkout_time = null;
      }

      const qrCodes = await prisma.play_area_qrcodes.findMany({
        where: whereClause,
        include: {
          play_areas: true
        },
        orderBy: [
          { play_areas: { area_type: 'asc' } },
          { code: 'asc' }
        ]
      });

      // Group by area
      const groupedByArea: Record<string, any> = {};

      for (const qr of qrCodes) {
        const areaId = qr.play_area_id;
        if (!groupedByArea[areaId]) {
          groupedByArea[areaId] = {
            area_id: areaId,
            area_name: qr.play_areas?.name || 'Unknown Area',
            area_type: (qr.play_areas as any)?.area_type || 'unknown',
            qr_codes: []
          };
        }

        groupedByArea[areaId].qr_codes.push({
          id: qr.id,
          code: qr.code,
          qr_status: qr.status,
          is_used: !!qr.checkin_time, // Used if checked in
          session_id: qr.id, // Use QR ID as session ID
          session_status: qr.status,
          tracker_id: qr.code,
          checkin_time: qr.checkin_time,
          checkout_time: qr.checkout_time,
          duration_minutes: qr.duration_minutes,
          expected_check_out_time: qr.checkin_time && qr.duration_minutes
            ? new Date(qr.checkin_time.getTime() + qr.duration_minutes * 60000)
            : null,
          created_at: qr.created_at,
          play_area_id: qr.play_area_id,
          area_name: qr.play_areas?.name
        });
      }

      return Object.values(groupedByArea);
    } catch (error) {
      console.error("Get Today QR codes error:", error);
      throw error;
    }
  }

  static async getDailyReport(startDateStr?: string, endDateStr?: string) {
    try {
      const now = new Date();
      let start: Date;
      let end: Date;

      if (startDateStr && endDateStr) {
        start = new Date(startDateStr);
        start.setHours(0, 0, 0, 0);
        end = new Date(endDateStr);
        end.setHours(23, 59, 59, 999);
      } else {
        // Default to Today
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        start.setHours(0, 0, 0, 0);
        end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        end.setHours(23, 59, 59, 999);
      }

      // 1. Total QRs created in range
      const totalQRs = await prisma.play_area_qrcodes.count({
        where: { created_at: { gte: start, lte: end } }
      });

      // 2. QRs created in range that are not checked out
      const activeQRs = await prisma.play_area_qrcodes.count({
        where: {
          created_at: { gte: start, lte: end },
          checkout_time: null
        }
      });

      // 3. Completed QRs in range
      const completedQRs = await prisma.play_area_qrcodes.count({
        where: {
          created_at: { gte: start, lte: end },
          checkout_time: { not: null }
        }
      });

      // 4. Total Revenue from Play Sessions created in range
      const sessions = await prisma.play_sessions.findMany({
        where: {
          created_at: { gte: start, lte: end }
        },
        select: {
          total_amount: true
        }
      });

      const totalRevenue = sessions.reduce((sum, session) => sum + Number(session.total_amount), 0);

      return {
        startDate: start,
        endDate: end,
        total_qrs: totalQRs,
        active_qrs: activeQRs,
        completed_qrs: completedQRs,
        total_revenue: totalRevenue
      };
    } catch (error) {
      console.error("Get daily report error:", error);
      throw error;
    }
  }

  /**
   * Get play packages (alias)
   */
  static async getPlayPackages(areaType?: string): Promise<PlayPackage[]> {
    return this.getAllPlayPackages(areaType);
  }

  /**
   * Create a new play package
   */
  static async createPlayPackage(data: {
    name: string;
    description?: string;
    price: number;
    duration_minutes?: number;
    credit_conversion_amount?: number;
    is_active?: boolean;
    area_type?: string;
  }): Promise<PlayPackage> {
    try {
      const pkg = await prisma.play_packages.create({
        data: {
          name: data.name,
          description: data.description,
          price: data.price,
          duration_minutes: data.duration_minutes,
          credit_conversion_amount: data.credit_conversion_amount ?? 0,
          is_active: data.is_active ?? true,
          area_type: data.area_type as any
        }
      });

      return {
        ...pkg,
        created_at: pkg.created_at || new Date(),
        updated_at: pkg.updated_at || new Date(),
        price: Number(pkg.price),
        is_active: pkg.is_active ?? false,
        credit_conversion_amount: pkg.credit_conversion_amount ? Number(pkg.credit_conversion_amount) : null,
        area_type: (pkg as any).area_type
      } as any;
    } catch (error) {
      console.error("Create play package error:", error);
      throw error;
    }
  }

  /**
   * Update a play package
   */
  static async updatePlayPackage(
    packageId: string,
    data: {
      name?: string;
      description?: string;
      price?: number;
      duration_minutes?: number;
      credit_conversion_amount?: number;
      is_active?: boolean;
      area_type?: string;
    },
  ): Promise<PlayPackage> {
    try {
      const pkg = await prisma.play_packages.update({
        where: { id: packageId },
        data: {
          ...data,
          area_type: data.area_type as any,
          updated_at: new Date()
        }
      });

      return {
        ...pkg,
        created_at: pkg.created_at || new Date(),
        updated_at: pkg.updated_at || new Date(),
        price: Number(pkg.price),
        is_active: pkg.is_active ?? false,
        credit_conversion_amount: pkg.credit_conversion_amount ? Number(pkg.credit_conversion_amount) : null,
        area_type: (pkg as any).area_type
      } as any;
    } catch (error) {
      console.error("Update play package error:", error);
      throw error;
    }
  }

  /**
   * Delete a QR code if not checked in
   */
  static async deleteQrCode(id: string): Promise<void> {
    try {
      const qr = await prisma.play_area_qrcodes.findUnique({
        where: { id }
      });

      if (!qr) throw new Error("QR Code not found");
      if (qr.checkin_time) throw new Error("Cannot delete QR Code that has been checked in");

      await prisma.play_area_qrcodes.delete({
        where: { id }
      });
    } catch (error) {
      console.error("Delete QR code error:", error);
      throw error;
    }
  }

  /**
   * Get capacity for all areas
   */
  static async getAllAreasCapacity() {
    try {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const areas = await prisma.play_areas.findMany({
        where: { is_active: true },
        include: {
          _count: {
            select: {
              play_session_kids: {
                where: {
                  check_out_time: null,
                  check_in_time: { gte: startOfDay }
                }
              }
            }
          }
        },
        orderBy: { area_type: 'asc' }
      });

      return areas.map((area: any) => ({
        ...area,
        current_count: area._count.play_session_kids
      }));
    } catch (error) {
      console.error("Get all areas capacity error:", error);
      throw error;
    }
  }

  /**
   * Get capacity for an area
   */
  static async getAreaCapacity(areaId: string): Promise<{ capacity: number; current_count: number }> {
    try {
      const area = await prisma.play_areas.findUnique({
        where: { id: areaId }
      });

      if (!area) {
        throw new Error("Play area not found");
      }

      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      // Count active kids in this area
      const activeKidsCount = await prisma.play_session_kids.count({
        where: {
          area_id: areaId,
          check_out_time: null,
          check_in_time: { gte: startOfDay }
        }
      });

      return {
        capacity: area.capacity,
        current_count: activeKidsCount
      };
    } catch (error) {
      console.error("Get area capacity error:", error);
      throw error;
    }
  }
}

// Export methods
export const getPlayPackages = PlayService.getPlayPackages;
export const createPlayPackage = PlayService.createPlayPackage;
export const updatePlayPackage = PlayService.updatePlayPackage;
export const checkIn = PlayService.checkIn;
export const checkInWithQR = PlayService.checkInWithQR;
export const checkOut = PlayService.checkOut;
export const getActiveSessions = PlayService.getActiveSessions;
export const getSessionById = PlayService.getSessionById;
export const getAreaCapacity = PlayService.getAreaCapacity;
export const getAllAreasCapacity = PlayService.getAllAreasCapacity;
export const getCustomerPlayHistory = PlayService.getCustomerPlayHistory;
export const cancelSession = PlayService.cancelSession;
export const createQrCode = PlayService.createQrCode;
export const deleteQrCode = PlayService.deleteQrCode;
