// Play Controller - HTTP routing and validation
import { Elysia, t } from "elysia";
import { PlayService } from "./service";
import prisma from "../../lib/prisma";
import { authMiddleware, requireAdmin } from "../../middleware/auth";
import { PlayModel } from "./model";

export const play = new Elysia({ prefix: "/play" })
  .use(authMiddleware)

  // Register models
  .model("Play.checkInBody", PlayModel.checkInBody)
  .model("Play.checkOutBody", PlayModel.checkOutBody)
  .model("Play.createPackageBody", PlayModel.createPackageBody)
  .model("Play.createQrCodeBody", PlayModel.createQrCodeBody)
  .model("Play.updatePackageBody", PlayModel.updatePackageBody)
  .model("Play.sessionParams", PlayModel.sessionParams)
  .model("Play.trackerParams", PlayModel.trackerParams)
  .model("Play.customerParams", PlayModel.customerParams)
  .model("Play.packageParams", PlayModel.packageParams)
  .model("Play.playArea", PlayModel.playArea)
  .model("Play.playAreasResponse", PlayModel.playAreasResponse)
  .model("Play.playAreaCapacity", PlayModel.playAreaCapacity)
  .model("Play.playAreasCapacityResponse", PlayModel.playAreasCapacityResponse)
  .model("Play.playPackage", PlayModel.playPackage)
  .model("Play.playPackagesResponse", PlayModel.playPackagesResponse)
  .model("Play.playSession", PlayModel.playSession)
  .model("Play.playSessionsResponse", PlayModel.playSessionsResponse)
  .model("Play.errorResponse", PlayModel.errorResponse)

  // GET /play/areas - Get all play areas
  .get(
    "/areas",
    async ({ set }) => {
      try {
        const areas = await prisma.play_areas.findMany({
          where: { is_active: true },
          orderBy: { area_type: 'asc' }
        });

        return {
          success: true,
          areas,
          count: areas.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get play areas",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get all play areas",
        tags: ["Play Area"],
        description: "Get list of all active play areas with capacity info",
      },
    },
  )

  // GET /play/areas/capacity - Get areas with real-time capacity
  .get(
    "/areas/capacity",
    async ({ set }) => {
      try {
        const areas = await PlayService.getAllAreasCapacity();

        return {
          success: true,
          areas,
          count: areas.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get area capacity",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get play areas capacity",
        tags: ["Play Area"],
        description: "Get real-time capacity status for all play areas",
      },
    },
  )

  // GET /play/packages - Get all play packages
  .get(
    "/packages",
    async ({ set, query }) => {
      try {
        const packages = await PlayService.getPlayPackages(query.area_type);

        return {
          success: true,
          packages,
          count: packages.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get play packages",
          message: error.message,
        };
      }
    },
    {
      query: t.Object({
        area_type: t.Optional(t.String()),
      }),
      detail: {
        summary: "Get all play packages",
        tags: ["Play Area"],
        description: "Get list of all active play packages",
      },
    },
  )

  // POST /play/check-in - Check-in kids to play area (traditional method)
  .post(
    "/check-in",
    async ({ body, employee_id, set }) => {
      try {
        const result = await PlayService.checkIn(body);

        set.status = 201;
        return result;
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Check-in failed",
          message: error.message,
        };
      }
    },
    {
      body: PlayModel.checkInBody,
      detail: {
        summary: "Check-in kids",
        tags: ["Play Area"],
        description:
          "Check-in kids to play area, generate trackers, and create customer credits",
      },
    },
  )

  // POST /play/check-in-qr - Check-in using QR code
  .post(
    "/check-in-qr",
    async ({ body, employee_id, set }) => {
      try {
        const result = await PlayService.checkInWithQR(body);

        set.status = 201;
        return result;
      } catch (error: any) {
        console.error("Check-in error:", error);
        set.status = 400;
        return {
          error: "Check-in failed",
          message: error.message,
        };
      }
    },
    {
      body: PlayModel.checkInQRBody,
      detail: {
        summary: "Check-in using QR code",
        tags: ["Play Area"],
        description:
          "Check-in kids to play area using QR code data, no need to manually enter name and phone",
      },
    },
  )

  // POST /play/check-out - Check-out kid from play area
  .post(
    "/check-out",
    async ({ body, set }) => {
      try {
        const result = await PlayService.checkOut(body);

        return result;
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Check-out failed",
          message: error.message,
        };
      }
    },
    {
      body: PlayModel.checkOutBody,
      detail: {
        summary: "Check-out kid",
        tags: ["Play Area"],
        description:
          "Check-out kid from play area using tracker ID and calculate overtime fees",
      },
    },
  )

  // GET /play/active - Get all active play sessions
  .get(
    "/active",
    async ({ set }) => {
      try {
        const sessions = await PlayService.getActiveSessions();

        return {
          success: true,
          sessions,
          count: sessions.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get active sessions",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get active sessions",
        tags: ["Play Area"],
        description: "Get list of all currently active play sessions",
      },
    },
  )

  // GET /play/sessions/active - Get all active play sessions
  .get(
    "/sessions/active",
    async ({ set }) => {
      try {
        const sessions = await PlayService.getActiveSessions();

        return {
          success: true,
          sessions,
          count: sessions.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get active sessions",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get active sessions",
        tags: ["Play Area"],
        description: "Get list of all currently active play sessions",
      },
    },
  )

  // GET /play/sessions/:id - Get session by ID
  .get(
    "/sessions/:id",
    async ({ params, set }) => {
      try {
        const session = await PlayService.getSessionById(params.id);

        if (!session) {
          set.status = 404;
          return { error: "Session not found" };
        }

        return {
          success: true,
          ...session,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get session",
          message: error.message,
        };
      }
    },
    {
      params: PlayModel.sessionParams,
      detail: {
        summary: "Get session by ID",
        tags: ["Play Area"],
        description: "Get play session details with customer and kids info",
      },
    },
  )

  // GET /play/tracker/:tracker_id - Get session by tracker ID
  .get(
    "/tracker/:tracker_id",
    async ({ params, set }) => {
      try {
        const session = await PlayService.getSessionByTracker(
          params.tracker_id,
        );

        if (!session) {
          set.status = 404;
          return { error: "Tracker not found" };
        }

        return {
          success: true,
          session,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get session",
          message: error.message,
        };
      }
    },
    {
      params: PlayModel.trackerParams,
      detail: {
        summary: "Get session by tracker",
        tags: ["Play Area"],
        description: "Get play session details using tracker ID",
      },
    },
  )

  // GET /play/customer/:customer_id/history - Get customer play history
  .get(
    "/customer/:customer_id/history",
    async ({ params, query, set }) => {
      try {
        const limit = parseInt(query.limit || "10");
        const history = await PlayService.getCustomerPlayHistory(
          params.customer_id,
          limit,
        );

        return {
          success: true,
          history,
          count: history.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get play history",
          message: error.message,
        };
      }
    },
    {
      params: PlayModel.customerParams,
      query: t.Object({
        limit: t.Optional(t.String()),
      }),
      detail: {
        summary: "Get customer play history",
        tags: ["Play Area"],
        description: "Get customer's play session history",
      },
    },
  )



  // POST /play/sessions/:id/cancel - Cancel session
  .post(
    "/sessions/:id/cancel",
    async ({ params, set }) => {
      try {
        await PlayService.cancelSession(params.id);

        return {
          success: true,
          message: "Session cancelled successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Failed to cancel session",
          message: error.message,
        };
      }
    },
    {
      params: PlayModel.sessionParams,
      detail: {
        summary: "Cancel session",
        tags: ["Play Area"],
        description: "Cancel a play session",
      },
    },
  )

  // GET /play/qrcodes - Get all QR codes (TODO: Fix TypeScript)

  .get(
    "/qrcodes",
    async ({ set }) => {
      try {
        const qrCodes = await PlayService.getAllQrCodes();

        return {
          success: true,
          qrcodes: qrCodes,
          count: qrCodes.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get QR codes",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get all QR codes",
        tags: ["Play Area"],
        description: "Get list of all QR codes",
      },
    },
  )

  // Get next available QR code number for an area
  .get(
    "/next-qr-number/:areaId",
    async ({ params: { areaId }, query, set }) => {
      try {
        // Get date suffix (default to today DDMMYY)
        const today = new Date();
        const dd = String(today.getDate()).padStart(2, "0");
        const mm = String(today.getMonth() + 1).padStart(2, "0");
        const yy = String(today.getFullYear()).slice(-2);
        const dateSuffix = query.date || `${dd}${mm}${yy}`;

        // Get all existing QR codes for this area for the specific date
        // We look for codes ending with "-DDMMYY"
        const existingQRs = await prisma.play_area_qrcodes.findMany({
          where: {
            play_area_id: areaId,
            code: { contains: `-${dateSuffix}` }
          },
          orderBy: { code: 'asc' },
          select: { code: true }
        });

        // Extract numbers from codes (format: NNNZ-DDMMYY)
        // parseInt("001A-...") returns 1, which is exactly what we want
        const usedNumbers = existingQRs
          .map((qr: any) => parseInt(qr.code, 10))
          .filter((num: number) => !isNaN(num))
          .sort((a: number, b: number) => a - b);

        // Find next available number (always increment from the latest/highest number)
        const nextNumber = usedNumbers.length > 0 ? Math.max(...usedNumbers) + 1 : 1;

        // Format as 3-digit string
        const suggestedCode = nextNumber.toString().padStart(3, "0");

        return {
          success: true,
          suggestedCode,
          nextNumber,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get next QR number",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get next QR number",
        tags: ["Play Area"],
        parameters: [
          {
            in: "query",
            name: "date",
            schema: { type: "string" },
            description: "Date suffix (DDMMYY)",
          },
        ],
        description: "Get the next available QR code number for a specific area",
      },
    },
  )

  .get(
    "/today-qrcodes",
    async ({ set, query }) => {
      try {
        const includeCompleted = query.include_completed === 'true';
        const qrCodes = await PlayService.getTodayQrCodes(includeCompleted);
        return {
          success: true,
          data: qrCodes,
          count: qrCodes.length,
        };
      } catch (error: any) {
        console.error("Error getting today QR codes:", error);
        set.status = 500;
        return {
          error: "Failed to get QR codes",
          message: error.message,
        };
      }
    },
    {
      query: t.Object({
        include_completed: t.Optional(t.String()),
      }),
      detail: {
        summary: "Get Today QR codes",
        tags: ["Play Area"],
        description: "Get list of Today QR codes",
      },
    },
  )

  // GET /play/reports/daily - Get daily report
  .get(
    "/reports/daily",
    async ({ set, query }) => {
      try {
        const report = await PlayService.getDailyReport(
          query.startDate,
          query.endDate
        );
        return {
          success: true,
          data: report,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          error: "Failed to get daily report",
          message: error.message,
        };
      }
    },
    {
      query: t.Object({
        startDate: t.Optional(t.String()),
        endDate: t.Optional(t.String()),
      }),
      detail: {
        summary: "Get daily play report",
        tags: ["Play Area", "Reports"],
        description: "Get summary of today's QR codes and revenue",
      },
    },
  )

  // POST /play/qrcodes - Create a QR code record
  .post(
    "/qrcodes",
    async ({ body, set }) => {
      try {
        const qrCode = await PlayService.createQrCode(body);
        set.status = 201;
        return {
          success: true,
          qrCode,
          message: "QR Code created successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Failed to create QR code",
          message: error.message,
        };
      }
    },
    {
      body: "Play.createQrCodeBody",
      detail: {
        summary: "Create a Play Area QR Code",
        tags: ["Play Area"],
        description: "Create a new QR code record for a play area",
      },
    },
  )

  // DELETE /play/qrcodes/:id - Delete a QR code
  .delete(
    "/qrcodes/:id",
    async ({ params, set }) => {
      try {
        await PlayService.deleteQrCode(params.id);
        return {
          success: true,
          message: "QR Code deleted successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Failed to delete QR code",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Delete QR Code",
        tags: ["Play Area"],
        description: "Delete a QR code (only if not checked in)",
      },
    },
  )

  // POST /play/packages - Create play package
  .post(
    "/packages",
    async ({ body, set }) => {
      try {
        const pkg = await PlayService.createPlayPackage(body);

        set.status = 201;
        return {
          success: true,
          package: pkg,
          message: "Play package created successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Failed to create play package",
          message: error.message,
        };
      }
    },
    {
      body: PlayModel.createPackageBody,
      detail: {
        summary: "Create play package",
        tags: ["Play Area", "Admin"],
        description: "Create a new play package (Admin only)",
      },
    },
  )

  // PATCH /play/packages/:id - Update play package
  .patch(
    "/packages/:id",
    async ({ params, body, set }) => {
      try {
        const pkg = await PlayService.updatePlayPackage(params.id, body);

        return {
          success: true,
          package: pkg,
          message: "Play package updated successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          error: "Failed to update play package",
          message: error.message,
        };
      }
    },
    {
      params: PlayModel.packageParams,
      body: PlayModel.updatePackageBody,
      detail: {
        summary: "Update play package",
        tags: ["Play Area", "Admin"],
        description: "Update play package (Admin only)",
      },
    },
  );
