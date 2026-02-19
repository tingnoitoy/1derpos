
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const categories = [
    "เครื่องดื่ม",
    "อาหาร",
    "ขนม",
    "ไอศกรีม"
];

async function main() {
    console.log('Seeding categories...');

    for (const name of categories) {
        const exists = await prisma.categories.findFirst({
            where: { name }
        });

        if (!exists) {
            await prisma.categories.create({
                data: {
                    name,
                    updated_at: new Date()
                }
            });
            console.log(`Created category: ${name}`);
        } else {
            console.log(`Category already exists: ${name}`);
        }
    }

    console.log('Seeding completed.');
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
