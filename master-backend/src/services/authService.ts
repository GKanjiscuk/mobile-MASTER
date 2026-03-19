import { prisma } from "../prisma.js";
import bcrypt from "bcrypt";

export class AuthService {
  async authenticate(data: any) {
    const user = await prisma.user.findUnique({
      where: { email: String(data.email) },
    });

    if (!user) {
      throw new Error("Credenciais inválidas.");
    }

    const isPasswordValid = await bcrypt.compare(data.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new Error("Credenciais inválidas.");
    }

    // O Service assume a responsabilidade de limpar dados sensíveis (DTO)
    const { passwordHash, ...userWithoutPassword } = user;

    return userWithoutPassword;
  }
}