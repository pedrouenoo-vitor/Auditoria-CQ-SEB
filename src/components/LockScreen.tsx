/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Lock, ShieldAlert, ShieldCheck, KeyRound, Delete, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LockScreenProps {
  onUnlock: () => void;
}

export default function LockScreen({ onUnlock }: LockScreenProps) {
  const [passcode, setPasscode] = useState<string>('');
  const [currentPassword, setCurrentPassword] = useState<string>('1234');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorStatus, setErrorStatus] = useState<boolean>(false);
  const [successStatus, setSuccessStatus] = useState<boolean>(false);

  useEffect(() => {
    // Carega a senha atual do LocalStorage se existir, senão define '1234'
    const stored = localStorage.getItem('qc_passcode');
    if (stored) {
      setCurrentPassword(stored);
    } else {
      localStorage.setItem('qc_passcode', '1234');
    }
  }, []);

  const handleKeyPress = (num: string) => {
    if (passcode.length < 6 && !successStatus) {
      setErrorStatus(false);
      setPasscode(prev => prev + num);
    }
  };

  const handleDelete = () => {
    if (passcode.length > 0 && !successStatus) {
      setErrorStatus(false);
      setPasscode(prev => prev.slice(0, -1));
    }
  };

  const handleClear = () => {
    if (!successStatus) {
      setPasscode('');
      setErrorStatus(false);
    }
  };

  const handleSubmit = (overrideCode?: string) => {
    const codeToVerify = overrideCode !== undefined ? overrideCode : passcode;
    if (codeToVerify === currentPassword) {
      setSuccessStatus(true);
      setErrorStatus(false);
      // Timeout sutil para dar feedback visual antes de entrar
      setTimeout(() => {
        onUnlock();
      }, 750);
    } else {
      setErrorStatus(true);
      setPasscode('');
      // Tremer e resetar feedback de erro após 1s
      setTimeout(() => {
        setErrorStatus(false);
      }, 1000);
    }
  };

  // Verifica o código se ele atingir o tamanho correto
  useEffect(() => {
    if (passcode.length === currentPassword.length) {
      handleSubmit(passcode);
    }
  }, [passcode, currentPassword]);

  // Teclado físico do computador
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (successStatus) return;
      if (/^[0-9]$/.test(e.key)) {
        handleKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        handleDelete();
      } else if (e.key === 'Escape' || e.key === 'c' || e.key === 'C') {
        handleClear();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [passcode, successStatus]);

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden select-none">
      {/* Decorações do Fundo */}
      <div className="absolute top-0 -left-4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 -right-4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
      
      {/* Linhas de malha industrial de fundo */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-30" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-slate-800/80 backdrop-blur-md rounded-2xl border border-slate-700 p-8 shadow-2xl flex flex-col items-center relative z-10"
      >
        {/* Indicador de Status do Cadeado */}
        <div className="mb-6 relative">
          <AnimatePresence mode="wait">
            {successStatus ? (
              <motion.div
                key="unlocked"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
                className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center text-emerald-500"
              >
                <ShieldCheck className="w-10 h-10" />
              </motion.div>
            ) : errorStatus ? (
              <motion.div
                key="error"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: [1, 1.2, 1], rotate: [0, -10, 10, -10, 10, 0] }}
                exit={{ scale: 0.5, opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="w-20 h-20 rounded-full bg-rose-500/20 border-2 border-rose-500 flex items-center justify-center text-rose-500"
              >
                <ShieldAlert className="w-10 h-10" />
              </motion.div>
            ) : (
              <motion.div
                key="locked"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
                className="w-20 h-20 rounded-full bg-slate-700/50 border-2 border-slate-600 flex items-center justify-center text-cyan-400"
              >
                <Lock className="w-8 h-8 animate-pulse" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Título */}
        <h1 className="text-xl font-bold font-sans text-slate-100 uppercase tracking-wider text-center">
          Controle de Qualidade
        </h1>
        <p className="text-xs text-slate-400 text-center mt-1 uppercase tracking-widest font-mono">
          Terminal de Inspeções & KPIs
        </p>

        {/* Visor de caracteres */}
        <div className="w-full mt-6 bg-slate-950/70 py-4 px-6 rounded-xl border border-slate-700/50 flex flex-col items-center justify-center relative overflow-hidden">
          <div className="text-xs font-mono text-slate-500 mb-2 uppercase tracking-widest">
            {errorStatus ? 'Senha Incorreta' : successStatus ? 'Acesso Concedido' : 'Insira o Código de Acesso'}
          </div>

          <div className="flex items-center gap-3 h-8">
            {Array.from({ length: currentPassword.length }).map((_, idx) => {
              const hasChar = passcode.length > idx;
              return (
                <div 
                  key={idx} 
                  className={`w-4 h-4 rounded-full border transition-all duration-200 ${
                    errorStatus 
                      ? 'bg-rose-500 border-rose-500 scale-90' 
                      : successStatus 
                      ? 'bg-emerald-500 border-emerald-500 scale-110' 
                      : hasChar 
                      ? 'bg-cyan-400 border-cyan-400 scale-105' 
                      : 'border-slate-600 bg-transparent'
                  }`}
                >
                  {showPassword && hasChar && (
                    <span className="absolute transform -translate-x-1/2 -translate-y-1/2 text-slate-900 text-xs font-bold font-mono">
                      {passcode[idx]}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Botão de Ver/Ocultar Senha */}
          <button
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
            title={showPassword ? "Ocultar Código" : "Exibir Código"}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        {/* Teclado de números */}
        <div className="grid grid-cols-3 gap-3 w-full mt-6">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
            <button
              key={num}
              onClick={() => handleKeyPress(num)}
              disabled={successStatus}
              className="py-3.5 bg-slate-700/40 hover:bg-slate-700/70 active:bg-slate-600 text-slate-100 font-semibold font-mono text-xl rounded-xl border border-slate-600/30 transition-all cursor-pointer shadow-sm hover:border-slate-500/50 flex justify-center items-center"
            >
              {num}
            </button>
          ))}
          <button
            onClick={handleClear}
            disabled={successStatus}
            className="py-3.5 bg-slate-800/40 hover:bg-rose-950/20 text-rose-400 active:bg-rose-950/40 font-medium font-sans text-xs rounded-xl border border-slate-700/50 transition-all cursor-pointer flex justify-center items-center"
          >
            Limpar
          </button>
          <button
            onClick={() => handleKeyPress('0')}
            disabled={successStatus}
            className="py-3.5 bg-slate-700/40 hover:bg-slate-700/70 active:bg-slate-600 text-slate-100 font-semibold font-mono text-xl rounded-xl border border-slate-600/30 transition-all cursor-pointer shadow-sm flex justify-center items-center"
          >
            0
          </button>
          <button
            onClick={handleDelete}
            disabled={successStatus}
            className="py-3.5 bg-slate-800/40 hover:bg-slate-700/70 active:bg-slate-600 text-slate-300 rounded-xl border border-slate-700/50 transition-all cursor-pointer flex justify-center items-center"
          >
            <Delete className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        {/* Dica para acesso imediato */}
        <div className="mt-8 flex items-center gap-2 bg-cyan-950/30 border border-cyan-950/40 px-4 py-2.5 rounded-lg text-xs text-cyan-400/90 font-sans leading-relaxed text-center">
          <KeyRound className="w-4 h-4 text-cyan-400 flex-shrink-0" />
          <span>
            Padrão de Fábrica: <strong className="font-mono text-cyan-400 font-bold bg-cyan-950/50 px-1.5 py-0.5 rounded ml-1">1234</strong>
          </span>
        </div>
      </motion.div>
    </div>
  );
}
