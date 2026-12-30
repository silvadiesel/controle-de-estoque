import assert from 'node:assert/strict';
import test from 'node:test';

import type { Peca } from '@/db/schema';

import {
  adicionarPeca,
  alterarQuantidade,
  houveMudanca,
  montarItens,
  removerPeca,
  somarItens
} from './ordem-pecas';

const peca = (id: number, quantidade: number, preco: number) =>
  ({ id, name_peca: `Peça ${id}`, quantidade, preco }) as Peca;

const catalogo = [peca(1, 2, 1000), peca(2, 0, 500), peca(3, 1, 300)];
const iniciais = montarItens(
  [
    { peca_id: 1, quantidade: 1, peca: catalogo[0] },
    { peca_id: 2, quantidade: 4, peca: catalogo[1] }
  ],
  catalogo
);

test('o limite soma o estoque livre ao que já está na ordem', () => {
  assert.deepEqual(
    iniciais.map((item) => item.limite),
    [3, 4]
  );
});

test('a quantidade fica entre 1 e o limite', () => {
  assert.equal(alterarQuantidade(iniciais, 1, 3)[0].quantidade, 3);
  assert.equal(alterarQuantidade(iniciais, 1, 4)[0].quantidade, 1);
  assert.equal(alterarQuantidade(iniciais, 1, 0)[0].quantidade, 1);
});

test('peça nova entra no topo e peça repetida soma na mesma linha', () => {
  const comNova = adicionarPeca(iniciais, catalogo[2], iniciais);
  assert.deepEqual(
    comNova.map((item) => item.peca_id),
    [3, 1, 2]
  );

  const repetida = adicionarPeca(iniciais, catalogo[0], iniciais);
  assert.equal(repetida.length, 2);
  assert.equal(repetida[0].quantidade, 2);
});

test('peça sem estoque não entra, mas a removida da ordem pode voltar', () => {
  const semEstoque = peca(9, 0, 100);
  assert.equal(adicionarPeca(iniciais, semEstoque, iniciais).length, 2);

  const removida = removerPeca(iniciais, 2);
  const devolvida = adicionarPeca(removida, catalogo[1], iniciais);
  assert.equal(devolvida[0].peca_id, 2);
  assert.equal(devolvida[0].limite, 4);
});

test('total e mudança acompanham a edição', () => {
  assert.equal(somarItens(iniciais), 3000);
  assert.equal(houveMudanca(iniciais, [...iniciais].reverse()), false);
  assert.equal(houveMudanca(iniciais, removerPeca(iniciais, 1)), true);
  assert.equal(
    houveMudanca(iniciais, alterarQuantidade(iniciais, 1, 2)),
    true
  );
});
