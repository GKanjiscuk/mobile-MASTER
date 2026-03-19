import { prisma } from "../prisma.js";

export class TransactionService {
  async createTransaction(userId: string, data: any) {
    const transaction = await prisma.transaction.create({
      data: {
        userId,
        categoryId: data.categoryId,
        type: data.type,
        amount: data.amount,
        description: data.description,
        date: new Date(data.date),
        originalCurrency: data.originalCurrency ?? "BRL",
        isRecurring: data.isRecurring ?? false,
      },
    });
    return transaction;
  }

  async getUserTransactions(userId: string) {
    const transactions = await prisma.transaction.findMany({
      where: { userId },
      orderBy: { date: "desc" },

      include: { category: true },
    });
    return transactions;
  }
}
