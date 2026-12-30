'use client';

import { useCallback, useEffect, useState } from 'react';

import type { Cliente, MaoObra, Peca, Veiculo } from '@/db/schema';

import { type ItemPeca, somarItens } from '../_lib/ordem-pecas';
import {
  useFuncionariosContext,
  type FuncionarioOption
} from './useFuncionariosContext';

export type Funcionario = FuncionarioOption;

import { toast } from 'sonner';

// Tipos para as ordens com dados relacionados
export interface OrdemMaoObra {
  id: number;
  mao_obra_id: number | null;
  descricao: string;
  valor: number;
}

export interface OrdemPeca {
  id: number;
  peca_id: number;
  quantidade: number;
  peca: {
    id: number;
    name_peca: string;
    codigo: string;
    preco: number;
    quantidade: number;
  } | null;
}

export interface OrdemServicoCompleta {
  id: number;
  data_criacao: string;
  data_chegada: string;
  data_saida: string | null;
  status: 'ativa' | 'fechada' | 'cancelada';
  cliente_id: number;
  veiculo_id: number;
  funcionario_id: string;
  funcionario_responsavel_id: string;
  observacao: string | null;
  valor_total: number;
  valor_mao_obra: number;
  cliente: {
    id: number;
    nome_empresa: string;
  } | null;
  veiculo: {
    id: number;
    placa: string;
    modelo: string;
  } | null;
  funcionario: {
    id: string;
    name: string;
  } | null;
  funcionario_responsavel: {
    id: string;
    name: string;
  } | null;
  pecas: OrdemPeca[];
  mao_obra: OrdemMaoObra[];
}

export interface OrdemVendaCompleta {
  id: number;
  data_criacao: string;
  data_pagamento: string | null;
  data_previsao_pagamento: string | null;
  status: 'ativa' | 'fechada' | 'cancelada';
  cliente_id: number;
  observacao: string | null;
  valor_total: number;
  metodo_pagamento: 'pix' | 'boleto' | 'cheque' | 'debito' | 'credito' | 'dinheiro' | null;
  cliente: {
    id: number;
    nome_empresa: string;
  } | null;
  pecas: OrdemPeca[];
}

export interface NovaOrdemServico {
  data_chegada: string;
  data_saida?: string;
  status?: 'ativa' | 'fechada' | 'cancelada';
  cliente_id: number;
  veiculo_id: number;
  funcionario_id: string;
  funcionario_responsavel_id: string;
  observacao?: string;
  valor_total: number;
  valor_mao_obra: number;
  pecas: { peca_id: number; quantidade: number }[];
  mao_obra: { mao_obra_id: number | null; descricao: string; valor: number }[];
}

export interface NovaOrdemVenda {
  data_pagamento?: string;
  status?: 'ativa' | 'fechada' | 'cancelada';
  cliente_id: number;
  observacao?: string;
  valor_total: number;
  metodo_pagamento?: 'pix' | 'boleto' | 'cheque' | 'debito' | 'credito' | 'dinheiro';
  pecas: { peca_id: number; quantidade: number }[];
}

export type OrdemParaPecas =
  | { tipo: 'servico'; ordem: OrdemServicoCompleta }
  | { tipo: 'venda'; ordem: OrdemVendaCompleta };

export type NovoVeiculo = Pick<Veiculo, 'placa' | 'modelo'>;

export interface UseOrdensReturn {
  // Dados
  ordensServico: OrdemServicoCompleta[];
  ordensVenda: OrdemVendaCompleta[];
  clientes: Cliente[];
  veiculos: Veiculo[];
  pecas: Peca[];
  maoObras: MaoObra[];
  funcionarios: Funcionario[];
  isLoading: boolean;

  // Filtros
  search: string;
  setSearch: (search: string) => void;
  filterType: 'all' | 'servico' | 'venda';
  setFilterType: (type: 'all' | 'servico' | 'venda') => void;
  filterStatus: string;
  setFilterStatus: (status: string) => void;
  filterMonth: string;
  setFilterMonth: (month: string) => void;

  // Modal Ordem Serviço
  isAddServicoOpen: boolean;
  setIsAddServicoOpen: (open: boolean) => void;
  editingServico: OrdemServicoCompleta | null;
  setEditingServico: (ordem: OrdemServicoCompleta | null) => void;

  // Modal Ordem Venda
  isAddVendaOpen: boolean;
  setIsAddVendaOpen: (open: boolean) => void;
  editingVenda: OrdemVendaCompleta | null;
  setEditingVenda: (ordem: OrdemVendaCompleta | null) => void;

  // Delete
  deleteId: { type: 'servico' | 'venda'; id: number } | null;
  setDeleteId: (data: { type: 'servico' | 'venda'; id: number } | null) => void;
  isDeleteOpen: boolean;
  setIsDeleteOpen: (open: boolean) => void;

  // Handlers
  handleAddOrdemServico: (data: NovaOrdemServico) => Promise<void>;
  handleUpdateOrdemServico: (id: number, data: Partial<NovaOrdemServico>) => Promise<void>;
  handleDeleteOrdemServico: (id: number) => Promise<void>;
  handleAddOrdemVenda: (data: NovaOrdemVenda) => Promise<void>;
  handleUpdateOrdemVenda: (id: number, data: Partial<NovaOrdemVenda>) => Promise<void>;
  handleDeleteOrdemVenda: (id: number) => Promise<void>;
  handleDelete: () => Promise<void>;
  handleSavePecas: (alvo: OrdemParaPecas, itens: ItemPeca[]) => Promise<boolean>;
  handleAddVeiculo: (clienteId: number, data: NovoVeiculo) => Promise<Veiculo | null>;

  // Stats
  stats: {
    totalServico: number;
    totalVenda: number;
    ativas: number;
    fechadas: number;
  };

  // Helpers
  getVeiculosByCliente: (clienteId: number) => Veiculo[];
  refreshData: () => Promise<void>;
}

export function useOrdens(): UseOrdensReturn {
  // Dados principais
  const [ordensServico, setOrdensServico] = useState<OrdemServicoCompleta[]>([]);
  const [ordensVenda, setOrdensVenda] = useState<OrdemVendaCompleta[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [pecas, setPecas] = useState<Peca[]>([]);
  const [maoObras, setMaoObras] = useState<MaoObra[]>([]);
  const { funcionarios, fetchFuncionarios } = useFuncionariosContext();
  const [isLoading, setIsLoading] = useState(false);

  // Filtros
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'servico' | 'venda'>('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterMonth, setFilterMonth] = useState('all');

  // Modais Ordem Serviço
  const [isAddServicoOpen, setIsAddServicoOpen] = useState(false);
  const [editingServico, setEditingServico] = useState<OrdemServicoCompleta | null>(null);

  // Modais Ordem Venda
  const [isAddVendaOpen, setIsAddVendaOpen] = useState(false);
  const [editingVenda, setEditingVenda] = useState<OrdemVendaCompleta | null>(null);

  // Delete
  const [deleteId, setDeleteId] = useState<{ type: 'servico' | 'venda'; id: number } | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // Fetch data
  const fetchOrdensServico = useCallback(async () => {
    try {
      const res = await fetch('/api/ordens/servico');
      const data: OrdemServicoCompleta[] = await res.json();
      setOrdensServico(data);
    } catch (error) {
      console.error('Erro ao buscar ordens de serviço:', error);
      toast.error('Erro ao carregar ordens de serviço');
    }
  }, []);

  const fetchOrdensVenda = useCallback(async () => {
    try {
      const res = await fetch('/api/ordens/venda');
      const data: OrdemVendaCompleta[] = await res.json();
      setOrdensVenda(data);
    } catch (error) {
      console.error('Erro ao buscar ordens de venda:', error);
      toast.error('Erro ao carregar ordens de venda');
    }
  }, []);

  const fetchClientes = useCallback(async () => {
    try {
      const res = await fetch('/api/clientes');
      const data: Cliente[] = await res.json();
      setClientes(data);
    } catch (error) {
      console.error('Erro ao buscar clientes:', error);
    }
  }, []);

  const fetchVeiculos = useCallback(async () => {
    try {
      const res = await fetch('/api/veiculos');
      const data: Veiculo[] = await res.json();
      setVeiculos(data);
    } catch (error) {
      console.error('Erro ao buscar veículos:', error);
    }
  }, []);

  const fetchPecas = useCallback(async () => {
    try {
      const res = await fetch('/api/produtos');
      const data: Peca[] = await res.json();
      setPecas(data);
    } catch (error) {
      console.error('Erro ao buscar peças:', error);
    }
  }, []);

  const fetchMaoObras = useCallback(async () => {
    try {
      const res = await fetch('/api/mao-obra');
      const data: MaoObra[] = await res.json();
      setMaoObras(data);
    } catch (error) {
      console.error('Erro ao buscar mãos de obra:', error);
    }
  }, []);

  const refreshData = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([
      fetchOrdensServico(),
      fetchOrdensVenda(),
      fetchClientes(),
      fetchVeiculos(),
      fetchPecas(),
      fetchMaoObras(),
      fetchFuncionarios()
    ]);
    setIsLoading(false);
  }, [fetchOrdensServico, fetchOrdensVenda, fetchClientes, fetchVeiculos, fetchPecas, fetchMaoObras, fetchFuncionarios]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Handlers Ordem Serviço
  const handleAddOrdemServico = async (data: NovaOrdemServico) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/ordens/servico', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Erro ao criar ordem de serviço');
      }

      await refreshData();
      toast.success('Ordem de serviço criada com sucesso!');
    } catch (error) {
      console.error('Erro:', error);
      toast.error(error instanceof Error ? error.message : 'Erro ao criar ordem de serviço');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateOrdemServico = async (id: number, data: Partial<NovaOrdemServico>) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/ordens/servico/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Erro ao atualizar ordem de serviço');
      }

      await refreshData();
      setEditingServico(null);
      toast.success('Ordem de serviço atualizada com sucesso!');
    } catch (error) {
      console.error('Erro:', error);
      toast.error(error instanceof Error ? error.message : 'Erro ao atualizar ordem de serviço');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteOrdemServico = async (id: number) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/ordens/servico/${id}`, { method: 'DELETE' });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Erro ao excluir ordem de serviço');
      }

      await refreshData();
      setIsDeleteOpen(false);
      setDeleteId(null);
      toast.success('Ordem de serviço excluída com sucesso!');
    } catch (error) {
      console.error('Erro:', error);
      toast.error(error instanceof Error ? error.message : 'Erro ao excluir ordem de serviço');
    } finally {
      setIsLoading(false);
    }
  };

  // Handlers Ordem Venda
  const handleAddOrdemVenda = async (data: NovaOrdemVenda) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/ordens/venda', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Erro ao criar ordem de venda');
      }

      await refreshData();
      toast.success('Ordem de venda criada com sucesso!');
    } catch (error) {
      console.error('Erro:', error);
      toast.error(error instanceof Error ? error.message : 'Erro ao criar ordem de venda');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateOrdemVenda = async (id: number, data: Partial<NovaOrdemVenda>) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/ordens/venda/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Erro ao atualizar ordem de venda');
      }

      await refreshData();
      setEditingVenda(null);
      toast.success('Ordem de venda atualizada com sucesso!');
    } catch (error) {
      console.error('Erro:', error);
      toast.error(error instanceof Error ? error.message : 'Erro ao atualizar ordem de venda');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteOrdemVenda = async (id: number) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/ordens/venda/${id}`, { method: 'DELETE' });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Erro ao excluir ordem de venda');
      }

      await refreshData();
      setIsDeleteOpen(false);
      setDeleteId(null);
      toast.success('Ordem de venda excluída com sucesso!');
    } catch (error) {
      console.error('Erro:', error);
      toast.error(error instanceof Error ? error.message : 'Erro ao excluir ordem de venda');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    if (deleteId.type === 'servico') {
      await handleDeleteOrdemServico(deleteId.id);
    } else {
      await handleDeleteOrdemVenda(deleteId.id);
    }
  };

  const handleSavePecas = async ({ tipo, ordem }: OrdemParaPecas, itens: ItemPeca[]) => {
    // A API zera as datas que não vêm no corpo, então elas são reenviadas.
    const datas =
      tipo === 'servico'
        ? { data_saida: ordem.data_saida }
        : {
            data_pagamento: ordem.data_pagamento,
            data_previsao_pagamento: ordem.data_previsao_pagamento
          };

    try {
      const res = await fetch(`/api/ordens/${tipo}/${ordem.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...datas,
          valor_total: somarItens(itens),
          pecas: itens.map(({ peca_id, quantidade }) => ({ peca_id, quantidade }))
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Erro ao salvar as peças da ordem');
      }

      await refreshData();
      toast.success('Peças da ordem atualizadas com sucesso!');
      return true;
    } catch (error) {
      console.error('Erro:', error);
      toast.error(error instanceof Error ? error.message : 'Erro ao salvar as peças da ordem');
      return false;
    }
  };

  const handleAddVeiculo = async (clienteId: number, data: NovoVeiculo) => {
    try {
      const res = await fetch('/api/veiculos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, status: true, cliente_id: clienteId })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Erro ao cadastrar veículo');
      }

      const [veiculo]: Veiculo[] = await res.json();
      setVeiculos((current) => [...current, veiculo]);
      toast.success('Veículo cadastrado com sucesso!');
      return veiculo;
    } catch (error) {
      console.error('Erro:', error);
      toast.error(error instanceof Error ? error.message : 'Erro ao cadastrar veículo');
      return null;
    }
  };

  // Stats
  const stats = {
    totalServico: ordensServico.length,
    totalVenda: ordensVenda.length,
    ativas:
      ordensServico.filter((o) => o.status === 'ativa').length +
      ordensVenda.filter((o) => o.status === 'ativa').length,
    fechadas:
      ordensServico.filter((o) => o.status === 'fechada').length +
      ordensVenda.filter((o) => o.status === 'fechada').length
  };

  // Helpers
  const getVeiculosByCliente = (clienteId: number) => {
    return veiculos.filter((v) => v.cliente_id === clienteId);
  };

  return {
    ordensServico,
    ordensVenda,
    clientes,
    veiculos,
    pecas,
    maoObras,
    funcionarios,
    isLoading,

    search,
    setSearch,
    filterType,
    setFilterType,
    filterStatus,
    setFilterStatus,
    filterMonth,
    setFilterMonth,

    isAddServicoOpen,
    setIsAddServicoOpen,
    editingServico,
    setEditingServico,

    isAddVendaOpen,
    setIsAddVendaOpen,
    editingVenda,
    setEditingVenda,

    deleteId,
    setDeleteId,
    isDeleteOpen,
    setIsDeleteOpen,

    handleAddOrdemServico,
    handleUpdateOrdemServico,
    handleDeleteOrdemServico,
    handleAddOrdemVenda,
    handleUpdateOrdemVenda,
    handleDeleteOrdemVenda,
    handleDelete,
    handleSavePecas,
    handleAddVeiculo,

    stats,
    getVeiculosByCliente,
    refreshData
  };
}
