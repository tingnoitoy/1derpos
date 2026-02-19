// Customer Service - Business logic for customer management
import prisma from "../../lib/prisma";
import { Prisma } from "@prisma/client";

export abstract class CustomerService {
  /**
   * Find existing customer by phone or create a new one
   */
  static async findOrCreate(phone: string, name: string): Promise<any> {
    try {
      // First try to find existing customer by phone
      const existingCustomer = await prisma.customers.findUnique({
        where: { phone }
      });

      if (existingCustomer) {
        return existingCustomer;
      }

      // Create new customer if not found
      const newCustomer = await prisma.customers.create({
        data: {
          name,
          phone,
          // created_at and updated_at are handled by Prisma defaults
        } as any // Cast to any to avoid potential id issues if types are stale
      });

      return newCustomer;
    } catch (error) {
      console.error("Find or create customer error:", error);
      throw error;
    }
  }

  /**
   * Search customers by name or phone
   */
  static async search(query: string, limit: number = 10): Promise<any[]> {
    try {
      const customers = await prisma.customers.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { phone: { contains: query, mode: 'insensitive' } }
          ]
        },
        orderBy: { name: 'asc' },
        take: limit
      });

      return customers;
    } catch (error) {
      console.error("Search customers error:", error);
      throw error;
    }
  }

  /**
   * Get all customers with pagination
   */
  static async getAllCustomers(
    page: number = 1,
    limit: number = 20,
  ): Promise<{
    customers: any[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const skip = (page - 1) * limit;

      const [count, customers] = await prisma.$transaction([
        prisma.customers.count(),
        prisma.customers.findMany({
          orderBy: { name: 'asc' },
          take: limit,
          skip
        })
      ]);

      return {
        customers,
        total: count,
        page,
        limit,
      };
    } catch (error) {
      console.error("Get all customers error:", error);
      throw error;
    }
  }

  /**
   * Get customer by ID
   */
  static async getCustomerById(customerId: string): Promise<any | null> {
    try {
      const customer = await prisma.customers.findUnique({
        where: { id: customerId }
      });

      return customer || null;
    } catch (error) {
      console.error("Get customer by ID error:", error);
      throw error;
    }
  }

  /**
   * Get customer with kids and credits
   */
  static async getCustomerWithKidsAndCredits(customerId: string): Promise<{
    customer: any | null;
    kids: any[];
    credits: any[];
  }> {
    try {
      // Get customer
      const customer = await prisma.customers.findUnique({
        where: { id: customerId }
      });

      // Get kids
      const kids = await prisma.kids.findMany({
        where: { customer_id: customerId },
        orderBy: { name: 'asc' }
      });

      // Get credits
      const credits = await prisma.customer_credits.findMany({
        where: {
          customer_id: customerId,
          is_used: false,
          expires_at: { gt: new Date() }
        },
        orderBy: { expires_at: 'asc' }
      });

      return {
        customer: customer || null,
        kids,
        credits,
      };
    } catch (error) {
      console.error("Get customer with kids and credits error:", error);
      throw error;
    }
  }

  /**
   * Update customer information
   */
  static async updateCustomer(
    customerId: string,
    data: {
      name?: string;
      phone?: string;
      line_id?: string;
      email?: string;
      notes?: string;
    },
  ): Promise<any> {
    try {
      // Check if customer exists first
      const existing = await prisma.customers.findUnique({
        where: { id: customerId }
      });

      if (!existing) {
        throw new Error("Customer not found");
      }

      const customer = await prisma.customers.update({
        where: { id: customerId },
        data: {
          ...data,
          updated_at: new Date()
        }
      });

      return customer;
    } catch (error) {
      console.error("Update customer error:", error);
      throw error;
    }
  }

  /**
   * Add a kid to customer
   */
  static async addKidToCustomer(
    customerId: string,
    kidData: {
      name: string;
      birthdate?: string;
      allergies?: string[];
      notes?: string;
    },
  ): Promise<any> {
    try {
      const kid = await prisma.kids.create({
        data: {
          customer_id: customerId,
          name: kidData.name,
          birthdate: kidData.birthdate ? new Date(kidData.birthdate) : null,
          allergies: kidData.allergies || [],
          notes: kidData.notes || null,
        } as any
      });

      return kid;
    } catch (error) {
      console.error("Add kid to customer error:", error);
      throw error;
    }
  }

  /**
   * Add credit to customer
   */
  static async addCreditToCustomer(
    customerId: string,
    creditData: {
      amount: number;
      expires_hours?: number;
      source_type?: string;
      notes?: string;
    },
  ): Promise<any> {
    try {
      // Calculate expiry date
      const expiresAt = new Date();
      expiresAt.setHours(
        expiresAt.getHours() + (creditData.expires_hours || 24),
      );

      // Note: source_type is not in schema, so we skip it.
      const credit = await prisma.customer_credits.create({
        data: {
          customer_id: customerId,
          initial_amount: creditData.amount,
          remaining_amount: creditData.amount,
          expires_at: expiresAt,
          // source_type: creditData.source_type || "manual", // Skipped
          // notes is not in schema either for customer_credits? Let's check schema.
          // Schema for customer_credits: id, customer_id, source_session_id, initial_amount, remaining_amount, expires_at, is_used, created_at, updated_at.
          // NO notes column in schema!
          // So we skip notes too.
        } as any
      });

      return credit;
    } catch (error) {
      console.error("Add credit to customer error:", error);
      throw error;
    }
  }

  /**
   * Get customer credit balance
   */
  static async getCustomerCreditBalance(customerId: string): Promise<{
    total_balance: number;
    credits: any[];
  }> {
    try {
      // Get all unused, non-expired credits
      const credits = await prisma.customer_credits.findMany({
        where: {
          customer_id: customerId,
          is_used: false,
          expires_at: { gt: new Date() }
        },
        orderBy: { expires_at: 'asc' }
      });

      // Calculate total balance
      const totalBalance = credits.reduce(
        (sum, credit) => sum + Number(credit.remaining_amount),
        0,
      );

      return {
        total_balance: totalBalance,
        credits,
      };
    } catch (error) {
      console.error("Get customer credit balance error:", error);
      throw error;
    }
  }

  /**
   * Update credit expiry date
   */
  static async updateCreditExpiry(
    customerId: string,
    creditId: string,
    expiresAt: string,
  ): Promise<any> {
    try {
      // Check if credit exists
      const existing = await prisma.customer_credits.findUnique({
        where: { id: creditId }
      });

      if (!existing || existing.customer_id !== customerId) {
        throw new Error("Credit not found");
      }

      const credit = await prisma.customer_credits.update({
        where: { id: creditId },
        data: {
          expires_at: new Date(expiresAt),
          updated_at: new Date()
        }
      });

      return credit;
    } catch (error) {
      console.error("Update credit expiry error:", error);
      throw error;
    }
  }
}
