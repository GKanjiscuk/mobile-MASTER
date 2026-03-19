import type { FastifyInstance } from "fastify";
import { CategoryController } from "../controllers/CategoryController.js";
import { verifyJWT } from "../middlewares/authMiddleware.js";

const categoryController = new CategoryController();

export async function categoryRoutes(app: FastifyInstance) {
  app.post(
    "/categories",
    { onRequest: [verifyJWT] },
    categoryController.create,
  );
  app.get("/categories", { onRequest: [verifyJWT] }, categoryController.list);
}
