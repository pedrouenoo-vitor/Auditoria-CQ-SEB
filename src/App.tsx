/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  ClipboardCheck, 
  FileSpreadsheet, 
  Database, 
  Lock, 
  Activity, 
  LogOut,
  RefreshCw,
  Cpu,
  Wifi,
  WifiOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { Inspection } from './types';
import { getInspections, createInspection, deleteInspection, isSupabaseConfigured } from './supabaseClient';
import LockScreen from './components/LockScreen';
import Dashboard from './components/Dashboard';
import InspectionForm from './components/InspectionForm';
import InspectionList from './components/InspectionList';
import DbSettings from './components/DbSettings';

export default function App() {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(false);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'form' | 'history' | 'database'>('dashboard');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSupabaseConnected, setIsSupabaseConnected] = useState<boolean>(false);

  // Carrega as inspeções do provedor de dados
  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await getInspections();
      setInspections(data);
    } catch (e) {
      console.error('Falha de carregamento das inspeções:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Verifica conexão
    setIsSupabaseConnected(isSupabaseConfigured());
    
    // Verifica se já estava desbloqueado nessa sessão
    const sessionAuth = sessionStorage.getItem('qc_session_unlocked');
    if (sessionAuth === 'true') {
      setIsUnlocked(true);
    }

    loadData();
  }, []);

  const handleUnlock = () => {
    setIsUnlocked(true);
    sessionStorage.setItem('qc_session_unlocked', 'true');
  };

  const handleLock = () => {
    setIsUnlocked(false);
    sessionStorage.removeItem('qc_session_unlocked');
  };

  // Salvar uma inspeção emitida
  const handleSaveInspection = async (newInspection: Inspection) => {
    const saved = await createInspection(newInspection);
    // Atualiza estado local mantendo as regras de ordenação
    setInspections(prev => [saved, ...prev.filter(item => item.id !== saved.id)]);
  };

  // Deletar uma inspeção
  const handleDeleteInspection = async (id: string) => {
    const success = await deleteInspection(id);
    if (success) {
      setInspections(prev => prev.filter(item => item.id !== id));
    }
  };

  // Renderizador condicional das abas
  const renderTabContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
          <span className="text-xs uppercase tracking-widest text-slate-500 font-mono">Processando Lotes de Produção...</span>
        </div>
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return <Dashboard inspections={inspections} />;
      case 'form':
        return <InspectionForm onSave={handleSaveInspection} />;
      case 'history':
        return <InspectionList inspections={inspections} onDelete={handleDeleteInspection} />;
      case 'database':
        return <DbSettings onRefreshData={loadData} />;
      default:
        return <Dashboard inspections={inspections} />;
    }
  };

  // Se o aplicativo estiver travado, força a LockScreen
  if (!isUnlocked) {
    return <LockScreen onUnlock={handleUnlock} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none">
      
      {/* HEADER DA PLATAFORMA */}
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-30 shadow-xl backdrop-blur-md bg-opacity-95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo e Nome */}
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-tr from-cyan-500 to-cyan-600 rounded-xl shadow-lg ring-1 ring-cyan-300/10">
              <Activity className="w-5 h-5 text-slate-950 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-extrabold uppercase tracking-wider text-slate-50 font-sans">
                  Controle de Qualidade
                </h1>
                <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-mono">v1.2.0</span>
              </div>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest font-mono mt-0.5 flex items-center gap-1">
                <span>Auditoria de Lotes</span>
                <span>•</span>
                <span className="text-emerald-400">Terminal Ativo</span>
              </p>
            </div>
          </div>

          {/* Abas e Menus de Navegação */}
          <nav className="flex flex-wrap items-center justify-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {[
              { id: 'dashboard', label: 'Indicadores', icon: LayoutDashboard },
              { id: 'form', label: 'Inspecionar Lote', icon: ClipboardCheck },
              { id: 'history', label: 'Histórico & CSV', icon: FileSpreadsheet },
              { id: 'database', label: 'Base & Senha', icon: Database }
            ].map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer border ${
                    isActive 
                      ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20 shadow-sm shadow-cyan-500/5' 
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border-transparent'
                  }`}
                >
                  <TabIcon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Painel de Status do Servidor e Bloqueio */}
          <div className="flex items-center gap-3">
            {/* Indicador Supabase */}
            <div 
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[10px] font-mono uppercase tracking-wider font-semibold ${
                isSupabaseConnected 
                  ? 'bg-emerald-950/20 text-emerald-400 border-emerald-900/30' 
                  : 'bg-amber-950/20 text-amber-500 border-amber-900/30'
              }`}
              title={isSupabaseConnected ? "Sincronizado na Nuvem Supabase" : "Conectado Apenas Localmente"}
            >
              {isSupabaseConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{isSupabaseConnected ? 'Db Nuvem' : 'Db Local'}</span>
            </div>

            {/* Bloqueio de Terminal */}
            <button
              onClick={handleLock}
              className="p-2 hover:bg-rose-950/30 border border-slate-800 hover:border-rose-900/20 text-slate-400 hover:text-rose-400 rounded-xl cursor-pointer transition-all flex items-center justify-center"
              title="Bloquear Terminal de Acesso"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

        </div>
      </header>

      {/* ÁREA DE CONTEÚDO PRINCIPAL TABS */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Banner de Feedback em Operação */}
        <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-cyan-950/10 border border-cyan-500/10 rounded-2xl gap-3">
          <div className="flex gap-3">
            <span className="px-2 py-1 bg-cyan-500/10 text-cyan-400 rounded-lg flex items-center justify-center font-mono text-xs font-bold border border-cyan-500/20">
              SYS
            </span>
            <div className="text-xs">
              <span className="font-semibold text-cyan-400">Auditoria Industrial Conforme ISO 9001</span>
              <p className="text-slate-400 mt-0.5">Siga os limites estatísticos e procedimentos padrão e registre todas as especificidades do lote amostrado.</p>
            </div>
          </div>
          <button 
            onClick={loadData}
            className="text-[10px] uppercase font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 px-3 py-1.5 border border-cyan-500/15 rounded-lg hover:bg-cyan-500/10 cursor-pointer transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sincronizar</span>
          </button>
        </div>

        {/* Transição Suave e Exibição de Abas */}
        <div className="relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {renderTabContent()}
            </motion.div>
          </AnimatePresence>
        </div>

      </main>

      {/* RODAPÉ DO TERMINAL */}
      <footer className="border-t border-slate-800/50 bg-slate-900/30 py-6 text-center text-[11px] text-slate-500 font-mono">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <span>QUALICHECK CONTROLE DE QUALIDADE</span>
            <span className="mx-2">•</span>
            <span>LICENÇA DE OPERACAO INDUSTRIAL ATIVA</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-slate-600" />
            <span>TERMINAL ID: <strong className="text-slate-400">QC-PRD-01</strong></span>
          </div>
        </div>
      </footer>

    </div>
  );
}
