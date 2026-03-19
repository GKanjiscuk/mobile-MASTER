import type { FastifyRequest, FastifyReply } from "fastify";

export async function verifyJWT(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch (error) {
    return reply
      .status(401)
      .send({ error: "Acesso negado. Token ausente ou inválido." });
  }
}
