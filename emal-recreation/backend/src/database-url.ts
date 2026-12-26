import { isAbsolute, resolve } from 'node:path';

export function databaseUrl(value = process.env.DATABASE_URL ?? 'file:./data/emal.db') {
  if (!value.startsWith('file:')) return value;
  const filePath = value.slice('file:'.length);
  if (isAbsolute(filePath) || /^[A-Za-z]:[\\/]/.test(filePath)) return `file:${filePath.replaceAll('\\', '/')}`;
  return `file:${resolve(process.cwd(), filePath).replaceAll('\\', '/')}`;
}
