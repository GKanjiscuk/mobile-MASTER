import 'dotenv/config'; // Garante que o Node leia as senhas do arquivo .env
import Fastify from 'fastify';
import { PrismaClient } from '@prisma/client';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const { Pool } = pg;

// 1. Configura a conexão com o PostgreSQL usando o driver nativo
const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });

// 2. Envolve a conexão no Adapter do Prisma
const adapter = new PrismaPg(pool);

// 3. Inicializa o Prisma passando o adapter (Isto é obrigatório no Prisma 7!)
const prisma = new PrismaClient({ adapter });

const app = Fastify({ logger: true });

// Rota 1: Health Check
app.get('/ping', async (request, reply) => {
  return { status: 'ok', project: 'MASTER API rodando com sucesso! 🚀' };
});

// Rota 2: Busca de Usuários no Banco
app.get('/users', async (request, reply) => {
  const users = await prisma.user.findMany();
  return { total: users.length, users };
});

app.post('/users', async (request, reply) => {
  try{
    const {name, email, password, primaryGoal} = request.body as any;

  }catch (error) {
    console.error('Erro ao criar usuário:', error);
    return reply.status(500).send({ error: 'Erro ao criar usuário' });
  }
});

const start = async () => {
  try {
    await app.listen({ port: 3000, host: '0.0.0.0' });
    console.log('\n🚀 Servidor MASTER rodando em http://localhost:3000\n');
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();