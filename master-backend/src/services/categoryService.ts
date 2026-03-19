// Ficheiro: src/services/CategoryService.ts
import { prisma } from "../prisma.js";

export class CategoryService {
  async createCategory(userId: string, data: any) {
    const category = await prisma.category.create({
      data: {
        userId, // Associa a categoria ao usuário autenticado
        name: data.name,
        icon: data.icon,
        color: data.color,
        isEssential: data.isEssential ?? true,
        budgetLimit: data.budgetLimit,
      },
    });
    return category;
  }

  async getUserCategories(userId: string) {
    // Busca as categorias do usuário e as categorias padrão (userId nulo)
    const categories = await prisma.category.findMany({
      where: {
        OR: [{ userId: userId }, { userId: null }],
      },
    });
    return categories;
  }
}