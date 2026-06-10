'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency, getCurrentMonth } from '@/lib/utils';
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import type { User } from '@supabase/supabase-js';

const CHART_COLORS = { blue: '#3B82F6', green: '#10B981', amber: '#F59E0B', red: '#EF4444', purple: '#8B5CF6' };

function StatCard({ label, value, sub, color = 'blue', trend }: {
  label: string; value: string; sub?: string; color?: string; trend?: number
}) {
  const colors: Record<string, string> = {
    blue: 'text-accent-blue', green: 'text-accent-green',
    amber: 'text-accent-amber', red: 'text-accent-red', purple: 'text-accent-purple'
  };
  return (
    <div className="stat-card animate-in">
      <p className="section-title">{label}</p>
      <p className={`text-2xl font-semibold tracking-tight ${colors[color]}`}>{value}</p>
      {sub && <p className="text-xs text-text-muted">{sub}</p>}
      {trend !== undefined && (
        <p className={`text-xs font-medium ${trend >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>
          {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% vs. mês anterior
        </p>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const supabase = createClient();
  const { start, end, label } = getCurrentMonth();

  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState({
    receitas_pf: 0, despesas_pf: 0,
    receitas_pj: 0, despesas_pj: 0,
    total_clientes: 0, tarefas_pendentes: 0, reunioes_hoje: 0,
  });
  const [chartData, setChartData] = useState<{ mes: string; pf_in: number; pf_out: number; pj_in: number; pj_out: number }[]>([]);
  const [despesasPFCat, setDespesasPFCat] = useState<{ name: string; value: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    loadDashboard();
  }, []);

  async function loadDashboard() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const today = new Date().toISOString().split('T')[0];

    const [recPF, despPF, recPJ, despPJ, clientes, tarefas, reunioes] = await Promise.all([
      supabase.from('receitas_pf').select('valor').eq('user_id', user.id).gte('data', start).lte('data', end),
      supabase.from('despesas_pf').select('valor, categoria').eq('user_id', user.id).gte('data', start).lte('data', end),
      supabase.from('receitas_pj').select('valor').eq('user_id', user.id).gte('data', start).lte('data', end),
      supabase.from('despesas_pj').select('valor').eq('user_id', user.id).gte('data', start).lte('data', end),
      supabase.from('clientes').select('id', { count: 'exact' }).eq('user_id', user.id).eq('status', 'ativo'),
      supabase.from('tarefas').select('id', { count: 'exact' }).eq('user_id', user.id).neq('status', 'concluido'),
      supabase.from('reunioes').select('id', { count: 'exact' }).eq('user_id', user.id).eq('data', today).eq('status', 'agendada'),
    ]);

    const totalRecPF = (recPF.data || []).reduce((s, r) => s + Number(r.valor), 0);
    const totalDespPF = (despPF.data || []).reduce((s, d) => s + Number(d.valor), 0);
    const totalRecPJ = (recPJ.data || []).reduce((s, r) => s + Number(r.valor), 0);
    const totalDespPJ = (despPJ.data || []).reduce((s, d) => s + Number(d.valor), 0);

    setStats({
      receitas_pf: totalRecPF, despesas_pf: totalDespPF,
      receitas_pj: totalRecPJ, despesas_pj: totalDespPJ,
      total_clientes: clientes.count || 0,
      tarefas_pendentes: tarefas.count || 0,
      reunioes_hoje: reunioes.count || 0,
    });

    // Agrupamento categorias PF
    const catMap: Record<string, number> = {};
    for (const d of (despPF.data || [])) {
      catMap[d.categoria] = (catMap[d.categoria] || 0) + Number(d.valor);
    }
    const CAT_LABELS: Record<string, string> = {
      alimentacao: 'Alimentação', transporte: 'Transporte', moradia: 'Moradia',
      saude: 'Saúde', lazer: 'Lazer', investimentos: 'Investimentos', outros: 'Outros'
    };
    setDespesasPFCat(Object.entries(catMap).map(([k, v]) => ({ name: CAT_LABELS[k] || k, value: v })));

    // Dados dos últimos 6 meses
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const ms = new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
      const me = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
      const ml = d.toLocaleDateString('pt-BR', { month: 'short' });

      const [rPF, dPF, rPJ, dPJ] = await Promise.all([
        supabase.from('receitas_pf').select('valor').eq('user_id', user.id).gte('data', ms).lte('data', me),
        supabase.from('despesas_pf').select('valor').eq('user_id', user.id).gte('data', ms).lte('data', me),
        supabase.from('receitas_pj').select('valor').eq('user_id', user.id).gte('data', ms).lte('data', me),
        supabase.from('despesas_pj').select('valor').eq('user_id', user.id).gte('data', ms).lte('data', me),
      ]);
      months.push({
        mes: ml,
        pf_in: (rPF.data || []).reduce((s, r) => s + Number(r.valor), 0),
        pf_out: (dPF.data || []).reduce((s, r) => s + Number(r.valor), 0),
        pj_in: (rPJ.data || []).reduce((s, r) => s + Number(r.valor), 0),
        pj_out: (dPJ.data || []).reduce((s, r) => s + Number(r.valor), 0),
      });
    }
    setChartData(months);
    setLoading(false);
  }

  const saldo_pf = stats.receitas_pf - stats.despesas_pf;
  const saldo_pj = stats.receitas_pj - stats.despesas_pj;
  const PIE_COLORS = [CHART_COLORS.blue, CHART_COLORS.green, CHART_COLORS.amber, CHART_COLORS.red, CHART_COLORS.purple, '#14B8A6', '#EC4899'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Dashboard</h1>
          <p className="text-sm text-text-muted mt-0.5 capitalize">{label}</p>
        </div>
        <div className="flex items-center gap-2 bg-surface-2 border border-border rounded-xl px-3 py-2">
          <div className="w-2 h-2 rounded-full bg-accent-green animate-pulse-slow" />
          <span className="text-xs text-text-secondary font-medium">Ao vivo</span>
        </div>
      </div>

      {/* Stats grid principal */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Saldo Pessoa Física" value={formatCurrency(saldo_pf)} sub={`${formatCurrency(stats.receitas_pf)} receitas`} color={saldo_pf >= 0 ? 'green' : 'red'} />
        <StatCard label="Saldo Empresarial" value={formatCurrency(saldo_pj)} sub={`${formatCurrency(stats.receitas_pj)} faturado`} color={saldo_pj >= 0 ? 'blue' : 'red'} />
        <StatCard label="Lucro Líquido PJ" value={formatCurrency(saldo_pj)} sub="Este mês" color="purple" />
        <StatCard label="Patrimônio Total" value={formatCurrency(saldo_pf + saldo_pj)} sub="PF + PJ" color="amber" />
      </div>

      {/* Stats secundárias */}
      <div className="grid grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="stat-card">
          <p className="section-title">Receitas PF</p>
          <p className="text-lg font-semibold text-accent-green">{formatCurrency(stats.receitas_pf)}</p>
        </div>
        <div className="stat-card">
          <p className="section-title">Despesas PF</p>
          <p className="text-lg font-semibold text-accent-red">{formatCurrency(stats.despesas_pf)}</p>
        </div>
        <div className="stat-card">
          <p className="section-title">Clientes Ativos</p>
          <p className="text-lg font-semibold text-accent-blue">{stats.total_clientes}</p>
        </div>
        <div className="stat-card">
          <p className="section-title">Tarefas Abertas</p>
          <p className="text-lg font-semibold text-accent-amber">{stats.tarefas_pendentes}</p>
        </div>
        <div className="stat-card">
          <p className="section-title">Reuniões Hoje</p>
          <p className="text-lg font-semibold text-accent-purple">{stats.reunioes_hoje}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Evolução PJ */}
        <div className="card p-5 lg:col-span-2">
          <p className="text-sm font-semibold text-text-primary mb-4">Evolução Financeira — Últimos 6 meses</p>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="gradBlue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="gradGreen" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.12}/>
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E2840" vertical={false}/>
              <XAxis dataKey="mes" tick={{ fill: '#4A5878', fontSize: 11 }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fill: '#4A5878', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`}/>
              <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ background: '#111520', border: '1px solid #1E2840', borderRadius: 12 }} labelStyle={{ color: '#8B9EC7', fontSize: 12 }} itemStyle={{ color: '#F0F4FF', fontSize: 13 }}/>
              <Area type="monotone" dataKey="pj_in" name="Receita PJ" stroke="#3B82F6" strokeWidth={2} fill="url(#gradBlue)"/>
              <Area type="monotone" dataKey="pf_in" name="Receita PF" stroke="#10B981" strokeWidth={2} fill="url(#gradGreen)"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Gastos PF por categoria */}
        <div className="card p-5">
          <p className="text-sm font-semibold text-text-primary mb-4">Gastos por Categoria</p>
          {despesasPFCat.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={despesasPFCat} cx="50%" cy="45%" outerRadius={75} innerRadius={45} dataKey="value" paddingAngle={2}>
                  {despesasPFCat.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="none"/>
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ background: '#111520', border: '1px solid #1E2840', borderRadius: 12 }}/>
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: '#8B9EC7' }}/>
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center">
              <p className="text-sm text-text-muted">Nenhuma despesa registrada</p>
            </div>
          )}
        </div>
      </div>

      {/* Entradas x Saídas mensal */}
      <div className="card p-5">
        <p className="text-sm font-semibold text-text-primary mb-4">Entradas vs. Saídas — PJ</p>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1E2840" vertical={false}/>
            <XAxis dataKey="mes" tick={{ fill: '#4A5878', fontSize: 11 }} axisLine={false} tickLine={false}/>
            <YAxis tick={{ fill: '#4A5878', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`}/>
            <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ background: '#111520', border: '1px solid #1E2840', borderRadius: 12 }} labelStyle={{ color: '#8B9EC7', fontSize: 12 }} itemStyle={{ color: '#F0F4FF', fontSize: 13 }}/>
            <Bar dataKey="pj_in" name="Receitas" fill="#3B82F6" radius={[4,4,0,0]}/>
            <Bar dataKey="pj_out" name="Despesas" fill="#EF4444" radius={[4,4,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
