'use client';
import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency, getCurrentMonth } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import { TransactionTable } from '@/components/ui/TransactionTable';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import type { ReceitaPF, DespesaPF } from '@/types';

const PIE_COLORS = ['#3B82F6','#10B981','#F59E0B','#EF4444','#8B5CF6','#14B8A6','#EC4899'];
const CAT_LABELS: Record<string, string> = {
  alimentacao: 'Alimentação', transporte: 'Transporte', moradia: 'Moradia',
  saude: 'Saúde', lazer: 'Lazer', investimentos: 'Investimentos', outros: 'Outros',
};

export default function FinanceiroPFPage() {
  const supabase = createClient();
  const { start, end, label } = getCurrentMonth();
  const [receitas, setReceitas] = useState<ReceitaPF[]>([]);
  const [despesas, setDespesas] = useState<DespesaPF[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'receitas' | 'despesas'>('despesas');
  const [modal, setModal] = useState<'receita' | 'despesa' | null>(null);
  const [chartData, setChartData] = useState<{mes: string; entradas: number; saidas: number}[]>([]);

  // Form states
  const [form, setForm] = useState({ descricao: '', valor: '', categoria: 'outros', data: new Date().toISOString().split('T')[0], recorrente: false, cartao_credito: false, pix: false, observacoes: '' });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const [r, d] = await Promise.all([
      supabase.from('receitas_pf').select('*').eq('user_id', user.id).gte('data', start).lte('data', end).order('data', { ascending: false }),
      supabase.from('despesas_pf').select('*').eq('user_id', user.id).gte('data', start).lte('data', end).order('data', { ascending: false }),
    ]);
    setReceitas(r.data || []);
    setDespesas(d.data || []);

    // Chart 6 meses
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const dt = new Date();
      dt.setMonth(dt.getMonth() - i);
      const ms = new Date(dt.getFullYear(), dt.getMonth(), 1).toISOString().split('T')[0];
      const me = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).toISOString().split('T')[0];
      const [mr, md] = await Promise.all([
        supabase.from('receitas_pf').select('valor').eq('user_id', user.id).gte('data', ms).lte('data', me),
        supabase.from('despesas_pf').select('valor').eq('user_id', user.id).gte('data', ms).lte('data', me),
      ]);
      months.push({
        mes: dt.toLocaleDateString('pt-BR', { month: 'short' }),
        entradas: (mr.data || []).reduce((s, r) => s + Number(r.valor), 0),
        saidas: (md.data || []).reduce((s, d) => s + Number(d.valor), 0),
      });
    }
    setChartData(months);
    setLoading(false);
  }, [start, end]);

  useEffect(() => { loadData(); }, [loadData]);

  async function handleSave() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setSaving(true);
    const payload = { ...form, valor: parseFloat(form.valor), user_id: user.id };
    if (modal === 'receita') {
      await supabase.from('receitas_pf').insert([{ descricao: payload.descricao, valor: payload.valor, categoria: payload.categoria, data: payload.data, recorrente: payload.recorrente, observacoes: payload.observacoes, user_id: user.id }]);
    } else {
      await supabase.from('despesas_pf').insert([{ descricao: payload.descricao, valor: payload.valor, categoria: payload.categoria, data: payload.data, recorrente: payload.recorrente, cartao_credito: payload.cartao_credito, pix: payload.pix, observacoes: payload.observacoes, user_id: user.id }]);
    }
    setModal(null);
    setForm({ descricao: '', valor: '', categoria: 'outros', data: new Date().toISOString().split('T')[0], recorrente: false, cartao_credito: false, pix: false, observacoes: '' });
    setSaving(false);
    loadData();
  }

  async function handleDelete(table: string, id: string) {
    await supabase.from(table).delete().eq('id', id);
    loadData();
  }

  const totalReceitas = receitas.reduce((s, r) => s + Number(r.valor), 0);
  const totalDespesas = despesas.reduce((s, d) => s + Number(d.valor), 0);
  const saldo = totalReceitas - totalDespesas;

  const catData = Object.entries(
    despesas.reduce((acc, d) => { acc[d.categoria] = (acc[d.categoria] || 0) + Number(d.valor); return acc; }, {} as Record<string, number>)
  ).map(([k, v]) => ({ name: CAT_LABELS[k] || k, value: v }));

  const receitaRows = receitas.map(r => ({ id: r.id, descricao: r.descricao, valor: r.valor, data: r.data, categoria: r.categoria, tipo: 'receita' as const, badge: r.recorrente ? 'Recorrente' : undefined }));
  const despesaRows = despesas.map(d => ({ id: d.id, descricao: d.descricao, valor: d.valor, data: d.data, categoria: d.categoria, tipo: 'despesa' as const, badge: d.cartao_credito ? 'Cartão' : d.pix ? 'PIX' : undefined }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Financeiro Pessoal</h1>
          <p className="text-sm text-text-muted mt-0.5 capitalize">{label}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setModal('receita')} className="btn-primary">+ Receita</button>
          <button onClick={() => setModal('despesa')} className="btn-secondary">+ Despesa</button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="stat-card">
          <p className="section-title">Total Receitas</p>
          <p className="text-2xl font-semibold text-accent-green">{formatCurrency(totalReceitas)}</p>
        </div>
        <div className="stat-card">
          <p className="section-title">Total Despesas</p>
          <p className="text-2xl font-semibold text-accent-red">{formatCurrency(totalDespesas)}</p>
        </div>
        <div className="stat-card">
          <p className="section-title">Saldo do Mês</p>
          <p className={`text-2xl font-semibold ${saldo >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>{formatCurrency(saldo)}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-5 lg:col-span-2">
          <p className="text-sm font-semibold text-text-primary mb-4">Evolução — Últimos 6 meses</p>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="gIn" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="gOut" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EF4444" stopOpacity={0.12}/>
                  <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E2840" vertical={false}/>
              <XAxis dataKey="mes" tick={{ fill: '#4A5878', fontSize: 11 }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fill: '#4A5878', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`}/>
              <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ background: '#111520', border: '1px solid #1E2840', borderRadius: 12 }}/>
              <Area type="monotone" dataKey="entradas" name="Receitas" stroke="#10B981" strokeWidth={2} fill="url(#gIn)"/>
              <Area type="monotone" dataKey="saidas" name="Despesas" stroke="#EF4444" strokeWidth={2} fill="url(#gOut)"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <p className="text-sm font-semibold text-text-primary mb-4">Despesas por Categoria</p>
          {catData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={catData} cx="50%" cy="42%" outerRadius={65} innerRadius={38} dataKey="value" paddingAngle={2}>
                  {catData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="none"/>)}
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ background: '#111520', border: '1px solid #1E2840', borderRadius: 12 }}/>
                <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10, color: '#8B9EC7' }}/>
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-sm text-text-muted">Sem dados</div>
          )}
        </div>
      </div>

      {/* Tabela */}
      <div className="card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex gap-1 bg-surface-3 rounded-xl p-1">
            {(['despesas', 'receitas'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${tab === t ? 'bg-surface-5 text-text-primary' : 'text-text-muted hover:text-text-secondary'}`}>
                {t === 'despesas' ? 'Despesas' : 'Receitas'}
              </button>
            ))}
          </div>
          <p className="text-xs text-text-muted">{tab === 'despesas' ? despesas.length : receitas.length} registros</p>
        </div>
        <div className="px-5 py-4">
          <TransactionTable
            rows={tab === 'despesas' ? despesaRows : receitaRows}
            onDelete={(id) => handleDelete(tab === 'despesas' ? 'despesas_pf' : 'receitas_pf', id)}
            loading={loading}
          />
        </div>
      </div>

      {/* Modal */}
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal === 'receita' ? 'Nova Receita' : 'Nova Despesa'}>
        <div className="space-y-4">
          <div>
            <label className="label">Descrição</label>
            <input className="input" placeholder="Ex: Salário, Aluguel..." value={form.descricao} onChange={e => setForm(p => ({ ...p, descricao: e.target.value }))}/>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Valor (R$)</label>
              <input className="input" type="number" min="0" step="0.01" placeholder="0,00" value={form.valor} onChange={e => setForm(p => ({ ...p, valor: e.target.value }))}/>
            </div>
            <div>
              <label className="label">Data</label>
              <input className="input" type="date" value={form.data} onChange={e => setForm(p => ({ ...p, data: e.target.value }))}/>
            </div>
          </div>
          <div>
            <label className="label">Categoria</label>
            <select className="select" value={form.categoria} onChange={e => setForm(p => ({ ...p, categoria: e.target.value }))}>
              {modal === 'receita' ? (
                <>
                  <option value="salario">Salário</option>
                  <option value="freelance">Freelance</option>
                  <option value="investimentos">Investimentos</option>
                  <option value="aluguel">Aluguel</option>
                  <option value="outros">Outros</option>
                </>
              ) : (
                Object.entries(CAT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)
              )}
            </select>
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
              <input type="checkbox" className="accent-accent-blue" checked={form.recorrente} onChange={e => setForm(p => ({ ...p, recorrente: e.target.checked }))}/>
              Recorrente
            </label>
            {modal === 'despesa' && (
              <>
                <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
                  <input type="checkbox" className="accent-accent-blue" checked={form.cartao_credito} onChange={e => setForm(p => ({ ...p, cartao_credito: e.target.checked }))}/>
                  Cartão de crédito
                </label>
                <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
                  <input type="checkbox" className="accent-accent-blue" checked={form.pix} onChange={e => setForm(p => ({ ...p, pix: e.target.checked }))}/>
                  PIX
                </label>
              </>
            )}
          </div>
          <div className="flex gap-2 pt-2">
            <button className="btn-secondary flex-1" onClick={() => setModal(null)}>Cancelar</button>
            <button className="btn-primary flex-1" onClick={handleSave} disabled={saving || !form.descricao || !form.valor}>
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
