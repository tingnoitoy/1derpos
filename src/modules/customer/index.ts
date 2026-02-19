// Customer Controller - HTTP routing and validation
import { Elysia, t } from "elysia";
import { CustomerService } from "./service";
import { authMiddleware } from "../../middleware/auth";

export const customer = new Elysia({ prefix: "/customers" })
  .use(authMiddleware) // Protect all customer routes

  // POST /customers/find-or-create - Find or create customer by phone
  .post(
    "/find-or-create",
    async ({ body, set }) => {
      try {
        const { phone, name } = body as any;
        const customer = await CustomerService.findOrCreate(phone, name);

        set.status = 201;
        return {
          success: true,
          customer,
          message: "Customer retrieved or created successfully",
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to find or create customer",
          message: error.message,
        };
      }
    },
    {
      body: t.Object({
        phone: t.String({ minLength: 9, maxLength: 15 }),
        name: t.String({ minLength: 2 }),
      }),
      detail: {
        summary: "Find or Create Customer",
        tags: ["Customers"],
        description: "Find existing customer by phone or create a new one",
      },
    },
  )

  // GET /customers/search - Search customers by name or phone
  .get(
    "/search",
    async ({ query, set }) => {
      try {
        const { q, limit } = query as any;
        const limitNumber = limit ? parseInt(limit) : 10;

        const customers = await CustomerService.search(q, limitNumber);

        return {
          success: true,
          customers,
          count: customers.length,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to search customers",
          message: error.message,
        };
      }
    },
    {
      query: t.Object({
        q: t.String({ minLength: 1 }),
        limit: t.Optional(t.String()),
      }),
      detail: {
        summary: "Search Customers",
        tags: ["Customers"],
        description: "Search customers by name or phone number",
      },
    },
  )

  // GET /customers - Get all customers with pagination
  .get(
    "/",
    async ({ query, set }) => {
      try {
        const { page, limit } = query as any;
        const pageNum = page ? parseInt(page) : 1;
        const limitNum = limit ? parseInt(limit) : 20;

        const result = await CustomerService.getAllCustomers(pageNum, limitNum);

        return {
          success: true,
          data: result.customers,
          count: result.customers.length,
          total: result.total,
          page: pageNum,
          limit: limitNum,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to get customers",
          message: error.message,
        };
      }
    },
    {
      query: t.Object({
        page: t.Optional(t.String()),
        limit: t.Optional(t.String()),
      }),
      detail: {
        summary: "Get All Customers",
        tags: ["Customers"],
        description: "Get all customers with pagination",
      },
    },
  )

  // GET /customers/:id - Get customer by ID
  .get(
    "/:id",
    async ({ params, set }) => {
      try {
        const customer = await CustomerService.getCustomerById(
          params.id as string,
        );

        if (!customer) {
          set.status = 404;
          return {
            success: false,
            error: "Customer not found",
            message: "Customer with specified ID does not exist",
          };
        }

        return {
          success: true,
          customer,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to get customer",
          message: error.message,
        };
      }
    },
    {
      params: t.Object({
        id: t.String(),
      }),
      detail: {
        summary: "Get Customer by ID",
        tags: ["Customers"],
        description: "Get a specific customer by their ID",
      },
    },
  )

  // GET /customers/:id/details - Get customer with kids and credits
  .get(
    "/:id/details",
    async ({ params, set }) => {
      try {
        const customerDetails =
          await CustomerService.getCustomerWithKidsAndCredits(
            params.id as string,
          );

        if (!customerDetails.customer) {
          set.status = 404;
          return {
            success: false,
            error: "Customer not found",
            message: "Customer with specified ID does not exist",
          };
        }

        return {
          success: true,
          customer: customerDetails.customer,
          kids: customerDetails.kids,
          credits: customerDetails.credits,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to get customer details",
          message: error.message,
        };
      }
    },
    {
      params: t.Object({
        id: t.String(),
      }),
      detail: {
        summary: "Get Customer Details",
        tags: ["Customers"],
        description: "Get customer with their kids and credit information",
      },
    },
  )

  // PATCH /customers/:id - Update customer
  .patch(
    "/:id",
    async ({ params, body, set }) => {
      try {
        const customer = await CustomerService.updateCustomer(
          params.id as string,
          body as any,
        );

        return {
          success: true,
          customer,
          message: "Customer updated successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to update customer",
          message: error.message,
        };
      }
    },
    {
      params: t.Object({
        id: t.String(),
      }),
      body: t.Object({
        name: t.Optional(t.String({ minLength: 2 })),
        phone: t.Optional(t.String({ minLength: 9, maxLength: 15 })),
        line_id: t.Optional(t.String()),
        email: t.Optional(t.String()),
        notes: t.Optional(t.String()),
      }),
      detail: {
        summary: "Update Customer",
        tags: ["Customers"],
        description: "Update customer information",
      },
    },
  )

  // POST /customers/:id/kids - Add a kid to customer
  .post(
    "/:id/kids",
    async ({ params, body, set }) => {
      try {
        const kid = await CustomerService.addKidToCustomer(
          params.id as string,
          body as any,
        );

        set.status = 201;
        return {
          success: true,
          kid,
          message: "Kid added successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to add kid",
          message: error.message,
        };
      }
    },
    {
      params: t.Object({
        id: t.String(),
      }),
      body: t.Object({
        name: t.String({ minLength: 2 }),
        birthdate: t.Optional(t.String()),
        allergies: t.Optional(t.Array(t.String())),
        notes: t.Optional(t.String()),
      }),
      detail: {
        summary: "Add Kid to Customer",
        tags: ["Customers", "Kids"],
        description: "Add a new kid to a customer",
      },
    },
  )

  // POST /customers/:id/credits - Add credit for customer
  .post(
    "/:id/credits",
    async ({ params, body, set }) => {
      try {
        const credit = await CustomerService.addCreditToCustomer(
          params.id as string,
          body as any,
        );

        set.status = 201;
        return {
          success: true,
          credit,
          message: "Credit added successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to add credit",
          message: error.message,
        };
      }
    },
    {
      params: t.Object({
        id: t.String(),
      }),
      body: t.Object({
        amount: t.Number({ minimum: 0 }),
        expires_hours: t.Optional(t.Number()),
        source_type: t.Optional(t.String()),
        notes: t.Optional(t.String()),
      }),
      detail: {
        summary: "Add Credit to Customer",
        tags: ["Customers", "Credits"],
        description: "Add credit balance for a customer",
      },
    },
  )

  // GET /customers/:id/credits/balance - Get customer credit balance
  .get(
    "/:id/credits/balance",
    async ({ params, set }) => {
      try {
        const creditBalance = await CustomerService.getCustomerCreditBalance(
          params.id as string,
        );

        return {
          success: true,
          total_balance: creditBalance.total_balance,
          credits: creditBalance.credits,
        };
      } catch (error: any) {
        set.status = 500;
        return {
          success: false,
          error: "Failed to get credit balance",
          message: error.message,
        };
      }
    },
    {
      params: t.Object({
        id: t.String(),
      }),
      detail: {
        summary: "Get Customer Credit Balance",
        tags: ["Customers", "Credits"],
        description: "Get total credit balance and details for a customer",
      },
    },
  )

  // PATCH /customers/:id/credits/:credit_id/expiry - Update credit expiry
  .patch(
    "/:id/credits/:credit_id/expiry",
    async ({ params, body, set }) => {
      try {
        const { id, credit_id } = params as any;

        const credit = await CustomerService.updateCreditExpiry(
          id,
          credit_id,
          (body as any).expires_at,
        );

        return {
          success: true,
          credit,
          message: "Credit expiry updated successfully",
        };
      } catch (error: any) {
        set.status = 400;
        return {
          success: false,
          error: "Failed to update credit expiry",
          message: error.message,
        };
      }
    },
    {
      params: t.Object({
        id: t.String(),
        credit_id: t.String(),
      }),
      body: t.Object({
        expires_at: t.String(),
      }),
      detail: {
        summary: "Update Credit Expiry",
        tags: ["Customers", "Credits"],
        description: "Update to expiry date of a customer credit",
      },
    },
  );
