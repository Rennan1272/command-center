-- ============================================================
-- COMMAND CENTER — Schema Supabase
-- Execute no SQL Editor do seu projeto Supabase
-- ============================================================

-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABELA: profiles (vinculada ao auth.users)
-- ============================================================
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- ============================================================
-- TABELA: clientes (Pessoa Jurídica)
-- ============================================================
CREATE TABLE clientes (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  nome TEXT NOT NULL,
  email TEXT,
  telefone TEXT,
  empresa TEXT,
  status TEXT DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo', 'prospecto')),
  valor_contrato DECIMAL(12,2) DEFAULT 0,
  observacoes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE clientes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own clientes" ON clientes FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- TABELA: receitas_pf (Finanças Pessoa Física)
-- ============================================================
CREATE TABLE receitas_pf (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  descricao TEXT NOT NULL,
  valor DECIMAL(12,2) NOT NULL,
  categoria TEXT DEFAULT 'outros' CHECK (categoria IN ('salario','freelance','investimentos','aluguel','outros')),
  data DATE NOT NULL,
  recorrente BOOLEAN DEFAULT FALSE,
  observacoes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE receitas_pf ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own receitas_pf" ON receitas_pf FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- TABELA: despesas_pf (Finanças Pessoa Física)
-- ============================================================
CREATE TABLE despesas_pf (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  descricao TEXT NOT NULL,
  valor DECIMAL(12,2) NOT NULL,
  categoria TEXT DEFAULT 'outros' CHECK (categoria IN ('alimentacao','transporte','moradia','saude','lazer','investimentos','outros')),
  data DATE NOT NULL,
  recorrente BOOLEAN DEFAULT FALSE,
  cartao_credito BOOLEAN DEFAULT FALSE,
  pix BOOLEAN DEFAULT FALSE,
  observacoes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE despesas_pf ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own despesas_pf" ON despesas_pf FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- TABELA: receitas_pj (Finanças Pessoa Jurídica)
-- ============================================================
CREATE TABLE receitas_pj (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  cliente_id UUID REFERENCES clientes(id) ON DELETE SET NULL,
  descricao TEXT NOT NULL,
  valor DECIMAL(12,2) NOT NULL,
  categoria TEXT DEFAULT 'servico' CHECK (categoria IN ('servico','produto','contrato','consultoria','outros')),
  data DATE NOT NULL,
  status TEXT DEFAULT 'recebido' CHECK (status IN ('recebido','pendente','atrasado')),
  nota_fiscal TEXT,
  observacoes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE receitas_pj ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own receitas_pj" ON receitas_pj FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- TABELA: despesas_pj (Finanças Pessoa Jurídica)
-- ============================================================
CREATE TABLE despesas_pj (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  descricao TEXT NOT NULL,
  valor DECIMAL(12,2) NOT NULL,
  categoria TEXT DEFAULT 'outros' CHECK (categoria IN ('pessoal','marketing','tecnologia','infraestrutura','impostos','fornecedores','outros')),
  data DATE NOT NULL,
  recorrente BOOLEAN DEFAULT FALSE,
  status TEXT DEFAULT 'pago' CHECK (status IN ('pago','pendente','atrasado')),
  observacoes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE despesas_pj ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own despesas_pj" ON despesas_pj FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- TABELA: reunioes
-- ============================================================
CREATE TABLE reunioes (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  cliente_id UUID REFERENCES clientes(id) ON DELETE SET NULL,
  titulo TEXT NOT NULL,
  tipo TEXT DEFAULT 'reuniao' CHECK (tipo IN ('reuniao','call','apresentacao','negociacao','follow_up','outros')),
  data DATE NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fim TIME,
  link_reuniao TEXT,
  status TEXT DEFAULT 'agendada' CHECK (status IN ('agendada','realizada','cancelada','remarcada')),
  observacoes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE reunioes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own reunioes" ON reunioes FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- TABELA: tarefas
-- ============================================================
CREATE TABLE tarefas (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  titulo TEXT NOT NULL,
  descricao TEXT,
  status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente','em_andamento','concluido')),
  prioridade TEXT DEFAULT 'media' CHECK (prioridade IN ('baixa','media','alta','urgente')),
  prazo DATE,
  cliente_id UUID REFERENCES clientes(id) ON DELETE SET NULL,
  tags TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE tarefas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own tarefas" ON tarefas FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- TABELA: metas
-- ============================================================
CREATE TABLE metas (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  titulo TEXT NOT NULL,
  descricao TEXT,
  tipo TEXT DEFAULT 'financeiro' CHECK (tipo IN ('financeiro','clientes','economia','investimento','outros')),
  escopo TEXT DEFAULT 'pj' CHECK (escopo IN ('pf','pj')),
  valor_alvo DECIMAL(12,2) NOT NULL,
  valor_atual DECIMAL(12,2) DEFAULT 0,
  prazo DATE,
  status TEXT DEFAULT 'ativa' CHECK (status IN ('ativa','concluida','pausada')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE metas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own metas" ON metas FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- FUNCTION: auto-criar profile após signup
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, full_name)
  VALUES (new.id, new.raw_user_meta_data->>'full_name');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- INDEXES para performance
-- ============================================================
CREATE INDEX idx_receitas_pf_user_data ON receitas_pf(user_id, data);
CREATE INDEX idx_despesas_pf_user_data ON despesas_pf(user_id, data);
CREATE INDEX idx_receitas_pj_user_data ON receitas_pj(user_id, data);
CREATE INDEX idx_despesas_pj_user_data ON despesas_pj(user_id, data);
CREATE INDEX idx_reunioes_user_data ON reunioes(user_id, data);
CREATE INDEX idx_tarefas_user_status ON tarefas(user_id, status);
CREATE INDEX idx_metas_user_status ON metas(user_id, status);
