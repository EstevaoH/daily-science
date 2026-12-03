import type { Metadata } from "next";
import FisicaDiaria from "@/components/FisicaDiaria";

export const metadata: Metadata = {
  title: "Física Diária — Modo Desenvolvedor",
  description:
    "Ambiente de testes do Física Diária para navegar entre edições e resetar o progresso local.",
};

export default function DevPage() {
  return <FisicaDiaria devMode />;
}
