// Script to add default users for testing
import prisma from "../lib/prisma";
import bcrypt from "bcrypt";

const defaultUsers = [
  {
    name: "Admin",
    pin: "789456",
    role: "admin",
    username: "admin"
  },
  // {
  //   name: "Cashier",
  //   pin: "111111",
  //   role: "cashier",
  //   username: "cashier"
  // },
  // {
  //   name: "Kitchen Staff",
  //   pin: "222222",
  //   role: "kitchen",
  //   username: "kitchen"
  // },
  // {
  //   name: "Cashier 2",
  //   pin: "333333",
  //   role: "cashier",
  //   username: "cashier2"
  // },
  // {
  //   name: "Kitchen Staff 2",
  //   pin: "444444",
  //   role: "kitchen",
  //   username: "kitchen2"
  // },
  // {
  //   name: "Play Area Staff",
  //   pin: "555555",
  //   role: "staff",
  //   username: "staff"
  // },
];

async function addDefaultUsers() {
  console.log("🔐 Adding default users...\n");

  for (const user of defaultUsers) {
    try {
      // Hash the PIN
      const hashedPin = await bcrypt.hash(user.pin, 10);

      // Check if user exists
      const existingUser = await prisma.employees.findUnique({
        where: { username: user.username }
      });

      if (existingUser) {
        console.log(`⏭️  Skipped: ${user.name} (already exists)`);
        continue;
      }

      // Insert user
      await prisma.employees.create({
        data: {
          name: user.name,
          username: user.username,
          pin_code: hashedPin,
          role: user.role,
          is_active: true,
          updated_at: new Date(),
        }
      });

      console.log(`✅ Added: ${user.name} (${user.role}) - PIN: ${user.pin}`);
    } catch (error: any) {
      console.error(`❌ Error adding ${user.name}:`, error.message);
    }
  }

  console.log("\n✨ Done!\n");
  console.log("📝 Default PINs:");
  console.log("  Admin: 789456");
  process.exit(0);
}

// Run the script
addDefaultUsers().catch((error) => {
  console.error("❌ Failed to add default users:", error);
  process.exit(1);
});
