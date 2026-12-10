import type { Metadata } from "next";
import FisicaDiaria from "@/components/FisicaDiaria";

export const metadata: Metadata = {
  title: "ENEM Diário — Modo Desenvolvedor",
  description:
    "Ambiente de testes do ENEM Diário para navegar entre edições, alternar áreas temáticas e resetar o progresso local.",
};

export default function DevPage() {
  return <FisicaDiaria devMode />;
}
