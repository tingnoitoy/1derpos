import prisma from "../lib/prisma";
import { play_area_type } from "@prisma/client";

const playAreas = [
  {
    name: "Small Kids Zone (เด็กเล็ก)",
    type: play_area_type.small_kids,
    description: "Zone for small children (under 4 years)",
    capacity: 20
  },
  {
    name: "Big Kids Zone (เด็กโต)",
    type: play_area_type.big_kids,
    description: "Zone for older children (4+ years)",
    capacity: 30
  }
];

async function seedPlayAreas() {
  console.log("🎡 Seeding Play Areas...");

  for (const area of playAreas) {
    // Find existing area by type
    const existing = await prisma.play_areas.findFirst({
      where: { area_type: area.type }
    });

    if (existing) {
      console.log(`🔄 Updating existing area: ${existing.name} -> ${area.name}`);
      await prisma.play_areas.update({
        where: { id: existing.id },
        data: {
          name: area.name,
          description: area.description,
          capacity: area.capacity,
          is_active: true
        }
      });
    } else {
      console.log(`➕ Creating new area: ${area.name}`);
      await prisma.play_areas.create({
        data: {
          name: area.name,
          area_type: area.type,
          description: area.description,
          capacity: area.capacity,
          is_active: true
        }
      });
    }
  }

  // Check for duplicates or extra areas
  const allAreas = await prisma.play_areas.findMany();
  if (allAreas.length > 2) {
    console.warn("⚠️  WARNING: Found more than 2 play areas in the database!");
    allAreas.forEach(a => {
      console.log(`   - ${a.name} (${a.area_type}) [${a.id}]`);
    });
    console.log("   You may want to manually cleanup duplicates if they are not needed.");
  }

  console.log("✨ Play Areas seeded successfully!");
  process.exit(0);
}

seedPlayAreas().catch((error) => {
  console.error("❌ Failed to seed play areas:", error);
  process.exit(1);
});
