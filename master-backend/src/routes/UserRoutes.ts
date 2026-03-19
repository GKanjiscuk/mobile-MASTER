import type { FastifyInstance } from "fastify";
import { UserController } from "../controllers/UserController.js";
import { verifyJWT } from "../middlewares/authMiddleware.js";

const userController = new UserController();

export async function userRoutes(app: FastifyInstance) {
  app.post("/users", userController.create);

  app.get("/me", { onRequest: [verifyJWT] }, async (request, reply) => {
    return reply.status(200).send({
      message: "Você acessou uma rota protegida com sucesso!",
      tokenData: request.user,
    });
  });
}
