"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { Loader2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BTN_EMERALD, BTN_SECONDARY } from "@/components/design/kit";
import { renomearCronograma } from "@/lib/cronogramas";
import { cn } from "@/lib/utils";

/** Botão + diálogo para alterar o título de um cronograma salvo. */
export function RenomearCronograma({
  id,
  titulo,
  onRenomeado,
  className,
  compacto = false,
}: {
  id: string;
  titulo: string;
  onRenomeado: (novo: string) => void;
  className?: string;
  /** Só o ícone (para tabelas). */
  compacto?: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const [valor, setValor] = useState(titulo);
  const [salvando, setSalvando] = useState(false);

  async function salvar() {
    const novo = valor.trim();
    if (!novo || novo === titulo) {
      setAberto(false);
      return;
    }
    setSalvando(true);
    try {
      await renomearCronograma(id, novo);
      onRenomeado(novo);
      toast.success("Título alterado.");
      setAberto(false);
    } catch (e) {
      toast.error(`Não foi possível alterar o título: ${(e as Error).message}`);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        title="Alterar título"
        aria-label="Alterar título"
        className={cn(compacto ? "h-8 w-8 p-0" : "h-9", BTN_SECONDARY, className)}
        onClick={() => {
          setValor(titulo);
          setAberto(true);
        }}
      >
        <Pencil className="h-4 w-4" />
        {!compacto && "Alterar título"}
      </Button>
      <Dialog open={aberto} onOpenChange={(o) => !salvando && setAberto(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Alterar título</DialogTitle>
            <DialogDescription>Muda só o nome do cronograma. Datas e mapas continuam iguais.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void salvar();
            }}
            className="space-y-4"
          >
            <Input value={valor} onChange={(e) => setValor(e.target.value)} maxLength={200} autoFocus />
            <DialogFooter>
              <Button type="button" className={cn("h-9", BTN_SECONDARY)} disabled={salvando} onClick={() => setAberto(false)}>
                Cancelar
              </Button>
              <Button type="submit" className={cn("h-9", BTN_EMERALD)} disabled={salvando || !valor.trim()}>
                {salvando && <Loader2 className="h-4 w-4 animate-spin" />} Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
