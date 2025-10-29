import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User";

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
