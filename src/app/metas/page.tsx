'use client';
import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatCurrency, formatDate, getPercentage } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import type { Meta } from '@/types';

const TIPO_LABELS: Record<string, string> = {
  financeiro: 'Financeiro', clientes: 'Clientes', economia: 'Economia', investimento: 'Investimento', outros: 'Outros'
};

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  ativa: { label: 'Ativa', color: 'text-accent-blue' },
  concluida: { label: 'Concluída', color: 'text-accent-green' },
  pausada: { label: 'Pausada', color: 'text-text-muted' },
};

const ESCOPO_CONFIG: Record<string, { label: string; color: string }> = {
  pf: { label: 'Pessoal', color: 'text-accent-purple' },
  pj: { label: 'Empresarial', color: 'text-accent-blue' },
};

function ProgressBar({ value, color = 'blue' }: { value: number; color?: string }) {
  const colors: Record<string, string> = {
    blue: 'bg-accent-blue', green: 'bg-accent-green', amber: 'bg-accent-amber', red: 'bg-accent-red', purple: 'bg-accent-purple'
  };
  const gradients: Record<string, string> = {
    blue: 'from-accent-blue to-blue-400', green: 'from-accent-green to-emerald-400',
    amber: 'from-accent-amber to-yellow-400', red: 'from-accent-red to-rose-400',
    purple: 'from-accent-purple to-violet-400'
  };
  return (
    <div className="w-full h-1.5 bg-surface-4 rounded-full overflow-hidden">
      <div
        className={`h-full bg-gradient-to-r ${gradients[color] || gradients.blue} rounded-full transition-all duration-700`}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

export default function MetasPage() {
  const supabase = createClient();
  const [metas, setMetas] = useState<Meta[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<'criar' | 'atualizar' | null>(null);
  const [selectedMeta, setSelectedMeta] = useState<Meta | null>(null);
  const [filter, setFilter] = useState<'todas' | 'pf' | 'pj' | 'ativa' | 'concluida'>('todas');

  const [form, setForm] = useState({ titulo: '', descricao: '', tipo: 'financeiro', escopo: 'pj', valor_alvo: '', valor_atual: '0', prazo: '', status: 'ativa' });
  const [updateValue, setUpdateValue] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('metas').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setMetas(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  async function handleSave() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setSaving(true);
    await supabase.from('metas').insert([{ ...form, valor_alvo: parseFloat(form.valor_alvo), valor_atual: parseFloat(form.valor_atual || '0'), user_id: user.id, prazo: form.prazo || null }]);
    setModal(null);
    setForm({ titulo: '', descricao: '', tipo: 'financeiro', escopo: 'pj', valor_alvo: '', valor_atual: '0', prazo: '', status: 'ativa' });
    setSaving(false);
    loadData();
  }

  async function handleUpdateProgress() {
    if (!selectedMeta) return;
    setSaving(true);
    const novoValor = parseFloat(updateValue);
    const status = novoValor >= selectedMeta.valor_alvo ? 'concluida' : selectedMeta.status;
    await supabase.from('metas').update({ valor_atual: novoValor, status, updated_at: new Date().toISOString() }).eq('id', selectedMeta.id);
    setModal(null);
    setSelectedMeta(null);
    setUpdateValue('');
    setSaving(false);
    loadData();
  }

  async function handleDelete(id: string) {
    await supabase.from('metas').delete().eq('id', id);
    loadData();
  }

  async function toggleStatus(meta: Meta) {
    const newStatus = meta.status === 'ativa' ? 'pausada' : 'ativa';
    await supabase.from('metas').update({ status: newStatus }).eq('id', meta.id);
    loadData();
  }

  const filtered = metas.filter(m => {
    if (filter === 'todas') return true;
    if (filter === 'pf' || filter === 'pj') return m.escopo === filter;
    return m.status === filter;
  });

  const totalAlvo = metas.filter(m => m.status === 'ativa').reduce((s, m) => s + Number(m.valor_alvo), 0);
  const totalAtual = metas.filter(m => m.status === 'ativa').reduce((s, m) => s + Number(m.valor_atual), 0);
  const metasConcluidas = metas.filter(m => m.status === 'concluida').length;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Metas</h1>
          <p className="text-sm text-text-muted mt-0.5">{metas.length} metas cadastradas</p>
        </div>
        <button onClick={() => setModal('criar')} className="btn-primary">+ Nova Meta</button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="stat-card">
          <p className="section-title">Progresso Geral</p>
          <p className="text-2xl font-semibold text-accent-blue">{getPercentage(totalAtual, totalAlvo)}%</p>
          <ProgressBar value={getPercentage(totalAtual, totalAlvo)} />
        </div>
        <div className="stat-card">
          <p className="section-title">Total Alcançado</p>
          <p className="text-2xl font-semibold text-accent-green">{formatCurrency(totalAtual)}</p>
          <p className="text-xs text-text-muted">de {formatCurrency(totalAlvo)}</p>
        </div>
        <div className="stat-card">
          <p className="section-title">Concluídas</p>
          <p className="text-2xl font-semibold text-accent-amber">{metasConcluidas}</p>
          <p className="text-xs text-text-muted">de {metas.length} metas</p>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex gap-2 flex-wrap">
        {(['todas', 'pj', 'pf', 'ativa', 'concluida'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)} className={`badge cursor-pointer capitalize transition-all ${
            filter === f ? 'bg-accent-blue/20 text-accent-blue border border-accent-blue/30' : 'bg-surface-3 text-text-muted hover:text-text-secondary'
          }`}>
            {f === 'todas' ? 'Todas' : f === 'pf' ? 'Pessoal' : f === 'pj' ? 'Empresarial' : f === 'ativa' ? 'Ativas' : 'Concluídas'}
          </button>
        ))}
      </div>

      {/* Grid de metas */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-40 bg-surface-3 rounded-2xl animate-pulse"/>)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card py-20 text-center">
          <p className="text-text-muted text-sm">Nenhuma meta encontrada</p>
          <p className="text-text-dim text-xs mt-1">Crie sua primeira meta usando o botão acima</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map(meta => {
            const pct = getPercentage(Number(meta.valor_atual), Number(meta.valor_alvo));
            const barColor = meta.status === 'concluida' ? 'green' : pct >= 75 ? 'green' : pct >= 40 ? 'blue' : 'amber';
            return (
              <div key={meta.id} className={`card p-5 space-y-4 ${meta.status === 'concluida' ? 'opacity-75' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`badge bg-surface-4 ${ESCOPO_CONFIG[meta.escopo]?.color}`}>{ESCOPO_CONFIG[meta.escopo]?.label}</span>
                      <span className="badge bg-surface-4 text-text-muted">{TIPO_LABELS[meta.tipo]}</span>
                      {meta.status === 'concluida' && <span className="badge bg-accent-green/10 text-accent-green">✓ Concluída</span>}
                      {meta.status === 'pausada' && <span className="badge bg-surface-4 text-text-muted">Pausada</span>}
                    </div>
                    <p className="text-sm font-semibold text-text-primary mt-2">{meta.titulo}</p>
                    {meta.descricao && <p className="text-xs text-text-muted mt-0.5">{meta.descricao}</p>}
                  </div>
                  <button onClick={() => handleDelete(meta.id)} className="text-text-dim hover:text-accent-red transition-colors flex-shrink-0 text-xs">×</button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-text-muted">{formatCurrency(Number(meta.valor_atual))} alcançado</span>
                    <span className={`font-bold text-sm ${barColor === 'green' ? 'text-accent-green' : barColor === 'blue' ? 'text-accent-blue' : 'text-accent-amber'}`}>{pct}%</span>
                  </div>
                  <ProgressBar value={pct} color={barColor} />
                  <div className="flex items-center justify-between text-xs text-text-muted">
                    <span>Meta: {formatCurrency(Number(meta.valor_alvo))}</span>
                    <span>Faltam: {formatCurrency(Math.max(0, Number(meta.valor_alvo) - Number(meta.valor_atual)))}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="text-xs text-text-dim">
                    {meta.prazo ? `Prazo: ${formatDate(meta.prazo)}` : 'Sem prazo definido'}
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => toggleStatus(meta)} className="btn-ghost !px-2 !py-1 !text-xs">
                      {meta.status === 'pausada' ? '▶ Ativar' : '⏸ Pausar'}
                    </button>
                    <button onClick={() => { setSelectedMeta(meta); setUpdateValue(String(meta.valor_atual)); setModal('atualizar'); }} className="btn-secondary !px-3 !py-1 !text-xs">
                      Atualizar
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal criar */}
      <Modal open={modal === 'criar'} onClose={() => setModal(null)} title="Nova Meta">
        <div className="space-y-4">
          <div><label className="label">Título *</label><input className="input" placeholder="Ex: Faturar R$ 50.000 em Janeiro" value={form.titulo} onChange={e => setForm(p => ({ ...p, titulo: e.target.value }))}/></div>
          <div><label className="label">Descrição</label><input className="input" placeholder="Contexto da meta..." value={form.descricao} onChange={e => setForm(p => ({ ...p, descricao: e.target.value }))}/></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Tipo</label>
              <select className="select" value={form.tipo} onChange={e => setForm(p => ({ ...p, tipo: e.target.value }))}>
                {Object.entries(TIPO_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Escopo</label>
              <select className="select" value={form.escopo} onChange={e => setForm(p => ({ ...p, escopo: e.target.value }))}>
                <option value="pj">Empresarial</option>
                <option value="pf">Pessoal</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Valor Alvo (R$) *</label><input className="input" type="number" min="0" step="0.01" placeholder="50000" value={form.valor_alvo} onChange={e => setForm(p => ({ ...p, valor_alvo: e.target.value }))}/></div>
            <div><label className="label">Valor Atual (R$)</label><input className="input" type="number" min="0" step="0.01" placeholder="0" value={form.valor_atual} onChange={e => setForm(p => ({ ...p, valor_atual: e.target.value }))}/></div>
          </div>
          <div><label className="label">Prazo</label><input className="input" type="date" value={form.prazo} onChange={e => setForm(p => ({ ...p, prazo: e.target.value }))}/></div>
          <div className="flex gap-2 pt-2">
            <button className="btn-secondary flex-1" onClick={() => setModal(null)}>Cancelar</button>
            <button className="btn-primary flex-1" onClick={handleSave} disabled={saving || !form.titulo || !form.valor_alvo}>
              {saving ? 'Salvando...' : 'Criar meta'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal atualizar progresso */}
      <Modal open={modal === 'atualizar'} onClose={() => setModal(null)} title="Atualizar Progresso" size="sm">
        <div className="space-y-4">
          {selectedMeta && (
            <>
              <div className="bg-surface-3 rounded-xl p-3">
                <p className="text-sm font-medium text-text-primary">{selectedMeta.titulo}</p>
                <p className="text-xs text-text-muted mt-0.5">Meta: {formatCurrency(Number(selectedMeta.valor_alvo))}</p>
              </div>
              <div>
                <label className="label">Valor atual (R$)</label>
                <input className="input text-lg font-semibold" type="number" min="0" step="0.01" value={updateValue} onChange={e => setUpdateValue(e.target.value)}/>
              </div>
              <p className="text-xs text-text-muted">
                Progresso: {getPercentage(parseFloat(updateValue || '0'), Number(selectedMeta.valor_alvo))}%
                {parseFloat(updateValue || '0') >= Number(selectedMeta.valor_alvo) && ' 🎉 Meta alcançada!'}
              </p>
              <div className="flex gap-2">
                <button className="btn-secondary flex-1" onClick={() => setModal(null)}>Cancelar</button>
                <button className="btn-primary flex-1" onClick={handleUpdateProgress} disabled={saving}>
                  {saving ? 'Salvando...' : 'Atualizar'}
                </button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}
