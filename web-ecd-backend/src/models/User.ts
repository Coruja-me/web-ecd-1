import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

/**
 * Modelo User — representa usuários do sistema (ADM / CLIENT)
 * Inclui colunas padrão createdAt / updatedAt e tipagem TypeScript
 */
export class User extends Model {
  public id!: number;
  public nome!: string;
  public email!: string;
  public senha!: string;
  public role!: "ADMIN" | "CLIENT";
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

User.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    nome: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: { msg: "Formato de e-mail inválido" },
      },
    },
    senha: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM("ADMIN", "CLIENT"),
      allowNull: false,
      defaultValue: "CLIENT",
    },
    // 🕒 timestamps automáticos
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: "Users",
    timestamps: true, // 👈 mantém os campos e evita erros de default value
  }
);
