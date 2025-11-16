import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

/**
 * Modelo Product — representa produtos/CDs do catálogo
 */
export class Product extends Model {
  public id!: number;
  public titulo!: string;
  public artista!: string;
  public ano!: number;
  public categoria!: string;
  public codigoCatalogo?: string;
  public estoque!: number;
  public valorCusto!: number;
  public valorVenda!: number;
  public ativo!: boolean;
  public motivoInativacao?: string;
  public motivoAtivacao?: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Product.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    titulo: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    artista: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    ano: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    categoria: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    codigoCatalogo: {
      type: DataTypes.STRING(50),
      allowNull: true,
      unique: true,
    },
    estoque: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    valorCusto: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    valorVenda: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    motivoInativacao: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    motivoAtivacao: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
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
    tableName: "Products",
    timestamps: true,
  }
);

