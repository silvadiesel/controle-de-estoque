'use client';

import { type FormEvent, useRef, useState } from 'react';

import { formatPlaca } from '@/app/utils/formatters';
import { veiculoSchema } from '@/app/utils/validators';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { Veiculo } from '@/db/schema';
import { cn } from '@/lib/utils';

import type { NovoVeiculo } from '../_hooks/useOrdens';
import { Check, ChevronsUpDown, Plus } from 'lucide-react';

interface VeiculoSelectProps {
  clienteId: number;
  veiculos: Veiculo[];
  value: number;
  onValueChange: (veiculoId: number) => void;
  onCreate: (clienteId: number, data: NovoVeiculo) => Promise<Veiculo | null>;
  hasError?: boolean;
}

const emptyVeiculo: NovoVeiculo = { placa: '', modelo: '' };

export function VeiculoSelect({
  clienteId,
  veiculos,
  value,
  onValueChange,
  onCreate,
  hasError = false
}: VeiculoSelectProps) {
  const [open, setOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [novo, setNovo] = useState(emptyVeiculo);
  const [submitted, setSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const modeloRef = useRef<HTMLInputElement>(null);

  const selecionado = veiculos.find((veiculo) => veiculo.id === value);
  const validacao = veiculoSchema.safeParse(novo);
  const erros =
    submitted && !validacao.success
      ? validacao.error.flatten().fieldErrors
      : {};

  const handleOpenChange = (nextOpen: boolean) => {
    if (!isSaving) setOpen(nextOpen);
  };

  // O rascunho sobrevive a um clique fora do popover; só sai ao voltar ou salvar.
  const resetCadastro = () => {
    setIsCreating(false);
    setNovo(emptyVeiculo);
    setSubmitted(false);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!validacao.success || isSaving) return;

    setIsSaving(true);
    const criado = await onCreate(clienteId, validacao.data);
    setIsSaving(false);

    if (criado) {
      onValueChange(criado.id);
      resetCadastro();
      setOpen(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type='button'
          role='combobox'
          aria-expanded={open}
          aria-invalid={hasError}
          disabled={!clienteId}
          variant='outline'
          className={cn(
            'h-10 w-full justify-between border-border bg-input text-left font-normal hover:border-border-hover hover:bg-input',
            !selecionado && 'text-muted-foreground',
            hasError && 'border-destructive'
          )}>
          <span className='truncate'>
            {selecionado
              ? `${selecionado.placa} · ${selecionado.modelo}`
              : !clienteId
                ? 'Selecione um cliente primeiro'
                : veiculos.length === 0
                  ? 'Nenhum veículo cadastrado'
                  : 'Selecione o veículo'}
          </span>
          <ChevronsUpDown className='opacity-50' />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align='start'
        onWheel={(event) => event.stopPropagation()}
        // O popover fica dentro do modal na árvore do React: sem isto, o Enter
        // do formulário seria tratado como Tab pelo modal da ordem.
        onKeyDown={(event) => event.stopPropagation()}
        className='w-(--radix-popover-trigger-width) border-border bg-card p-0'>
        {isCreating ? (
          <form
            onSubmit={handleSubmit}
            noValidate
            className='flex flex-col gap-4 p-4'>
            <div className='grid gap-4 sm:grid-cols-2'>
              <Field data-invalid={Boolean(erros.placa)}>
                <FieldLabel htmlFor='novo-veiculo-placa'>Placa *</FieldLabel>
                <Input
                  id='novo-veiculo-placa'
                  autoFocus
                  value={novo.placa}
                  onChange={(event) =>
                    setNovo({
                      ...novo,
                      placa: formatPlaca(event.target.value)
                    })
                  }
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter' || novo.modelo) return;
                    event.preventDefault();
                    modeloRef.current?.focus();
                  }}
                  placeholder='ABC-1234'
                  aria-invalid={Boolean(erros.placa)}
                />
                <FieldError>{erros.placa?.[0]}</FieldError>
              </Field>
              <Field data-invalid={Boolean(erros.modelo)}>
                <FieldLabel htmlFor='novo-veiculo-modelo'>Modelo *</FieldLabel>
                <Input
                  id='novo-veiculo-modelo'
                  ref={modeloRef}
                  value={novo.modelo}
                  onChange={(event) =>
                    setNovo({ ...novo, modelo: event.target.value })
                  }
                  placeholder='Scania R450'
                  aria-invalid={Boolean(erros.modelo)}
                />
                <FieldError>{erros.modelo?.[0]}</FieldError>
              </Field>
            </div>
            <div className='flex justify-end gap-2'>
              <Button
                type='button'
                variant='outline'
                disabled={isSaving}
                onClick={resetCadastro}>
                Voltar
              </Button>
              <Button type='submit' disabled={isSaving}>
                {isSaving ? 'Salvando...' : 'Cadastrar e usar'}
              </Button>
            </div>
          </form>
        ) : (
          <>
            {veiculos.length > 0 ? (
              <Command className='bg-transparent'>
                <CommandInput placeholder='Buscar por placa ou modelo...' />
                <CommandList>
                  <CommandEmpty>Nenhum veículo encontrado</CommandEmpty>
                  <CommandGroup>
                    {veiculos.map((veiculo) => (
                      <CommandItem
                        key={veiculo.id}
                        value={`${veiculo.placa} ${veiculo.modelo}`}
                        onSelect={() => {
                          onValueChange(veiculo.id);
                          setOpen(false);
                        }}
                        className='data-[selected=true]:bg-border'>
                        <Check
                          className={cn(
                            veiculo.id === value ? 'opacity-100' : 'opacity-0'
                          )}
                        />
                        {veiculo.placa} · {veiculo.modelo}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            ) : null}
            <div
              className={cn(
                'p-1',
                veiculos.length > 0 && 'border-t border-border'
              )}>
              <Button
                type='button'
                variant='ghost'
                className='w-full justify-start text-primary hover:text-primary'
                onClick={() => setIsCreating(true)}>
                <Plus />
                Cadastrar veículo
              </Button>
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
