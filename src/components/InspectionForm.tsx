/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Inspection, 
  InspectionChecklist, 
  PRODUCT_TEMPLATES, 
  CATEGORIES 
} from '../types';
import { 
  Save, 
  Plus, 
  ClipboardCheck, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  FileSpreadsheet,
  RefreshCw,
  Sparkles,
  Info,
  Upload,
  X
} from 'lucide-react';
import { motion } from 'motion/react';

interface InspectionFormProps {
  onSave: (inspection: Inspection) => Promise<void>;
}

export default function InspectionForm({ onSave }: InspectionFormProps) {
  // Estados para formulário
  const [productName, setProductName] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [inspectorName, setInspectorName] = useState('');
  const [quantityAudited, setQuantityAudited] = useState<number>(100);
  const [quantityFailed, setQuantityFailed] = useState<number>(0);
  
  // Custom date and attached images
  const [inspectionDate, setInspectionDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  
  // Checklist
  const [checklist, setChecklist] = useState<InspectionChecklist>({
    visual_ok: true,
    dimension_ok: true,
    functional_ok: true,
    packaging_ok: true
  });

  // Defeitos
  const [allCommonDefects, setAllCommonDefects] = useState<string[]>([]);
  const [selectedDefects, setSelectedDefects] = useState<string[]>([]);
  const [customDefect, setCustomDefect] = useState('');

  // Status e Observação
  const [status, setStatus] = useState<Inspection['status']>('Aprovado');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [validationError, setValidationError] = useState('');

  // Sincroniza a sugestão de defeitos ao selecionar um modelo ou categoria
  useEffect(() => {
    const template = PRODUCT_TEMPLATES.find(t => t.name === productName);
    if (template) {
      setCategory(template.category);
      setAllCommonDefects(template.commonDefects);
    } else {
      // Carrega defeitos genéricos para a categoria atual se não for modelo idêntico
      const categoryTemplates = PRODUCT_TEMPLATES.filter(t => t.category === category);
      const defects = new Set<string>();
      categoryTemplates.forEach(t => t.commonDefects.forEach(d => defects.add(d)));
      setAllCommonDefects(Array.from(defects));
    }
  }, [productName, category]);

  // Cálculo de quantidade de peças aprovadas
  const quantityPassed = Math.max(0, quantityAudited - quantityFailed);

  // IA ou Algoritmo de Sugestão Inteligente de Status de Qualidade
  useEffect(() => {
    // Regras de Qualidade AQL:
    // 1. Se houver falha de checklist crítica (por ex: dimensional ou funcional) OU taxa de defeito > 8% de peças -> Reprovado
    // 2. Se houver falha leve (visual ou embalagem) OU taxa de defeito entre 1% e 8% -> Condicional
    // 3. Se checklist 100% OK e 0 peças ruins -> Aprovado
    
    const defectRatio = quantityAudited > 0 ? (quantityFailed / quantityAudited) * 100 : 0;
    
    const isCriticalFailed = !checklist.dimension_ok || !checklist.functional_ok;
    const isMinorFailed = !checklist.visual_ok || !checklist.packaging_ok;

    if (isCriticalFailed || defectRatio >= 8 || quantityFailed > 15) {
      setStatus('Reprovado');
    } else if (isMinorFailed || (defectRatio > 0 && defectRatio < 8)) {
      setStatus('Condicional');
    } else {
      setStatus('Aprovado');
    }
  }, [checklist, quantityAudited, quantityFailed]);

  // Função para carregar um template rápido
  const handleLoadTemplate = (templateIndex: number) => {
    const template = PRODUCT_TEMPLATES[templateIndex];
    if (template) {
      setProductName(template.name);
      setCategory(template.category);
      setAllCommonDefects(template.commonDefects);
      setSelectedDefects([]); // reseta defeitos anteriores
      
      // Gera lote aleatório compatível
      const randomId = Math.floor(100 + Math.random() * 900);
      setBatchNumber(`LOTE-${new Date().getFullYear()}-T${randomId}`);
    }
  };

  // Toggle do Checklist
  const handleChecklistToggle = (key: keyof InspectionChecklist) => {
    setChecklist(prev => {
      const updated = { ...prev, [key]: !prev[key] };
      // Se desmarcar conformidade e quantidade de com falha for 0, sugere ao menos 1 falha automatica para manter integridade
      if (!updated[key] && quantityFailed === 0) {
        setQuantityFailed(1);
      }
      return updated;
    });
  };

  // Toggle das tags de Defeitos
  const handleDefectToggle = (defectName: string) => {
    if (selectedDefects.includes(defectName)) {
      setSelectedDefects(prev => prev.filter(d => d !== defectName));
    } else {
      setSelectedDefects(prev => [...prev, defectName]);
      // Incrementa defeito se for zero
      if (quantityFailed === 0) {
        setQuantityFailed(1);
      }
    }
  };

  // Adicionar defeito customizado
  const handleAddCustomDefect = () => {
    const clean = customDefect.trim();
    if (clean) {
      if (!allCommonDefects.includes(clean)) {
        setAllCommonDefects(prev => [...prev, clean]);
      }
      if (!selectedDefects.includes(clean)) {
        setSelectedDefects(prev => [...prev, clean]);
      }
      if (quantityFailed === 0) {
        setQuantityFailed(1);
      }
      setCustomDefect('');
    }
  };

  // Processa as imagens anexadas e as converte para Base64 Data URL
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files) as File[];
      filesArray.forEach((file: File) => {
        if (file.size > 5 * 1024 * 1024) {
          alert('Cada imagem deve possuir no máximo 5MB.');
          return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            const resultStr = reader.result;
            setAttachedImages(prev => {
              if (prev.includes(resultStr)) return prev;
              return [...prev, resultStr];
            });
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeImage = (index: number) => {
    setAttachedImages(prev => prev.filter((_, idx) => idx !== index));
  };

  // Enviar Formulário
  const handleSubmitInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');
    setSuccessMsg('');

    // Validações básicas de processo
    if (!productName.trim()) {
      setValidationError('Por favor, informe o nome do produto ou selecione um modelo.');
      return;
    }
    if (!batchNumber.trim()) {
      setValidationError('O número do lote (identificação) é de preenchimento obrigatório.');
      return;
    }
    if (!inspectorName.trim()) {
      setValidationError('Informe o nome do Auditor/Inspetor de Qualidade responsável.');
      return;
    }
    if (quantityAudited <= 0) {
      setValidationError('A quantidade inspecionada deve ser maior que zero.');
      return;
    }
    if (quantityFailed > quantityAudited) {
      setValidationError('A quantidade de peças rejeitadas não pode exceder o volume total inspecionado do lote.');
      return;
    }
    if (quantityFailed > 0 && selectedDefects.length === 0) {
      setValidationError('Você indicou peças reprovadas, selecione ao menos 1 tipo de defeito ou adicione um novo.');
      return;
    }

    setIsSubmitting(true);

    try {
      const newInspection: Inspection = {
        id: `insp-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        product_name: productName,
        batch_number: batchNumber.toUpperCase(),
        category,
        inspector_name: inspectorName,
        quantity_audited: quantityAudited,
        quantity_passed: quantityPassed,
        quantity_failed: quantityFailed,
        checklist,
        defects: quantityFailed > 0 ? selectedDefects : [],
        status,
        notes: notes.trim() || undefined,
        created_at: new Date().toISOString(),
        inspection_date: inspectionDate,
        images: attachedImages
      };

      await onSave(newInspection);
      
      setSuccessMsg('Inspeção registrada e salva com sucesso!');
      
      // Reseta parcialmente o formulário para facilitar proximo registro
      setBatchNumber('');
      setQuantityFailed(0);
      setSelectedDefects([]);
      setNotes('');
      setAttachedImages([]);
      setInspectionDate(new Date().toISOString().split('T')[0]);
      setChecklist({
        visual_ok: true,
        dimension_ok: true,
        functional_ok: true,
        packaging_ok: true
      });

      // Limpa mensagem após alguns segundos
      setTimeout(() => {
        setSuccessMsg('');
      }, 4000);

    } catch (err: any) {
      setValidationError(err.message || 'Houve um problema ao salvar os dados. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Coluna 1 e 2: O Formulário Principal */}
      <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4 mb-6">
          <div className="p-2 bg-cyan-500/10 text-cyan-400 rounded-lg border border-cyan-500/10">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-200">Emitir Relatório de Inspeção</h3>
            <p className="text-xs text-slate-400 mt-0.5">Laudo técnico de conformidade de lote para Auditoria</p>
          </div>
        </div>

        {validationError && (
          <div className="mb-4 bg-rose-950/30 border border-rose-900/50 text-rose-400 text-xs py-3 px-4 rounded-xl flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{validationError}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 bg-emerald-950/30 border border-emerald-900/50 text-emerald-400 text-xs py-3 px-4 rounded-xl flex items-start gap-2.5">
            <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmitInspection} className="space-y-5">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Produto */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Nome do Produto</label>
              <input
                type="text"
                placeholder="Ex: Frasco de Plástico 500ml"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700/80 rounded-lg p-2.5 text-xs text-slate-200 outline-none focus:border-cyan-500 transition-colors"
                required
              />
            </div>

            {/* Número do Lote */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Código / Identificação do Lote</label>
              <input
                type="text"
                placeholder="Ex: LOTE-2026-X1"
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700/80 rounded-lg p-2.5 text-xs text-slate-200 outline-none focus:border-cyan-500 transition-colors font-mono"
                required
              />
            </div>
          </div>

  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-sans">
            {/* Categoria */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide font-sans">Setor ou Categoria de Produto</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700/80 rounded-lg p-2.5 text-xs text-slate-200 outline-none focus:border-cyan-500 transition-colors cursor-pointer"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Auditor */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide font-sans">Auditor / Inspetor Qualificado</label>
              <input
                type="text"
                placeholder="Nome do operador ou engenheiro"
                value={inspectorName}
                onChange={(e) => setInspectorName(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700/80 rounded-lg p-2.5 text-xs text-slate-200 outline-none focus:border-cyan-500 transition-colors"
                required
              />
            </div>

            {/* Data da Inspeção */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide font-sans">Data da Inspeção</label>
              <input
                type="date"
                value={inspectionDate}
                onChange={(e) => setInspectionDate(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700/80 rounded-lg p-2.5 text-xs text-slate-200 outline-none focus:border-cyan-500 cursor-pointer transition-colors"
                required
              />
            </div>
          </div>

          {/* Seção Volumes Quantidades */}
          <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-300">Volume Total do Lote</div>
              <input
                type="number"
                min="1"
                value={quantityAudited}
                onChange={(e) => setQuantityAudited(Math.max(1, parseInt(e.target.value) || 0))}
                className="w-full bg-slate-800 border border-slate-700/80 rounded-lg p-2 text-xs text-slate-200 outline-none focus:border-cyan-500 transition-colors"
                required
              />
              <span className="text-[10px] text-slate-500 block">Peças amostradas</span>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-rose-400">Reprovadas / Com Defeitos</div>
              <input
                type="number"
                min="0"
                value={quantityFailed}
                onChange={(e) => setQuantityFailed(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full bg-slate-800 border border-slate-700/80 rounded-lg p-2 text-xs text-rose-300 outline-none focus:border-rose-500 transition-colors font-bold"
                required
              />
              <span className="text-[10px] text-slate-500 block">Não-conformidades (refugo)</span>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-emerald-400">Total Conformes (Aprovadas)</div>
              <div className="w-full bg-slate-950/80 border border-slate-800 rounded-lg p-2 text-emerald-400 text-xs font-extrabold flex items-center h-8 font-mono">
                {quantityPassed} <span className="text-[10px] text-slate-500 font-sans font-normal ml-1">unidades</span>
              </div>
              <span className="text-[10px] text-emerald-600 block">Aprovadas da amostragem</span>
            </div>

          </div>

          {/* Checklist Conformidade */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide block">Roteiro de Verificação (Checklist)</label>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              
              {/* Item visual */}
              <div 
                onClick={() => handleChecklistToggle('visual_ok')}
                className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                  checklist.visual_ok 
                    ? 'bg-slate-800/10 border-slate-800 hover:bg-slate-800/30' 
                    : 'bg-rose-950/10 border-rose-950 text-rose-400 hover:bg-rose-950/20'
                }`}
              >
                <div className="flex flex-col">
                  <span className="text-xs font-semibold">1. Vistoria Estética e Acabamento</span>
                  <span className="text-[10px] text-slate-500">Superfícies, pintura, ausência de rebarbas</span>
                </div>
                <span className={`text-[10px] font-bold font-mono px-2 py-1 rounded uppercase ${
                  checklist.visual_ok ? 'bg-emerald-950/40 text-emerald-400' : 'bg-rose-900/40 text-rose-400'
                }`}>
                  {checklist.visual_ok ? 'CONFORME' : 'NÃO CONFORME'}
                </span>
              </div>

              {/* Item dimensional */}
              <div 
                onClick={() => handleChecklistToggle('dimension_ok')}
                className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                  checklist.dimension_ok 
                    ? 'bg-slate-800/10 border-slate-800 hover:bg-slate-800/30' 
                    : 'bg-rose-950/10 border-rose-950 text-rose-400 hover:bg-rose-950/20'
                }`}
              >
                <div className="flex flex-col">
                  <span className="text-xs font-semibold">2. Dimensões e Tolerâncias</span>
                  <span className="text-[10px] text-slate-500">Furação, espessuras e encaixes métricos</span>
                </div>
                <span className={`text-[10px] font-bold font-mono px-2 py-1 rounded uppercase ${
                  checklist.dimension_ok ? 'bg-emerald-950/40 text-emerald-400' : 'bg-rose-900/40 text-rose-400'
                }`}>
                  {checklist.dimension_ok ? 'CONFORME' : 'NÃO CONFORME'}
                </span>
              </div>

              {/* Item funcional */}
              <div 
                onClick={() => handleChecklistToggle('functional_ok')}
                className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                  checklist.functional_ok 
                    ? 'bg-slate-800/10 border-slate-800 hover:bg-slate-800/30' 
                    : 'bg-rose-950/10 border-rose-950 text-rose-400 hover:bg-rose-950/20'
                }`}
              >
                <div className="flex flex-col">
                  <span className="text-xs font-semibold">3. Teste Funcional de Operação</span>
                  <span className="text-[10px] text-slate-500">Acoplamento elétrico, torque, condutividade</span>
                </div>
                <span className={`text-[10px] font-bold font-mono px-2 py-1 rounded uppercase ${
                  checklist.functional_ok ? 'bg-emerald-950/40 text-emerald-400' : 'bg-rose-900/40 text-rose-400'
                }`}>
                  {checklist.functional_ok ? 'CONFORME' : 'NÃO CONFORME'}
                </span>
              </div>

              {/* Item embalagem */}
              <div 
                onClick={() => handleChecklistToggle('packaging_ok')}
                className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                  checklist.packaging_ok 
                    ? 'bg-slate-800/10 border-slate-800 hover:bg-slate-800/30' 
                    : 'bg-rose-950/10 border-rose-950 text-rose-400 hover:bg-rose-950/20'
                }`}
              >
                <div className="flex flex-col">
                  <span className="text-xs font-semibold">4. Rotulagem e Embalagem</span>
                  <span className="text-[10px] text-slate-500">Impressão de lote, código de barras, caixas</span>
                </div>
                <span className={`text-[10px] font-bold font-mono px-2 py-1 rounded uppercase ${
                  checklist.packaging_ok ? 'bg-emerald-950/40 text-emerald-400' : 'bg-rose-900/40 text-rose-400'
                }`}>
                  {checklist.packaging_ok ? 'CONFORME' : 'NÃO CONFORME'}
                </span>
              </div>

            </div>
          </div>

          {/* Selecionar os Defeitos encontrados */}
          {quantityFailed > 0 && (
            <div className="space-y-3 bg-slate-950/50 p-4 rounded-xl border border-slate-800">
              <span className="text-xs font-semibold text-rose-300 flex items-center gap-1">
                Indicar Causas da Reprovação / Defeito ({selectedDefects.length} marcados)
              </span>

              {allCommonDefects.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {allCommonDefects.map((def) => {
                    const isSelected = selectedDefects.includes(def);
                    return (
                      <button
                        type="button"
                        key={def}
                        onClick={() => handleDefectToggle(def)}
                        className={`py-1 px-3.5 text-xs font-sans rounded-full border transition-all cursor-pointer ${
                          isSelected 
                            ? 'bg-rose-500/20 text-rose-400 border-rose-500 font-medium' 
                            : 'bg-slate-800 text-slate-400 border-transparent hover:bg-slate-700/60'
                        }`}
                      >
                        {isSelected ? '✓ ' : ''}{def}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Inserir Defeito Personalizado */}
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Selecione acima ou digite outro defeito..."
                  value={customDefect}
                  onChange={(e) => setCustomDefect(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomDefect();
                    }
                  }}
                  className="bg-slate-800 border border-slate-700/80 rounded-lg py-1 px-3 text-xs text-slate-200 outline-none focus:border-rose-500 flex-1"
                />
                <button
                  type="button"
                  onClick={handleAddCustomDefect}
                  className="bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-slate-100 border border-slate-700 px-3.5 rounded-lg text-xs font-medium cursor-pointer"
                >
                  Adicionar
                </button>
              </div>
            </div>
          )}

          {/* Recomendação de Status de Lote */}
          <div className="bg-slate-950/30 p-4 border border-slate-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Decisão da Inspeção (Automática por AQL)
              </span>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                <Info className="w-3.5 h-3.5" />
                <span>O status muda conforme os testes e quantidade falha descritos</span>
              </div>
            </div>

            <div className="flex gap-3 justify-center">
              {[
                { label: 'Aprovado', icon: CheckCircle, style: 'peer-checked:border-emerald-500 peer-checked:bg-emerald-500/10 text-emerald-400 border-slate-700 hover:border-slate-600' },
                { label: 'Condicional', icon: AlertCircle, style: 'peer-checked:border-amber-500 peer-checked:bg-amber-500/10 text-amber-400 border-slate-700 hover:border-slate-600' },
                { label: 'Reprovado', icon: XCircle, style: 'peer-checked:border-rose-500 peer-checked:bg-rose-500/10 text-rose-400 border-slate-700 hover:border-slate-600' }
              ].map(item => {
                const isSelected = status === item.label;
                const Icon = item.icon;
                return (
                  <button
                    type="button"
                    key={item.label}
                    onClick={() => setStatus(item.label as Inspection['status'])}
                    className={`flex-1 flex flex-col items-center gap-1.5 py-4 rounded-xl border transition-all text-xs font-bold cursor-pointer ${
                      isSelected 
                        ? item.style.substring(item.style.indexOf('text-')) // Pega as classes de ativação
                        : 'border-slate-800 text-slate-500 bg-transparent'
                    }`}
                    style={{
                      borderColor: isSelected 
                        ? (status === 'Aprovado' ? '#10b981' : status === 'Condicional' ? '#f59e0b' : '#ef4444')
                        : '',
                      backgroundColor: isSelected 
                        ? (status === 'Aprovado' ? 'rgba(16,185,129,0.06)' : status === 'Condicional' ? 'rgba(245,158,11,0.06)' : 'rgba(239,68,68,0.06)')
                        : ''
                    }}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Anexar Imagens */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide block">Anexar Imagens de Evidência</label>
            <div className="border-2 border-dashed border-slate-800 rounded-xl p-4 bg-slate-950/20 text-center hover:border-cyan-500/50 transition-all relative">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                id="image-upload"
              />
              <div className="flex flex-col items-center justify-center space-y-1">
                <Upload className="w-5 h-5 text-slate-400" />
                <span className="text-xs text-slate-300 font-medium select-none">Arraste fotos ou clique para anexar</span>
                <span className="text-[10px] text-slate-500 select-none">Imagens de evidência física (limite de 5MB por arquivo)</span>
              </div>
            </div>

            {/* Lista de Imagens Anexadas */}
            {attachedImages.length > 0 && (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 mt-2 pt-1">
                {attachedImages.map((img, idx) => (
                  <div key={img + idx} className="relative group aspect-square rounded-lg overflow-hidden border border-slate-800 bg-slate-950">
                    <img src={img} alt={`Evidência ${idx}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute top-1 right-1 bg-slate-950/80 text-rose-400 p-1 rounded-full hover:bg-slate-950 transition-colors cursor-pointer z-10"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Observações do Inspetor</label>
            <textarea
              rows={3}
              placeholder="Descreva detalhes específicos da amostragem, reincidências de fornecedor ou detalhes das peças reprovadas..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700/80 rounded-lg p-2.5 text-xs text-slate-200 outline-none focus:border-cyan-500 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 active:scale-[0.99] text-slate-900 font-bold font-sans rounded-xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-cyan-500/10"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-slate-900" />
                <span>Registrando...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4 text-slate-900" />
                <span>Salvar Inspeção Técnica</span>
              </>
            )}
          </button>

        </form>
      </div>

      {/* Coluna 3: Atalhos & Modelos */}
      <div className="space-y-6">
        
        {/* Modelos de Amostra para preenchimento rápido */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Modelos de Produto Homologados
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Utilize predefinições para carregar setores, componentes, tolerâncias e defeitos comuns de fábrica.
          </p>

          <div className="space-y-2.5">
            {PRODUCT_TEMPLATES.map((item, idx) => (
              <div
                key={item.name}
                onClick={() => handleLoadTemplate(idx)}
                className="p-3 bg-slate-800/40 hover:bg-slate-800 border border-slate-800 hover:border-slate-700/80 rounded-xl cursor-pointer transition-all flex flex-col justify-between"
              >
                <div className="flex justify-between items-start">
                  <span className="text-xs font-semibold text-slate-200 line-clamp-1">{item.name}</span>
                  <span className="text-[9px] font-bold font-mono tracking-wider px-1.5 py-0.5 rounded bg-slate-950 text-cyan-400">
                    {item.category}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 mt-1 line-clamp-1 italic">
                  Defeitos: {item.commonDefects.join(', ')}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Informações Auxiliares do Setor de SQC (Conceitos) */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest mb-3">Diretrizes do Regulamento de Qualidade</h3>
          <div className="space-y-3.5 text-xs text-slate-400 leading-relaxed">
            <p>
              Qualquer lote que apresentar refugo de peças por defeitos de <strong className="text-rose-400">Precisão Dimensional</strong> ou <strong className="text-rose-400">Funcionalidade</strong> deve ser sumariamente categorizado para isolamento físico para descarte ou retífica.
            </p>
            <p>
              As liberações em <strong className="text-amber-400">Condicional</strong> são prerrogativas do gestor da expedição, válidas apenas para não-conformidades de aspecto estético sutil (AQL do plano de inspeção nível II).
            </p>
          </div>
        </div>

      </div>

    </div>
  );
}
