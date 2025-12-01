export interface Cd {
  id: number;
  titulo: string;
  artista: string;
  ano: number;
  categoria: string;
  estoque: number;
  valorCusto: number;
  valorVenda: number;
  ativo: boolean;
  genero?: string;
  gravadora?: string;
  edicao?: string;
  codigoBarras?: string;
  numeroFaixas?: number;
  duracao?: string;
  sinopse?: string;
  dimensoes?: Dimensions;
  grupoPrecificacao?: string;
}
export interface Dimensions {
  altura: number;
  largura: number;
  peso: number;
  profundidade: number;
}

export interface CdCache {
  id: number;
  titulo: string;
  artista: string;
  ano: number;
  categoria: string;
  estoque: number;
  valorCusto: number;
  valorVenda: number;
  ativo: boolean;
}
