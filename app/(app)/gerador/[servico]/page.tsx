"use client";

import { use } from "react";
import { notFound } from "next/navigation";
import { Gerador } from "@/components/cronograma/gerador";
import { SERVICOS } from "@/lib/plano/servicos";

export default function GeradorPage({ params }: { params: Promise<{ servico: string }> }) {
  const { servico: codigo } = use(params);
  const servico = SERVICOS[codigo.toUpperCase()];
  if (!servico) notFound();
  // key: troca de serviço zera o formulário
  return <Gerador key={servico.codigo} servico={servico} />;
}
