import { Router } from "express";
import bcrypt from "bcryptjs";
import { User } from "../models/User";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const existing = await User.findOne({ where: { email: "admin@ecd.com" } });

    if (existing) {
      return res.json({ message: "⚠️ Usuário admin já existe." });
    }

    const senhaHash = await bcrypt.hash("123456", 10);
    await User.create({
      nome: "Administrador",
      email: "admin@ecd.com",
      senha: senhaHash,
      role: "ADMIN",
    });

    res.json({
      message: "✅ Usuário admin criado com sucesso!",
      login: { email: "admin@ecd.com", senha: "123456" },
    });
  } catch (error) {
    console.error("❌ Erro ao criar admin:", error);
    res.status(500).json({ message: "Erro ao criar admin.", error });
  }
});

export default router;
