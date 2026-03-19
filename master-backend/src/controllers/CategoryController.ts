import type { FastifyRequest, FastifyReply } from "fastify";
import { CategoryService } from "../services/categoryService.js";

const categoryService = new CategoryService();

export class CategoryController {
  async create(request: FastifyRequest, reply: FastifyReply) {
    try {
      const data = request.body as any;

      const userId = (request.user as any).sub;

      if (!data.name || !data.icon || !data.color) {
        return reply
          .status(400)
          .send({ error: "Nome, ícone e cor são obrigatórios." });
      }

      const category = await categoryService.createCategory(userId, data);
      return reply.status(201).send(category);
    } catch (error: any) {
      return reply.status(500).send({ error: "Erro ao criar categoria." });
    }
  }

  async list(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = (request.user as any).sub;
      const categories = await categoryService.getUserCategories(userId);
      return reply.status(200).send(categories);
    } catch (error: any) {
      return reply.status(500).send({ error: "Erro ao buscar categorias." });
    }
  }
}
