'use client';

import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { DialogShell } from '@/components/ui/dialog-shell';
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import type { Peca } from '@/db/schema';

import type { OrdemParaPecas } from '../_hooks/useOrdens';
import {
  type ItemPeca,
  adicionarPeca,
  alterarQuantidade,
  houveMudanca,
  montarItens,
  removerPeca,
  somarItens
} from '../_lib/ordem-pecas';
import { Minus, Package, Plus, X } from 'lucide-react';
import { toast } from 'sonner';

interface ModalPecasOrdemProps {
  alvo: OrdemParaPecas;
  pecas: Peca[];
  onClose: () => void;
  onSave: (alvo: OrdemParaPecas, itens: ItemPeca[]) => Promise<boolean>;
}

const formatCurrency = (value: number) =>
  (value / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

export function ModalPecasOrdem({
  alvo,
  pecas,
  onClose,
  onSave
}: ModalPecasOrdemProps) {
  const { tipo, ordem } = alvo;
  const [iniciais] = useState(() => montarItens(ordem.pecas, pecas));
  const [itens, setItens] = useState(iniciais);
  const [isSaving, setIsSaving] = useState(false);

  const mudou = houveMudanca(iniciais, itens);
  const vendaVazia = tipo === 'venda' && itens.length === 0;
  const maoDeObra = tipo === 'servico' ? alvo.ordem.valor_mao_obra : 0;
  const totalSalvo = ordem.valor_total + maoDeObra;
  const total = mudou ? somarItens(itens) + maoDeObra : totalSalvo;
  const diferenca = total - totalSalvo;

  const opcoes = useMemo(
    () =>
      pecas.flatMap((peca) => {
        const limite =
          iniciais.find((item) => item.peca_id === peca.id)?.limite ??
          peca.quantidade;
        const naOrdem =
          itens.find((item) => item.peca_id === peca.id)?.quantidade ?? 0;

        if (limite < 1) return [];
        return {
          value: String(peca.id),
          label: peca.name_peca,
          sublabel: [
            formatCurrency(peca.preco),
            `Estoque: ${limite - naOrdem}`,
            naOrdem > 0 && `${naOrdem} na ordem`
          ]
            .filter(Boolean)
            .join(' · ')
        };
      }),
    [iniciais, itens, pecas]
  );

  const handleSelect = (value: string) => {
    const peca = pecas.find((item) => item.id === Number(value));
    if (!peca) return;

    const proximos = adicionarPeca(itens, peca, iniciais);
    if (!houveMudanca(itens, proximos)) {
      toast.error(`Estoque insuficiente para "${peca.name_peca}".`);
      return;
    }
    setItens(proximos);
  };

  const handleSave = async () => {
    setIsSaving(true);
    const salvou = await onSave(alvo, itens);
    setIsSaving(false);
    if (salvou) onClose();
  };

  return (
    <DialogShell
      open
      onOpenChange={(open) => !open && !isSaving && onClose()}
      contentClassName='sm:max-w-2xl'
      icon={Package}
      title='Peças da ordem'
      description={`${tipo === 'servico' ? 'OS' : 'OV'} #${ordem.id} · ${ordem.cliente?.nome_empresa ?? 'Cliente não encontrado'}`}
      bodyClassName='flex min-h-72 flex-col gap-4'
      footer={
        <div className='flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <p className='text-xs text-muted-foreground'>Total da ordem</p>
            <p className='text-base font-semibold tabular-nums'>
              {formatCurrency(total)}
              {diferenca !== 0 ? (
                <span className='ml-2 text-xs font-normal text-muted-foreground'>
                  {diferenca > 0 ? '+' : '−'}{' '}
                  {formatCurrency(Math.abs(diferenca))}
                </span>
              ) : null}
            </p>
          </div>
          <div className='flex justify-end gap-2'>
            <Button variant='outline' onClick={onClose} disabled={isSaving}>
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              disabled={!mudou || vendaVazia || isSaving}>
              {isSaving ? 'Salvando...' : 'Salvar peças'}
            </Button>
          </div>
        </div>
      }>
      <SearchableSelect
        options={opcoes}
        value=''
        onValueChange={handleSelect}
        placeholder='Buscar e adicionar peça'
        searchPlaceholder='Buscar peça...'
        emptyText='Nenhuma peça encontrada'
        disabled={isSaving}
      />

      {itens.length === 0 ? (
        <p className='py-10 text-center text-sm text-muted-foreground'>
          {vendaVazia
            ? 'A venda precisa de pelo menos uma peça.'
            : 'Nenhuma peça nesta ordem. Busque acima para adicionar.'}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className='hover:bg-transparent'>
              <TableHead className='px-0'>Peça</TableHead>
              <TableHead className='text-center'>Quantidade</TableHead>
              <TableHead className='hidden text-right sm:table-cell'>
                Valor
              </TableHead>
              <TableHead className='w-10 px-0' />
            </TableRow>
          </TableHeader>
          <TableBody>
            {itens.map((item) => {
              const nome = item.peca?.name_peca ?? 'Peça não encontrada';
              const preco = item.peca?.preco ?? 0;
              const anterior = iniciais.find(
                (inicial) => inicial.peca_id === item.peca_id
              )?.quantidade;

              return (
                <TableRow key={item.peca_id} className='hover:bg-transparent'>
                  <TableCell className='px-0 whitespace-normal'>
                    <p className='font-medium'>
                      {nome}
                      {anterior === undefined ? (
                        <span className='ml-2 rounded-sm bg-primary/10 px-1.5 py-0.5 text-[10px] uppercase text-primary'>
                          Nova
                        </span>
                      ) : null}
                    </p>
                    <p className='text-xs text-muted-foreground'>
                      {formatCurrency(preco)} un.
                      {anterior !== undefined && anterior !== item.quantidade
                        ? anterior === 1
                          ? ' · era 1'
                          : ` · eram ${anterior}`
                        : ''}
                    </p>
                  </TableCell>
                  <TableCell>
                    <div className='flex items-center justify-center gap-1'>
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        disabled={isSaving || item.quantidade <= 1}
                        onClick={() =>
                          setItens(
                            alterarQuantidade(
                              itens,
                              item.peca_id,
                              item.quantidade - 1
                            )
                          )
                        }
                        aria-label={`Diminuir quantidade de ${nome}`}>
                        <Minus />
                      </Button>
                      <span className='min-w-6 text-center font-semibold tabular-nums'>
                        {item.quantidade}
                      </span>
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        disabled={isSaving || item.quantidade >= item.limite}
                        onClick={() =>
                          setItens(
                            alterarQuantidade(
                              itens,
                              item.peca_id,
                              item.quantidade + 1
                            )
                          )
                        }
                        aria-label={`Aumentar quantidade de ${nome}`}>
                        <Plus />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell className='hidden text-right font-semibold tabular-nums sm:table-cell'>
                    {formatCurrency(preco * item.quantidade)}
                  </TableCell>
                  <TableCell className='px-0 text-right'>
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon-sm'
                      disabled={isSaving}
                      onClick={() => setItens(removerPeca(itens, item.peca_id))}
                      aria-label={`Remover ${nome}`}>
                      <X />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </DialogShell>
  );
}
