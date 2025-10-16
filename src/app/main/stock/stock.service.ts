import { Injectable } from '@angular/core';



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
}

@Injectable({ providedIn: 'root' })
export class StockService {
  private cds: Cd[] = [
    {
      id: 1,
      titulo: 'Greatest Hits',
      artista: 'Queen',
      ano: 1981,
      categoria: 'Rock',
      estoque: 10,
      valorCusto: 20.0,
      valorVenda: 35.0,
      ativo: true
    },
    {
      id: 2,
      titulo: 'Thriller',
      artista: 'Michael Jackson',
      ano: 1982,
      categoria: 'Pop',
      estoque: 5,
      valorCusto: 25.0,
      valorVenda: 50.0,
      ativo: true
    }
  ];

  getAll(): Cd[] {
    return [...this.cds];
  }

  getById(id: number): Cd | undefined {
    return this.cds.find(c => c.id === id);
  }

  create(input: Omit<Cd, 'id'>): Cd {
    const nextId = this.cds.length ? Math.max(...this.cds.map(c => c.id)) + 1 : 1;
    const created: Cd = { id: nextId, ...input };
    this.cds.push(created);
    return created;
  }

  update(id: number, input: Omit<Cd, 'id'>): void {
    const i = this.cds.findIndex(c => c.id === id);
    if (i > -1) this.cds[i] = { id, ...input };
  }

  delete(id: number): void {
    this.cds = this.cds.filter(c => c.id !== id);
  }

  decrease(items: Array<{ cdId: number; quantidade: number }>): void {
    items.forEach(it => {
      const cd = this.cds.find(c => c.id === it.cdId);
      if (!cd) return;
      const atual = Number(cd.estoque ?? 0);
      cd.estoque = Math.max(0, atual - Number(it.quantidade ?? 0));
    });
  }

  increase(items: Array<{ cdId: number; quantidade: number }>): void {
    items.forEach(it => {
      const cd = this.cds.find(c => c.id === it.cdId);
      if (!cd) return;
      const atual = Number(cd.estoque ?? 0);
      cd.estoque = atual + Number(it.quantidade ?? 0);
    });
  }
}
