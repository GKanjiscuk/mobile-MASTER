import type { FastifyRequest, FastifyReply } from "fastify";
import { AuthService } from "../services/authService.js";

const authService = new AuthService();

export class AuthController {
  async login(request: FastifyRequest, reply: FastifyReply) {
    try {
      const data = request.body as any;

      if (!data || !data.email || !data.password) {
        return reply
          .status(400)
          .send({ error: "Os campos email e password são obrigatórios." });
      }

      const user = await authService.authenticate(data);

      const token = await reply.jwtSign(
        { sub: user.id, email: user.email },
        { expiresIn: "7d" },
      );

      return reply
        .status(200)
        .send({ message: "Login realizado com sucesso!", token, user });
    } catch (error: any) {
      return reply.status(401).send({ error: error.message });
    }
  }
}
