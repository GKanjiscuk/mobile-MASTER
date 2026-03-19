import type { FastifyInstance } from 'fastify';
import { TransactionController } from '../controllers/TransactionController.js';
import { verifyJWT } from '../middlewares/authMiddleware.js';

const transactionController = new TransactionController();

export async function transactionRoutes(app: FastifyInstance) {
  app.post('/transactions', { onRequest: [verifyJWT] }, transactionController.create);
  app.get('/transactions', { onRequest: [verifyJWT] }, transactionController.list);
}