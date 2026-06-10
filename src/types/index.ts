export type ReceitaPF = {
  id: string;
  user_id: string;
  descricao: string;
  valor: number;
  categoria: 'salario' | 'freelance' | 'investimentos' | 'aluguel' | 'outros';
  data: string;
  recorrente: boolean;
  observacoes?: string;
  created_at: string;
};

export type DespesaPF = {
  id: string;
  user_id: string;
  descricao: string;
  valor: number;
  categoria: 'alimentacao' | 'transporte' | 'moradia' | 'saude' | 'lazer' | 'investimentos' | 'outros';
  data: string;
  recorrente: boolean;
  cartao_credito: boolean;
  pix: boolean;
  observacoes?: string;
  created_at: string;
};

export type Cliente = {
  id: string;
  user_id: string;
  nome: string;
  email?: string;
  telefone?: string;
  empresa?: string;
  status: 'ativo' | 'inativo' | 'prospecto';
  valor_contrato: number;
  observacoes?: string;
  created_at: string;
};

export type ReceitaPJ = {
  id: string;
  user_id: string;
  cliente_id?: string;
  descricao: string;
  valor: number;
  categoria: 'servico' | 'produto' | 'contrato' | 'consultoria' | 'outros';
  data: string;
  status: 'recebido' | 'pendente' | 'atrasado';
  nota_fiscal?: string;
  observacoes?: string;
  created_at: string;
  clientes?: { nome: string };
};

export type DespesaPJ = {
  id: string;
  user_id: string;
  descricao: string;
  valor: number;
  categoria: 'pessoal' | 'marketing' | 'tecnologia' | 'infraestrutura' | 'impostos' | 'fornecedores' | 'outros';
  data: string;
  recorrente: boolean;
  status: 'pago' | 'pendente' | 'atrasado';
  observacoes?: string;
  created_at: string;
};

export type Reuniao = {
  id: string;
  user_id: string;
  cliente_id?: string;
  titulo: string;
  tipo: 'reuniao' | 'call' | 'apresentacao' | 'negociacao' | 'follow_up' | 'outros';
  data: string;
  hora_inicio: string;
  hora_fim?: string;
  link_reuniao?: string;
  status: 'agendada' | 'realizada' | 'cancelada' | 'remarcada';
  observacoes?: string;
  created_at: string;
  clientes?: { nome: string };
};

export type Tarefa = {
  id: string;
  user_id: string;
  titulo: string;
  descricao?: string;
  status: 'pendente' | 'em_andamento' | 'concluido';
  prioridade: 'baixa' | 'media' | 'alta' | 'urgente';
  prazo?: string;
  cliente_id?: string;
  tags?: string[];
  created_at: string;
  updated_at: string;
  clientes?: { nome: string };
};

export type Meta = {
  id: string;
  user_id: string;
  titulo: string;
  descricao?: string;
  tipo: 'financeiro' | 'clientes' | 'economia' | 'investimento' | 'outros';
  escopo: 'pf' | 'pj';
  valor_alvo: number;
  valor_atual: number;
  prazo?: string;
  status: 'ativa' | 'concluida' | 'pausada';
  created_at: string;
};

export type DashboardStats = {
  saldo_pf: number;
  saldo_pj: number;
  receitas_pf_mes: number;
  despesas_pf_mes: number;
  receitas_pj_mes: number;
  despesas_pj_mes: number;
  lucro_liquido_pj: number;
  total_clientes: number;
  clientes_ativos: number;
  tarefas_pendentes: number;
  reunioes_hoje: number;
};
