'use client';
import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import type { Tarefa, Cliente } from '@/types';

const STATUS_CONFIG: Record<string, { label: string; color: string; border: string }> = {
  pendente: { label: 'Pendente', color: 'text-text-secondary', border: 'border-border' },
  em_andamento: { label: 'Em andamento', color: 'text-accent-blue', border: 'border-accent-blue/30' },
  concluido: { label: 'Concluído', color: 'text-accent-green', border: 'border-accent-green/30' },
};

const PRIORIDADE_CONFIG: Record<string, { label: string; color: string; dot: string }> = {
  baixa: { label: 'Baixa', color: 'text-text-muted', dot: 'bg-text-muted' },
  media: { label: 'Média', color: 'text-accent-blue', dot: 'bg-accent-blue' },
  alta: { label: 'Alta', color: 'text-accent-amber', dot: 'bg-accent-amber' },
  urgente: { label: 'Urgente', color: 'text-accent-red', dot: 'bg-accent-red' },
};

export default function TarefasPage() {
  const supabase = createClient();
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [clientes, setClientes] = useState<Pick<Cliente, 'id' | 'nome'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [view, setView] = useState<'kanban' | 'lista'>('kanban');
  const [filter, setFilter] = useState<string>('');

  const [form, setForm] = useState({ titulo: '', descricao: '', status: 'pendente', prioridade: 'media', prazo: '', cliente_id: '' });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [t, c] = await Promise.all([
      supabase.from('tarefas').select('*, clientes(nome)').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('clientes').select('id, nome').eq('user_id', user.id).eq('status', 'ativo'),
    ]);
    setTarefas(t.data || []);
    setClientes(c.data || []);
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  async function handleSave() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setSaving(true);
    await supabase.from('tarefas').insert([{ ...form, user_id: user.id, cliente_id: form.cliente_id || null, prazo: form.prazo || null }]);
    setModal(false);
    setForm({ titulo: '', descricao: '', status: 'pendente', prioridade: 'media', prazo: '', cliente_id: '' });
    setSaving(false);
    loadData();
  }

  async function updateStatus(id: string, status: string) {
    await supabase.from('tarefas').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
    loadData();
  }

  async function handleDelete(id: string) {
    await supabase.from('tarefas').delete().eq('id', id);
    loadData();
  }

  const filtered = filter ? tarefas.filter(t => t.prioridade === filter || t.status === filter) : tarefas;

  const kanbanCols = ['pendente', 'em_andamento', 'concluido'] as const;

  const counts = {
    pendente: tarefas.filter(t => t.status === 'pendente').length,
    em_andamento: tarefas.filter(t => t.status === 'em_andamento').length,
    concluido: tarefas.filter(t => t.status === 'concluido').length,
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Tarefas</h1>
          <p className="text-sm text-text-muted mt-0.5">{tarefas.length} tarefas no total</p>
        </div>
        <div className="flex gap-2">
          <div className="flex gap-1 bg-surface-2 border border-border rounded-xl p-1">
            {(['kanban', 'lista'] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all capitalize ${view === v ? 'bg-surface-4 text-text-primary' : 'text-text-muted hover:text-text-secondary'}`}>
                {v === 'kanban' ? 'Kanban' : 'Lista'}
              </button>
            ))}
          </div>
          <button onClick={() => setModal(true)} className="btn-primary">+ Tarefa</button>
        </div>
      </div>

      {/* Stats rápidas */}
      <div className="grid grid-cols-3 gap-3">
        {kanbanCols.map(s => (
          <div key={s} className="stat-card">
            <p className="section-title">{STATUS_CONFIG[s].label}</p>
            <p className={`text-2xl font-semibold ${STATUS_CONFIG[s].color}`}>{counts[s]}</p>
          </div>
        ))}
      </div>

      {view === 'kanban' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {kanbanCols.map(status => {
            const colTarefas = filtered.filter(t => t.status === status);
            return (
              <div key={status} className={`rounded-2xl border p-4 space-y-2 ${STATUS_CONFIG[status].border} bg-surface-1`}>
                <div className="flex items-center justify-between mb-3">
                  <p className={`text-sm font-semibold ${STATUS_CONFIG[status].color}`}>{STATUS_CONFIG[status].label}</p>
                  <span className="badge bg-surface-4 text-text-muted">{colTarefas.length}</span>
                </div>
                {colTarefas.length === 0 && (
                  <p className="text-xs text-text-dim py-4 text-center">Vazio</p>
                )}
                {colTarefas.map(t => (
                  <div key={t.id} className="card-hover p-3 cursor-default group">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-text-primary leading-snug">{t.titulo}</p>
                      <button onClick={() => handleDelete(t.id)} className="opacity-0 group-hover:opacity-100 flex-shrink-0 text-text-muted hover:text-accent-red transition-all">
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
                      </button>
                    </div>
                    {t.descricao && <p className="text-xs text-text-muted mt-1 line-clamp-2">{t.descricao}</p>}
                    <div className="flex items-center justify-between mt-2.5 flex-wrap gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <div className={`w-1.5 h-1.5 rounded-full ${PRIORIDADE_CONFIG[t.prioridade]?.dot}`} />
                        <span className={`text-xs font-medium ${PRIORIDADE_CONFIG[t.prioridade]?.color}`}>{PRIORIDADE_CONFIG[t.prioridade]?.label}</span>
                      </div>
                      {t.prazo && <span className="text-xs text-text-muted">{formatDate(t.prazo)}</span>}
                    </div>
                    {(t.clientes as any)?.nome && (
                      <p className="text-xs text-text-muted mt-1.5 border-t border-border pt-1.5">{(t.clientes as any).nome}</p>
                    )}
                    {/* Move actions */}
                    <div className="flex gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {status !== 'pendente' && <button onClick={() => updateStatus(t.id, 'pendente')} className="btn-ghost !px-2 !py-0.5 !text-xs">← Pendente</button>}
                      {status === 'pendente' && <button onClick={() => updateStatus(t.id, 'em_andamento')} className="btn-ghost !px-2 !py-0.5 !text-xs text-accent-blue">Iniciar →</button>}
                      {status === 'em_andamento' && <button onClick={() => updateStatus(t.id, 'concluido')} className="btn-ghost !px-2 !py-0.5 !text-xs text-accent-green">Concluir ✓</button>}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <div className="px-5 py-4 border-b border-border flex items-center gap-3">
            {['', 'urgente', 'alta', 'media', 'baixa'].map(f => (
              <button key={f} onClick={() => setFilter(f)} className={`badge cursor-pointer transition-all ${
                filter === f
                  ? f === 'urgente' ? 'bg-accent-red/20 text-accent-red' :
                    f === 'alta' ? 'bg-accent-amber/20 text-accent-amber' :
                    f === 'media' ? 'bg-accent-blue/20 text-accent-blue' :
                    f === 'baixa' ? 'bg-surface-5 text-text-secondary' :
                    'bg-surface-5 text-text-primary'
                  : 'bg-surface-3 text-text-muted hover:text-text-secondary'
              }`}>
                {f === '' ? 'Todas' : PRIORIDADE_CONFIG[f]?.label}
              </button>
            ))}
          </div>
          <div className="divide-y divide-border/50">
            {loading ? <div className="p-8 text-center text-text-muted">Carregando...</div> :
            filtered.length === 0 ? <div className="p-12 text-center text-text-muted text-sm">Nenhuma tarefa</div> :
            filtered.map(t => (
              <div key={t.id} className="px-5 py-3.5 flex items-center gap-4 hover:bg-surface-3/50 group transition-colors">
                <button
                  onClick={() => updateStatus(t.id, t.status === 'concluido' ? 'pendente' : t.status === 'pendente' ? 'em_andamento' : 'concluido')}
                  className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all ${
                    t.status === 'concluido' ? 'bg-accent-green border-accent-green' :
                    t.status === 'em_andamento' ? 'border-accent-blue' :
                    'border-border hover:border-accent-blue'
                  }`}
                >
                  {t.status === 'concluido' && <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 5l2.5 2.5L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${t.status === 'concluido' ? 'line-through text-text-muted' : 'text-text-primary'}`}>{t.titulo}</p>
                  {t.descricao && <p className="text-xs text-text-muted mt-0.5 truncate">{t.descricao}</p>}
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <div className="flex items-center gap-1">
                    <div className={`w-1.5 h-1.5 rounded-full ${PRIORIDADE_CONFIG[t.prioridade]?.dot}`} />
                    <span className={`text-xs ${PRIORIDADE_CONFIG[t.prioridade]?.color}`}>{PRIORIDADE_CONFIG[t.prioridade]?.label}</span>
                  </div>
                  {t.prazo && <span className="text-xs text-text-muted">{formatDate(t.prazo)}</span>}
                  <span className={`badge ${STATUS_CONFIG[t.status]?.color} bg-surface-3`}>{STATUS_CONFIG[t.status]?.label}</span>
                  <button onClick={() => handleDelete(t.id)} className="opacity-0 group-hover:opacity-100 text-text-muted hover:text-accent-red transition-all">×</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="Nova Tarefa">
        <div className="space-y-4">
          <div><label className="label">Título *</label><input className="input" placeholder="Descrição da tarefa" value={form.titulo} onChange={e => setForm(p => ({ ...p, titulo: e.target.value }))}/></div>
          <div><label className="label">Descrição</label><textarea className="input resize-none h-16" placeholder="Detalhes opcionais..." value={form.descricao} onChange={e => setForm(p => ({ ...p, descricao: e.target.value }))}/></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Prioridade</label>
              <select className="select" value={form.prioridade} onChange={e => setForm(p => ({ ...p, prioridade: e.target.value }))}>
                <option value="baixa">Baixa</option>
                <option value="media">Média</option>
                <option value="alta">Alta</option>
                <option value="urgente">Urgente</option>
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select className="select" value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value }))}>
                <option value="pendente">Pendente</option>
                <option value="em_andamento">Em andamento</option>
                <option value="concluido">Concluído</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Prazo</label><input className="input" type="date" value={form.prazo} onChange={e => setForm(p => ({ ...p, prazo: e.target.value }))}/></div>
            <div>
              <label className="label">Cliente</label>
              <select className="select" value={form.cliente_id} onChange={e => setForm(p => ({ ...p, cliente_id: e.target.value }))}>
                <option value="">Sem vínculo</option>
                {clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button className="btn-secondary flex-1" onClick={() => setModal(false)}>Cancelar</button>
            <button className="btn-primary flex-1" onClick={handleSave} disabled={saving || !form.titulo}>
              {saving ? 'Salvando...' : 'Criar tarefa'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
