'use client';
import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import type { Reuniao, Cliente } from '@/types';

const TIPO_LABELS: Record<string, string> = { reuniao: 'Reunião', call: 'Call', apresentacao: 'Apresentação', negociacao: 'Negociação', follow_up: 'Follow-up', outros: 'Outros' };
const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  agendada: { label: 'Agendada', color: 'text-accent-blue bg-accent-blue/10' },
  realizada: { label: 'Realizada', color: 'text-accent-green bg-accent-green/10' },
  cancelada: { label: 'Cancelada', color: 'text-accent-red bg-accent-red/10' },
  remarcada: { label: 'Remarcada', color: 'text-accent-amber bg-accent-amber/10' },
};

const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export default function AgendaPage() {
  const supabase = createClient();
  const [reunioes, setReunioes] = useState<Reuniao[]>([]);
  const [clientes, setClientes] = useState<Pick<Cliente, 'id' | 'nome'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [view, setView] = useState<'calendario' | 'lista'>('calendario');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const [form, setForm] = useState({ titulo: '', cliente_id: '', tipo: 'reuniao', data: new Date().toISOString().split('T')[0], hora_inicio: '09:00', hora_fim: '10:00', link_reuniao: '', status: 'agendada', observacoes: '' });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const [r, c] = await Promise.all([
      supabase.from('reunioes').select('*, clientes(nome)').eq('user_id', user.id).gte('data', `${year}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-01`).lte('data', new Date(year, currentDate.getMonth() + 1, 0).toISOString().split('T')[0]).order('data').order('hora_inicio'),
      supabase.from('clientes').select('id, nome').eq('user_id', user.id).eq('status', 'ativo'),
    ]);
    setReunioes(r.data || []);
    setClientes(c.data || []);
    setLoading(false);
  }, [currentDate]);

  useEffect(() => { loadData(); }, [loadData]);

  async function handleSave() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setSaving(true);
    await supabase.from('reunioes').insert([{ ...form, user_id: user.id, cliente_id: form.cliente_id || null }]);
    setModal(false);
    setForm({ titulo: '', cliente_id: '', tipo: 'reuniao', data: new Date().toISOString().split('T')[0], hora_inicio: '09:00', hora_fim: '10:00', link_reuniao: '', status: 'agendada', observacoes: '' });
    setSaving(false);
    loadData();
  }

  async function handleDelete(id: string) {
    await supabase.from('reunioes').delete().eq('id', id);
    loadData();
  }

  async function updateStatus(id: string, status: string) {
    await supabase.from('reunioes').update({ status }).eq('id', id);
    loadData();
  }

  // Calendar logic
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();

  const getReunioesByDay = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return reunioes.filter(r => r.data === dateStr);
  };

  const selectedReunioes = selectedDay ? getReunioesByDay(selectedDay) : [];

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Agenda</h1>
          <p className="text-sm text-text-muted mt-0.5">{MONTHS[month]} {year}</p>
        </div>
        <div className="flex gap-2">
          <div className="flex gap-1 bg-surface-2 border border-border rounded-xl p-1">
            {(['calendario', 'lista'] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all capitalize ${view === v ? 'bg-surface-4 text-text-primary' : 'text-text-muted hover:text-text-secondary'}`}>
                {v === 'calendario' ? 'Calendário' : 'Lista'}
              </button>
            ))}
          </div>
          <button onClick={() => setModal(true)} className="btn-primary">+ Reunião</button>
        </div>
      </div>

      {view === 'calendario' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Calendário */}
          <div className="card p-5 lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-text-primary">{MONTHS[month]} {year}</h2>
              <div className="flex gap-1">
                <button onClick={() => setCurrentDate(new Date(year, month - 1))} className="btn-ghost !px-2 !py-1 text-xs">←</button>
                <button onClick={() => setCurrentDate(new Date())} className="btn-ghost !px-2 !py-1 text-xs">Hoje</button>
                <button onClick={() => setCurrentDate(new Date(year, month + 1))} className="btn-ghost !px-2 !py-1 text-xs">→</button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-2">
              {DAYS.map(d => <div key={d} className="text-center text-xs text-text-muted py-1 font-medium">{d}</div>)}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {[...Array(firstDay)].map((_, i) => <div key={`e-${i}`} />)}
              {[...Array(daysInMonth)].map((_, i) => {
                const day = i + 1;
                const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
                const isSelected = selectedDay === day;
                const dayReunioes = getReunioesByDay(day);
                return (
                  <button
                    key={day}
                    onClick={() => setSelectedDay(isSelected ? null : day)}
                    className={`relative aspect-square rounded-xl text-sm font-medium transition-all flex flex-col items-center justify-start pt-1.5 gap-0.5 ${
                      isToday ? 'bg-accent-blue text-white' :
                      isSelected ? 'bg-surface-4 text-text-primary ring-1 ring-accent-blue/40' :
                      'text-text-secondary hover:bg-surface-3 hover:text-text-primary'
                    }`}
                  >
                    {day}
                    {dayReunioes.length > 0 && (
                      <div className={`flex gap-0.5 ${isToday ? 'opacity-70' : ''}`}>
                        {dayReunioes.slice(0, 3).map((r, idx) => (
                          <div key={idx} className={`w-1 h-1 rounded-full ${
                            r.status === 'realizada' ? 'bg-accent-green' :
                            r.status === 'cancelada' ? 'bg-accent-red' :
                            isToday ? 'bg-white/70' : 'bg-accent-blue'
                          }`} />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detalhe do dia */}
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-text-primary mb-4">
              {selectedDay ? `${selectedDay} de ${MONTHS[month]}` : 'Selecione um dia'}
            </h3>
            <div className="space-y-2">
              {selectedDay && selectedReunioes.length === 0 && (
                <p className="text-sm text-text-muted py-4 text-center">Nenhuma reunião neste dia</p>
              )}
              {selectedReunioes.map(r => (
                <div key={r.id} className="p-3 bg-surface-3 rounded-xl border border-border/50">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-text-primary">{r.titulo}</p>
                      {(r.clientes as any)?.nome && <p className="text-xs text-text-muted mt-0.5">{(r.clientes as any).nome}</p>}
                    </div>
                    <span className={`badge text-xs ${STATUS_CONFIG[r.status]?.color}`}>{STATUS_CONFIG[r.status]?.label}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-text-muted">
                    <span>🕐 {r.hora_inicio}{r.hora_fim ? ` – ${r.hora_fim}` : ''}</span>
                    <span>{TIPO_LABELS[r.tipo]}</span>
                  </div>
                  {r.link_reuniao && (
                    <a href={r.link_reuniao} target="_blank" rel="noopener noreferrer" className="text-xs text-accent-blue hover:underline mt-1 block">
                      Abrir link →
                    </a>
                  )}
                  <div className="flex gap-1.5 mt-2">
                    {r.status === 'agendada' && (
                      <button onClick={() => updateStatus(r.id, 'realizada')} className="btn-ghost !px-2 !py-1 !text-xs text-accent-green">✓ Realizada</button>
                    )}
                    <button onClick={() => handleDelete(r.id)} className="btn-ghost !px-2 !py-1 !text-xs text-accent-red">Excluir</button>
                  </div>
                </div>
              ))}
              {!selectedDay && (
                <div className="py-8 text-center text-text-dim text-xs">
                  Clique em um dia para ver as reuniões
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="px-5 py-4 border-b border-border">
            <p className="text-sm font-semibold text-text-primary">{reunioes.length} reuniões em {MONTHS[month]}</p>
          </div>
          <div className="divide-y divide-border/50">
            {loading ? (
              <div className="p-8 text-center text-text-muted text-sm">Carregando...</div>
            ) : reunioes.length === 0 ? (
              <div className="p-16 text-center text-text-muted text-sm">Nenhuma reunião neste mês</div>
            ) : (
              reunioes.map(r => (
                <div key={r.id} className="px-5 py-4 flex items-center justify-between hover:bg-surface-3/50 group transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="text-center w-10">
                      <p className="text-xs text-text-muted">{new Date(r.data + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'short' })}</p>
                      <p className="text-lg font-bold text-text-primary leading-none">{new Date(r.data + 'T00:00:00').getDate()}</p>
                    </div>
                    <div className="w-px h-10 bg-border" />
                    <div>
                      <p className="text-sm font-medium text-text-primary">{r.titulo}</p>
                      <p className="text-xs text-text-muted mt-0.5">{r.hora_inicio} · {TIPO_LABELS[r.tipo]} {(r.clientes as any)?.nome ? `· ${(r.clientes as any).nome}` : ''}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`badge ${STATUS_CONFIG[r.status]?.color}`}>{STATUS_CONFIG[r.status]?.label}</span>
                    {r.link_reuniao && (
                      <a href={r.link_reuniao} target="_blank" rel="noopener noreferrer" className="btn-ghost !px-2 !py-1 text-xs">Link</a>
                    )}
                    <button onClick={() => handleDelete(r.id)} className="opacity-0 group-hover:opacity-100 btn-ghost !px-2 !py-1 text-xs text-accent-red">×</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title="Nova Reunião">
        <div className="space-y-4">
          <div><label className="label">Título *</label><input className="input" placeholder="Ex: Apresentação de proposta" value={form.titulo} onChange={e => setForm(p => ({ ...p, titulo: e.target.value }))}/></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Tipo</label>
              <select className="select" value={form.tipo} onChange={e => setForm(p => ({ ...p, tipo: e.target.value }))}>
                {Object.entries(TIPO_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Cliente</label>
              <select className="select" value={form.cliente_id} onChange={e => setForm(p => ({ ...p, cliente_id: e.target.value }))}>
                <option value="">Sem vínculo</option>
                {clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="label">Data</label><input className="input" type="date" value={form.data} onChange={e => setForm(p => ({ ...p, data: e.target.value }))}/></div>
            <div><label className="label">Início</label><input className="input" type="time" value={form.hora_inicio} onChange={e => setForm(p => ({ ...p, hora_inicio: e.target.value }))}/></div>
            <div><label className="label">Fim</label><input className="input" type="time" value={form.hora_fim} onChange={e => setForm(p => ({ ...p, hora_fim: e.target.value }))}/></div>
          </div>
          <div><label className="label">Link da reunião</label><input className="input" type="url" placeholder="https://meet.google.com/..." value={form.link_reuniao} onChange={e => setForm(p => ({ ...p, link_reuniao: e.target.value }))}/></div>
          <div><label className="label">Observações</label><textarea className="input resize-none h-20" placeholder="Pauta, pontos a tratar..." value={form.observacoes} onChange={e => setForm(p => ({ ...p, observacoes: e.target.value }))}/></div>
          <div className="flex gap-2 pt-2">
            <button className="btn-secondary flex-1" onClick={() => setModal(false)}>Cancelar</button>
            <button className="btn-primary flex-1" onClick={handleSave} disabled={saving || !form.titulo}>
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}