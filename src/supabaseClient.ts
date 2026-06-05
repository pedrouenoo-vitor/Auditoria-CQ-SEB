/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/// <reference types="vite/client" />

import { createClient } from '@supabase/supabase-js';
import { Inspection } from './types';

// O Vite expõe variáveis que se iniciam com VITE_ no lado do cliente.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = (): boolean => {
  return supabaseUrl.trim() !== '' && supabaseAnonKey.trim() !== '';
};

// Inicializa o cliente se os dados estiverem disponíveis
export const supabase = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Nome da tabela no Supabase
const TABLE_NAME = 'inspections';

// Dados mockados iniciais para o primeiro carregamento caso o localStorage esteja vazio
const INITIAL_MOCK_DATA: Inspection[] = [
  {
    id: "insp-001",
    product_name: "Componente Eletrônico PCI-300",
    batch_number: "LOTE-2026-A1",
    category: "Eletrônicos",
    inspector_name: "Mariana Costa",
    quantity_audited: 150,
    quantity_passed: 148,
    quantity_failed: 2,
    checklist: {
      visual_ok: true,
      dimension_ok: true,
      functional_ok: true,
      packaging_ok: true
    },
    defects: ["Risco na Pintura"],
    status: "Aprovado",
    notes: "Lote aprovado dentro dos critérios de aceitação de AQL 1.0 (Classificação Geral Excelente).",
    created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() // 3 dias atrás
  },
  {
    id: "insp-002",
    product_name: "Frasco Plástico PEAD 500ml",
    batch_number: "LOTE-2026-X4",
    category: "Injeção Plástica",
    inspector_name: "Roberto Dias",
    quantity_audited: 500,
    quantity_passed: 460,
    quantity_failed: 40,
    checklist: {
      visual_ok: false,
      dimension_ok: true,
      functional_ok: true,
      packaging_ok: true
    },
    defects: ["Ausência de Material", "Rebaba Excessiva"],
    status: "Reprovado",
    notes: "Taxa de defeitos acima do limite permissível. O lote necessita de retrabalho de rebarbação ou refugo total.",
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() // 2 dias atrás
  },
  {
    id: "insp-003",
    product_name: "Eixo de Transmissão Aço 1045",
    batch_number: "LOTE-2026-M2",
    category: "Torneamento/Usinagem",
    inspector_name: "Carlos Souza",
    quantity_audited: 80,
    quantity_passed: 76,
    quantity_failed: 4,
    checklist: {
      visual_ok: true,
      dimension_ok: false,
      functional_ok: true,
      packaging_ok: true
    },
    defects: ["Diâmetro Fora de Tolerância"],
    status: "Condicional",
    notes: "Houve variação dimensional centesimal sutil na cota de encaixe. Liberado em caráter condicional sob acompanhamento da engenharia de processos.",
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() // ontem
  },
  {
    id: "insp-004",
    product_name: "Componente Eletrônico PCI-300",
    batch_number: "LOTE-2026-A2",
    category: "Eletrônicos",
    inspector_name: "Mariana Costa",
    quantity_audited: 200,
    quantity_passed: 199,
    quantity_failed: 1,
    checklist: {
      visual_ok: true,
      dimension_ok: true,
      functional_ok: true,
      packaging_ok: true
    },
    defects: [],
    status: "Aprovado",
    notes: "Nenhum defeito crítico encontrado. Lote limpo.",
    created_at: new Date().toISOString() // hoje
  }
];

// Carregar inspeções do Supabase ou do LocalStorage
export async function getInspections(): Promise<Inspection[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from(TABLE_NAME)
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Erro ao buscar do Supabase, tentando LocalStorage:', error);
      } else if (data) {
        // Garantindo coerência na tipagem da checklist que vem como JSON ou compatível
        return data.map((item: any) => {
          const parsedChecklist = typeof item.checklist === 'string' 
            ? JSON.parse(item.checklist) 
            : item.checklist;
          return {
            ...item,
            checklist: parsedChecklist,
            images: item.images || parsedChecklist?.images || [],
            inspection_date: item.inspection_date || parsedChecklist?.inspection_date || item.created_at
          };
        }) as Inspection[];
      }
    } catch (e) {
      console.error('Falha na comunicação com Supabase:', e);
    }
  }

  // Fallback LocalStorage
  const localData = localStorage.getItem('qc_inspections');
  if (localData) {
    try {
      const parsed = JSON.parse(localData) as Inspection[];
      return parsed.map((item: any) => {
        const pChecklist = item.checklist || {};
        return {
          ...item,
          images: item.images || pChecklist.images || [],
          inspection_date: item.inspection_date || pChecklist.inspection_date || item.created_at
        };
      });
    } catch {
      return INITIAL_MOCK_DATA;
    }
  }

  // Se não existir nada no LocalStorage, salva os iniciais e retorna
  localStorage.setItem('qc_inspections', JSON.stringify(INITIAL_MOCK_DATA));
  return INITIAL_MOCK_DATA;
}

// Salvar uma inspeção no Supabase ou LocalStorage
export async function createInspection(inspection: Inspection): Promise<Inspection> {
  const enrichedChecklist = {
    ...inspection.checklist,
    images: inspection.images || [],
    inspection_date: inspection.inspection_date || inspection.created_at
  };

  if (supabase) {
    try {
      // Payload completo para tentar salvar no Supabase
      const payload: any = {
        id: inspection.id,
        product_name: inspection.product_name,
        batch_number: inspection.batch_number,
        category: inspection.category,
        inspector_name: inspection.inspector_name,
        quantity_audited: inspection.quantity_audited,
        quantity_passed: inspection.quantity_passed,
        quantity_failed: inspection.quantity_failed,
        checklist: enrichedChecklist, // Contém imagens e data em JSON
        defects: inspection.defects,
        status: inspection.status,
        notes: inspection.notes,
        created_at: inspection.created_at,
        inspection_date: inspection.inspection_date || inspection.created_at,
        images: inspection.images || []
      };

      let response = await supabase.from(TABLE_NAME).insert([payload]).select();

      // Se houver erro de coluna inexistente, retry omitindo as colunas images e inspection_date no nível raiz
      if (response.error && (response.error.code === '42703' || response.error.message?.includes('column'))) {
        console.warn('Erro de coluna inexistente no Supabase, tentando salvar de forma retrocompatível (imagens e data embutidas em checklist)...');
        delete payload.images;
        delete payload.inspection_date;
        response = await supabase.from(TABLE_NAME).insert([payload]).select();
      }

      if (response.error) {
        console.error('Erro ao salvar no Supabase, salvando apenas localmente:', response.error);
      } else if (response.data && response.data[0]) {
        const savedItem = {
          ...inspection,
          checklist: enrichedChecklist
        };
        // Salva simultaneamente no LocalStorage para cópia off-line funcional
        await saveToLocal(savedItem);
        
        const returnedData = response.data[0];
        const parsedChecklist = typeof returnedData.checklist === 'string'
          ? JSON.parse(returnedData.checklist)
          : returnedData.checklist;

        return {
          ...returnedData,
          checklist: parsedChecklist,
          images: returnedData.images || parsedChecklist?.images || [],
          inspection_date: returnedData.inspection_date || parsedChecklist?.inspection_date || returnedData.created_at
        } as Inspection;
      }
    } catch (e) {
      console.error('Falha de inserção no Supabase:', e);
    }
  }

  // Fallback / Salvamento complementar local
  const localItem = {
    ...inspection,
    checklist: enrichedChecklist,
    images: inspection.images || [],
    inspection_date: inspection.inspection_date || inspection.created_at
  };
  await saveToLocal(localItem);
  return localItem;
}

// Função auxiliar para salvar no localStorage
async function saveToLocal(inspection: Inspection) {
  const current = await getInspections();
  // Se já houver com o mesmo ID, substitui, senão adiciona no topo
  const existsIdx = current.findIndex(item => item.id === inspection.id);
  if (existsIdx !== -1) {
    current[existsIdx] = inspection;
  } else {
    current.unshift(inspection);
  }
  localStorage.setItem('qc_inspections', JSON.stringify(current));
}

// Deletar inspeção do Supabase ou LocalStorage
export async function deleteInspection(id: string): Promise<boolean> {
  let isSupabaseDeleted = false;
  if (supabase) {
    try {
      const { error } = await supabase
        .from(TABLE_NAME)
        .delete()
        .eq('id', id);

      if (!error) {
        isSupabaseDeleted = true;
      } else {
        console.error('Erro ao deletar no Supabase:', error);
      }
    } catch (e) {
      console.error('Erro rede ao deletar no Supabase:', e);
    }
  }

  // Sempre deleta no localStorage também
  const current = await getInspections();
  const filtered = current.filter(item => item.id !== id);
  localStorage.setItem('qc_inspections', JSON.stringify(filtered));

  return isSupabaseDeleted || !supabase;
}

// Reiniciar base com dados padrão
export async function resetDatabaseToMock(): Promise<void> {
  localStorage.setItem('qc_inspections', JSON.stringify(INITIAL_MOCK_DATA));

  if (supabase) {
    try {
      // Tenta inserir os dados padrão no Supabase para preencher as demonstrações na nuvem se permitido pelas regras
      for (const item of INITIAL_MOCK_DATA) {
        await supabase.from(TABLE_NAME).upsert({
          id: item.id,
          product_name: item.product_name,
          batch_number: item.batch_number,
          category: item.category,
          inspector_name: item.inspector_name,
          quantity_audited: item.quantity_audited,
          quantity_passed: item.quantity_passed,
          quantity_failed: item.quantity_failed,
          checklist: item.checklist,
          defects: item.defects,
          status: item.status,
          notes: item.notes,
          created_at: item.created_at
        });
      }
    } catch (e) {
      console.error('Não foi possível sincronizar o reset com o Supabase:', e);
    }
  }
}
