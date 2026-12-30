import type { Peca } from '@/db/schema';

export interface ItemPeca {
  peca_id: number;
  quantidade: number;
  peca: Pick<Peca, 'id' | 'name_peca' | 'preco'> | null;
  /** Estoque livre somado ao que a ordem já reservou desta peça. */
  limite: number;
}

type OrdemPecaSalva = Pick<ItemPeca, 'peca_id' | 'quantidade' | 'peca'>;

export function montarItens(
  pecasDaOrdem: OrdemPecaSalva[],
  catalogo: Peca[]
): ItemPeca[] {
  return pecasDaOrdem.map(({ peca_id, quantidade, peca }) => ({
    peca_id,
    quantidade,
    peca,
    limite:
      (catalogo.find((item) => item.id === peca_id)?.quantidade ?? 0) +
      quantidade
  }));
}

export function alterarQuantidade(
  itens: ItemPeca[],
  pecaId: number,
  quantidade: number
): ItemPeca[] {
  return itens.map((item) =>
    item.peca_id === pecaId && quantidade >= 1 && quantidade <= item.limite
      ? { ...item, quantidade }
      : item
  );
}

export function removerPeca(itens: ItemPeca[], pecaId: number): ItemPeca[] {
  return itens.filter((item) => item.peca_id !== pecaId);
}

export function adicionarPeca(
  itens: ItemPeca[],
  peca: Peca,
  iniciais: ItemPeca[]
): ItemPeca[] {
  const atual = itens.find((item) => item.peca_id === peca.id);
  if (atual) return alterarQuantidade(itens, peca.id, atual.quantidade + 1);

  const limite =
    iniciais.find((item) => item.peca_id === peca.id)?.limite ??
    peca.quantidade;
  if (limite < 1) return itens;

  return [{ peca_id: peca.id, quantidade: 1, peca, limite }, ...itens];
}

export function somarItens(itens: ItemPeca[]): number {
  return itens.reduce(
    (total, item) => total + (item.peca?.preco ?? 0) * item.quantidade,
    0
  );
}

export function houveMudanca(iniciais: ItemPeca[], atuais: ItemPeca[]) {
  if (iniciais.length !== atuais.length) return true;

  const quantidades = new Map(
    iniciais.map((item) => [item.peca_id, item.quantidade])
  );
  return atuais.some(
    (item) => quantidades.get(item.peca_id) !== item.quantidade
  );
}
