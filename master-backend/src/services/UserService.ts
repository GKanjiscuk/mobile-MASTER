import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import { prisma } from "../prisma.js";

export class UserService {
  async createUser(data: any) {
    const userExists = await prisma.user.findUnique({
      where: { email: String(data.email) },
    });
    if (userExists) {
      throw new Error("Este e-mail já está cadastrado.");
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash,
        primaryGoal: data.primaryGoal,
      },
    });

    return user;
  }
}
