/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Database, 
  CloudLightning, 
  KeyRound, 
  Terminal, 
  CheckCircle, 
  AlertTriangle, 
  Copy, 
  ExternalLink,
  ShieldAlert,
  Info,
  Server
} from 'lucide-react';
import { isSupabaseConfigured, resetDatabaseToMock } from '../supabaseClient';
import { motion } from 'motion/react';

interface DbSettingsProps {
  onRefreshData: () => Promise<void>;
}

export default function DbSettings({ onRefreshData }: DbSettingsProps) {
  const [supabaseActive, setSupabaseActive] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  
  // Controle de Alteração da Senha
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmNewPass, setConfirmNewPass] = useState('');
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');

  useEffect(() => {
    setSupabaseActive(isSupabaseConfigured());
  }, []);

  const handleCopySQL = () => {
    const sql = `
-- CRIE ESTA TABELA NO SUPABASE (EDITOR SQL)
create table inspections (
  id text primary key,
  product_name text not null,
  batch_number text not null,
  category text not null,
  inspector_name text not null,
  quantity_audited integer not null,
  quantity_passed integer not null,
  quantity_failed integer not null,
  checklist jsonb not null,
  defects text[] not null,
  status text not null,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- HABILITE AS REGRAS DE RLS SE NECESSÁRIO
alter table inspections enable row level security;

-- POLÍTICAS SIMPLES DE TESTE (ACESSO COMPLETO)
create policy "Acesso completo de leitura" on inspections for select using (true);
create policy "Acesso completo de inserção" on inspections for insert with check (true);
create policy "Acesso completo de deleção" on inspections for delete using (true);
    `.trim();

    navigator.clipboard.writeText(sql);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2500);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    setPassSuccess('');

    const savedPass = localStorage.getItem('qc_passcode') || '1234';

    if (currentPass !== savedPass) {
      setPassError('A senha atual inserida está incorreta!');
      return;
    }

    if (newPass.length < 4 || newPass.length > 6) {
      setPassError('A nova senha deve possuir de 4 a 6 caracteres numéricos.');
      return;
    }

    if (!/^\d+$/.test(newPass)) {
      setPassError('A senha deve ser composta estritamente por números.');
      return;
    }

    if (newPass !== confirmNewPass) {
      setPassError('As senhas novas não coincidem!');
      return;
    }

    // Salva no LocalStorage
    localStorage.setItem('qc_passcode', newPass);
    setPassSuccess('Código de acesso redefinido com sucesso!');
    setCurrentPass('');
    setNewPass('');
    setConfirmNewPass('');
  };

  const handleResetData = async () => {
    if (confirm("Isso redefinirá todas as listas locais e sincronizará os dados iniciais padrão?")) {
      await resetDatabaseToMock();
      await onRefreshData();
      alert("Banco de dados recarregado com os dados originais do projeto!");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      
      {/* Coluna 1: Diagnóstico e Tutorial */}
      <div className="space-y-6">
        
        {/* Bloco 1: Diagnóstico de Conexão Supabase */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
          <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2 mb-4">
            <Server className="w-4 h-4 text-cyan-400" />
            Vínculo com Banco de Dados Supabase
          </h3>

          <div className="space-y-4">
            {supabaseActive ? (
              <div className="p-4 bg-emerald-950/20 border border-emerald-900/40 text-emerald-400 text-xs rounded-xl flex items-start gap-3">
                <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-semibold">Supabase Sincronizado e Ativo!</strong>
                  <p className="mt-1 leading-relaxed text-slate-300">
                    O aplicativo localizou as variáveis necessárias no arquivo <code className="text-emerald-300 font-mono bg-slate-900 px-1 py-0.5 rounded">.env</code> de ambiente. Os dados inseridos estão sendo persistidos diretamente no seu banco de dados na nuvem em tempo real.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-amber-950/20 border border-amber-900/40 text-amber-400 text-xs rounded-xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-semibold">Modo Sincronização Local Estimada (LocalStorage)</strong>
                  <p className="mt-1 leading-relaxed text-slate-300">
                    Como as chaves do Supabase ainda não foram adicionadas, o aplicativo está rodando em modo sandbox off-line funcional completo. Ele persistirá todas as inspeções no navegador local.
                  </p>
                </div>
              </div>
            )}

            <div className="text-xs text-slate-400 leading-relaxed space-y-2">
              <p>
                Para ativar a conexão Real Supabase, configure as seguintes variáveis no arquivo <code className="text-cyan-400 font-mono">.env</code> local ou nas configurações avançadas de Deploy da Vercel:
              </p>
              <pre className="p-3 bg-slate-950 rounded-lg text-[11px] font-mono select-all text-cyan-400 border border-slate-800">
                VITE_SUPABASE_URL="https://sua-url-supabase.supabase.co"{"\n"}
                VITE_SUPABASE_ANON_KEY="sua-chave-anonima-publica"
              </pre>
            </div>
          </div>
        </div>

        {/* Bloco 2: Alteração de Senha de Operações */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
          <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2 mb-2">
            <KeyRound className="w-4 h-4 text-amber-500" />
            Configuração da Senha do Terminal
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Altere o código numérico necessário para desbloquear os formulários de inspeção e KPI do site.
          </p>

          {passError && (
            <div className="mb-4 bg-rose-950/30 border border-rose-900/50 text-rose-400 text-xs py-2 px-3 rounded-xl flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{passError}</span>
            </div>
          )}

          {passSuccess && (
            <div className="mb-4 bg-emerald-950/30 border border-emerald-900/50 text-emerald-400 text-xs py-2 px-3 rounded-xl flex items-center gap-2">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{passSuccess}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-500 font-semibold uppercase font-mono">Senha Atual</span>
                <input
                  type="password"
                  placeholder="Ex: 1234"
                  maxLength={6}
                  value={currentPass}
                  onChange={(e) => setCurrentPass(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700/80 rounded-lg p-2 text-xs text-slate-200 outline-none focus:border-amber-500 font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-slate-500 font-semibold uppercase font-mono">Nova Senha</span>
                <input
                  type="password"
                  placeholder="De 4 a 6 dígitos"
                  maxLength={6}
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700/80 rounded-lg p-2 text-xs text-slate-200 outline-none focus:border-amber-500 font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-slate-500 font-semibold uppercase font-mono">Confirmar</span>
                <input
                  type="password"
                  placeholder="Repita a senha"
                  maxLength={6}
                  value={confirmNewPass}
                  onChange={(e) => setConfirmNewPass(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700/80 rounded-lg p-2 text-xs text-slate-200 outline-none focus:border-amber-500 font-mono"
                  required
                />
              </div>
            </div>

            <div className="flex gap-2.5 pt-1.5">
              <button
                type="submit"
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 hover:text-slate-100 text-slate-200 font-semibold rounded-lg text-xs transition-colors cursor-pointer text-center"
              >
                Salvar Nova Senha
              </button>
              
              <button
                type="button"
                onClick={handleResetData}
                className="py-2 px-3 text-[10px] uppercase font-bold text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                title="Resetar Banco de Dados Local"
              >
                Resetar Dados
              </button>
            </div>
          </form>
        </div>

      </div>

      {/* Coluna 2: SQL Editor e Migração */}
      <div className="space-y-6">
        
        {/* Bloco 3: Script de Tabela do Supabase (SQL Editor) */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              SQL para Criar Tabela no Supabase
            </h3>
            
            <button
              onClick={handleCopySQL}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-semibold text-slate-300 hover:text-slate-100 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copySuccess ? 'Copiado!' : 'Copiar'}</span>
            </button>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Abra o console do <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="text-emerald-400 font-semibold hover:underline inline-flex items-center gap-0.5">Supabase <ExternalLink className="w-3 h-3" /></a>, acesse o painel <strong>SQL Editor</strong> de seu projeto, cole o código abaixo e clique em <strong>Run</strong>:
          </p>

          <pre className="bg-slate-950 p-4 rounded-xl text-[10.5px] font-mono text-emerald-300 border border-slate-800 max-h-56 overflow-y-auto selection:bg-emerald-950 selection:text-emerald-400 whitespace-pre">
{`-- SQL DE MIGRAÇÃO
create table inspections (
  id text primary key,
  product_name text not null,
  batch_number text not null,
  category text not null,
  inspector_name text not null,
  quantity_audited integer not null,
  quantity_passed integer not null,
  quantity_failed integer not null,
  checklist jsonb not null,
  defects text[] not null,
  status text not null,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- REGRAS DE ACESSO LIVRE (RLS)
alter table inspections enable row level security;
create policy "allow_select" on inspections for select using (true);
create policy "allow_insert" on inspections for insert with check (true);
create policy "allow_delete" on inspections for delete using (true);`}
          </pre>
        </div>

        {/* Instruções de deploy na Vercel */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest mb-3 flex items-center gap-2">
            <CloudLightning className="w-4 h-4 text-cyan-400" />
            Guia de Publicações na Vercel
          </h3>
          <div className="space-y-3.5 text-xs text-slate-400 leading-relaxed">
            <p>
              Qualquer alteração empurrada por você para o seu repositório sincronizado com a <strong className="text-cyan-400 font-semibold">Vercel</strong> iniciará o build automático. O projeto utiliza Vite estruturado de modo SPA livre.
            </p>
            <p>
              Ao configurar o projeto na Vercel, o diretório de saída do build é detectado automaticamente como <code className="text-cyan-400 font-mono">dist</code>. Não há necessidade de configurar um build command personalizado, o padrão <code className="text-slate-300 font-mono">npm run build</code> resolverá tudo instantaneamente.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
}
