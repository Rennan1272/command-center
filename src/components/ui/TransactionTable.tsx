'use client';
import { formatCurrency, formatDate } from '@/lib/utils';

interface TransactionRow {
  id: string;
  descricao: string;
  valor: number;
  data: string;
  categoria?: string;
  status?: string;
  tipo: 'receita' | 'despesa';
  badge?: string;
}

interface TransactionTableProps {
  rows: TransactionRow[];
  onDelete?: (id: string) => void;
  loading?: boolean;
}

const CAT_LABELS: Record<string, string> = {
  alimentacao: 'Alimentação', transporte: 'Transporte', moradia: 'Moradia',
  saude: 'Saúde', lazer: 'Lazer', investimentos: 'Investimentos', outros: 'Outros',
  salario: 'Salário', freelance: 'Freelance', aluguel: 'Aluguel',
  servico: 'Serviço', produto: 'Produto', contrato: 'Contrato', consultoria: 'Consultoria',
  pessoal: 'Pessoal', marketing: 'Marketing', tecnologia: 'Tecnologia',
  infraestrutura: 'Infraestrutura', impostos: 'Impostos', fornecedores: 'Fornecedores',
};

export function TransactionTable({ rows, onDelete, loading }: TransactionTableProps) {
  if (loading) {
    return (
      <div className="space-y-2">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-12 bg-surface-3 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="text-text-muted text-sm">Nenhum registro encontrado</p>
        <p className="text-text-dim text-xs mt-1">Adicione o primeiro lançamento usando o botão acima</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left py-2.5 px-3 text-xs font-medium text-text-muted uppercase tracking-wide">Descrição</th>
            <th className="text-left py-2.5 px-3 text-xs font-medium text-text-muted uppercase tracking-wide">Categoria</th>
            <th className="text-left py-2.5 px-3 text-xs font-medium text-text-muted uppercase tracking-wide">Data</th>
            <th className="text-right py-2.5 px-3 text-xs font-medium text-text-muted uppercase tracking-wide">Valor</th>
            {onDelete && <th className="w-10" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/50">
          {rows.map((row) => (
            <tr key={row.id} className="group hover:bg-surface-3/50 transition-colors">
              <td className="py-3 px-3">
                <div className="flex items-center gap-2.5">
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                    row.tipo === 'receita' ? 'bg-accent-green' : 'bg-accent-red'
                  }`} />
                  <span className="text-text-primary font-medium truncate max-w-[200px]">{row.descricao}</span>
                  {row.badge && (
                    <span className="badge bg-surface-4 text-text-muted">{row.badge}</span>
                  )}
                </div>
              </td>
              <td className="py-3 px-3">
                <span className="badge bg-surface-4 text-text-secondary">
                  {CAT_LABELS[row.categoria || ''] || row.categoria || '—'}
                </span>
              </td>
              <td className="py-3 px-3 text-text-muted">{formatDate(row.data)}</td>
              <td className="py-3 px-3 text-right">
                <span className={`font-semibold ${
                  row.tipo === 'receita' ? 'text-accent-green' : 'text-accent-red'
                }`}>
                  {row.tipo === 'receita' ? '+' : '-'}{formatCurrency(row.valor)}
                </span>
              </td>
              {onDelete && (
                <td className="py-3 px-3">
                  <button
                    onClick={() => onDelete(row.id)}
                    className="opacity-0 group-hover:opacity-100 w-7 h-7 flex items-center justify-center rounded-lg text-text-muted hover:text-accent-red hover:bg-accent-red/10 transition-all"
                  >
                    <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                      <path d="M1.5 3.5h10M4.5 3.5V2.5a1 1 0 011-1h2a1 1 0 011 1v1M5.5 6v3.5M7.5 6v3.5M2.5 3.5l.5 7.5a1 1 0 001 1h5a1 1 0 001-1l.5-7.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
