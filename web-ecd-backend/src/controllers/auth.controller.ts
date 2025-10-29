import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User";
import { Client } from "../models/Client";

export const login = async (req: Request, res: Response) => {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({ message: "E-mail e senha são obrigatórios" });
    }

    const user = await User.findOne({ where: { email } });
    const senhaValida = user ? await bcrypt.compare(senha, user.senha) : false;
    
    if (!user || !senhaValida) {
      return res.status(401).json({ message: "E-mail ou senha incorretos" });
    }

    // Para usuários CLIENT, garanta que o Client correspondente exista e esteja ativo
    if (user.role === "CLIENT") {
      const client = await Client.findOne({ where: { email: user.email } });
      if (!client || (client as any).ativo === false) {
        return res.status(401).json({ message: "Conta de cliente inexistente ou inativa" });
      }
    }

    const token = jwt.sign(
      { id: user.id, role: user.role }, 
      process.env.JWT_SECRET || "ecd_secret",
      { expiresIn: "8h" }
    );

    res.json({
      token,
      role: user.role,
      nome: user.nome,
      userId: user.id,
      email: user.email,
      message: `Bem-vindo(a), ${user.nome}!`
    });
  } catch (error) {
    console.error("Erro no login:", error);
    res.status(500).json({ message: "Erro interno no login", error });
  }
};

export const me = async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Não autenticado" });
    }

    const token = authHeader.split(" ")[1];
    const secret = process.env.JWT_SECRET || "ecd_secret";

    let payload: any;
    try {
      payload = jwt.verify(token, secret) as { id: number; role: string };
    } catch (err) {
      return res.status(401).json({ message: "Token inválido ou expirado" });
    }

    const user = await User.findByPk(payload.id);
    if (!user) {
      return res.status(401).json({ message: "Usuário não existe mais" });
    }

    return res.json({
      userId: user.id,
      email: user.email,
      role: user.role,
      nome: user.nome,
    });
  } catch (error) {
    console.error("Erro ao validar sessão:", error);
    return res.status(500).json({ message: "Erro interno ao validar sessão" });
  }
};