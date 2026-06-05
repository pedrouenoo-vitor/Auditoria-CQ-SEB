/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface InspectionChecklist {
  visual_ok: boolean;      // Aparência externa, acabamento, danos físicos
  dimension_ok: boolean;   // Tolerâncias dimensionais, geometrias
  functional_ok: boolean;  // Funcionamento correto, testes elétricos/mecânicos
  packaging_ok: boolean;   // Rotulagem, embalagem e conformidade de lote
  images?: string[];       // Imagens anexadas (Data URLs base64) para compatibilidade JSONb
}

export interface Inspection {
  id: string;
  product_name: string;
  batch_number: string;     // Número do Lote
  category: string;         // Categoria de produto (e.g., Metalúrgico, Plástico, Eletrônico)
  inspector_name: string;   // Nome do Auditor
  quantity_audited: number; // Quantidade inspecionada do lote
  quantity_failed: number;  // Quantidade rejeitada
  quantity_passed: number;  // Quantidade aprovada
  checklist: InspectionChecklist;
  defects: string[];        // Lista de defeitos encontrados (ex: trinca, risco, solda fria)
  status: 'Aprovado' | 'Reprovado' | 'Condicional';
  notes?: string;           // Observações adicionais
  created_at: string;       // Data/Hora da auditoria
  inspection_date?: string; // Data da inspeção informada pelo usuário
  images?: string[];        // Imagens anexadas (Data URLs base64)
}

export interface KPIStats {
  totalInspected: number;
  totalPassed: number;
  totalFailed: number;
  approvalRate: number;
  totalBatches: number;
  conditionalCount: number;
}

export type ProductTemplate = {
  name: string;
  category: string;
  commonDefects: string[];
};

export const PRODUCT_TEMPLATES: ProductTemplate[] = [
  {
    name: "Componente Eletrônico PCI-300",
    category: "Eletrônicos",
    commonDefects: ["Solda Fria", "Curto-Circuito", "Componente Invertido", "Oxidação nos Terminais"]
  },
  {
    name: "Painel de Comando Metálico V2",
    category: "Mecânica/Estrutural",
    commonDefects: ["Risco na Pintura", "Amassado", "Parafuso Espanado", "Furação Fora de Centro"]
  },
  {
    name: "Frasco Plástico PEAD 500ml",
    category: "Injeção Plástica",
    commonDefects: ["Ausência de Material", "Rebaba Excessiva", "Gargalo Deformado", "Furo de Sopro"]
  },
  {
    name: "Cabo de Alimentação Emborrachado",
    category: "Extrusão/Fiação",
    commonDefects: ["Dano na Isolação", "Cobre Exposto", "Conector Frouxo", "Grommet Incompleto"]
  },
  {
    name: "Eixo de Transmissão Aço 1045",
    category: "Torneamento/Usinagem",
    commonDefects: ["Diâmetro Fora de Tolerância", "Rugosidade Excessiva", "Trinca de Estresse", "Rosca Danificada"]
  }
];

export const CATEGORIES = [
  "Eletrônicos",
  "Mecânica/Estrutural",
  "Injeção Plástica",
  "Extrusão/Fiação",
  "Torneamento/Usinagem",
  "Outros"
];
