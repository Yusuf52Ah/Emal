import 'dotenv/config';
import { isAbsolute, resolve } from 'node:path';
import { defineConfig } from 'prisma/config';

const rawUrl = process.env.DATABASE_URL || 'file:./data/emal.db';
const rawPath = rawUrl.startsWith('file:') ? rawUrl.slice(5) : '';
const datasourceUrl = rawPath && !isAbsolute(rawPath) && !/^[A-Za-z]:[\\/]/.test(rawPath)
  ? `file:${resolve(process.cwd(), rawPath).replaceAll('\\', '/')}`
  : rawUrl;

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  datasource: { url: datasourceUrl },
});
