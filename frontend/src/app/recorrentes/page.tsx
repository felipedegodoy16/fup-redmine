"use client";

import React, { useEffect, useState, useCallback } from 'react';
import {
    PlusIcon,
    TrashIcon,
    ArrowPathIcon,
    FlagIcon,
    XMarkIcon,
    CalendarDaysIcon,
    CheckIcon,
    Squares2X2Icon,
} from '@heroicons/react/24/outline';
import { fetchRecurringTasks, createRecurringTask, deleteRecurringTask } from '@/lib/api';
import { RecurringTask } from '@/types';

// ─── Config ───────────────────────────────────────────────────────────────────
const PRIORITY_CONFIG = {
    low:    { label: 'Baixa',  color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
    medium: { label: 'Média',  color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
    high:   { label: 'Alta',   color: '#EF4444', bg: 'rgba(239,68,68,0.12)'  },
};

const WEEKDAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const WEEKDAY_FULL   = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

// ─── Form state ───────────────────────────────────────────────────────────────
type Form = {
    title: string;
    description: string;
    priority: 'low' | 'medium' | 'high';
    recurrence_type: 'weekdays' | 'monthdays';
    weekdays: number[];
    monthdays: number[];
};

function emptyForm(): Form {
    return {
        title: '',
        description: '',
        priority: 'medium',
        recurrence_type: 'weekdays',
        weekdays: [],
        monthdays: [],
    };
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function RecorrentesPage() {
    const [tasks,     setTasks]     = useState<RecurringTask[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showForm,  setShowForm]  = useState(false);
    const [form,      setForm]      = useState<Form>(emptyForm());
    const [isSaving,  setIsSaving]  = useState(false);

    const load = useCallback(async () => {
        setIsLoading(true);
        try   { setTasks(await fetchRecurringTasks()); }
        catch (e) { console.error(e); }
        finally { setIsLoading(false); }
    }, []);

    useEffect(() => { load(); }, [load]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title.trim()) return;
        if (form.recurrence_type === 'weekdays'  && form.weekdays.length  === 0) return;
        if (form.recurrence_type === 'monthdays' && form.monthdays.length === 0) return;

        setIsSaving(true);
        try {
            await createRecurringTask({
                title:           form.title.trim(),
                description:     form.description,
                priority:        form.priority,
                recurrence_type: form.recurrence_type,
                weekdays:        form.weekdays,
                monthdays:       form.monthdays,
            });
            setForm(emptyForm());
            setShowForm(false);
            load();
        } catch (e) { console.error(e); }
        finally { setIsSaving(false); }
    };

    const handleDelete = async (id: string, title: string) => {
        if (!confirm(`Excluir a tarefa recorrente "${title}"?\n\nAs tarefas já geradas continuarão existindo.`)) return;
        await deleteRecurringTask(id);
        load();
    };

    const toggleWeekday = (d: number) =>
        setForm(f => ({
            ...f,
            weekdays: f.weekdays.includes(d)
                ? f.weekdays.filter(x => x !== d)
                : [...f.weekdays, d].sort(),
        }));

    const toggleMonthday = (d: number) =>
        setForm(f => ({
            ...f,
            monthdays: f.monthdays.includes(d)
                ? f.monthdays.filter(x => x !== d)
                : [...f.monthdays, d].sort((a, b) => a - b),
        }));

    // ── Helpers to render recurrence label ────────────────────────────────────
    const recurrenceLabel = (rt: RecurringTask) => {
        if (rt.recurrence_type === 'weekdays') {
            if (rt.weekdays.length === 5 && !rt.weekdays.includes(5) && !rt.weekdays.includes(6))
                return 'Dias úteis (Seg – Sex)';
            if (rt.weekdays.length === 7) return 'Todos os dias';
            return rt.weekdays.map(d => WEEKDAY_FULL[d]).join(', ');
        }
        if (rt.recurrence_type === 'monthdays') {
            return `Todo dia ${rt.monthdays.join(', ')} do mês`;
        }
        return '';
    };

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <div style={{ padding: '36px 40px', maxWidth: '860px', margin: '0 auto' }}>

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h1 style={{ margin: 0, fontSize: '28px', fontWeight: 800, color: 'rgb(var(--text-primary))', letterSpacing: '-0.03em' }}>
                        Tarefas Recorrentes
                    </h1>
                    <p style={{ margin: '6px 0 0', fontSize: '14px', color: 'rgb(var(--text-secondary))', maxWidth: '520px', lineHeight: '1.5' }}>
                        Configure templates que geram tarefas automaticamente na sua agenda nos dias escolhidos — sem precisar abrir uma por uma.
                    </p>
                </div>
                <button onClick={() => setShowForm(true)} style={{
                    display: 'flex', alignItems: 'center', gap: '7px',
                    padding: '10px 20px', borderRadius: '12px', fontSize: '14px', fontWeight: 700,
                    background: '#3B82F6', color: '#fff', border: 'none', cursor: 'pointer',
                    boxShadow: '0 3px 10px rgba(59,130,246,0.35)', flexShrink: 0,
                }}>
                    <PlusIcon style={{ width: '18px', height: '18px' }} />
                    Nova Recorrência
                </button>
            </div>

            {/* Info strip */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                background: 'rgba(59,130,246,0.07)', border: '1px solid rgba(59,130,246,0.20)',
                borderRadius: '12px', padding: '12px 16px', marginBottom: '28px',
            }}>
                <ArrowPathIcon style={{ width: '18px', height: '18px', color: '#3B82F6', flexShrink: 0 }} />
                <p style={{ margin: 0, fontSize: '13px', color: 'rgb(var(--text-secondary))', lineHeight: 1.5 }}>
                    As tarefas são geradas <strong>automaticamente</strong> na sua Agenda ao abrir o app no dia correspondente.
                    Você pode editá-las ou concluí-las normalmente — cada dia gera uma instância independente.
                </p>
            </div>

            {/* Modal */}
            {showForm && (
                <div style={{
                    position: 'fixed', inset: 0,
                    background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)',
                    zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px',
                }} onClick={e => { if (e.target === e.currentTarget) setShowForm(false); }}>
                    <form onSubmit={handleSave} style={{
                        width: '100%', maxWidth: '560px',
                        background: 'rgb(var(--bg-secondary))', borderRadius: '20px',
                        border: '1px solid rgb(var(--border-primary))',
                        boxShadow: '0 24px 64px rgba(0,0,0,0.18)', padding: '32px',
                        maxHeight: '90vh', overflowY: 'auto',
                    }}>
                        {/* Form header */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'rgb(var(--text-primary))' }}>
                                Nova Tarefa Recorrente
                            </h2>
                            <button type="button" onClick={() => setShowForm(false)} style={iconBtn}>
                                <XMarkIcon style={{ width: '20px', height: '20px' }} />
                            </button>
                        </div>

                        {/* Title */}
                        <label style={labelStyle}>Título *</label>
                        <input
                            autoFocus type="text"
                            placeholder="Nome da tarefa recorrente..."
                            value={form.title}
                            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                            style={{ ...inputStyle, marginBottom: '16px' }}
                        />

                        {/* Description */}
                        <label style={labelStyle}>Descrição</label>
                        <textarea
                            placeholder="Detalhes ou instruções (opcional)..."
                            value={form.description}
                            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                            rows={2}
                            style={{ ...inputStyle, marginBottom: '16px', resize: 'vertical', lineHeight: 1.5 }}
                        />

                        {/* Priority */}
                        <label style={labelStyle}>Prioridade</label>
                        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
                            {(['low', 'medium', 'high'] as const).map(p => (
                                <button type="button" key={p} onClick={() => setForm(f => ({ ...f, priority: p }))} style={{
                                    flex: 1, padding: '8px', borderRadius: '8px', fontSize: '12px', fontWeight: 700,
                                    cursor: 'pointer', transition: 'all 0.15s',
                                    background: form.priority === p ? PRIORITY_CONFIG[p].bg : 'transparent',
                                    color:      form.priority === p ? PRIORITY_CONFIG[p].color : 'rgb(var(--text-tertiary))',
                                    border: `1px solid ${form.priority === p ? PRIORITY_CONFIG[p].color : 'rgb(var(--border-primary))'}`,
                                }}>{PRIORITY_CONFIG[p].label}</button>
                            ))}
                        </div>

                        {/* Recurrence type */}
                        <label style={labelStyle}>Tipo de recorrência</label>
                        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
                            {([
                                { key: 'weekdays',  label: 'Dias da semana', Icon: CalendarDaysIcon },
                                { key: 'monthdays', label: 'Dias do mês',    Icon: Squares2X2Icon   },
                            ] as const).map(t => (
                                <button type="button" key={t.key} onClick={() => setForm(f => ({ ...f, recurrence_type: t.key }))} style={{
                                    flex: 1, padding: '10px', borderRadius: '10px', fontSize: '13px', fontWeight: 700,
                                    cursor: 'pointer', transition: 'all 0.15s',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px',
                                    background: form.recurrence_type === t.key ? 'rgba(59,130,246,0.12)' : 'transparent',
                                    color:      form.recurrence_type === t.key ? '#3B82F6' : 'rgb(var(--text-secondary))',
                                    border: `1px solid ${form.recurrence_type === t.key ? '#3B82F6' : 'rgb(var(--border-primary))'}`,
                                }}>
                                    <t.Icon style={{ width: '16px', height: '16px', flexShrink: 0 }} />
                                    {t.label}
                                </button>
                            ))}
                        </div>

                        {/* Weekday picker */}
                        {form.recurrence_type === 'weekdays' && (
                            <>
                                <label style={labelStyle}>Selecione os dias *</label>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px', marginBottom: '24px' }}>
                                    {WEEKDAY_LABELS.map((d, i) => {
                                        const active = form.weekdays.includes(i);
                                        return (
                                            <button type="button" key={i} onClick={() => toggleWeekday(i)} style={{
                                                padding: '8px 4px', borderRadius: '10px', fontSize: '12px', fontWeight: 700,
                                                cursor: 'pointer', transition: 'all 0.15s', textAlign: 'center',
                                                background: active ? '#3B82F6' : 'transparent',
                                                color:      active ? '#fff'    : 'rgb(var(--text-secondary))',
                                                border: `1px solid ${active ? '#3B82F6' : 'rgb(var(--border-primary))'}`,
                                            }}>
                                                {d}
                                                {active && <CheckIcon style={{ width: '12px', height: '12px', display: 'block', margin: '2px auto 0', strokeWidth: 3 }} />}
                                            </button>
                                        );
                                    })}
                                </div>
                                {/* Quick selections */}
                                <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
                                    {[
                                        { label: 'Dias úteis',   days: [0,1,2,3,4]     },
                                        { label: 'Todo dia',     days: [0,1,2,3,4,5,6] },
                                        { label: 'Fim de semana',days: [5,6]            },
                                    ].map(q => (
                                        <button type="button" key={q.label} onClick={() => setForm(f => ({ ...f, weekdays: q.days }))} style={{
                                            padding: '5px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: 600,
                                            background: 'rgb(var(--bg-primary))',
                                            border: '1px solid rgb(var(--border-primary))',
                                            color: 'rgb(var(--text-secondary))', cursor: 'pointer',
                                        }}>
                                            {q.label}
                                        </button>
                                    ))}
                                </div>
                            </>
                        )}

                        {/* Month day picker */}
                        {form.recurrence_type === 'monthdays' && (
                            <>
                                <label style={labelStyle}>Selecione os dias do mês *</label>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '5px', marginBottom: '24px' }}>
                                    {Array.from({ length: 31 }, (_, i) => i + 1).map(d => {
                                        const active = form.monthdays.includes(d);
                                        return (
                                            <button type="button" key={d} onClick={() => toggleMonthday(d)} style={{
                                                padding: '7px 2px', borderRadius: '8px', fontSize: '12px', fontWeight: 700,
                                                cursor: 'pointer', transition: 'all 0.15s', textAlign: 'center',
                                                background: active ? '#3B82F6' : 'transparent',
                                                color:      active ? '#fff'    : 'rgb(var(--text-secondary))',
                                                border: `1px solid ${active ? '#3B82F6' : 'rgb(var(--border-primary))'}`,
                                            }}>{d}</button>
                                        );
                                    })}
                                </div>
                            </>
                        )}

                        {/* Actions */}
                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                            <button type="button" onClick={() => setShowForm(false)} style={actionBtn}>Cancelar</button>
                            <button type="submit" disabled={
                                isSaving || !form.title.trim() ||
                                (form.recurrence_type === 'weekdays'  && form.weekdays.length  === 0) ||
                                (form.recurrence_type === 'monthdays' && form.monthdays.length === 0)
                            } style={{
                                ...actionBtn,
                                background: '#3B82F6', color: '#fff', borderColor: '#3B82F6',
                                opacity: isSaving ? 0.55 : 1,
                            }}>
                                {isSaving ? 'Salvando...' : 'Criar Recorrência'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* List */}
            {isLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {[1,2,3].map(i => <div key={i} style={{ height: '80px', background: 'rgb(var(--bg-secondary))', borderRadius: '14px', border: '1px solid rgb(var(--border-primary))' }} />)}
                </div>
            ) : tasks.length === 0 ? (
                <div style={{
                    textAlign: 'center', padding: '64px 24px',
                    background: 'rgb(var(--bg-secondary))',
                    border: '2px dashed rgb(var(--border-primary))', borderRadius: '18px',
                }}>
                    <ArrowPathIcon style={{ width: '48px', height: '48px', color: 'rgb(var(--text-tertiary))', margin: '0 auto 14px', display: 'block', opacity: 0.45 }} />
                    <p style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'rgb(var(--text-secondary))' }}>Nenhuma tarefa recorrente ainda.</p>
                    <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'rgb(var(--text-tertiary))' }}>
                        Clique em "Nova Recorrência" para criar um template.
                    </p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {tasks.map(rt => {
                        const pc = PRIORITY_CONFIG[rt.priority];
                        return (
                            <div key={rt.id} style={{
                                background: 'rgb(var(--bg-secondary))',
                                border: '1px solid rgb(var(--border-primary))',
                                borderRadius: '14px', padding: '18px 20px',
                                display: 'flex', gap: '16px', alignItems: 'flex-start',
                            }}>
                                {/* Icon */}
                                <div style={{
                                    width: '40px', height: '40px', borderRadius: '12px', flexShrink: 0,
                                    background: 'rgba(59,130,246,0.10)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                }}>
                                    <ArrowPathIcon style={{ width: '20px', height: '20px', color: '#3B82F6' }} />
                                </div>

                                {/* Info */}
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <p style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'rgb(var(--text-primary))' }}>
                                        {rt.title}
                                    </p>
                                    {rt.description && (
                                        <p style={{ margin: '3px 0 0', fontSize: '13px', color: 'rgb(var(--text-secondary))', lineHeight: 1.5 }}>
                                            {rt.description}
                                        </p>
                                    )}
                                    <div style={{ display: 'flex', gap: '10px', marginTop: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                                        {/* Recurrence pill */}
                                        <span style={{
                                            fontSize: '12px', fontWeight: 700,
                                            background: 'rgba(99,102,241,0.10)', color: '#6366F1',
                                            padding: '3px 10px', borderRadius: '8px',
                                            display: 'flex', alignItems: 'center', gap: '5px',
                                        }}>
                                            <CalendarDaysIcon style={{ width: '12px', height: '12px' }} />
                                            {recurrenceLabel(rt)}
                                        </span>
                                        {/* Priority pill */}
                                        <span style={{
                                            fontSize: '11px', fontWeight: 700,
                                            background: pc.bg, color: pc.color,
                                            padding: '3px 10px', borderRadius: '8px',
                                            textTransform: 'uppercase', letterSpacing: '0.05em',
                                        }}>
                                            <FlagIcon style={{ width: '10px', height: '10px', display: 'inline', marginRight: '3px' }} />
                                            {pc.label}
                                        </span>
                                        {/* Created */}
                                        <span style={{ fontSize: '11px', color: 'rgb(var(--text-tertiary))' }}>
                                            Criada em {new Date(rt.created_at).toLocaleDateString('pt-BR')}
                                        </span>
                                    </div>
                                </div>

                                {/* Delete */}
                                <button
                                    onClick={() => handleDelete(rt.id, rt.title)}
                                    style={{ ...iconBtn, flexShrink: 0, marginTop: '2px' }}
                                    onMouseEnter={e => (e.currentTarget.style.color = '#EF4444')}
                                    onMouseLeave={e => (e.currentTarget.style.color = 'rgb(var(--text-tertiary))')}
                                    title="Excluir recorrência"
                                >
                                    <TrashIcon style={{ width: '17px', height: '17px' }} />
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

const iconBtn: React.CSSProperties = {
    padding: '7px', borderRadius: '9px',
    border: '1px solid rgb(var(--border-primary))',
    background: 'transparent', color: 'rgb(var(--text-tertiary))',
    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'all 0.15s',
};
const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: '11px', fontWeight: 700,
    color: 'rgb(var(--text-secondary))', marginBottom: '7px',
    textTransform: 'uppercase', letterSpacing: '0.06em',
};
const inputStyle: React.CSSProperties = {
    width: '100%', fontSize: '14px', fontWeight: 500,
    padding: '10px 14px', borderRadius: '10px',
    border: '1px solid rgb(var(--border-primary))',
    background: 'rgb(var(--bg-primary))',
    color: 'rgb(var(--text-primary))', outline: 'none',
    boxSizing: 'border-box', fontFamily: 'inherit',
};
const actionBtn: React.CSSProperties = {
    padding: '9px 20px', borderRadius: '10px', fontSize: '13px', fontWeight: 700,
    cursor: 'pointer', border: '1px solid rgb(var(--border-primary))',
    background: 'transparent', color: 'rgb(var(--text-primary))', transition: 'all 0.15s',
};
