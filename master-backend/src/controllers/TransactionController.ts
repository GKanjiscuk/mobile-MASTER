import type { FastifyRequest, FastifyReply } from "fastify";
import { TransactionService } from "../services/TransactionService.js";

const transactionService = new TransactionService();

export class TransactionController {
  async create(request: FastifyRequest, reply: FastifyReply) {
    try {
      const data = request.body as any;
      const userId = (request.user as any).sub;

      if (
        !data.categoryId ||
        !data.type ||
        !data.amount ||
        !data.description ||
        !data.date
      ) {
        return reply
          .status(400)
          .send({ error: "Campos obrigatórios ausentes." });
      }

      if (data.type !== "INCOME" && data.type !== "EXPENSE") {
        return reply
          .status(400)
          .send({ error: "O tipo deve ser INCOME ou EXPENSE." });
      }

      const transaction = await transactionService.createTransaction(
        userId,
        data,
      );
      return reply.status(201).send(transaction);
    } catch (error: any) {
      console.error(error);
      return reply.status(500).send({ error: "Erro ao criar transação." });
    }
  }

  async list(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = (request.user as any).sub;
      const transactions = await transactionService.getUserTransactions(userId);
      return reply.status(200).send(transactions);
    } catch (error: any) {
      return reply.status(500).send({ error: "Erro ao buscar transações." });
    }
  }
}
