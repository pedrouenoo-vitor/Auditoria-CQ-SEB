/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Inspection } from '../types';
import { 
  BarChart3, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Boxes, 
  Percent, 
  Calendar,
  Layers
} from 'lucide-react';
import { motion } from 'motion/react';

interface DashboardProps {
  inspections: Inspection[];
}

export default function Dashboard({ inspections }: DashboardProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');

  // Filtrar dados baseados na categoria selecionada se necessário
  const filteredInspections = useMemo(() => {
    if (selectedCategory === 'Todas') return inspections;
    return inspections.filter(item => item.category === selectedCategory);
  }, [inspections, selectedCategory]);

  // Lista de categorias disponíveis nos dados
  const categoriesList = useMemo(() => {
    const list = new Set<string>();
    inspections.forEach(item => list.add(item.category));
    return ['Todas', ...Array.from(list)];
  }, [inspections]);

  // Cálculos de KPIs
  const kpis = useMemo(() => {
    let totalUnitsAudited = 0;
    let totalUnitsPassed = 0;
    let totalUnitsFailed = 0;
    let approvedBatches = 0;
    let rejectedBatches = 0;
    let conditionalBatches = 0;

    filteredInspections.forEach(item => {
      totalUnitsAudited += item.quantity_audited || 0;
      totalUnitsPassed += item.quantity_passed || 0;
      totalUnitsFailed += item.quantity_failed || 0;

      if (item.status === 'Aprovado') approvedBatches++;
      else if (item.status === 'Reprovado') rejectedBatches++;
      else if (item.status === 'Condicional') conditionalBatches++;
    });

    const totalBatches = filteredInspections.length;
    const batchPassedRate = totalBatches > 0 ? (approvedBatches / totalBatches) * 100 : 0;
    const unitYieldRate = totalUnitsAudited > 0 ? (totalUnitsPassed / totalUnitsAudited) * 100 : 0;

    return {
      totalBatches,
      totalUnitsAudited,
      totalUnitsPassed,
      totalUnitsFailed,
      approvedBatches,
      rejectedBatches,
      conditionalBatches,
      batchPassedRate,
      unitYieldRate
    };
  }, [filteredInspections]);

  // Dados gráficos por categoria de Produto
  const categoryChartData = useMemo(() => {
    const group: Record<string, { total: number; passed: number; failed: number }> = {};
    
    filteredInspections.forEach(item => {
      if (!group[item.category]) {
        group[item.category] = { total: 0, passed: 0, failed: 0 };
      }
      group[item.category].total += item.quantity_audited;
      group[item.category].passed += item.quantity_passed;
      group[item.category].failed += item.quantity_failed;
    });

    return Object.entries(group).map(([name, val]) => ({
      name,
      total: val.total,
      passed: val.passed,
      failed: val.failed,
      defectRate: val.total > 0 ? (val.failed / val.total) * 100 : 0
    }));
  }, [filteredInspections]);

  // Histórico temporal das últimas 6 auditorias
  const timelineChartData = useMemo(() => {
    return [...filteredInspections]
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .slice(-6)
      .map(item => ({
        batch: item.batch_number,
        product: item.product_name,
        defectRate: item.quantity_audited > 0 ? (item.quantity_failed / item.quantity_audited) * 100 : 0,
        failedCount: item.quantity_failed,
        date: new Date(item.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
      }));
  }, [filteredInspections]);

  // Ranking de defeitos mais incidentes
  const topDefects = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredInspections.forEach(item => {
      if (item.defects && Array.isArray(item.defects)) {
        item.defects.forEach(def => {
          counts[def] = (counts[def] || 0) + 1;
        });
      }
    });

    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [filteredInspections]);

  return (
    <div className="space-y-6">
      {/* Cabeçalho e Filtros Rápidos */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 duration-300 p-6 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Layers className="w-5 h-5 text-cyan-400" />
            Painel Geral de Controle de Qualidade
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Indicadores de produção, índices estatísticos de aprovação de rejeito e auditoria em tempo real.
          </p>
        </div>

        {/* Seletor de Categoria */}
        <div className="flex items-center gap-2 self-start md:self-center">
          <span className="text-xs text-slate-400 font-medium whitespace-nowrap">Categoria:</span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-slate-800 text-slate-200 border border-slate-700 rounded-lg py-1.5 px-3 uppercase font-semibold text-xs tracking-wider outline-none focus:border-cyan-500 cursor-pointer"
          >
            {categoriesList.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid de KPIs principais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* KPI: Lotes Totais */}
        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">Lotes Auditados</span>
            <div className="text-3xl font-extrabold text-slate-100 font-sans">
              {kpis.totalBatches}
            </div>
            <div className="text-xs text-slate-400 flex items-center gap-1">
              <span>{kpis.totalUnitsAudited.toLocaleString()} unidades totais</span>
            </div>
          </div>
          <div className="p-3 bg-cyan-950/50 border border-cyan-800/30 rounded-xl text-cyan-400">
            <Boxes className="w-6 h-6" />
          </div>
        </motion.div>

        {/* KPI: Taxa de Aprovação de Peças (Yield) */}
        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">Peças Conformes (Yield)</span>
            <div className="text-3xl font-extrabold text-emerald-400 font-sans">
              {kpis.unitYieldRate.toFixed(1)}%
            </div>
            <div className="text-xs text-emerald-500 flex items-center gap-1 font-mono font-bold">
              <span>{kpis.totalUnitsPassed.toLocaleString()} aprovadas</span>
            </div>
          </div>
          <div className="p-3 bg-emerald-950/50 border border-emerald-800/30 rounded-xl text-emerald-400">
            <Percent className="w-6 h-6" />
          </div>
        </motion.div>

        {/* KPI: Lotes Rejeitados / Reprovados */}
        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">Lotes Reprovados</span>
            <div className="text-3xl font-extrabold text-rose-500 font-sans">
              {kpis.rejectedBatches}
            </div>
            <div className="text-xs text-rose-400 flex items-center gap-1">
              <span>{kpis.totalUnitsFailed.toLocaleString()} peças inutilizadas</span>
            </div>
          </div>
          <div className="p-3 bg-rose-950/50 border border-rose-800/30 rounded-xl text-rose-400">
            <XCircle className="w-6 h-6" />
          </div>
        </motion.div>

        {/* KPI: Lotes Condicionais / Avisos */}
        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">Lotes Condicionais</span>
            <div className="text-3xl font-extrabold text-amber-500 font-sans">
              {kpis.conditionalBatches}
            </div>
            <div className="text-xs text-amber-400 flex items-center gap-1">
              <span>Aprovados com ressalvas</span>
            </div>
          </div>
          <div className="p-3 bg-amber-950/50 border border-amber-800/30 rounded-xl text-amber-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </motion.div>

      </div>

      {/* Grid de Gráficos e Analíticos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Gráfico 1: Volume Acumulado de Unidades Inspecionadas por Categoria */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-cyan-400" />
              Volume de Produção e Perda por Categoria
            </h3>
            <span className="text-[10px] font-mono font-bold bg-slate-800 text-slate-400 px-2 py-0.5 rounded uppercase">Unidades</span>
          </div>

          {categoryChartData.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-slate-500 text-xs text-center font-mono uppercase">
              Sem dados disponíveis para exibição de volume
            </div>
          ) : (
            <div className="space-y-4 pt-2">
              {categoryChartData.map((data) => {
                const totalUnits = data.total;
                const defectUnits = data.failed;
                const yieldPct = totalUnits > 0 ? ((totalUnits - defectUnits) / totalUnits) * 100 : 0;
                
                return (
                  <div key={data.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-300 font-sans font-medium">{data.name}</span>
                      <span className="text-slate-400">
                        {totalUnits.toLocaleString()} unidades <span className="text-[10px] text-slate-500">({data.defectRate.toFixed(1)}% refugo)</span>
                      </span>
                    </div>
                    {/* Barra de progresso composta */}
                    <div className="relative w-full h-3 bg-slate-800 rounded-full overflow-hidden flex">
                      {/* Porcentagem Passados em Verde */}
                      <div 
                        style={{ width: `${yieldPct}%` }}
                        className="h-full bg-gradient-to-r from-emerald-600 to-emerald-500" 
                        title={`Aprovado: ${data.passed}`}
                      />
                      {/* Porcentagem Falhados em Vermelho */}
                      <div 
                        style={{ width: `${100 - yieldPct}%` }}
                        className="h-full bg-gradient-to-r from-rose-600 to-rose-500"
                        title={`Refugado: ${data.failed}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Gráfico 2: Linha Temporal da Taxa de Refugo dos Últimos Lotes */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-rose-400" />
              Evolução da Taxa de Refugo (%) nos Últimos Lotes
            </h3>
            <span className="text-[10px] font-mono font-bold bg-slate-800 text-slate-400 px-2 py-0.5 rounded uppercase">Histórico</span>
          </div>

          {timelineChartData.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-slate-500 text-xs text-center font-mono uppercase">
              Adicione auditorias para ver a evolução temporal
            </div>
          ) : (
            <div className="relative pt-6 pb-2 h-44 flex items-end justify-between gap-2.5">
              
              {/* Linha de Grade Tracejada de Fundo */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
                <div className="border-b border-dashed border-slate-600 w-full text-[9px] font-mono text-slate-400 pt-0.5">15%</div>
                <div className="border-b border-dashed border-slate-600 w-full text-[9px] font-mono text-slate-400">10%</div>
                <div className="border-b border-dashed border-slate-600 w-full text-[9px] font-mono text-slate-400">5%</div>
                <div className="border-b border-dashed border-slate-600 w-full text-[9px] font-mono text-slate-400 pb-0.5">0%</div>
              </div>

              {/* Linha que interliga os pontos em SVG */}
              <div className="absolute inset-x-0 bottom-8 h-28 pointer-events-none z-10">
                <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <path
                    d={timelineChartData.map((d, i) => {
                      const x = (i / (timelineChartData.length - 1)) * 100;
                      // Mapeador de y de 0% a 15% para a altura de 100
                      const y = Math.max(5, 95 - (d.defectRate / 15) * 90);
                      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
                    }).join(' ')}
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="2.5"
                    className="drop-shadow-[0_2px_4px_rgba(244,63,94,0.4)]"
                  />
                </svg>
              </div>

              {timelineChartData.map((pt, index) => {
                const pctHeight = Math.min(100, (pt.defectRate / 15) * 100);
                return (
                  <div key={index} className="flex-1 flex flex-col items-center z-20 group relative">
                    <div className="absolute bottom-full mb-2 bg-slate-950 text-slate-100 text-[10px] py-1 px-1.5 rounded border border-slate-800 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl">
                      <span className="font-semibold block">{pt.product}</span>
                      Refugo: {pt.defectRate.toFixed(1)}% ({pt.failedCount} peças)
                    </div>
                    {/* O Ponto */}
                    <div 
                      style={{ bottom: `calc(${pctHeight}% * 0.7 + 28px)` }}
                      className={`absolute w-3.5 h-3.5 rounded-full border-2 bg-slate-900 border-rose-500 scale-100 group-hover:scale-125 transition-transform shadow`}
                    />
                    
                    {/* Rótulo da Data */}
                    <span className="text-[10px] font-mono text-slate-400 mt-2 truncate w-full text-center">
                      {pt.date}
                    </span>
                    {/* Rótulo do Lote */}
                    <span className="text-[9px] font-mono text-slate-500 truncate w-full text-center">
                      {pt.batch}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* Grid Inferior: Fatores Críticos e Status de Checklist */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Bloco 1: Falhas Críticas Mais Recorrentes */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2 mb-4">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Top Defeitos Diagnosticados
            </h3>
            {topDefects.length === 0 ? (
              <div className="py-8 text-center text-slate-500 text-xs font-mono uppercase">
                Aceno Limpo: Sem defeitos recorrentes registrados!
              </div>
            ) : (
              <div className="space-y-3">
                {topDefects.map((defect, i) => (
                  <div key={defect.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-md bg-slate-800 text-[10px] text-slate-400 flex items-center justify-center font-mono font-bold">
                        #{i + 1}
                      </span>
                      <span className="text-xs text-slate-300 font-medium">{defect.name}</span>
                    </div>
                    <span className="text-xs font-semibold text-amber-500 bg-amber-500/10 border border-amber-500/15 py-0.5 px-2 rounded-full font-mono">
                      {defect.count} ocorrências
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bloco 2: Distribuição dos Testes do CheckList */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:col-span-2 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2 mb-4">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Taxa de Sucesso dos Itens de Conformidade
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Acompanhamento detalhado do nível de aceitabilidade por diretrizes de inspeção.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {['Vistoria Visual', 'Precisão Dimensional', 'Teste Funcional', 'Integridade Embalagem'].map((item) => {
                let success = 0;
                let total = 0;
                
                filteredInspections.forEach((insp) => {
                  total++;
                  if (item === 'Vistoria Visual' && insp.checklist.visual_ok) success++;
                  if (item === 'Precisão Dimensional' && insp.checklist.dimension_ok) success++;
                  if (item === 'Teste Funcional' && insp.checklist.functional_ok) success++;
                  if (item === 'Integridade Embalagem' && insp.checklist.packaging_ok) success++;
                });

                const pct = total > 0 ? (success / total) * 100 : 0;
                const isFailRatioHigh = pct < 90;

                return (
                  <div key={item} className="p-4 bg-slate-800/40 rounded-xl border border-slate-800/80 flex flex-col justify-between">
                    <div className="flex justify-between items-start text-xs">
                      <span className="text-slate-300 font-medium">{item}</span>
                      <span className={`font-mono font-bold px-1.5 py-0.5 rounded text-[10px] ${
                        isFailRatioHigh ? 'bg-amber-950/40 text-amber-500' : 'bg-emerald-950/40 text-emerald-400'
                      }`}>
                        {pct.toFixed(0)}% OK
                      </span>
                    </div>
                    {/* Barra de progresso */}
                    <div className="w-full h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
                      <div 
                        style={{ width: `${pct}%` }} 
                        className={`h-full rounded-full ${
                          isFailRatioHigh ? 'bg-gradient-to-r from-amber-500 to-amber-400' : 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
