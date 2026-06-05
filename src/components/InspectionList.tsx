/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Inspection, InspectionChecklist } from '../types';
import { 
  Search, 
  Trash2, 
  Download, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Eye,
  Filter,
  Calendar,
  Grid,
  List,
  ChevronRight,
  User,
  Hash,
  Activity,
  FileCheck2,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const formatDate = (dateStr?: string) => {
  if (!dateStr) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  }
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString();
  } catch {
    return dateStr;
  }
};

interface InspectionListProps {
  inspections: Inspection[];
  onDelete: (id: string) => Promise<void>;
}

export default function InspectionList({ inspections, onDelete }: InspectionListProps) {
  // Controles de Visualização e Filtro
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Todos');
  const [categoryFilter, setCategoryFilter] = useState<string>('Todos');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
  
  // Elemento selecionado para o modal de inspeção detalhada
  const [selectedInspection, setSelectedInspection] = useState<Inspection | null>(null);

  // Categorias únicas presentes
  const uniqueCategories = useMemo(() => {
    const list = new Set<string>();
    inspections.forEach(item => list.add(item.category));
    return ['Todos', ...Array.from(list)];
  }, [inspections]);

  // Lista filtrada final
  const filteredInspections = useMemo(() => {
    return inspections.filter(item => {
      const matchesSearch = 
        item.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.batch_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.inspector_name.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = 
        statusFilter === 'Todos' || item.status === statusFilter;

      const matchesCategory = 
        categoryFilter === 'Todos' || item.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [inspections, searchTerm, statusFilter, categoryFilter]);

  // Função para exportar os dados em formato CSV para planilhas excel/sheets
  const handleExportCSV = () => {
    if (filteredInspections.length === 0) return;

    // Cabeçalho da planilha
    const headers = [
      'ID', 
      'Produto', 
      'Lote', 
      'Categoria', 
      'Auditor', 
      'Qtd Inspecionada', 
      'Qtd Aprovada', 
      'Qtd Reprovada', 
      'Checklist Visual', 
      'Checklist Dimensional', 
      'Checklist Funcional', 
      'Checklist Embalagem',
      'Defeitos', 
      'Status', 
      'Observações', 
      'Data e Hora'
    ];

    const rows = filteredInspections.map(item => [
      item.id,
      `"${item.product_name.replace(/"/g, '""')}"`,
      item.batch_number,
      item.category,
      `"${item.inspector_name.replace(/"/g, '""')}"`,
      item.quantity_audited,
      item.quantity_passed,
      item.quantity_failed,
      item.checklist.visual_ok ? 'Aprovado' : 'Falhou',
      item.checklist.dimension_ok ? 'Aprovado' : 'Falhou',
      item.checklist.functional_ok ? 'Aprovado' : 'Falhou',
      item.checklist.packaging_ok ? 'Aprovado' : 'Falhou',
      `"${(item.defects || []).join(', ').replace(/"/g, '""')}"`,
      item.status,
      `"${(item.notes || '').replace(/"/g, '""')}"`,
      item.created_at
    ]);

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" // Adiciona BOM para caracteres especiais/acentuação em pt-BR
      + [headers.join(';'), ...rows.map(e => e.join(';'))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `relatorio_auditorias_qualidade_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusBadge = (status: Inspection['status']) => {
    switch (status) {
      case 'Aprovado':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold leading-none text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 rounded-md font-sans">
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Aprovado</span>
          </span>
        );
      case 'Reprovado':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold leading-none text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-md font-sans">
            <XCircle className="w-3.5 h-3.5" />
            <span>Reprovado</span>
          </span>
        );
      case 'Condicional':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold leading-none text-amber-400 bg-amber-500/10 border border-amber-500/25 rounded-md font-sans">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Condicional</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* Barra de Busca, Filtros e Exportações */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Campo de pesquisa */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-slate-500 w-4 h-4" />
          <input
            type="text"
            placeholder="Pesquisar por lote, produto ou inspector..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700/60 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-cyan-500 transition-colors"
          />
        </div>

        {/* Filtros Rápidos */}
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Filtro status */}
          <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700/50 rounded-xl px-3 py-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-slate-200 text-xs font-medium outline-none cursor-pointer"
            >
              <option value="Todos">Status (Todos)</option>
              <option value="Aprovado">Aprovado</option>
              <option value="Condicional">Condicional</option>
              <option value="Reprovado">Reprovado</option>
            </select>
          </div>

          {/* Filtro categoria */}
          <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700/50 rounded-xl px-3 py-1.5">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-transparent text-slate-200 text-xs font-medium outline-none cursor-pointer"
            >
              <option value="Todos">Setor (Todos)</option>
              {uniqueCategories.filter(cat => cat !== 'Todos').map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Botões de visualização Grid vs Table */}
          <div className="hidden sm:flex border border-slate-700 rounded-xl overflow-hidden p-0.5 bg-slate-800">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'table' ? 'bg-cyan-500 text-slate-900 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
              title="Visualizar Tabela"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'grid' ? 'bg-cyan-500 text-slate-900 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
              title="Visualizar Grade de Cards"
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>

          {/* Botão Exportar Planilha */}
          <button
            onClick={handleExportCSV}
            disabled={filteredInspections.length === 0}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-900 py-2 px-3.5 rounded-xl text-xs font-extrabold cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed uppercase"
          >
            <Download className="w-3.5 h-3.5 text-slate-900" />
            <span>Importação Excel</span>
          </button>

        </div>
      </div>

      {filteredInspections.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 p-16 rounded-2xl flex flex-col items-center justify-center space-y-3.5 text-center">
          <FileCheck2 className="w-12 h-12 text-slate-600" />
          <div>
            <h4 className="text-sm font-semibold text-slate-300">Nenhuma Inspeção Localizada</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              Nenhuma entrada de conformidade preencheu os critérios de busca indicados no momento.
            </p>
          </div>
        </div>
      ) : viewMode === 'table' ? (
        // Modo VISUALIZAÇÃO TABELA
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/40 text-slate-400 uppercase font-mono tracking-widest text-[10px]">
                  <th className="py-4 px-5">Lote / Lançamento</th>
                  <th className="py-4 px-5">Nome do Produto</th>
                  <th className="py-4 px-5">Setor / Tipo</th>
                  <th className="py-4 px-5 text-right font-mono">Tamanho Lote</th>
                  <th className="py-4 px-5 text-right font-mono">Rejeitos</th>
                  <th className="py-4 px-5">Parecer Geral</th>
                  <th className="py-4 px-5 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredInspections.map((item) => {
                  const rejectRatio = item.quantity_audited > 0 
                    ? (item.quantity_failed / item.quantity_audited) * 100 
                    : 0;
                  return (
                    <tr key={item.id} className="hover:bg-slate-800/20 text-slate-300 transition-colors">
                      
                      <td className="py-3 px-5">
                        <div className="font-bold text-slate-100 font-mono text-xs">{item.batch_number}</div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" />
                          <span>Inspeção: {formatDate(item.inspection_date || item.created_at)}</span>
                        </div>
                      </td>

                      <td className="py-3 px-5 font-medium">
                        <div>{item.product_name}</div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <User className="w-3 h-3 text-slate-500" />
                          <span>Auditor: {item.inspector_name}</span>
                        </div>
                      </td>

                      <td className="py-3 px-5">
                        <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700/40 text-[9px] uppercase font-bold text-slate-400">
                          {item.category}
                        </span>
                      </td>

                      <td className="py-3 px-5 text-right font-mono text-slate-100 font-medium">
                        {item.quantity_audited.toLocaleString()}
                      </td>

                      <td className={`py-3 px-5 text-right font-mono font-bold ${item.quantity_failed > 0 ? 'text-rose-400' : 'text-slate-500'}`}>
                        {item.quantity_failed > 0 ? (
                          <span>
                            {item.quantity_failed} <span className="text-[9px] font-normal">({rejectRatio.toFixed(1)}%)</span>
                          </span>
                        ) : (
                          '0% conform.'
                        )}
                      </td>

                      <td className="py-3 px-5">
                        {getStatusBadge(item.status)}
                      </td>

                      <td className="py-3 px-5">
                        <div className="flex items-center justify-center gap-2">
                          {/* Visualizar detalhes */}
                          <button
                            onClick={() => setSelectedInspection(item)}
                            className="p-1.5 text-cyan-400 hover:text-cyan-300 bg-cyan-950/20 hover:bg-cyan-950/40 rounded-lg cursor-pointer transition-colors border border-cyan-500/10"
                            title="Visualizar laudo técnico"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          
                          {/* Deletar */}
                          <button
                            onClick={() => {
                              if (confirm(`Excluir permanentemente o registro do lote ${item.batch_number}?`)) {
                                onDelete(item.id);
                              }
                            }}
                            className="p-1.5 text-rose-400 hover:text-rose-300 bg-rose-950/20 hover:bg-rose-950/40 rounded-lg cursor-pointer transition-colors"
                            title="Remover inspeção"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        // Modo VISUALIZAÇÃO GRADE DE CARDS
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredInspections.map((item) => {
            const rejectRatio = item.quantity_audited > 0 
              ? (item.quantity_failed / item.quantity_audited) * 100 
              : 0;
            return (
              <div 
                key={item.id} 
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[9px] uppercase font-extrabold text-slate-500 tracking-wider font-mono">{item.category}</span>
                      <h4 className="text-sm font-bold text-slate-200 leading-tight block mt-0.5">{item.product_name}</h4>
                    </div>
                    {getStatusBadge(item.status)}
                  </div>

                  <div className="space-y-1.5 py-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Lote:</span>
                      <strong className="text-slate-200 font-mono font-bold tracking-wider">{item.batch_number}</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Inspecionado:</span>
                      <span className="text-slate-300 font-medium font-mono">{item.quantity_audited.toLocaleString()} pçs</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Aprovados:</span>
                      <span className="text-emerald-400 font-medium font-mono">{item.quantity_passed.toLocaleString()} pçs</span>
                    </div>
                    <div className="flex items-center justify-between font-mono">
                      <span className="text-slate-500 font-sans">Defeitos:</span>
                      <span className={`font-bold ${item.quantity_failed > 0 ? 'text-rose-400' : 'text-slate-500'}`}>
                        {item.quantity_failed} pçs ({rejectRatio.toFixed(1)}%)
                      </span>
                    </div>
                  </div>

                  {/* Detalhes de conformidade rápidos de checklist */}
                  <div className="grid grid-cols-4 gap-1 pt-2 border-t border-slate-800">
                    {[
                      { key: 'V', ok: item.checklist.visual_ok, label: 'Vis estética' },
                      { key: 'D', ok: item.checklist.dimension_ok, label: 'Dimensões' },
                      { key: 'F', ok: item.checklist.functional_ok, label: 'Funcional' },
                      { key: 'E', ok: item.checklist.packaging_ok, label: 'Embalagem' }
                    ].map(ch => (
                      <div 
                        key={ch.key} 
                        className={`text-[9px] font-bold font-mono py-1 rounded text-center uppercase tracking-wide border ${
                          ch.ok 
                            ? 'bg-emerald-950/20 text-emerald-400 border-emerald-950/40' 
                            : 'bg-rose-950/20 text-rose-400 border-rose-950/40'
                        }`}
                        title={`${ch.label}: ${ch.ok ? 'OK/Conforme' : 'Falha/Não Conforme'}`}
                      >
                        {ch.key}: {ch.ok ? '✓' : '✗'}
                      </div>
                    ))}
                  </div>

                  {item.defects && item.defects.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1.5">
                      {item.defects.map(def => (
                        <span key={def} className="text-[9px] bg-slate-800 text-slate-400 font-mono px-2 py-0.5 rounded truncate max-w-[120px]">
                          {def}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-800 mt-4 text-xs">
                  <span className="text-slate-500 font-sans text-[10px]">
                    Inspeção: {formatDate(item.inspection_date || item.created_at)} por <span className="font-medium text-slate-400">{item.inspector_name.split(' ')[0]}</span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setSelectedInspection(item)}
                      className="p-1 px-3 text-[10px] uppercase font-bold text-cyan-400 hover:text-cyan-300 bg-cyan-950/20 border border-cyan-500/10 rounded-lg cursor-pointer transition-colors"
                    >
                      Dossiê
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Deletar o lote ${item.batch_number}?`)) {
                          onDelete(item.id);
                        }
                      }}
                      className="p-1.5 text-rose-500 hover:text-rose-400 hover:bg-rose-950/30 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL / POPUP DE EXIBIÇÃO DE LAUDO DETALHADO (DETALHES DA INSPEÇÃO) */}
      <AnimatePresence>
        {selectedInspection && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl relative overflow-hidden"
            >
              {/* Header do Modal contendo o Status do Laudo */}
              <div 
                className="py-5 px-6 border-b border-slate-800 flex items-start justify-between relative"
                style={{
                  borderLeft: `5px solid ${
                    selectedInspection.status === 'Aprovado' 
                      ? '#10b981' 
                      : selectedInspection.status === 'Condicional' 
                      ? '#f59e0b' 
                      : '#ef4444'
                  }`
                }}
              >
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Dossiê Técnico de Amostragem</span>
                  <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 mt-0.5">
                    Lote {selectedInspection.batch_number}
                  </h3>
                </div>
                
                <div className="flex items-center gap-3">
                  {getStatusBadge(selectedInspection.status)}
                  <button
                    onClick={() => setSelectedInspection(null)}
                    className="p-1 text-slate-400 hover:text-slate-100 rounded-lg cursor-pointer transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Corpo do Modal */}
              <div className="p-6 space-y-6 text-xs">
                
                {/* Informações de Cadastro */}
                <div className="grid grid-cols-2 gap-4 bg-slate-950/40 p-4 border border-slate-800/80 rounded-xl font-sans">
                  
                  <div className="space-y-0.5">
                    <span className="text-slate-500 uppercase tracking-wider text-[9px] block">Nome do Produto</span>
                    <strong className="text-slate-200">{selectedInspection.product_name}</strong>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-slate-500 uppercase tracking-wider text-[9px] block">Setor Tecnológico</span>
                    <strong className="text-slate-300">{selectedInspection.category}</strong>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-slate-500 uppercase tracking-wider text-[9px] block">Auditor Credenciado</span>
                    <strong className="text-slate-300">{selectedInspection.inspector_name}</strong>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-slate-500 uppercase tracking-wider text-[9px] block">Data da Inspeção</span>
                    <strong className="text-slate-300 font-mono">
                      {formatDate(selectedInspection.inspection_date || selectedInspection.created_at)}
                    </strong>
                  </div>

                  <div className="space-y-0.5 col-span-2">
                    <span className="text-slate-500 uppercase tracking-wider text-[9px] block">Data/Hora Registro no Sistema</span>
                    <strong className="text-slate-400 font-mono">
                      {new Date(selectedInspection.created_at).toLocaleString()}
                    </strong>
                  </div>

                </div>

                {/* Seção Volumes Amostrados */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  
                  <div className="bg-slate-800/20 p-2.5 rounded-lg border border-slate-800 flex flex-col justify-center">
                    <span className="text-[9px] uppercase tracking-wider text-slate-400">Total Auditado</span>
                    <span className="text-base font-extrabold text-slate-100 font-mono mt-0.5">
                      {selectedInspection.quantity_audited.toLocaleString()}
                    </span>
                  </div>

                  <div className="bg-emerald-950/10 p-2.5 rounded-lg border border-emerald-950/30 flex flex-col justify-center">
                    <span className="text-[9px] uppercase tracking-wider text-emerald-400">Pçs Normais</span>
                    <span className="text-base font-extrabold text-emerald-400 font-mono mt-0.5">
                      {selectedInspection.quantity_passed.toLocaleString()}
                    </span>
                  </div>

                  <div className="bg-rose-950/10 p-2.5 rounded-lg border border-rose-950/30 flex flex-col justify-center">
                    <span className="text-[9px] uppercase tracking-wider text-rose-400">Defeituosas/Perda</span>
                    <span className="text-base font-extrabold text-rose-400 font-mono mt-0.5">
                      {selectedInspection.quantity_failed.toLocaleString()}
                    </span>
                  </div>

                </div>

                {/* Detalhamento Checklist */}
                <div className="space-y-2.5">
                  <h4 className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Checklist Operacional de Qualidade</h4>
                  
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: 'Exame Estético Visual', ok: selectedInspection.checklist.visual_ok, details: 'Acabamento, rebarbas e aspectos' },
                      { label: 'Medição Dimensional', ok: selectedInspection.checklist.dimension_ok, details: 'Cotas, roscas, tolerâncias de projeto' },
                      { label: 'Teste Operacional Funcional', ok: selectedInspection.checklist.functional_ok, details: 'Eletromecânico e torques de ensaio' },
                      { label: 'Critérios Embalagem/Lacre', ok: selectedInspection.checklist.packaging_ok, details: 'Rotulagem, tampas e código lote' }
                    ].map((item, i) => (
                      <div 
                        key={i} 
                        className={`p-2.5 border rounded-xl flex items-center justify-between ${
                          item.ok 
                            ? 'bg-emerald-950/5 border-emerald-950/35' 
                            : 'bg-rose-950/5 border-rose-950/35'
                        }`}
                      >
                        <div>
                          <div className="font-semibold text-slate-200">{item.label}</div>
                          <span className="text-[9px] text-slate-500">{item.details}</span>
                        </div>
                        <span className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded ${
                          item.ok ? 'bg-emerald-950/60 text-emerald-400' : 'bg-rose-950/60 text-rose-400'
                        }`}>
                          {item.ok ? 'OK' : 'FAIL'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Defeitos Incidentes no lote */}
                {selectedInspection.defects && selectedInspection.defects.length > 0 ? (
                  <div className="space-y-2">
                    <h4 className="text-[10px] font-mono uppercase tracking-wider text-rose-400">Modalidades de Defeitos Associadas</h4>
                    <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-rose-950/5 border border-rose-950/10">
                      {selectedInspection.defects.map(def => (
                        <span key={def} className="px-2.5 py-1 bg-rose-950/40 text-rose-400 rounded-md font-mono border border-rose-950/30">
                          {def}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* Observações */}
                <div className="space-y-1.5">
                  <h4 className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Observações Gerais</h4>
                  <div className="bg-slate-950/50 p-3.5 border border-slate-800 rounded-xl leading-relaxed text-slate-300 italic min-h-[4rem]">
                    {selectedInspection.notes || 'Sem observações declaradas para esta amostragem de lote.'}
                  </div>
                </div>

                {/* Imagens de Evidências */}
                {selectedInspection.images && selectedInspection.images.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Imagens de Evidência Anexadas ({selectedInspection.images.length})</h4>
                    <div className="grid grid-cols-3 gap-2 p-3 bg-slate-950/30 border border-slate-800 rounded-xl">
                      {selectedInspection.images.map((img, idx) => (
                        <a 
                          key={img + idx} 
                          href={img} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="relative aspect-square rounded-lg overflow-hidden border border-slate-700 hover:border-cyan-500 transition-colors bg-slate-950 group cursor-zoom-in"
                        >
                          <img src={img} alt={`Evidência ${idx}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" referrerPolicy="no-referrer" />
                          <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-slate-300 text-[10px] font-semibold transition-opacity">
                            Ampliar
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

              </div>

              {/* Footer do Modal */}
              <div className="bg-slate-950/50 border-t border-slate-800 p-4 flex justify-end gap-3">
                <button
                  onClick={() => {
                    if (confirm(`Deseja mesmo remover lote ${selectedInspection.batch_number}?`)) {
                      onDelete(selectedInspection.id);
                      setSelectedInspection(null);
                    }
                  }}
                  className="px-4 py-2 text-rose-500 hover:bg-rose-950/15 border border-rose-950/40 rounded-xl cursor-pointer font-bold transition-all"
                >
                  Excluir Registro
                </button>
                <button
                  onClick={() => setSelectedInspection(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 font-bold text-slate-200 rounded-xl cursor-pointer"
                >
                  Fechar
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
