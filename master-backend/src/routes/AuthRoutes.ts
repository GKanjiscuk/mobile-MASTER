// Ficheiro: src/routes/AuthRoutes.ts
import type { FastifyInstance } from 'fastify';
import { AuthController } from '../controllers/AuthController.js';

const authController = new AuthController();

export async function authRoutes(app: FastifyInstance) {
  // Mapeia o POST /login para o nosso novo controlador
  app.post('/login', authController.login);
}