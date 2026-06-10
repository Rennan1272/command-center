'use client';
import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency, getCurrentMonth } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import { TransactionTable } from '@/components/ui/TransactionTable';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line
} from 'recharts';
import type { ReceitaPJ, DespesaPJ, Cliente } from '@/types';

const CAT_RECEITA: Record<string, string> = { servico: 'Serviço', produto: 'Produto', contrato: 'Contrato', consultoria: 'Consultoria', outros: 'Outros' };
const CAT_DESPESA: Record<string, string> = { pessoal: 'Pessoal', marketing: 'Marketing', tecnologia: 'Tecnologia', infraestrutura: 'Infraestrutura', impostos: 'Impostos', fornecedores: 'Fornecedores', outros: 'Outros' };

export default function FinanceiroPJPage() {
  const supabase = createClient();
  const { start, end, label } = getCurrentMonth();
  const [receitas, setReceitas] = useState<ReceitaPJ[]>([]);
  const [despesas, setDespesas] = useState<DespesaPJ[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'receitas' | 'despesas' | 'clientes'>('receitas');
  const [modal, setModal] = useState<'receita' | 'despesa' | 'cliente' | null>(null);
  const [chartData, setChartData] = useState<{mes: string; receita: number; despesa: number; lucro: number}[]>([]);

  const [formRec, setFormRec] = useState({ descricao: '', valor: '', categoria: 'servico', data: new Date().toISOString().split('T')[0], status: 'recebido', cliente_id: '', nota_fiscal: '', observacoes: '' });
  const [formDesp, setFormDesp] = useState({ descricao: '', valor: '', categoria: 'outros', data: new Date().toISOString().split('T')[0], recorrente: false, status: 'pago', observacoes: '' });
  const [formCli, setFormCli] = useState({ nome: '', email: '', telefone: '', empresa: '', status: 'ativo', valor_contrato: '', observacoes: '' });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const [r, d, c] = await Promise.all([
      supabase.from('receitas_pj').select('*, clientes(nome)').eq('user_id', user.id).gte('data', start).lte('data', end).order('data', { ascending: false }),
      supabase.from('despesas_pj').select('*').eq('user_id', user.id).gte('data', start).lte('data', end).order('data', { ascending: false }),
      supabase.from('clientes').select('*').eq('user_id', user.id).order('nome'),
    ]);
    setReceitas(r.data || []);
    setDespesas(d.data || []);
    setClientes(c.data || []);

    const months = [];
    for (let i = 5; i >= 0; i--) {
      const dt = new Date();
      dt.setMonth(dt.getMonth() - i);
      const ms = new Date(dt.getFullYear(), dt.getMonth(), 1).toISOString().split('T')[0];
      const me = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).toISOString().split('T')[0];
      const [mr, md] = await Promise.all([
        supabase.from('receitas_pj').select('valor').eq('user_id', user.id).gte('data', ms).lte('data', me),
        supabase.from('despesas_pj').select('valor').eq('user_id', user.id).gte('data', ms).lte('data', me),
      ]);
      const rec = (mr.data || []).reduce((s, r) => s + Number(r.valor), 0);
      const desp = (md.data || []).reduce((s, d) => s + Number(d.valor), 0);
      months.push({ mes: dt.toLocaleDateString('pt-BR', { month: 'short' }), receita: rec, despesa: desp, lucro: rec - desp });
    }
    setChartData(months);
    setLoading(false);
  }, [start, end]);

  useEffect(() => { loadData(); }, [loadData]);

  async function handleSaveReceita() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setSaving(true);
    await supabase.from('receitas_pj').insert([{ ...formRec, valor: parseFloat(formRec.valor), user_id: user.id, cliente_id: formRec.cliente_id || null }]);
    setModal(null);
    setFormRec({ descricao: '', valor: '', categoria: 'servico', data: new Date().toISOString().split('T')[0], status: 'recebido', cliente_id: '', nota_fiscal: '', observacoes: '' });
    setSaving(false);
    loadData();
  }

  async function handleSaveDespesa() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setSaving(true);
    await supabase.from('despesas_pj').insert([{ ...formDesp, valor: parseFloat(formDesp.valor), user_id: user.id }]);
    setModal(null);
    setSaving(false);
    loadData();
  }

  async function handleSaveCliente() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setSaving(true);
    await supabase.from('clientes').insert([{ ...formCli, valor_contrato: parseFloat(formCli.valor_contrato || '0'), user_id: user.id }]);
    setModal(null);
    setFormCli({ nome: '', email: '', telefone: '', empresa: '', status: 'ativo', valor_contrato: '', observacoes: '' });
    setSaving(false);
    loadData();
  }

  async function handleDeleteCliente(id: string) {
    await supabase.from('clientes').delete().eq('id', id);
    loadData();
  }

  const totalReceitas = receitas.reduce((s, r) => s + Number(r.valor), 0);
  const totalDespesas = despesas.reduce((s, d) => s + Number(d.valor), 0);
  const lucro = totalReceitas - totalDespesas;
  const ticketMedio = receitas.length > 0 ? totalReceitas / receitas.length : 0;
  const clientesAtivos = clientes.filter(c => c.status === 'ativo').length;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Financeiro Empresarial</h1>
          <p className="text-sm text-text-muted mt-0.5 capitalize">{label}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setModal('receita')} className="btn-primary">+ Receita</button>
          <button onClick={() => setModal('despesa')} className="btn-secondary">+ Despesa</button>
          <button onClick={() => setModal('cliente')} className="btn-ghost">+ Cliente</button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="stat-card">
          <p className="section-title">Faturamento</p>
          <p className="text-xl font-semibold text-accent-blue">{formatCurrency(totalReceitas)}</p>
        </div>
        <div className="stat-card">
          <p className="section-title">Despesas</p>
          <p className="text-xl font-semibold text-accent-red">{formatCurrency(totalDespesas)}</p>
        </div>
        <div className="stat-card">
          <p className="section-title">Lucro Líquido</p>
          <p className={`text-xl font-semibold ${lucro >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>{formatCurrency(lucro)}</p>
        </div>
        <div className="stat-card">
          <p className="section-title">Ticket Médio</p>
          <p className="text-xl font-semibold text-accent-amber">{formatCurrency(ticketMedio)}</p>
        </div>
        <div className="stat-card">
          <p className="section-title">Clientes Ativos</p>
          <p className="text-xl font-semibold text-accent-purple">{clientesAtivos}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <p className="text-sm font-semibold text-text-primary mb-4">Faturamento vs. Despesas</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E2840" vertical={false}/>
              <XAxis dataKey="mes" tick={{ fill: '#4A5878', fontSize: 11 }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fill: '#4A5878', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`}/>
              <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ background: '#111520', border: '1px solid #1E2840', borderRadius: 12 }}/>
              <Bar dataKey="receita" name="Receita" fill="#3B82F6" radius={[4,4,0,0]}/>
              <Bar dataKey="despesa" name="Despesa" fill="#EF4444" radius={[4,4,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card p-5">
          <p className="text-sm font-semibold text-text-primary mb-4">Evolução do Lucro</p>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E2840" vertical={false}/>
              <XAxis dataKey="mes" tick={{ fill: '#4A5878', fontSize: 11 }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fill: '#4A5878', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`}/>
              <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ background: '#111520', border: '1px solid #1E2840', borderRadius: 12 }}/>
              <Line type="monotone" dataKey="lucro" name="Lucro" stroke="#10B981" strokeWidth={2.5} dot={{ fill: '#10B981', r: 3 }}/>
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tabs */}
      <div className="card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex gap-1 bg-surface-3 rounded-xl p-1">
            {(['receitas', 'despesas', 'clientes'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all capitalize ${tab === t ? 'bg-surface-5 text-text-primary' : 'text-text-muted hover:text-text-secondary'}`}>
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="px-5 py-4">
          {tab === 'receitas' && (
            <TransactionTable
              rows={receitas.map(r => ({ id: r.id, descricao: r.descricao, valor: r.valor, data: r.data, categoria: r.categoria, tipo: 'receita', badge: (r.clientes as any)?.nome }))}
              onDelete={(id) => supabase.from('receitas_pj').delete().eq('id', id).then(() => loadData())}
              loading={loading}
            />
          )}
          {tab === 'despesas' && (
            <TransactionTable
              rows={despesas.map(d => ({ id: d.id, descricao: d.descricao, valor: d.valor, data: d.data, categoria: d.categoria, tipo: 'despesa', badge: d.recorrente ? 'Recorrente' : undefined }))}
              onDelete={(id) => supabase.from('despesas_pj').delete().eq('id', id).then(() => loadData())}
              loading={loading}
            />
          )}
          {tab === 'clientes' && (
            <div className="space-y-2">
              {clientes.length === 0 ? (
                <div className="py-16 text-center text-sm text-text-muted">Nenhum cliente cadastrado</div>
              ) : (
                clientes.map(c => (
                  <div key={c.id} className="flex items-center justify-between py-3 px-3 rounded-xl hover:bg-surface-3 group transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-accent-blue/10 flex items-center justify-center">
                        <span className="text-xs font-semibold text-accent-blue">{c.nome[0].toUpperCase()}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-text-primary">{c.nome}</p>
                        <p className="text-xs text-text-muted">{c.email || c.empresa || '—'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`badge ${c.status === 'ativo' ? 'bg-accent-green/10 text-accent-green' : c.status === 'prospecto' ? 'bg-accent-amber/10 text-accent-amber' : 'bg-surface-4 text-text-muted'}`}>
                        {c.status}
                      </span>
                      {c.valor_contrato > 0 && <span className="text-sm font-medium text-text-secondary">{formatCurrency(c.valor_contrato)}</span>}
                      <button onClick={() => handleDeleteCliente(c.id)} className="opacity-0 group-hover:opacity-100 btn-danger !px-2 !py-1 text-xs">
                        Remover
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal Receita */}
      <Modal open={modal === 'receita'} onClose={() => setModal(null)} title="Nova Receita">
        <div className="space-y-4">
          <div><label className="label">Descrição</label><input className="input" placeholder="Serviço prestado..." value={formRec.descricao} onChange={e => setFormRec(p => ({ ...p, descricao: e.target.value }))}/></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Valor (R$)</label><input className="input" type="number" min="0" step="0.01" value={formRec.valor} onChange={e => setFormRec(p => ({ ...p, valor: e.target.value }))}/></div>
            <div><label className="label">Data</label><input className="input" type="date" value={formRec.data} onChange={e => setFormRec(p => ({ ...p, data: e.target.value }))}/></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Categoria</label>
              <select className="select" value={formRec.categoria} onChange={e => setFormRec(p => ({ ...p, categoria: e.target.value }))}>
                {Object.entries(CAT_RECEITA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select className="select" value={formRec.status} onChange={e => setFormRec(p => ({ ...p, status: e.target.value }))}>
                <option value="recebido">Recebido</option>
                <option value="pendente">Pendente</option>
                <option value="atrasado">Atrasado</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Cliente (opcional)</label>
            <select className="select" value={formRec.cliente_id} onChange={e => setFormRec(p => ({ ...p, cliente_id: e.target.value }))}>
              <option value="">Sem vínculo</option>
              {clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </div>
          <div className="flex gap-2 pt-2">
            <button className="btn-secondary flex-1" onClick={() => setModal(null)}>Cancelar</button>
            <button className="btn-primary flex-1" onClick={handleSaveReceita} disabled={saving || !formRec.descricao || !formRec.valor}>
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Despesa */}
      <Modal open={modal === 'despesa'} onClose={() => setModal(null)} title="Nova Despesa">
        <div className="space-y-4">
          <div><label className="label">Descrição</label><input className="input" placeholder="Ex: Plano de marketing..." value={formDesp.descricao} onChange={e => setFormDesp(p => ({ ...p, descricao: e.target.value }))}/></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Valor (R$)</label><input className="input" type="number" min="0" step="0.01" value={formDesp.valor} onChange={e => setFormDesp(p => ({ ...p, valor: e.target.value }))}/></div>
            <div><label className="label">Data</label><input className="input" type="date" value={formDesp.data} onChange={e => setFormDesp(p => ({ ...p, data: e.target.value }))}/></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Categoria</label>
              <select className="select" value={formDesp.categoria} onChange={e => setFormDesp(p => ({ ...p, categoria: e.target.value }))}>
                {Object.entries(CAT_DESPESA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select className="select" value={formDesp.status} onChange={e => setFormDesp(p => ({ ...p, status: e.target.value }))}>
                <option value="pago">Pago</option>
                <option value="pendente">Pendente</option>
                <option value="atrasado">Atrasado</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
            <input type="checkbox" className="accent-accent-blue" checked={formDesp.recorrente} onChange={e => setFormDesp(p => ({ ...p, recorrente: e.target.checked }))}/>
            Recorrente
          </label>
          <div className="flex gap-2 pt-2">
            <button className="btn-secondary flex-1" onClick={() => setModal(null)}>Cancelar</button>
            <button className="btn-primary flex-1" onClick={handleSaveDespesa} disabled={saving || !formDesp.descricao || !formDesp.valor}>
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Cliente */}
      <Modal open={modal === 'cliente'} onClose={() => setModal(null)} title="Novo Cliente">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Nome *</label><input className="input" placeholder="Nome do cliente" value={formCli.nome} onChange={e => setFormCli(p => ({ ...p, nome: e.target.value }))}/></div>
            <div><label className="label">Empresa</label><input className="input" placeholder="Nome da empresa" value={formCli.empresa} onChange={e => setFormCli(p => ({ ...p, empresa: e.target.value }))}/></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">E-mail</label><input className="input" type="email" placeholder="email@empresa.com" value={formCli.email} onChange={e => setFormCli(p => ({ ...p, email: e.target.value }))}/></div>
            <div><label className="label">Telefone</label><input className="input" placeholder="(21) 99999-9999" value={formCli.telefone} onChange={e => setFormCli(p => ({ ...p, telefone: e.target.value }))}/></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Status</label>
              <select className="select" value={formCli.status} onChange={e => setFormCli(p => ({ ...p, status: e.target.value }))}>
                <option value="ativo">Ativo</option>
                <option value="prospecto">Prospecto</option>
                <option value="inativo">Inativo</option>
              </select>
            </div>
            <div><label className="label">Valor do Contrato</label><input className="input" type="number" min="0" step="0.01" placeholder="0,00" value={formCli.valor_contrato} onChange={e => setFormCli(p => ({ ...p, valor_contrato: e.target.value }))}/></div>
          </div>
          <div className="flex gap-2 pt-2">
            <button className="btn-secondary flex-1" onClick={() => setModal(null)}>Cancelar</button>
            <button className="btn-primary flex-1" onClick={handleSaveCliente} disabled={saving || !formCli.nome}>
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
