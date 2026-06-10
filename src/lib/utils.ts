import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(dateStr + "T00:00:00"));
}

export function formatDateShort(dateStr: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  }).format(new Date(dateStr + "T00:00:00"));
}

export function getCurrentMonth(): { start: string; end: string; label: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return {
    start: start.toISOString().split("T")[0],
    end: end.toISOString().split("T")[0],
    label: now.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }),
  };
}

export function getLast6Months(): { start: string; label: string }[] {
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    months.push({
      start: new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split("T")[0],
      label: d.toLocaleDateString("pt-BR", { month: "short" }),
    });
  }
  return months;
}

export function getPercentage(current: number, target: number): number {
  if (target === 0) return 0;
  return Math.min(Math.round((current / target) * 100), 100);
}

export const CATEGORIA_LABELS: Record<string, string> = {
  alimentacao: "Alimentação",
  transporte: "Transporte",
  moradia: "Moradia",
  saude: "Saúde",
  lazer: "Lazer",
  investimentos: "Investimentos",
  outros: "Outros",
  salario: "Salário",
  freelance: "Freelance",
  aluguel: "Aluguel",
  servico: "Serviço",
  produto: "Produto",
  contrato: "Contrato",
  consultoria: "Consultoria",
  pessoal: "Pessoal",
  marketing: "Marketing",
  tecnologia: "Tecnologia",
  infraestrutura: "Infraestrutura",
  impostos: "Impostos",
  fornecedores: "Fornecedores",
};

export const PRIORIDADE_CONFIG: Record<string, { label: string; color: string }> = {
  baixa: { label: "Baixa", color: "text-text-secondary" },
  media: { label: "Média", color: "text-accent-blue" },
  alta: { label: "Alta", color: "text-accent-amber" },
  urgente: { label: "Urgente", color: "text-accent-red" },
};

export const STATUS_TAREFA_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  pendente: { label: "Pendente", color: "text-text-secondary", bg: "bg-surface-4" },
  em_andamento: { label: "Em andamento", color: "text-accent-blue", bg: "bg-accent-blue/10" },
  concluido: { label: "Concluído", color: "text-accent-green", bg: "bg-accent-green/10" },
};

export const TIPO_REUNIAO_LABELS: Record<string, string> = {
  reuniao: "Reunião",
  call: "Call",
  apresentacao: "Apresentação",
  negociacao: "Negociação",
  follow_up: "Follow-up",
  outros: "Outros",
};

export const CHART_COLORS = {
  blue: "#3B82F6",
  green: "#10B981",
  amber: "#F59E0B",
  red: "#EF4444",
  purple: "#8B5CF6",
  teal: "#14B8A6",
};
