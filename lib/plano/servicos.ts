/**
 * Configuração dos serviços escalonados.
 *
 * Nomenclatura do mapa: CV10500GO0001 → CV | 1 | 0500 | GO | 0001
 *   sub-regional | turno | frequência | serviço | número do mapa
 *
 * Modelo de execução: o serviço roda num CICLO de N "posições" (slots).
 * Cada dia operado executa o slot seguinte do ciclo, em TODAS as subs ao mesmo tempo.
 * Cada equipe de cada sub transforma o slot em um número de mapa:  numero = passo × slot + offset.
 *
 * Trilha extra (opcional): algumas equipes têm um ciclo próprio (`cicloExtra`), que também avança
 * um passo por dia operado, mas independente do ciclo principal. Ex.: BL, 3º turno do MG — 10 dias
 * com mapas (0151–0160) e 75 dias parado = ciclo de 85.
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
  /** "extra" = segue o ciclo próprio do serviço (`cicloExtra`) em vez do ciclo principal. */
  trilha?: "principal" | "extra";
}

/** Posição de um dia: slot do ciclo principal e, se o serviço tiver, da trilha extra. */
export interface Posicao {
  slot: number;
  slotExtra?: number;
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
  /** Tamanho do ciclo da trilha extra (equipes com `trilha: "extra"`). */
  cicloExtra?: number;
  subs: SubConfig[];
  /** Regra do cronograma que estava rodando antes do sistema (para dar continuidade). */
  legado: {
    descricao: string;
    ancora: string; // data em que o slot `slotAncora` foi executado
    slotAncora: number;
    diasSemana: number[]; // 0=dom … 6=sáb
    /** Dias que a planilha antiga pulou além dos feriados oficiais (pontos facultativos). */
    diasExtrasSemOperacao: string[];
    /** Data em que a trilha extra executou a posição `slot` (as outras datas saem contando dias operados). */
    ancoraExtra?: { data: string; slot: number };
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

/**
 * Equipe extra com os mapas 0151–0160, nas posições 1–10 de um ciclo.
 * trilha "principal": junto com o ciclo principal (MT). "extra": ciclo próprio (BL).
 */
function equipeExtra(turno: 1 | 2 | 3, trilha: "principal" | "extra" = "principal"): EquipeConfig {
  return { id: `T${turno}X`, rotulo: `${turno}º turno · mapas 151–160`, turno, passo: 1, offset: 150, slots: { de: 1, ate: 10 }, trilha };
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
 * ciclo de 75 dias úteis), seg–sex desde 01/09/2025. MG tem mais 10 mapas de 3º turno (0151–0160)
 * em ciclo próprio (CRONOGRAMA2): 10 dias com mapas + 75 dias parado = 85 dias operados
 * (01/06/2026 → 01/10/2026 = 85).
 */
export const BL: ServicoConfig = {
  codigo: "BL",
  nome: "Limpeza de bueiros",
  apelido: "Limpeza de bueiros",
  frequencia: "0700",
  frequenciaDescricao: "A cada 75 dias úteis (3º turno MG: a cada 85)",
  ciclo: 75,
  cicloExtra: 85,
  subs: [
    { codigo: "CV", nome: SUBS.CV, equipes: DUAS_EQUIPES },
    { codigo: "JT", nome: SUBS.JT, equipes: DUAS_EQUIPES },
    { codigo: "MG", nome: SUBS.MG, equipes: [...DUAS_EQUIPES, equipeExtra(3, "extra")] },
    { codigo: "ST", nome: SUBS.ST, equipes: DUAS_EQUIPES },
  ],
  legado: {
    descricao: "Planilha BL.xlsx — segunda a sexta desde 01/09/2025",
    ancora: "2025-09-01",
    slotAncora: 1,
    diasSemana: [1, 2, 3, 4, 5],
    diasExtrasSemOperacao: [],
    ancoraExtra: { data: "2026-06-01", slot: 1 },
  },
};

export const SERVICOS: Record<string, ServicoConfig> = { GO, MT, BL };

export function ehExtra(eq: EquipeConfig): boolean {
  return eq.trilha === "extra";
}

/** Slot que a equipe usa numa posição (o da trilha dela), ou null se a trilha não tem posição. */
export function slotDaEquipe(eq: EquipeConfig, pos: Posicao): number | null {
  return ehExtra(eq) ? (pos.slotExtra ?? null) : pos.slot;
}

/** Tamanho do ciclo da trilha da equipe. */
export function cicloDaEquipe(servico: ServicoConfig, eq: EquipeConfig): number {
  return ehExtra(eq) ? (servico.cicloExtra ?? servico.ciclo) : servico.ciclo;
}

/** A equipe roda neste slot (da trilha dela)? */
export function equipeAtivaNoSlot(eq: EquipeConfig, slot: number): boolean {
  return !eq.slots || (slot >= eq.slots.de && slot <= eq.slots.ate);
}

/** A equipe roda nesta posição? */
export function equipeAtiva(eq: EquipeConfig, pos: Posicao): boolean {
  const s = slotDaEquipe(eq, pos);
  return s !== null && equipeAtivaNoSlot(eq, s);
}

/** Código do mapa de uma equipe numa posição (null se a equipe não roda). */
export function codigoDaEquipe(servico: ServicoConfig, sub: string, eq: EquipeConfig, pos: Posicao): string | null {
  const s = slotDaEquipe(eq, pos);
  if (s === null || !equipeAtivaNoSlot(eq, s)) return null;
  return codigoMapa(sub, eq.turno, servico.frequencia, servico.codigo, numeroMapa(eq, s));
}

export function codigoMapa(sub: string, turno: number, frequencia: string, servico: string, numero: number): string {
  return `${sub}${turno}${frequencia}${servico}${String(numero).padStart(4, "0")}`;
}

export function numeroMapa(eq: EquipeConfig, slot: number): number {
  return eq.passo * slot + eq.offset;
}

/** Todos os mapas de uma sub, com o slot (da trilha da equipe) em que cada um roda. */
export function mapasDaSub(servico: ServicoConfig, sub: SubConfig) {
  const out: { codigo: string; slot: number; equipe: EquipeConfig }[] = [];
  for (const eq of sub.equipes) {
    for (let slot = 1; slot <= cicloDaEquipe(servico, eq); slot++) {
      if (!equipeAtivaNoSlot(eq, slot)) continue;
      out.push({ codigo: codigoMapa(sub.codigo, eq.turno, servico.frequencia, servico.codigo, numeroMapa(eq, slot)), slot, equipe: eq });
    }
  }
  return out;
}

/** Mapas executados por cada equipe de cada sub numa posição. */
export function mapasDoSlot(servico: ServicoConfig, pos: Posicao) {
  return servico.subs.map((sub) => ({
    sub: sub.codigo,
    nome: sub.nome,
    equipes: sub.equipes.flatMap((eq) => {
      const codigo = codigoDaEquipe(servico, sub.codigo, eq, pos);
      return codigo ? [{ equipe: eq, codigo }] : [];
    }),
  }));
}

/** Descobre a trilha e o slot de um código de mapa (ex.: ST20500GO0008 → principal 8). */
export function posicaoDoMapa(servico: ServicoConfig, codigo: string): { trilha: "principal" | "extra"; slot: number } | null {
  const c = codigo.trim().toUpperCase();
  for (const sub of servico.subs) {
    for (const m of mapasDaSub(servico, sub)) if (m.codigo === c) return { trilha: ehExtra(m.equipe) ? "extra" : "principal", slot: m.slot };
  }
  return null;
}

/** Slot do ciclo principal de um código de mapa (null se não existe ou é da trilha extra). */
export function slotDoMapa(servico: ServicoConfig, codigo: string): number | null {
  const p = posicaoDoMapa(servico, codigo);
  return p?.trilha === "principal" ? p.slot : null;
}
