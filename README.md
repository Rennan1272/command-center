# Command Center

Sistema de Gestão Pessoal e Empresarial — Next.js 14 + Supabase.

---

## Stack

- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Backend/BD**: Supabase (PostgreSQL + Auth)
- **Gráficos**: Recharts
- **Ícones**: SVG customizados

---

## Setup em 5 passos

### 1. Crie seu projeto no Supabase

Acesse [supabase.com](https://supabase.com) → New Project → anote a **URL** e a **anon key** do projeto.

### 2. Execute o schema SQL

No painel do Supabase, vá em **SQL Editor** e cole o conteúdo de `supabase-schema.sql`. Execute.

Isso vai criar todas as tabelas, políticas RLS e triggers necessários.

### 3. Configure as variáveis de ambiente

```bash
cp .env.local.example .env.local
```

Edite `.env.local` com os dados do seu projeto Supabase:

```
NEXT_PUBLIC_SUPABASE_URL=https://SEU_PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_anon_key_aqui
```

### 4. Instale as dependências

```bash
npm install
```

> **Requisito**: Node.js 18+

### 5. Rode o projeto

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

---

## Estrutura do projeto

```
src/
├── app/
│   ├── auth/           → Login e cadastro
│   ├── dashboard/      → Dashboard principal
│   ├── financeiro-pf/  → Finanças Pessoais
│   ├── financeiro-pj/  → Finanças Empresariais
│   ├── agenda/         → Reuniões e calendário
│   ├── tarefas/        → Kanban e lista de tarefas
│   └── metas/          → Controle de metas
├── components/
│   ├── layout/         → Sidebar
│   └── ui/             → Modal, TransactionTable
├── lib/
│   ├── supabase/       → Clients browser/server
│   └── utils.ts        → Helpers e formatação
└── types/              → TypeScript types
```

---

## Módulos

| Módulo | Funcionalidades |
|--------|----------------|
| **Dashboard** | KPIs consolidados, gráficos de evolução, entradas vs saídas |
| **Financeiro PF** | Receitas, despesas, categorias, PIX/cartão, gráficos |
| **Financeiro PJ** | Faturamento, despesas, clientes, métricas empresariais |
| **Agenda** | Calendário mensal, lista, criação e gestão de reuniões |
| **Tarefas** | Kanban (pendente/em andamento/concluído) + lista com filtros |
| **Metas** | Progresso visual, atualização de valores, filtros por escopo |

---

## Segurança

- **Supabase Auth** com email + senha
- **Row Level Security (RLS)** em todas as tabelas — cada usuário vê apenas seus dados
- **Middleware** de proteção de rotas no Next.js
- Senhas gerenciadas pelo Supabase (bcrypt)

---

## Deploy

### Vercel (recomendado)

```bash
# Instale a CLI da Vercel
npm i -g vercel

# Faça deploy
vercel

# Configure as env vars no painel da Vercel:
# NEXT_PUBLIC_SUPABASE_URL
# NEXT_PUBLIC_SUPABASE_ANON_KEY
```

### Build local

```bash
npm run build
npm start
```

---

## Expansões futuras

- [ ] Notificações de contas a vencer
- [ ] Export PDF/Excel de relatórios
- [ ] Multi-usuário / equipe
- [ ] Integração bancária (Open Finance)
- [ ] App mobile (React Native)

---

Desenvolvido com Next.js 14 + Supabase.
