// Order Controller - HTTP routing and validation
import { Elysia, t } from "elysia";
import { OrderService } from "./service";
import { OrderModel } from "./model";
import { authMiddleware } from "../../middleware/auth";
import prisma from "../../lib/prisma";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";

export const order = new Elysia({ prefix: "/orders" })
  .use(authMiddleware) // Protect all order routes

  // GET /orders/kitchen - Get all active orders for KDS
  .get(
    "/kitchen",
    async ({ set }) => {
      try {
        const items = await OrderService.getActiveKitchenOrders();
        return {
          success: true,
          data: items,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to fetch kitchen orders",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Get Active Kitchen Orders",
        tags: ["Orders", "Kitchen"],
        description:
          "Provides a list of active order items for Kitchen Display System (KDS).",
      },
    },
  )

  // GET /orders/:orderNumber/details - Get order details with prices for receipt
  .get(
    "/:orderNumber/details",
    async ({ params, set }) => {
      try {
        const orderDetails = await OrderService.getOrderDetails(
          params.orderNumber as string,
        );
        if (!orderDetails) {
          set.status = 404;
          return {
            success: false,
            error: "Order not found",
            message: `Order with number ${params.orderNumber} was not found`,
          };
        }
        return {
          success: true,
          data: orderDetails,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to fetch order details",
          message: error.message,
        };
      }
    },
    {
      params: OrderModel.orderNumberParam,
      detail: {
        summary: "Get Order Details",
        tags: ["Orders"],
        description:
          "Get detailed order information including prices for receipt printing.",
      },
    },
  )

  // GET /orders/reports - Get sales reports
  .get(
    "/reports",
    async ({ set, query }) => {
      try {
        const reportData = await OrderService.getSalesReports(
          query.startDate,
          query.endDate
        );
        return {
          success: true,
          data: reportData,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to generate sales reports",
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
        summary: "Get Sales Reports",
        tags: ["Orders", "Reports"],
        description: "Provides sales statistics (revenue, items, categories) for a specific date range or default presets.",
      },
    }
  )

  // GET /orders/all-items - Get all order items (including completed ones) with date filtering
  .get(
    "/all-items",
    async ({ set, query }) => {
      try {
        const { startDate, endDate } = query;

        let dateFilter = {};
        if (startDate && endDate) {
          // Adjust endDate to end of day if it's just a date string date
          const endDateTime = new Date(endDate);
          endDateTime.setHours(23, 59, 59, 999);

          dateFilter = {
            created_at: {
              gte: new Date(startDate),
              lte: endDateTime
            }
          };
        }

        // Query all order items directly, not just active ones
        const orderItems = await prisma.order_items.findMany({
          where: {
            orders: {
              status: { not: 'CANCELLED' }
            },
            ...dateFilter
          },
          include: {
            orders: {
              include: {
                tables: true
              }
            },
            menu_items: {
              include: {
                categories: true
              }
            }
          },
          orderBy: {
            created_at: 'desc'
          },
          // If date filter is applied, don't limit (or limit strictly if needed), 
          // otherwise limit to last 100 to avoid "fetching too much" when no filter
          take: (startDate && endDate) ? undefined : 100
        });

        const items = orderItems.map(item => ({
          order_item_id: item.id,
          order_id: item.orders.id, // Added order_id
          order_number: item.orders.order_number,
          table_name: item.orders.tables?.name || null,
          menu_item_id: item.menu_item_id,
          menu_item_name: item.menu_items.name,
          category_name: item.menu_items.categories.name,
          image_url: item.menu_items.image_url,
          quantity: item.quantity,
          unit_price: item.unit_price,
          base_price: item.menu_items.price,
          modifiers: item.modifiers,
          kitchen_status: item.kitchen_status.toLowerCase(),
          order_status: item.orders.status, // Added order_status
          table_id: item.orders.table_id || null, // Added table_id
          total_amount: item.orders.final_total, // Added total_amount
          created_at: item.created_at,
          minutes_since_ordered: (Date.now() - new Date(item.created_at).getTime()) / 1000 / 60
        }));

        return {
          success: true,
          data: items,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to fetch all order items",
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
        summary: "Get All Order Items",
        tags: ["Orders"],
        description:
          "Gets all order items including completed ones for Orders page, with optional date filtering.",
      },
    },
  )

  // POST /orders - Create a new order
  .post(
    "/",
    async ({ body, employee_id, set }) => {
      try {
        const orderId = await OrderService.createOrder({
          ...body,
          employee_id: employee_id!,
        });

        set.status = 201; // Created
        return {
          success: true,
          message: "Order created successfully",
          orderId,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to create order",
          message: error.message,
        };
      }
    },
    {
      body: OrderModel.createOrderBody,
      detail: {
        summary: "Create New Order",
        tags: ["Orders"],
        description:
          "Creates a new order with customer, table, and item details.",
      },
    },
  )

  .post("/test-bill", async ({ body, employee_id, set }) => {
    // 1. สร้างเนื้อหาบิล
    // คุณสามารถแทนที่เนื้อหาในไฟล์ receipt.txt ด้วยการสร้าง String ใน Bun ได้เลย
    // การใช้ String Template Literals จะช่วยให้จัดรูปแบบได้ง่าย
    const receiptContent = `
    \x1B\x40
    \x1B\x61\x01
    \x1D\x21\x11ศูนย์การค้า Bun-tastic
    \x1D\x21\x00
    \x0A
    \x1B\x45\x01บิลเงินสด (CASH)
    \x1B\x45\x00
    \x0A
    ที่อยู่: 123/4 ถนน Bun, กรุงเทพฯ 10110
    โทร: 02-999-9999
    วันที่: 21/11/2568 เวลา: 20:12:00
    \x0A------------------------------------------------
    \x1B\x61\x00
    รายการสินค้า               ราคา/หน่วย  จำนวน  รวม
    ------------------------------------------------
    Bun JS Starter Pack            1,000.00    1   1,000.00
    หนังสือเรียนรู้ Node.js          500.00    2   1,000.00
    แก้วกาแฟโลโก้ Bun                 150.00    1     150.00
    \x0A
    ------------------------------------------------
    \x1B\x61\x02
    \x1B\x45\x01ยอดรวม:                             2,150.00
    \x1B\x45\x00
    \x0A
    ส่วนลด:                                -0.00
    \x1D\x21\x11สุทธิ:                               2,150.00
    \x1D\x21\x00
    \x0A
    ------------------------------------------------
    \x1B\x61\x01
    \x1B\x45\x01ขอบคุณที่มาใช้บริการครับ!
    \x1B\x45\x00
    \x0A\x0A\x0A\x0A
    \x1D\x56\x41\x03
    `;

    // 2. ฟังก์ชันสั่งพิมพ์
    async function printRawReceipt(
      printerName: string,
      content: string,
    ): Promise<void> {
      // ตรวจสอบระบบปฏิบัติการณ์และเลือกคำสั่งที่เหมาะสม
      const isWindows = process.platform === "win32";
      const isLinux = process.platform === "linux";
      const isMac = process.platform === "darwin";

      let printCommand;
      let args;
      let tempFilePath;

      // **บันทึกเนื้อหาบิลลงในไฟล์ชั่วคราว**
      // สำหรับระบบที่ต้องการไฟล์ชั่วคราว
      const tempDir = isWindows ? process.env.TEMP || "/tmp" : "/tmp";
      tempFilePath = `${tempDir}/receipt_${Date.now()}.txt`;
      await Bun.write(tempFilePath, content);

      console.log(`🚀 กำลังส่งพิมพ์บิล Raw Data`);
      console.log(`   ไปยังเครื่องปริ้น: ${printerName}`);
      console.log(`   ระบบปฏิบัติการณ์: ${process.platform}`);

      try {
        // **Windows:** ใช้คำสั่ง print หรือ PowerShell Add-Printer
        if (isWindows) {
          printCommand = "print";
          args = ["/D:", printerName, tempFilePath];
        }
        // **Linux/Unix (มีคำสั่ง lp):** ใช้คำสั่ง lp
        else if (isLinux) {
          // ตรวจสอบว่ามีคำสั่ง lp หรือไม่
          try {
            await Bun.spawn({ cmd: ["which", "lp"] }).exited;
            printCommand = "lp";
            args = [
              "-d",
              printerName,
              "-o",
              "raw", // ส่งข้อมูลดิบไปยังเครื่องพิมพ์
              tempFilePath,
            ];
          } catch (e) {
            // ถ้าไม่มี lp ใช้ lpr แทน
            try {
              await Bun.spawn({ cmd: ["which", "lpr"] }).exited;
              printCommand = "lpr";
              args = ["-P", printerName, "-o", "raw", tempFilePath];
            } catch (e2) {
              throw new Error("ไม่พบคำสั่งพิมพ์ (lp หรือ lpr) บนระบบ");
            }
          }
        }
        // **macOS:** ใช้คำสั่ง lp
        else if (isMac) {
          printCommand = "lp";
          args = ["-d", printerName, "-o", "raw", tempFilePath];
        }
        // **ระบบอื่น:** ใช้ lpr (เป็นมาตรฐาน Unix)
        else {
          try {
            await Bun.spawn({ cmd: ["which", "lpr"] }).exited;
            printCommand = "lpr";
            args = ["-P", printerName, tempFilePath];
          } catch (e) {
            throw new Error("ไม่พบคำสั่งพิมพ์บนระบบนี้");
          }
        }

        const proc = Bun.spawn({
          cmd: [printCommand, ...args],
          stdout: "pipe",
          stderr: "pipe",
        });

        const exitCode = await proc.exited;
        const stderr = await new Response(proc.stderr).text();
        const stdout = await new Response(proc.stdout).text();

        // **ลบไฟล์ชั่วคราว**
        await Bun.file(tempFilePath).delete();

        if (exitCode === 0) {
          console.log("✅ ส่งพิมพ์สำเร็จ!");
          if (stdout) {
            console.log("   Output:", stdout.trim());
          }
        } else {
          console.error(`❌ ส่งพิมพ์ล้มเหลว (Exit Code: ${exitCode})`);
          if (stderr) {
            console.error(`   Error (stderr): ${stderr}`);
          }
          throw new Error(`Failed to print: ${stderr}`);
        }
      } catch (error) {
        console.error("เกิดข้อผิดพลาดในการพิมพ์:", error);

        // พยายาลบไฟล์ชั่วคราวในกรณีเกิดข้อผิดพลาด
        try {
          await Bun.file(tempFilePath).delete();
        } catch (cleanupError) {
          console.error("ไม่สามารถลบไฟล์ชั่วคราว:", cleanupError);
        }

        throw error;
      }
    }

    // --- ข้อมูลที่คุณต้องกำหนด ---
    const PRINTER_NAME = "aiyin"; // เปลี่ยนชื่อเครื่องพิมพ์เป็น aiyin

    // เรียกใช้ฟังก์ชันสั่งพิมพ์
    printRawReceipt(PRINTER_NAME, receiptContent);
    return "AAAAAA";
  })

  // POST /orders/:orderId/use-credit - Use customer credits in order
  // POST /orders/print-receipt - Send receipt image to print service
  .post(
    "/print-receipt",
    async ({ body, set }) => {
      try {
        // Get the image from form data
        const form = await (body as any).file();
        if (!form) {
          set.status = 400;
          return {
            success: false,
            error: "No image file provided",
            message: "Please provide a receipt image file",
          };
        }

        // Get image buffer from form data
        const imageBuffer = await form.arrayBuffer();

        // Create a simple JSON object with the image data
        const imageData = {
          image: Array.from(new Uint8Array(imageBuffer)), // Convert ArrayBuffer to array
          filename: `receipt_${Date.now()}.png`,
          mimeType: "image/png",
        };

        // Send the image data directly to the print service API
        const printServiceUrl = "http://localhost:3001/print";

        try {
          const response = await fetch(printServiceUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(imageData),
          });

          if (!response.ok) {
            throw new Error(
              `Print service responded with status: ${response.status}`,
            );
          }

          return {
            success: true,
            message: "Receipt sent to printer successfully",
          };
        } catch (printError) {
          console.error("Error sending to print service:", printError);
          set.status = 500;
          return {
            success: false,
            error: "Failed to send to print service",
            message:
              "The print service may not be running. Please ensure the print service is running on port 3001.",
          };
        }
      } catch (error: any) {
        console.error("Error processing receipt image:", error);
        set.status = 500;
        return {
          success: false,
          error: "Failed to process receipt",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Print Receipt Image",
        tags: ["Orders", "Printing"],
        description: "Send receipt image to local print service",
      },
      body: {
        type: "multipart/form-data",
        properties: {
          receipt: {
            type: "file",
            format: "image",
            description: "Receipt image to print",
          },
        },
        required: ["receipt"],
      } as any,
    },
  )

  .post(
    "/:orderId/use-credit",
    async ({ params, body, set }) => {
      try {
        const { customer_id, credit_amount } = body as any;

        // Validate credit amount
        if (credit_amount <= 0) {
          set.status = 400;
          return {
            success: false,
            error: "Invalid credit amount",
            message: "Credit amount must be greater than 0",
          };
        }

        // Use credits (FIFO)
        const result = await OrderService.useCustomerCredits(
          params.orderId as string,
          customer_id,
          credit_amount,
        );

        // Check if enough credits were available
        if (result.remaining_to_use > 0) {
          set.status = 400;
          return {
            success: false,
            error: "Insufficient credits",
            message: `Only ${result.total_used} credits available, ${result.remaining_to_use} short`,
          };
        }

        return {
          success: true,
          credits_used: result.credits_used,
          total_used: result.total_used,
          message: "Credits applied successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to use credits",
          message: error.message,
        };
      }
    },
    {
      params: OrderModel.orderIdParam,
      body: OrderModel.useCreditBody,
      detail: {
        summary: "Use Customer Credits in Order",
        tags: ["Orders", "Credits"],
        description:
          "Apply customer credits to an order. Credits are deducted in FIFO order (oldest first).",
      },
    },
  )

  // PATCH /orders/:orderId - Update order basic info (table, notes)
  .patch(
    "/:orderId",
    async ({ params, body, set }) => {
      try {
        const { table_id, notes } = body as any;
        await OrderService.updateOrderBasicInfo(
          params.orderId as string,
          { table_id, notes }
        );

        return {
          success: true,
          message: "Order updated successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to update order",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Update Order Basic Info",
        tags: ["Orders"],
        description: "Update the table ID or notes of an existing order.",
      },
    }
  )

  // PATCH /orders/:orderId/items - Add items to order
  .patch(
    "/:orderId/items",
    async ({ params, body, set }) => {
      try {
        const { items } = body as any;
        await OrderService.addItemsToOrder(
          params.orderId as string,
          items
        );

        return {
          success: true,
          message: "Items added to order successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to add items to order",
          message: error.message,
        };
      }
    },
    {
      // params: OrderModel.orderIdParam, // Assuming this exists or just string
      // body: OrderModel.addItemsBody, // Need to define this model or use inline
      detail: {
        summary: "Add Items to Order",
        tags: ["Orders"],
        description: "Add new items to an existing order.",
      },
    }
  )

  // DELETE /orders/:orderId/items/:orderItemId - Remove item from order
  .delete(
    "/:orderId/items/:orderItemId",
    async ({ params, set }) => {
      try {
        await OrderService.removeOrderItem(
          params.orderId as string,
          params.orderItemId as string
        );

        return {
          success: true,
          message: "Item removed from order successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to remove item from order",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Remove Item from Order",
        tags: ["Orders"],
        description: "Remove an item from an existing order.",
      },
    }
  )

  // PATCH /orders/:orderId/items/:orderItemId - Update item quantity
  .patch(
    "/:orderId/items/:orderItemId",
    async ({ params, body, set }) => {
      try {
        const { quantity, modifiers } = body as any;
        await OrderService.updateOrderItem(
          params.orderId as string,
          params.orderItemId as string,
          {
            quantity: quantity !== undefined ? Number(quantity) : undefined,
            modifiers
          }
        );

        return {
          success: true,
          message: "Item quantity updated successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to update item quantity",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Update Order Item Quantity",
        tags: ["Orders"],
        description: "Update the quantity of an existing order item.",
      },
    }
  )

  // POST /orders/:orderId/pay - Process payment
  .post(
    "/:orderId/pay",
    async ({ params, body, set }) => {
      try {
        const { paymentMethod, amountTendered, discount } = body as any;
        const result = await OrderService.processPayment(
          params.orderId as string,
          {
            paymentMethod,
            amountTendered,
            discount
          }
        );

        return {
          success: true,
          message: "Payment processed successfully",
          change: result.change
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to process payment",
          message: error.message,
        };
      }
    },
    {
      detail: {
        summary: "Process Order Payment",
        tags: ["Orders", "Payment"],
        description: "Process payment for an order and calculate change.",
      },
    }
  );
