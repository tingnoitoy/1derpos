// 1derland POS System - App Definition
import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { swagger } from "@elysiajs/swagger";
import { env, validateEnv } from "./config/env";
import prisma from "./lib/prisma";
import { staticPlugin } from '@elysiajs/static'
import { resolve } from 'path'
// Import modules
import { t } from "elysia";
import { auth } from "./modules/auth";
import { userPermissions } from "./modules/auth/user-permissions";
import { order } from "./modules/order";
import { customer } from "./modules/customer";
import { menu } from "./modules/menu";
import { kitchen } from "./modules/kitchen";
import { inventory } from "./modules/inventory";
import { play } from "./modules/play";
import { tables } from "./modules/tables";
import { bookings } from "./modules/bookings";
import { employees } from "./modules/employees";
import { system } from "./modules/system";
import { systemService } from "./modules/system/service";
import { cron } from '@elysiajs/cron';

// Import only websocket routes from legacy routes (others now in modules)
import { websocketRoutes, websocketHandlers } from "./routes/websocket";

// Validate environment variables
validateEnv();

const frontendDistPath = resolve(import.meta.dir, '../frontend/dist');

// Create main app instance
export const app = new Elysia()

  // Add CORS support
  .use(
    cors({
      origin: (request) => {
        const origin = request.headers.get("origin");
        // Allow localhost origins for development
        if (
          origin &&
          (origin.includes("localhost") ||
            origin.includes("127.0.0.1") ||
            origin.includes("192.168.100") ||
            origin.includes("*"))
        ) {
          return true;
        }
        // Allow production origins based on env
        return env.ENABLE_CORS ? true : false;
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    }),
  )

  // Root route to handle base path requests (useful if frontend static serving fails)
  // .get("/", () => ({
  //   success: true,
  //   message: "1derland POS API is running. If you are seeing this, the frontend static files might not be serving correctly.",
  //   timestamp: new Date().toISOString(),
  // }))
  // Add Swagger documentation
  .use(
    swagger({
      documentation: {
        info: {
          title: "1derland POS API",
          version: "1.0.0",
          description: "API documentation for 1derland Kids Cafe POS System",
        },
        tags: [
          { name: "Auth", description: "Authentication endpoints" },
          { name: "Orders", description: "Order and POS system" },
          { name: "Customers", description: "Customer management" },
          { name: "Play Area", description: "Play area check-in/out system" },
          { name: "Menu", description: "Menu and categories" },
          { name: "Kitchen", description: "Kitchen display system" },
          { name: "Inventory", description: "Inventory management" },
          { name: "Bookings", description: "Event bookings and reservations" },
          { name: "Reports", description: "Sales and analytics reports" },
          { name: "Admin", description: "Admin only endpoints" },
          { name: "Tables", description: "Table management" },
          { name: "Employees", description: "Employee management" },
        ],
        components: {
          securitySchemes: {
            bearerAuth: {
              type: "http",
              scheme: "bearer",
              bearerFormat: "JWT",
            },
          },
        },
      },
      path: "/docs",
      exclude: ["/docs", "/docs/json"],
    }),
  )

  // API Routes - all under /api prefix
  .group(
    "/api",
    (app) =>
      app
        // Health check endpoint
        .get("/", () => ({
          success: true,
          message: "🎉 Welcome to 1derland POS API",
          version: "1.0.0",
          timestamp: new Date().toISOString(),
        }))

        // Health check endpoint
        .get("/health", async () => {
          let dbConnected = false;
          try {
            await prisma.$queryRaw`SELECT 1`;
            dbConnected = true;
          } catch (e) {
            console.error("Health check DB error:", e);
          }

          return {
            success: true,
            status: "healthy",
            database: dbConnected ? "connected" : "disconnected",
            timestamp: new Date().toISOString(),
          };
        })

        // Register all module-based API routes
        .use(auth)
        .use(userPermissions) // User permissions module
        .use(order)
        .use(customer) // New customer module
        .use(menu) // New menu module
        .use(kitchen) // New kitchen module
        .use(inventory) // New inventory module
        .use(play) // New play module
        .use(tables as any) // New tables module
        .use(bookings as any) // New bookings module
        .use(employees as any) // New employees module
        .use(system as any)

        // Register test routes for QR code functionality
        .get("/test", () => ({
          message: "Test routes available",
          endpoints: [
            "POST /test/create-qr - Create test QR code",
            "GET /test/list-qr - List test QR codes",
          ],
        }))
        .post(
          "/test/create-qr",
          async ({ body, set }) => {
            try {
              console.log("Test QR creation:", body);

              // Basic validation
              if (!body.code || !body.code.trim()) {
                set.status = 400;
                return { error: "QR code is required" };
              }

              if (!body.play_area_id) {
                set.status = 400;
                return { error: "Play area ID is required" };
              }

              // Check if play area exists
              const playArea = await prisma.play_areas.findFirst({
                where: {
                  id: body.play_area_id,
                  is_active: true
                }
              });

              if (!playArea) {
                set.status = 404;
                return { error: "Play area not found or inactive" };
              }

              // Create QR code
              const qrCode = await prisma.play_area_qrcodes.upsert({
                where: { code: body.code },
                update: {
                  status: 'generated',
                  play_area_id: body.play_area_id,
                  updated_at: new Date()
                },
                create: {
                  code: body.code,
                  play_area_id: body.play_area_id,
                  status: 'generated'
                }
              });

              console.log("QR Code created:", qrCode);

              set.status = 201;
              return {
                success: true,
                qrCode,
                message: "Test QR Code created successfully",
              };
            } catch (error: any) {
              console.error("Test QR creation error:", error);
              set.status = 500;
              return {
                error: "Failed to create test QR code",
                message: error.message,
              };
            }
          },
          {
            body: t.Object({
              code: t.String(),
              play_area_id: t.String(),
            }),
          },
        )
        .get("/test/list-qr", async ({ set }) => {
          try {
            const qrcodes = await prisma.play_area_qrcodes.findMany({
              orderBy: { created_at: 'desc' },
              take: 10
            });

            return {
              success: true,
              qrcodes,
              count: qrcodes.length,
            };
          } catch (error: any) {
            console.error("Test QR listing error:", error);
            set.status = 500;
            return {
              error: "Failed to list test QR codes",
              message: error.message,
            };
          }
        })
        // Register websocket routes (still using legacy routes)
        .use(websocketRoutes),
  )

  // Unified Static File Serving + SPA Fallback
  .get('*', async ({ path, set }) => {
    if (path.startsWith('/api')) {
      set.status = 404;
      return { success: false, error: 'Not Found' };
    }

    // Attempt to serve static file first
    const filePath = frontendDistPath + path;
    const file = Bun.file(filePath);

    if (await file.exists()) {
      return file;
    }

    // Default to index.html for SPA routing
    const indexFile = Bun.file(frontendDistPath + '/index.html');

    if (await indexFile.exists()) {
      set.headers['content-type'] = 'text/html';
      return indexFile;
    } else {
      set.status = 404;
      return "Frontend build not found. Please run 'bun run build' in frontend folder.";
    }
  })



  // Global error handler
  .onError(({ code, error, set }) => {
    console.error("Error:", error);

    if (code === "VALIDATION") {
      set.status = 400;
      return {
        success: false,
        error: "Validation Error",
        message: (error as any).message || "Validation failed",
        details: error,
      };
    }

    if (code === "NOT_FOUND") {
      set.status = 404;
      return {
        success: false,
        error: "Not Found",
        message: "The requested resource was not found",
      };
    }

    // Default error response
    const err = error as any;
    set.status = err.status || 500;
    return {
      success: false,
      error: err.name || "Internal Server Error",
      message: err.message || "An unexpected error occurred",
    };
  })

  // Cron Job for Database Backup - every day at midnight
  .use(
    cron({
      name: 'database-backup',
      pattern: '0 0 * * *', // Every day at 00:00 (Midnight)
      async run() {
        console.log('⏰ Running scheduled database backup...');
        try {
          await systemService.backupDatabase();
          console.log('✅ Scheduled backup completed successfully');
        } catch (error) {
          console.error('❌ Scheduled backup failed:', error);
        }
      }
    })
  );

export default app;
