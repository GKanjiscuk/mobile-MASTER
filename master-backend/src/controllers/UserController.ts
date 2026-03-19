import type { FastifyRequest, FastifyReply } from "fastify";
import { UserService } from "../services/UserService.js";

const userService = new UserService();

export class UserController {
  async create(request: FastifyRequest, reply: FastifyReply) {
    try {
      console.log("📦 BODY RECEBIDO:", request.body);
      console.log("🤔 TIPO DO BODY:", typeof request.body);

      const data = request.body as any;

      if (!data || !data.email || !data.password) {
        return reply
          .status(400)
          .send({ error: "Os campos email e password são obrigatórios." });
      }

      const user = await userService.createUser(data);

      const { passwordHash, ...userWithoutPassword } = user;

      return reply
        .status(201)
        .send({ message: "Sucesso", user: userWithoutPassword });
    } catch (error: unknown) {
      console.error(error); 
      return reply
        .status(500)
        .send({ error: "Falha na operação de banco de dados." });
    }
  }
}
