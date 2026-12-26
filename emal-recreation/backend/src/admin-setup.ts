import 'dotenv/config';
import { randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { chmod, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from './generated/prisma/client.js';
import { databaseUrl } from './database-url.js';

const adapter = new PrismaBetterSqlite3({ url: databaseUrl() });
const prisma = new PrismaClient({ adapter });
try {
  const username = process.env.ADMIN_USERNAME?.trim() || 'admin';
  const existing = await prisma.admin.findUnique({ where: { username } });
  if (existing) {
    console.log(`Администратор ${username} уже существует.`);
    process.exitCode = 0;
  } else {
    const password = process.env.ADMIN_PASSWORD || randomBytes(18).toString('base64url');
    if (password.length < 12) throw new Error('ADMIN_PASSWORD должен содержать не менее 12 символов.');
    const salt = randomBytes(16);
    const passwordHash = `${salt.toString('base64url')}:${scryptSync(password, salt, 64).toString('base64url')}`;
    await prisma.admin.create({ data: { id: randomUUID(), username, passwordHash } });
    const folder = resolve('data');
    await mkdir(folder, { recursive: true });
    const accessFile = resolve(folder, 'admin-access.txt');
    await writeFile(accessFile, `Логин: ${username}\nПароль: ${password}\n`, { encoding: 'utf8', mode: 0o600 });
    try { await chmod(accessFile, 0o600); } catch { /* Windows ACLs govern this file. */ }
    console.log('Администратор создан. Данные входа сохранены в backend/data/admin-access.txt.');
  }
} finally {
  await prisma.$disconnect();
}
