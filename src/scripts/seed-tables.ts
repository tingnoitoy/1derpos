import prisma from "../lib/prisma";

const tables = [
  { name: "T1", seats: 4 },
  { name: "T2", seats: 4 },
  { name: "T3", seats: 2 },
  { name: "T4", seats: 2 },
  { name: "T5", seats: 6 },
  { name: "T6", seats: 6 },
  { name: "VIP 1", seats: 8 },
  { name: "VIP 2", seats: 8 },
  { name: "VIP 3", seats: 12 },
  { name: "S1", seats: 2 },
  { name: "S2", seats: 2 },
  { name: "S3", seats: 2 },
  { name: "A1", seats: 4 },
  { name: "A2", seats: 4 },
  { name: "B1", seats: 4 },
  { name: "B2", seats: 4 },
  { name: "Outdoor 1", seats: 4 },
  { name: "Outdoor 2", seats: 4 },
  { name: "Bar 1", seats: 1 },
  { name: "Bar 2", seats: 1 },
];

async function seedTables() {
  console.log("🍽️  Seeding Tables...");

  for (const table of tables) {
    const existing = await prisma.tables.findUnique({
      where: { name: table.name }
    });

    if (existing) {
      console.log(`🔄 Updating existing table: ${table.name}`);
      await prisma.tables.update({
        where: { id: existing.id },
        data: {
          seats: table.seats,
          updated_at: new Date()
        }
      });
    } else {
      console.log(`➕ Creating new table: ${table.name}`);
      await prisma.tables.create({
        data: {
          name: table.name,
          seats: table.seats,
          status: "AVAILABLE",
          updated_at: new Date()
        }
      });
    }
  }

  console.log("✨ Tables seeded successfully!");
  process.exit(0);
}

seedTables().catch((error) => {
  console.error("❌ Failed to seed tables:", error);
  process.exit(1);
});
