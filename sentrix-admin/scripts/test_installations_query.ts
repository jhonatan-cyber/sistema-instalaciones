import { PrismaClient } from '@prisma/client';

const p = new PrismaClient();

async function main() {
  try {
    const result = await p.installation.findMany({
      take: 1,
      include: {
        sale: {
          include: {
            client: true,
            seller: true,
            items: {
              include: {
                product: true,
              },
            },
          },
        },
        installers: {
          include: {
            installer: true,
          },
        },
        vehicle: {
          include: {
            operators: true,
          },
        },
        client: true,
        startedByUser: true,
        completedByUser: true,
        kits: {
          include: {
            kit: true,
          },
        },
      },
      orderBy: [{ scheduledAt: 'asc' }, { createdAt: 'desc' }],
    });
    console.log('Success! Count:', result.length);
    if (result.length > 0) {
      console.log('First installation id:', result[0].id);
    }
  } catch (e) {
    const err = e as { constructor?: { name?: string }; message?: string; code?: string };
    console.error('ERROR type:', typeof e);
    console.error('ERROR constructor:', err?.constructor?.name);
    console.error('ERROR message:', err?.message);
    console.error('ERROR code:', err?.code);
    console.error('ERROR full:', JSON.stringify(e, null, 2));
  } finally {
    await p.$disconnect();
  }
}

main();
