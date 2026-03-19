import 'dotenv/config';
import Fastify from 'fastify';
import fastifyJwt from '@fastify/jwt';
import { userRoutes } from './routes/UserRoutes.js';
import { authRoutes } from './routes/AuthRoutes.js';
import { categoryRoutes } from './routes/CategoryRoutes.js';
import { transactionRoutes } from './routes/TransactionRoutes.js';

const app = Fastify({ logger: true });

app.register(fastifyJwt, { secret: 'supersecret_master_key_2026' });

app.register(userRoutes);
app.register(authRoutes);
app.register(categoryRoutes);
app.register(transactionRoutes);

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