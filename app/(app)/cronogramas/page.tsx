"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, FolderClock, Loader2, Plus } from "lucide-react";
import { GLASS_CARD, PageHero, Pill } from "@/components/design/kit";
import { StatusBadge } from "@/components/cronograma/status-badge";
import { RenomearCronograma } from "@/components/cronograma/renomear-dialog";
import { SERVICO_UI } from "@/components/cronograma/servico-icone";
import { listarCronogramas, type CronogramaDoc, type StatusCronograma } from "@/lib/cronogramas";
import { SERVICOS } from "@/lib/plano/servicos";
import { fmtBr } from "@/lib/plano/datas";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { podeEditar } from "@/lib/usuarios";

type FiltroStatus = StatusCronograma | "todos";

const STATUS_OPCOES: { valor: FiltroStatus; label: string }[] = [
  { valor: "publicado", label: "Publicados" },
  { valor: "rascunho", label: "Rascunhos" },
  { valor: "arquivado", label: "Arquivados" },
  { valor: "todos", label: "Todos" },
];

function Segmentado<T extends string>({
  opcoes,
  valor,
  onChange,
  contagem,
}: {
  opcoes: { valor: T; label: string }[];
  valor: T;
  onChange: (v: T) => void;
  contagem?: (v: T) => number;
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl bg-muted/60 p-1">
      {opcoes.map((o) => {
        const on = o.valor === valor;
        return (
          <button
            key={o.valor}
            type="button"
            onClick={() => onChange(o.valor)}
            aria-pressed={on}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition",
              on ? "bg-emerald-500 text-white shadow-sm" : "text-muted-foreground hover:bg-background hover:text-foreground",
            )}
          >
            {o.label}
            {contagem && <span className={cn("ml-1.5 text-xs tabular-nums", on ? "text-white/80" : "text-muted-foreground/70")}>{contagem(o.valor)}</span>}
          </button>
        );
      })}
    </div>
  );
}

export default function CronogramasPage() {
  const editor = podeEditar(useAuth().perfil);
  const [lista, setLista] = useState<CronogramaDoc[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [status, setStatus] = useState<FiltroStatus>("publicado");
  const [servico, setServico] = useState<string>("todos");

  useEffect(() => {
    listarCronogramas()
      .then(setLista)
      .catch((e: Error) => {
        setErro(e.message);
        setLista([]);
      });
  }, []);

  const servicoOpcoes = useMemo(
    () => [{ valor: "todos", label: "Todos os serviços" }, ...Object.values(SERVICOS).map((s) => ({ valor: s.codigo, label: `${s.codigo} · ${s.apelido}` }))],
    [],
  );

  const doServico = useMemo(() => (lista ?? []).filter((c) => servico === "todos" || c.servico === servico), [lista, servico]);
  const filtrada = useMemo(() => doServico.filter((c) => status === "todos" || c.status === status), [doServico, status]);

  function renomeado(id: string, titulo: string) {
    setLista((l) => l?.map((c) => (c.id === id ? { ...c, titulo } : c)) ?? l);
  }

  const novoHref = `/gerador/${(servico === "todos" ? "GO" : servico).toLowerCase()}`;

  return (
    <>
      <PageHero
        icon={FolderClock}
        title="Cronogramas salvos"
        subtitle="Mostrando os publicados por padrão — rascunhos e arquivados pelo filtro. Só os publicados entram no plano do dia."
        right={
          <Link
            href={novoHref}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 shadow-lg transition hover:bg-emerald-50"
          >
            <Plus className="h-4 w-4" /> Novo cronograma {servico === "todos" ? "" : servico}
          </Link>
        }
      />
      {erro && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> Erro ao ler o Firestore: {erro}
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmentado opcoes={STATUS_OPCOES} valor={status} onChange={setStatus} contagem={(v) => (v === "todos" ? doServico.length : doServico.filter((c) => c.status === v).length)} />
        <Segmentado opcoes={servicoOpcoes} valor={servico} onChange={setServico} />
      </div>

      <div className={cn("overflow-hidden rounded-2xl", GLASS_CARD)}>
        {lista === null ? (
          <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando…
          </div>
        ) : filtrada.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            {lista.length === 0
              ? "Nenhum cronograma salvo ainda."
              : `Nenhum cronograma ${status === "todos" ? "" : STATUS_OPCOES.find((o) => o.valor === status)!.label.toLowerCase()} ${servico === "todos" ? "" : `de ${servico}`}.`}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/25">
                <tr className="text-left text-muted-foreground">
                  <th className="h-12 px-4 font-medium">Serviço</th>
                  <th className="px-4 font-medium">Título</th>
                  <th className="px-4 font-medium">Período</th>
                  <th className="px-4 font-medium">Pos. inicial</th>
                  <th className="px-4 font-medium">Dias</th>
                  <th className="px-4 font-medium">Status</th>
                  <th className="px-4 font-medium">Criado</th>
                </tr>
              </thead>
              <tbody>
                {filtrada.map((c) => (
                  <tr key={c.id} className="border-t border-border/30 hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <Pill className={SERVICO_UI[c.servico]?.pill}>{c.servico}</Pill>
                    </td>
                    <td className="px-4 py-3">
                      <div className="group flex items-center gap-1.5">
                        <Link href={`/cronogramas/${c.id}`} className="font-semibold hover:text-emerald-600 hover:underline">
                          {c.titulo}
                        </Link>
                        {editor && (
                          <RenomearCronograma compacto id={c.id!} titulo={c.titulo} onRenomeado={(t) => renomeado(c.id!, t)} className="h-7 w-7 shrink-0" />
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 tabular-nums">
                      {fmtBr(c.dataInicio)} → {fmtBr(c.dataFim)}
                    </td>
                    <td className="px-4 font-mono">{c.slotInicial}</td>
                    <td className="px-4 tabular-nums">{c.dias?.length ?? 0}</td>
                    <td className="px-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 text-xs text-muted-foreground">
                      {c.criadoEm?.toDate?.().toLocaleString("pt-BR") ?? "—"}
                      <br />
                      {c.criadoPor?.email}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
