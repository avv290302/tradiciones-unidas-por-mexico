import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('Falta DATABASE_URL en backend/.env');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function main() {
  const roles = [
    {
      nombre: 'USER',
      descripcion: 'Usuario registrado de la plataforma',
    },
    {
      nombre: 'ADMIN',
      descripcion: 'Administrador de la plataforma',
    },
  ];

  await prisma.$transaction(
    roles.map((rol) =>
      prisma.rol.upsert({
        where: { nombre: rol.nombre },
        update: { descripcion: rol.descripcion },
        create: rol,
      }),
    ),
  );

  console.table(
    await prisma.rol.findMany({
      select: { nombre: true, descripcion: true },
      orderBy: { nombre: 'asc' },
    }),
  );
}

try {
  await main();
} catch (error) {
  console.error('No se pudieron cargar los roles.');
  throw error;
} finally {
  await prisma.$disconnect();
}