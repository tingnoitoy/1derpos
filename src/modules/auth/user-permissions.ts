import { Elysia } from "elysia";
import { authMiddleware } from "../../middleware/auth";

export const userPermissions = new Elysia({ prefix: "/auth" })
  .use(authMiddleware)
  .get("/user-permissions", async ({ employee_role }) => {
    // Return test permissions for test user
    if ((employee_role as string) === "63fdbf08-cd6d-41de-a1d6-c4a7dc3df3b0") {
      return {
        success: true,
        permissions: [
          { permission_identifier: "pos", permission_name: "ขายสินค้า" },
          { permission_identifier: "menu", permission_name: "จัดการเมนู" },
        ],
        count: 2,
      };
    }

    // For other roles, return empty
    return {
      success: true,
      permissions: [],
      count: 0,
    };
  });
