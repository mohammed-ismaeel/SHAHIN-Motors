import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const vehicles = await prisma.vehicle.findMany({
    select: {
      id: true,
      model: true,
      isPublished: true,
      brand: {
        select: {
          id: true,
          name: true,
          isPublished: true,
        },
      },
      images: {
        select: {
          id: true,
          filename: true,
          url: true,
          isPrimary: true,
          variants: true,
        },
      },
    },
  });

  console.log('Total vehicles:', vehicles.length);
  for (const v of vehicles) {
    console.log(`- Vehicle [${v.id}] ${v.brand.name} ${v.model} (Published: ${v.isPublished}, Brand Published: ${v.brand.isPublished}, Images: ${v.images.length})`);
    for (const img of v.images) {
      console.log(`    * Image [${img.id}] filename: ${img.filename}, isPrimary: ${img.isPrimary}, hasVariants: ${Boolean(img.variants)}`);
    }
  }

  const owner = await prisma.adminUser.findFirst({
    where: { role: 'OWNER' },
    select: { id: true, email: true, role: true, tokenVersion: true },
  });
  console.log('Owner account:', owner);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
