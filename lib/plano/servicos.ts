/**
 * Configuração dos serviços escalonados.
 *
 * Nomenclatura do mapa: CV10500GO0001 → CV | 1 | 0500 | GO | 0001
 *   sub-regional | turno | frequência | serviço | número do mapa
 *
 * Modelo de execução: o serviço roda num CICLO de N "posições" (slots).
 * Cada dia operado executa o slot seguinte do ciclo, em TODAS as subs ao mesmo tempo.
 * Cada equipe de cada sub transforma o slot em um número de mapa:  numero = passo × slot + offset.
 */

export type SubCodigo = "CV" | "JT" | "MG" | "ST";

export interface EquipeConfig {
  id: string;
  rotulo: string;
  turno: 1 | 2 | 3;
  /** numeroMapa = passo * slot + offset */
  passo: number;
  offset: number;
  /** Equipe que só roda em parte do ciclo (ex.: mapas extras nos slots 1–10). Ausente = ciclo inteiro. */
  slots?: { de: number; ate: number };
}

export interface SubConfig {
  codigo: SubCodigo;
  nome: string;
  equipes: EquipeConfig[];
}

export interface ServicoConfig {
  codigo: string;
  nome: string;
  /** Nome curto para títulos e menus (ex.: "Cata-bagulho"). */
  apelido: string;
  frequencia: string;
  frequenciaDescricao: string;
  /** Quantidade de posições do ciclo (dias operados para passar por todos os mapas). */
  ciclo: number;
  subs: SubConfig[];
  /** Regra do cronograma que estava rodando antes do sistema (para dar continuidade). */
  legado: {
    descricao: string;
    ancora: string; // data em que o slot `slotAncora` foi executado
    slotAncora: number;
    diasSemana: number[]; // 0=dom … 6=sáb
    /** Dias que a planilha antiga pulou além dos feriados oficiais (pontos facultativos). */
    diasExtrasSemOperacao: string[];
  };
}

export const SUBS: Record<SubCodigo, string> = {
  CV: "Casa Verde / Cachoeirinha",
  JT: "Jaçanã / Tremembé",
  MG: "Vila Maria / Vila Guilherme",
  ST: "Santana / Tucuruvi",
};

const DUAS_EQUIPES: EquipeConfig[] = [
  { id: "T1", rotulo: "1º turno", turno: 1, passo: 2, offset: -1 }, // ímpares
  { id: "T2", rotulo: "2º turno", turno: 2, passo: 2, offset: 0 }, // pares
];

export const GO: ServicoConfig = {
  codigo: "GO",
  nome: "Coleta de grandes objetos (Cata-bagulho)",
  apelido: "Cata-bagulho",
  frequencia: "0500",
  frequenciaDescricao: "Quinzenal",
  ciclo: 12,
  subs: [
    { codigo: "CV", nome: SUBS.CV, equipes: DUAS_EQUIPES },
    { codigo: "JT", nome: SUBS.JT, equipes: DUAS_EQUIPES },
    { codigo: "MG", nome: SUBS.MG, equipes: DUAS_EQUIPES },
    {
      codigo: "ST",
      nome: SUBS.ST,
      equipes: [
        { id: "T1A", rotulo: "1º turno · equipe A", turno: 1, passo: 2, offset: -1 },
        { id: "T1B", rotulo: "1º turno · equipe B", turno: 1, passo: 2, offset: 0 },
        { id: "T2", rotulo: "2º turno", turno: 2, passo: 1, offset: 0 },
      ],
    },
  ],
  legado: {
    descricao: "Planilha GO.xlsx — segunda a sábado desde 01/09/2025",
    ancora: "2025-09-01",
    slotAncora: 1,
    diasSemana: [1, 2, 3, 4, 5, 6],
    diasExtrasSemOperacao: ["2026-12-31"],
  },
};

/** Duas equipes no mesmo turno: mapa ímpar (A) e mapa par (B). */
function equipesAB(turno: 1 | 2 | 3): EquipeConfig[] {
  return [
    { id: `T${turno}A`, rotulo: `${turno}º turno · equipe A`, turno, passo: 2, offset: -1 },
    { id: `T${turno}B`, rotulo: `${turno}º turno · equipe B`, turno, passo: 2, offset: 0 },
  ];
}

/** Equipe extra com os mapas 0151–0160, que roda junto com as posições 1–10 do ciclo. */
function equipeExtra(turno: 1 | 2 | 3): EquipeConfig {
  return { id: `T${turno}X`, rotulo: `${turno}º turno · mapas 151–160`, turno, passo: 1, offset: 150, slots: { de: 1, ate: 10 } };
}

/**
 * MT — Mutirão. Planilha MT.xlsx: 150 mapas de 1º turno por sub (2 por dia, ciclo de 75 dias úteis),
 * seg–sex desde 01/09/2025. MG (2º turno) e ST (3º turno) têm mais 10 mapas (0151–0160).
 */
export const MT: ServicoConfig = {
  codigo: "MT",
  nome: "Mutirão de limpeza",
  apelido: "Mutirão",
  frequencia: "0700",
  frequenciaDescricao: "A cada 75 dias úteis",
  ciclo: 75,
  subs: [
    { codigo: "CV", nome: SUBS.CV, equipes: equipesAB(1) },
    { codigo: "JT", nome: SUBS.JT, equipes: equipesAB(1) },
    { codigo: "MG", nome: SUBS.MG, equipes: [...equipesAB(1), equipeExtra(2)] },
    { codigo: "ST", nome: SUBS.ST, equipes: [...equipesAB(1), equipeExtra(3)] },
  ],
  legado: {
    descricao: "Planilha MT.xlsx — segunda a sexta desde 01/09/2025",
    ancora: "2025-09-01",
    slotAncora: 1,
    diasSemana: [1, 2, 3, 4, 5],
    diasExtrasSemOperacao: [],
  },
};

/**
 * BL — Limpeza de bueiros. Planilha BL.xlsx: 150 mapas por sub (1º turno ímpares, 2º turno pares,
 * ciclo de 75 dias úteis), seg–sex desde 01/09/2025. MG tem mais 10 mapas de 3º turno (0151–0160).
 */
export const BL: ServicoConfig = {
  codigo: "BL",
  nome: "Limpeza de bueiros",
  apelido: "Limpeza de bueiros",
  frequencia: "0700",
  frequenciaDescricao: "A cada 75 dias úteis",
  ciclo: 75,
  subs: [
    { codigo: "CV", nome: SUBS.CV, equipes: DUAS_EQUIPES },
    { codigo: "JT", nome: SUBS.JT, equipes: DUAS_EQUIPES },
    { codigo: "MG", nome: SUBS.MG, equipes: [...DUAS_EQUIPES, equipeExtra(3)] },
    { codigo: "ST", nome: SUBS.ST, equipes: DUAS_EQUIPES },
  ],
  legado: {
    descricao: "Planilha BL.xlsx — segunda a sexta desde 01/09/2025",
    ancora: "2025-09-01",
    slotAncora: 1,
    diasSemana: [1, 2, 3, 4, 5],
    diasExtrasSemOperacao: [],
  },
};

export const SERVICOS: Record<string, ServicoConfig> = { GO, MT, BL };

/** A equipe roda neste slot? */
export function equipeAtiva(eq: EquipeConfig, slot: number): boolean {
  return !eq.slots || (slot >= eq.slots.de && slot <= eq.slots.ate);
}

/** Código do mapa de uma equipe num slot (null se a equipe não roda nesse slot). */
export function codigoDaEquipe(servico: ServicoConfig, sub: string, eq: EquipeConfig, slot: number): string | null {
  return equipeAtiva(eq, slot) ? codigoMapa(sub, eq.turno, servico.frequencia, servico.codigo, numeroMapa(eq, slot)) : null;
}

export function codigoMapa(sub: string, turno: number, frequencia: string, servico: string, numero: number): string {
  return `${sub}${turno}${frequencia}${servico}${String(numero).padStart(4, "0")}`;
}

export function numeroMapa(eq: EquipeConfig, slot: number): number {
  return eq.passo * slot + eq.offset;
}

/** Todos os mapas de uma sub (na ordem do ciclo). */
export function mapasDaSub(servico: ServicoConfig, sub: SubConfig) {
  const out: { codigo: string; slot: number; equipe: EquipeConfig }[] = [];
  for (let slot = 1; slot <= servico.ciclo; slot++) {
    for (const eq of sub.equipes) {
      if (!equipeAtiva(eq, slot)) continue;
      out.push({
        codigo: codigoMapa(sub.codigo, eq.turno, servico.frequencia, servico.codigo, numeroMapa(eq, slot)),
        slot,
        equipe: eq,
      });
    }
  }
  return out;
}

/** Mapas executados por cada equipe de cada sub em um slot. */
export function mapasDoSlot(servico: ServicoConfig, slot: number) {
  return servico.subs.map((sub) => ({
    sub: sub.codigo,
    nome: sub.nome,
    equipes: sub.equipes.filter((eq) => equipeAtiva(eq, slot)).map((eq) => ({
      equipe: eq,
      codigo: codigoMapa(sub.codigo, eq.turno, servico.frequencia, servico.codigo, numeroMapa(eq, slot)),
    })),
  }));
}

/** Descobre o slot de um código de mapa (ex.: ST20500GO0008 → 8). */
export function slotDoMapa(servico: ServicoConfig, codigo: string): number | null {
  const c = codigo.trim().toUpperCase();
  for (const sub of servico.subs) {
    for (const m of mapasDaSub(servico, sub)) if (m.codigo === c) return m.slot;
  }
  return null;
}
