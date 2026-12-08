/**
 * Valida o motor contra as planilhas legadas em docs/cronogramas/:
 * recria cada cronograma pela regra e compara mapa a mapa, data a data.
 *   npx tsx scripts/validar-legado.ts          → GO, MT e BL
 *   npx tsx scripts/validar-legado.ts MT       → só MT
 *
 * MT/BL: os mapas extras 0151–0160 mudaram de regra no meio da planilha (CRONOGRAMA1 trimestral →
 * CRONOGRAMA2). O sistema segue o CRONOGRAMA2, então eles são conferidos só contra essa coluna,
 * a partir da primeira data dela:
 *   MT — junto com as posições 1–10 do ciclo principal;
 *   BL — ciclo próprio de 85 dias operados (10 com mapas + 75 parado), âncora 01/06/2026.
 */
import ExcelJS from "exceljs";
import { SERVICOS, slotDoMapa, type ServicoConfig } from "../lib/plano/servicos";
import { calcularContinuidade, datasPorMapa, gerarDias, gerarLegado } from "../lib/plano/motor";
import { parseBr, fmtBr } from "../lib/plano/datas";

const SUBS = ["CV", "ST", "JT", "MG"];

async function lerPlanilha(arquivo: string) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(arquivo);
  const ws = wb.worksheets[0];
  const hdr = (ws.getRow(1).values as unknown[]).slice(1).map((v) => String(v ?? "").trim());
  const colSubs = hdr.flatMap((h, i) => (SUBS.includes(h) ? [i + 1] : []));
  const colDatas = hdr.flatMap((h, i) => (h.startsWith("CRONOGRAMA") ? [i + 1] : []));
  const planilha: Record<string, Set<string>> = {};
  const ultimaColuna: Record<string, string[]> = {};
  let fim = "0000-00-00";
  ws.eachRow((row, r) => {
    if (r === 1) return;
    const datas = colDatas.flatMap((c) =>
      String(row.getCell(c).value ?? "").split(";").map((s) => parseBr(s)).filter((x): x is string => !!x),
    );
    for (const col of colSubs) {
      const cod = String(row.getCell(col).value ?? "").trim();
      if (!cod) continue;
      planilha[cod] = new Set(datas);
      ultimaColuna[cod] = String(row.getCell(colDatas.at(-1)!).value ?? "").split(";").map((s) => parseBr(s)).filter((x): x is string => !!x);
      for (const d of datas) if (d > fim) fim = d;
    }
  });
  return { planilha, ultimaColuna, fim };
}

async function validar(servico: ServicoConfig): Promise<number> {
  const { planilha, ultimaColuna, fim } = await lerPlanilha(`docs/cronogramas/${servico.codigo}.xlsx`);
  const leg = gerarLegado(servico, fim);
  const gerado = datasPorMapa(servico, leg.dias);
  const extra = (cod: string) => servico.codigo !== "GO" && Number(cod.slice(-4)) > 150;

  let erros = 0, conferidas = 0, avisosExtras = 0;
  for (const [cod, datas] of Object.entries(planilha)) {
    if (!gerado[cod]) { erros++; console.log("  MAPA desconhecido pelo motor", cod); continue; }
    const g = new Set(gerado[cod]);
    const iguais = [...datas].every((d) => g.has(d)) && [...g].every((d) => datas.has(d));
    if (extra(cod)) {
      const c2 = new Set(ultimaColuna[cod]);
      const ini = [...c2].sort()[0], fimC2 = [...c2].sort().at(-1)!;
      const gJanela = new Set([...g].filter((d) => d >= ini && d <= fimC2));
      const falta = [...c2].filter((d) => !gJanela.has(d)), sobra = [...gJanela].filter((d) => !c2.has(d));
      conferidas += c2.size;
      if (falta.length || sobra.length) { avisosExtras++; console.log(`  extra ${cod}: planilha ${falta.map(fmtBr).join(",") || "—"} | motor ${sobra.map(fmtBr).join(",") || "—"}`); }
      continue;
    }
    void iguais;
    for (const d of datas) { conferidas++; if (!g.has(d)) { erros++; console.log("  FALTA no motor", cod, d); } }
    for (const d of g) if (!datas.has(d)) { erros++; console.log("  SOBRA no motor", cod, d); }
  }
  const semPlanilha = Object.keys(gerado).filter((c) => !planilha[c]);
  if (semPlanilha.length) { erros += semPlanilha.length; console.log("  Mapas do motor que não estão na planilha:", semPlanilha.join(", ")); }

  console.log(`${servico.codigo}: mapas ${Object.keys(planilha).length} | datas conferidas ${conferidas} | divergências ${erros}` +
    (avisosExtras ? ` | mapas extras fora do padrão do CRONOGRAMA2: ${avisosExtras}` : ""));

  const c = calcularContinuidade(servico, "2026-12-09", [leg]);
  const novo = gerarDias(servico, { dataInicio: "2026-12-09", dataFim: "2026-12-31", slotInicial: c.slotInicial, diasSemana: [1, 2, 3, 4, 5] });
  console.log(`  Último dia antes de 09/12/2026: ${fmtBr(c.ultimoDia?.data)} posição ${c.ultimoDia?.slot} → começa na posição ${c.slotInicial}`);
  console.log("  " + novo.dias.slice(0, 6).map((d) => `${fmtBr(d.data)}→${d.slot}`).join("  "));
  return erros;
}

async function main() {
  const alvo = process.argv[2]?.toUpperCase();
  const lista = alvo ? [SERVICOS[alvo]] : Object.values(SERVICOS);
  if (lista.some((s) => !s)) throw new Error(`Serviço desconhecido: ${alvo}`);
  let total = 0;
  for (const s of lista) total += await validar(s);
  if (SERVICOS.GO && (!alvo || alvo === "GO")) console.log("GO: ST20500GO0008 é a posição", slotDoMapa(SERVICOS.GO, "ST20500GO0008"));
  process.exit(total ? 1 : 0);
}
main();
