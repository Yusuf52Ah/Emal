import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { databaseUrl } from '../src/database-url.js';

type Catalog = {
  categories: Array<{
    id: string; name: string; title: string;
    services: Array<{ id: string; name: string; shortName: string; description: string; price: number; image: string }>;
  }>;
};

const adapter = new PrismaBetterSqlite3({ url: databaseUrl() });
const prisma = new PrismaClient({ adapter });

try {
  const catalog = JSON.parse(await readFile(new URL('../data/catalog.json', import.meta.url), 'utf8')) as Catalog;
  for (const [categoryIndex, category] of catalog.categories.entries()) {
    await prisma.category.upsert({
      where: { id: category.id },
      update: {},
      create: { id: category.id, name: category.name, title: category.title, position: categoryIndex },
    });
    for (const [serviceIndex, service] of category.services.entries()) {
      await prisma.service.upsert({
        where: { id: service.id },
        update: {},
        create: { ...service, categoryId: category.id, position: serviceIndex },
      });
    }
  }
  console.log('Каталог подготовлен.');
} finally {
  await prisma.$disconnect();
}
