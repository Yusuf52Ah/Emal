import 'dotenv/config';
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from './generated/prisma/client.js';
import { databaseUrl } from './database-url.js';
import { normalizePhone, validPreferredDate } from './validation.js';

mkdirSync(resolve('data'), { recursive: true });
const adapter = new PrismaBetterSqlite3({ url: databaseUrl() });
const prisma = new PrismaClient({ adapter });
const configuredOrigins = (process.env.FRONTEND_ORIGINS ?? 'http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:4173,http://localhost:4173')
  .split(',').map((origin) => origin.trim()).filter(Boolean);
const deploymentOrigins = [process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]
  .filter((host): host is string => !!host)
  .map((host) => host.startsWith('http://') || host.startsWith('https://') ? host : `https://${host}`);
const allowedOrigins = [...new Set([...configuredOrigins, ...deploymentOrigins])];
const app = Fastify({ bodyLimit: 4096, logger: true });

function requestOriginAllowed(request: FastifyRequest) {
  const origin = request.headers.origin;
  if (!origin || allowedOrigins.includes(origin)) return true;
  try {
    const parsedOrigin = new URL(origin);
    const forwardedHost = request.headers['x-forwarded-host'];
    const requestHost = (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost)?.split(',')[0]?.trim() || request.headers.host;
    return !!requestHost && parsedOrigin.host.toLowerCase() === requestHost.toLowerCase();
  } catch {
    return false;
  }
}

await app.register(cookie);
await app.register(cors, {
  credentials: true,
  methods: ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.includes(origin));
  },
});
await app.register(rateLimit, {
  global: false,
  errorResponseBuilder: () => ({
    statusCode: 429,
    error: 'Too Many Requests',
    message: 'Слишком много попыток. Попробуйте через минуту.',
  }),
});

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function hashPassword(password: string): string {
  const salt = randomBytes(16);
  return `${salt.toString('base64url')}:${scryptSync(password, salt, 64).toString('base64url')}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [saltText, digestText] = stored.split(':');
  if (!saltText || !digestText) return false;
  try {
    const salt = Buffer.from(saltText, 'base64url');
    const expected = Buffer.from(digestText, 'base64url');
    const actual = scryptSync(password, salt, expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

async function sessionFor(request: FastifyRequest) {
  const token = request.cookies.emal_admin_session;
  if (!token) return null;
  return prisma.adminSession.findFirst({
    where: { tokenHash: sha256(token), expiresAt: { gt: new Date() } },
    include: { admin: { select: { id: true, username: true } } },
  });
}

async function requireAdmin(request: FastifyRequest, reply: FastifyReply) {
  if (!requestOriginAllowed(request)) {
    reply.code(403).send({ error: 'Недопустимый источник запроса' });
    return null;
  }
  const session = await sessionFor(request);
  if (!session) {
    reply.code(401).send({ error: 'Требуется вход' });
    return null;
  }
  reply.header('Cache-Control', 'no-store');
  return session;
}

app.get('/api/health', async () => {
  await prisma.$queryRaw`SELECT 1`;
  return { status: 'ok' };
});

app.get('/api/catalog', async () => {
  const categories = await prisma.category.findMany({
    orderBy: { position: 'asc' },
    include: { services: { orderBy: { position: 'asc' } } },
  });
  return {
    demoPrices: true,
    categories: categories.map(({ id, name, title, services }) => ({
      id, name, title,
      services: services.map(({ id: serviceId, name: serviceName, shortName, description, price, image }) => ({
        id: serviceId, name: serviceName, shortName, description, price, image,
      })),
    })),
  };
});

app.get('/api/doctors', async () => ({
  items: await prisma.doctor.findMany({
    orderBy: [{ position: 'asc' }, { lastName: 'asc' }],
    select: { id: true, firstName: true, lastName: true, specialty: true, experience: true, note: true },
  }),
}));

app.post('/api/appointments', async (request, reply) => {
  if (!request.body || typeof request.body !== 'object' || Array.isArray(request.body)) {
    return reply.code(400).send({ error: 'Проверьте данные заявки' });
  }
  const body = request.body as Record<string, unknown>;
  const keys = ['requestId', 'name', 'phone', 'directionId', 'preferredDate', 'consent'];
  if (Object.keys(body).length !== keys.length || keys.some((key) => !(key in body))) {
    return reply.code(400).send({ error: 'Проверьте данные заявки' });
  }
  const { requestId, name, phone, directionId, preferredDate, consent } = body;
  if (typeof requestId !== 'string' || !uuidPattern.test(requestId)
    || typeof name !== 'string' || typeof phone !== 'string'
    || typeof directionId !== 'string' || typeof preferredDate !== 'string'
    || consent !== true) {
    return reply.code(400).send({ error: 'Проверьте данные заявки' });
  }
  const cleanName = name.trim();
  const cleanPhone = normalizePhone(phone);
  if (cleanName.length < 2 || cleanName.length > 80 || /[\u0000-\u001f\u007f]/.test(cleanName)
    || !cleanPhone || !validPreferredDate(preferredDate)) {
    return reply.code(400).send({ error: 'Проверьте имя, телефон и дату' });
  }
  const categories = await prisma.category.findMany({ select: { id: true } });
  if (directionId !== '' && !categories.some((category) => category.id === directionId)) {
    return reply.code(400).send({ error: 'Неизвестное направление' });
  }
  const normalized = { name: cleanName, phone: cleanPhone, directionId, preferredDate };
  const requestHash = sha256(JSON.stringify(normalized));
  const existing = await prisma.appointment.findUnique({ where: { requestId } });
  if (existing) {
    if (existing.requestHash !== requestHash) return reply.code(409).send({ error: 'Идентификатор уже использован с другими данными' });
    return reply.code(200).send({ id: existing.id, status: 'received' });
  }
  try {
    const appointment = await prisma.appointment.create({
      data: { id: randomUUID(), requestId, requestHash, ...normalized, doctorId: '', consent: 1 },
    });
    return reply.code(201).send({ id: appointment.id, status: 'received' });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      const duplicate = await prisma.appointment.findUnique({ where: { requestId } });
      if (duplicate?.requestHash === requestHash) return reply.code(200).send({ id: duplicate.id, status: 'received' });
      return reply.code(409).send({ error: 'Идентификатор уже использован с другими данными' });
    }
    throw error;
  }
});

app.post('/api/admin/login', {
  config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
}, async (request, reply) => {
  reply.header('Cache-Control', 'no-store');
  if (!requestOriginAllowed(request)) return reply.code(403).send({ error: 'Недопустимый источник запроса' });
  const body = (request.body ?? {}) as Record<string, unknown>;
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const admin = await prisma.admin.findUnique({ where: { username } });
  if (!admin || !verifyPassword(password, admin.passwordHash)) {
    return reply.code(401).send({ error: 'Неверный логин или пароль' });
  }
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
  await prisma.adminSession.create({ data: { id: randomUUID(), tokenHash: sha256(token), adminId: admin.id, expiresAt } });
  reply.setCookie('emal_admin_session', token, {
    httpOnly: true, path: '/api/admin', sameSite: 'lax', secure: request.protocol === 'https', expires: expiresAt,
  });
  return { username: admin.username };
});

app.get('/api/admin/session', async (request, reply) => {
  reply.header('Cache-Control', 'no-store');
  const session = await sessionFor(request);
  if (!session) return reply.code(401).send({ error: 'Требуется вход' });
  return { username: session.admin.username };
});

app.post('/api/admin/logout', async (request, reply) => {
  const session = await requireAdmin(request, reply);
  if (!session) return;
  await prisma.adminSession.delete({ where: { id: session.id } });
  reply.clearCookie('emal_admin_session', { httpOnly: true, path: '/api/admin', sameSite: 'lax' });
  return { status: 'ok' };
});

app.get('/api/admin/appointments', async (request, reply) => {
  const session = await requireAdmin(request, reply);
  if (!session) return;
  const query = request.query as { page?: string; search?: string };
  const page = Math.max(1, Number.parseInt(query.page ?? '1', 10) || 1);
  const search = (query.search ?? '').trim().slice(0, 100);
  const where = search ? { OR: [{ name: { contains: search } }, { phone: { contains: search } }] } : {};
  const [total, items] = await prisma.$transaction([
    prisma.appointment.count({ where }),
    prisma.appointment.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * 20, take: 20 }),
  ]);
  return { items, total, page, pageSize: 20 };
});

app.patch('/api/admin/services/:id', async (request, reply) => {
  const session = await requireAdmin(request, reply);
  if (!session) return;
  const { id } = request.params as { id: string };
  const body = (request.body ?? {}) as Record<string, unknown>;
  if (typeof body.price !== 'number' || !Number.isInteger(body.price) || body.price < 0 || body.price > 10_000_000) {
    return reply.code(400).send({ error: 'Введите целую цену от 0 до 10 000 000 ₽' });
  }
  const existing = await prisma.service.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return reply.code(404).send({ error: 'Услуга не найдена' });
  await prisma.service.update({ where: { id }, data: { price: body.price } });
  return { status: 'updated' };
});

app.get('/api/admin/doctors', async (request, reply) => {
  const session = await requireAdmin(request, reply);
  if (!session) return;
  return { items: await prisma.doctor.findMany({ orderBy: [{ position: 'asc' }, { lastName: 'asc' }] }) };
});

app.post('/api/admin/doctors', async (request, reply) => {
  const session = await requireAdmin(request, reply);
  if (!session) return;
  const body = (request.body ?? {}) as Record<string, unknown>;
  const { firstName, lastName, specialty, experience, note = '' } = body;
  if (typeof firstName !== 'string' || firstName.trim().length < 1 || firstName.trim().length > 50
    || typeof lastName !== 'string' || lastName.trim().length < 1 || lastName.trim().length > 50
    || typeof specialty !== 'string' || specialty.trim().length < 2 || specialty.trim().length > 100
    || typeof experience !== 'number' || !Number.isInteger(experience) || experience < 0 || experience > 70
    || typeof note !== 'string' || note.length > 240) {
    return reply.code(400).send({ error: 'Проверьте поля врача' });
  }
  const count = await prisma.doctor.count();
  const doctor = await prisma.doctor.create({
    data: { id: randomUUID(), firstName: firstName.trim(), lastName: lastName.trim(), specialty: specialty.trim(), experience, note: note.trim(), position: count },
  });
  return reply.code(201).send(doctor);
});

app.delete('/api/admin/doctors/:id', async (request, reply) => {
  const session = await requireAdmin(request, reply);
  if (!session) return;
  const { id } = request.params as { id: string };
  const existing = await prisma.doctor.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return reply.code(404).send({ error: 'Врач не найден' });
  await prisma.doctor.delete({ where: { id } });
  return { status: 'deleted' };
});

app.addHook('onClose', async () => prisma.$disconnect());
const port = Number(process.env.PORT ?? 3001);
await app.listen({ port, host: process.env.HOST ?? '127.0.0.1' });
