import { PrismaClient } from '@prisma/client';

const p = new PrismaClient();

async function main() {
  try {
    const orphans = await p.$queryRawUnsafe(`
      SELECT iki.id, iki."kitId", iki.name 
      FROM installation_kits_installations iki 
      LEFT JOIN installation_kits ik ON iki."kitId" = ik.id 
      WHERE ik.id IS NULL
    `);
    console.log('Orphans:', JSON.stringify(orphans, null, 2));
    
    const all = await p.$queryRawUnsafe(`
      SELECT id, "kitId", name, "installationId"
      FROM installation_kits_installations
      LIMIT 10
    `);
    console.log('All kit-installation rows:', JSON.stringify(all, null, 2));
  } catch (e) {
    console.error('Error:', e);
  } finally {
    await p.$disconnect();
  }
}

main();
