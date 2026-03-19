// Arquivo: src/prisma.ts
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);

// Exportamos essa única instância configurada para todo o projeto usar!
export const prisma = new PrismaClient({ adapter });