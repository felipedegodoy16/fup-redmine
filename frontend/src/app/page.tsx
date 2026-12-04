"use client";

import React, { useEffect, useState, useCallback } from 'react';
import {
    PlusIcon,
    CheckIcon,
    TrashIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    FlagIcon,
    CalendarDaysIcon,
    ClockIcon,
    PencilIcon,
    XMarkIcon,
    ChevronDownIcon,
    ArrowPathIcon,
    Bars3Icon,
} from '@heroicons/react/24/outline';
import { fetchLocalTasks, createLocalTask, updateLocalTask, deleteLocalTask, reorderLocalTasks } from '@/lib/api';
import { LocalTask } from '@/types';

// ─── Config ──────────────────────────────────────────────────────────────────

const PRIORITY_CONFIG = {
    low:    { label: 'Baixa',  color: '#10B981', bg: 'rgba(16,185,129,0.12)'  },
    medium: { label: 'Média',  color: '#F59E0B', bg: 'rgba(245,158,11,0.12)'  },
    high:   { label: 'Alta',   color: '#EF4444', bg: 'rgba(239,68,68,0.12)'   },
};

const STATUS_CONFIG = {
    pending:       { label: 'Pendente',       color: '#6B7280', bg: 'rgba(107,114,128,0.10)' },
    'in-progress': { label: 'Em andamento',   color: '#3B82F6', bg: 'rgba(59,130,246,0.10)'  },
    completed:     { label: 'Concluída',      color: '#10B981', bg: 'rgba(16,185,129,0.10)'  },
};

function toDateStr(date: Date) { return date.toISOString().split('T')[0]; }
function todayStr()            { return toDateStr(new Date()); }

function dateLabel(date: Date) {
    return date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
}
function isToday(date: Date) {
    const t = new Date();
    return date.getDate() === t.getDate() && date.getMonth() === t.getMonth() && date.getFullYear() === t.getFullYear();
}

// ─── Empty form state ─────────────────────────────────────────────────────────
type TaskForm = {
    title: string;
    description: string;
    priority: 'low' | 'medium' | 'high';
    scheduled_date: string;
};

function emptyForm(): TaskForm {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return { title: '', description: '', priority: 'medium', scheduled_date: toDateStr(tomorrow) };
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AgendaPage() {
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [allTasks,     setAllTasks]     = useState<LocalTask[]>([]);
    const [isLoading,    setIsLoading]    = useState(true);

    // Add / Edit form
    const [showForm,     setShowForm]     = useState(false);
    const [editingTask,  setEditingTask]  = useState<LocalTask | null>(null);
    const [form,         setForm]         = useState<TaskForm>(emptyForm());
    const [isSaving,     setIsSaving]     = useState(false);

    // Filters
    const [statusFilter,   setStatusFilter]   = useState<'all' | 'pending' | 'in-progress' | 'completed'>('all');
    const [priorityFilter, setPriorityFilter] = useState<'all' | 'low' | 'medium' | 'high'>('all');

    // Drag-and-drop state
    const [draggedId,  setDraggedId]  = useState<string | null>(null);
    const [overIdx,    setOverIdx]    = useState<number | null>(null);
    // Local ordered list for the current day (drives render order)
    const [orderedIds, setOrderedIds] = useState<string[]>([]);

    const load = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await fetchLocalTasks();
            setAllTasks(data);
        } catch (e) { console.error(e); }
        finally { setIsLoading(false); }
    }, []);

    useEffect(() => { load(); }, [load]);

    // Filter by scheduled_date of selected day, then by status + priority
    const ds = toDateStr(selectedDate);

    // Base tasks for the day sorted by sort_order (stable)
    const baseDayTasks = [...allTasks]
        .filter(t => (t.scheduled_date || t.created_at.split('T')[0]) === ds)
        .sort((a, b) => {
            const ao = a.sort_order ?? 999999;
            const bo = b.sort_order ?? 999999;
            if (ao !== bo) return ao - bo;
            return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        });

    // Sync orderedIds whenever base list changes
    // (only if the set of IDs actually changed to avoid loops)
    React.useEffect(() => {
        const newIds = baseDayTasks.map(t => t.id);
        const currentSet = new Set(orderedIds);
        const newSet = new Set(newIds);
        const same = newIds.length === orderedIds.length && newIds.every(id => currentSet.has(id));
        if (!same) setOrderedIds(newIds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [allTasks, ds]);

    // Apply ordering then filters
    const sortedBaseTasks = orderedIds
        .map(id => baseDayTasks.find(t => t.id === id))
        .filter(Boolean) as LocalTask[];

    const dayTasks = sortedBaseTasks
        .filter(t => statusFilter   === 'all' || t.status   === statusFilter)
        .filter(t => priorityFilter === 'all' || t.priority === priorityFilter);

    const pending   = baseDayTasks.filter(t => t.status !== 'completed').length;
    const completed = baseDayTasks.filter(t => t.status === 'completed').length;

    // ── Helpers ───────────────────────────────────────────────────────────────
    const openNewForm = () => {
        setEditingTask(null);
        setForm({ ...emptyForm(), scheduled_date: ds });
        setShowForm(true);
    };

    const openEditForm = (task: LocalTask) => {
        setEditingTask(task);
        setForm({
            title:          task.title,
            description:    task.description || '',
            priority:       task.priority,
            scheduled_date: task.scheduled_date || ds,
        });
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingTask(null);
        setForm(emptyForm());
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title.trim()) return;
        setIsSaving(true);
        try {
            if (editingTask) {
                await updateLocalTask(editingTask.id, {
                    title:          form.title.trim(),
                    description:    form.description,
                    priority:       form.priority,
                    scheduled_date: form.scheduled_date,
                });
            } else {
                await createLocalTask({
                    title:          form.title.trim(),
                    description:    form.description,
                    priority:       form.priority,
                    scheduled_date: form.scheduled_date,
                    status:         'pending',
                });
            }
            closeForm();
            load();
        } catch (e) { console.error(e); }
        finally { setIsSaving(false); }
    };

    const handleToggle = async (task: LocalTask) => {
        const next = task.status === 'completed' ? 'pending' : 'completed';
        await updateLocalTask(task.id, { status: next });
        load();
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Excluir esta tarefa?')) return;
        await deleteLocalTask(id);
        load();
    };

    // ── Drag and Drop ─────────────────────────────────────────────────────────
    const handleDragStart = (id: string) => setDraggedId(id);

    const handleDragOver = (e: React.DragEvent, idx: number) => {
        e.preventDefault();
        setOverIdx(idx);
    };

    const handleDrop = async (targetIdx: number) => {
        if (draggedId === null) return;
        const sourceIdx = orderedIds.indexOf(draggedId);
        if (sourceIdx === -1 || sourceIdx === targetIdx) {
            setDraggedId(null); setOverIdx(null); return;
        }
        // Optimistic reorder
        const next = [...orderedIds];
        next.splice(sourceIdx, 1);
        next.splice(targetIdx, 0, draggedId);
        setOrderedIds(next);
        setDraggedId(null);
        setOverIdx(null);
        // Persist
        try { await reorderLocalTasks(next); }
        catch (e) { console.error(e); load(); } // rollback on error
    };

    const handleDragEnd = () => { setDraggedId(null); setOverIdx(null); };

    const changeDay = (d: number) => {
        const nd = new Date(selectedDate);
        nd.setDate(nd.getDate() + d);
        setSelectedDate(nd);
        setShowForm(false);
        setStatusFilter('all');
        setPriorityFilter('all');
    };

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <div style={{ padding: '36px 40px', maxWidth: '900px', margin: '0 auto' }}>

            {/* ── Header ── */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h1 style={{ margin: 0, fontSize: '28px', fontWeight: 800, color: 'rgb(var(--text-primary))', letterSpacing: '-0.03em' }}>
                        Minha Agenda
                    </h1>
                    <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'rgb(var(--text-secondary))', textTransform: 'capitalize' }}>
                        {dateLabel(selectedDate)}
                        {isToday(selectedDate) && (
                            <span style={{ marginLeft: '8px', background: '#3B82F6', color: '#fff', fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '20px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                Hoje
                            </span>
                        )}
                    </p>
                </div>

                {/* Date nav */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgb(var(--bg-secondary))', border: '1px solid rgb(var(--border-primary))', borderRadius: '12px', padding: '5px' }}>
                    <button onClick={() => changeDay(-1)} style={iconBtn}><ChevronLeftIcon  style={{ width: '18px', height: '18px' }} /></button>
                    <button onClick={() => setSelectedDate(new Date())} style={{
                        ...iconBtn,
                        background:  isToday(selectedDate) ? '#3B82F6' : 'transparent',
                        color:       isToday(selectedDate) ? '#fff'    : 'rgb(var(--text-primary))',
                        padding: '6px 16px', fontWeight: 600, fontSize: '13px',
                    }}>Hoje</button>
                    <button onClick={() => changeDay(1)}  style={iconBtn}><ChevronRightIcon style={{ width: '18px', height: '18px' }} /></button>
                </div>
            </div>

            {/* ── Filters row 1: Status ── */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'rgb(var(--text-tertiary))', textTransform: 'uppercase', letterSpacing: '0.06em', marginRight: '2px' }}>Status</span>
                {([
                    { key: 'all',         label: `Todas (${dayTasks.length})`,  color: '#6B7280' },
                    { key: 'pending',     label: `Pendentes (${pending})`,       color: '#F59E0B' },
                    { key: 'in-progress', label: 'Em andamento',                 color: '#3B82F6' },
                    { key: 'completed',   label: `Concluídas (${completed})`,    color: '#10B981' },
                ] as const).map(f => (
                    <button key={f.key} onClick={() => setStatusFilter(f.key)} style={{
                        padding: '5px 13px', borderRadius: '20px', fontSize: '12px', fontWeight: 700,
                        cursor: 'pointer', transition: 'all 0.15s',
                        background: statusFilter === f.key ? f.color : 'transparent',
                        color:      statusFilter === f.key ? '#fff'   : 'rgb(var(--text-secondary))',
                        border: `1px solid ${statusFilter === f.key ? f.color : 'rgb(var(--border-primary))'}`,
                    }}>{f.label}</button>
                ))}

                <div style={{ flex: 1 }} />

                {/* Add task button */}
                <button onClick={openNewForm} style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    padding: '8px 18px', borderRadius: '10px', fontSize: '13px', fontWeight: 700,
                    background: '#3B82F6', color: '#fff', border: 'none', cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(59,130,246,0.35)', transition: 'all 0.15s',
                }}>
                    <PlusIcon style={{ width: '16px', height: '16px' }} />
                    Nova tarefa
                </button>
            </div>

            {/* ── Filters row 2: Priority ── */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '22px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'rgb(var(--text-tertiary))', textTransform: 'uppercase', letterSpacing: '0.06em', marginRight: '2px' }}>Prioridade</span>
                {([
                    { key: 'all',    label: 'Todas',  color: '#6B7280' },
                    { key: 'high',   label: 'Alta',   color: '#EF4444' },
                    { key: 'medium', label: 'Média',  color: '#F59E0B' },
                    { key: 'low',    label: 'Baixa',  color: '#10B981' },
                ] as const).map(f => (
                    <button key={f.key} onClick={() => setPriorityFilter(f.key)} style={{
                        padding: '5px 13px', borderRadius: '20px', fontSize: '12px', fontWeight: 700,
                        cursor: 'pointer', transition: 'all 0.15s',
                        background: priorityFilter === f.key ? f.color : 'transparent',
                        color:      priorityFilter === f.key ? '#fff'   : 'rgb(var(--text-secondary))',
                        border: `1px solid ${priorityFilter === f.key ? f.color : 'rgb(var(--border-primary))'}`,
                    }}>{f.label}</button>
                ))}
            </div>

            {/* ── Add / Edit Form Modal ── */}
            {showForm && (
                <div style={{
                    position: 'fixed', inset: 0,
                    background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)',
                    zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px',
                }} onClick={e => { if (e.target === e.currentTarget) closeForm(); }}>
                    <form onSubmit={handleSave} style={{
                        width: '100%', maxWidth: '520px',
                        background: 'rgb(var(--bg-secondary))', borderRadius: '18px',
                        border: '1px solid rgb(var(--border-primary))',
                        boxShadow: '0 20px 60px rgba(0,0,0,0.18)', padding: '28px',
                    }}>
                        {/* Form header */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px' }}>
                            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'rgb(var(--text-primary))' }}>
                                {editingTask ? 'Editar Tarefa' : 'Nova Tarefa'}
                            </h2>
                            <button type="button" onClick={closeForm} style={{ ...iconBtn, border: 'none' }}>
                                <XMarkIcon style={{ width: '20px', height: '20px' }} />
                            </button>
                        </div>

                        {/* Title */}
                        <label style={labelStyle}>Título *</label>
                        <input
                            autoFocus
                            type="text"
                            placeholder="O que precisa ser feito?"
                            value={form.title}
                            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                            style={{ ...inputStyle, marginBottom: '16px' }}
                        />

                        {/* Description */}
                        <label style={labelStyle}>Descrição</label>
                        <textarea
                            placeholder="Detalhes adicionais (opcional)..."
                            value={form.description}
                            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                            rows={3}
                            style={{ ...inputStyle, marginBottom: '16px', resize: 'vertical', lineHeight: '1.5' }}
                        />

                        {/* Scheduled Date */}
                        <label style={labelStyle}>Data Prevista</label>

                        {/* Quick date shortcuts */}
                        <div style={{ display: 'flex', gap: '6px', marginBottom: '8px', flexWrap: 'wrap' }}>
                            {[
                                { label: 'Hoje',            offset: 0  },
                                { label: 'Amanhã',          offset: 1  },
                                { label: 'Em 2 dias',       offset: 2  },
                                { label: 'Semana que vem',  offset: 7  },
                            ].map(({ label, offset }) => {
                                const d = new Date();
                                d.setDate(d.getDate() + offset);
                                const val = d.toISOString().split('T')[0];
                                const active = form.scheduled_date === val;
                                return (
                                    <button
                                        type="button"
                                        key={label}
                                        onClick={() => setForm(f => ({ ...f, scheduled_date: val }))}
                                        style={{
                                            padding: '5px 12px', borderRadius: '8px',
                                            fontSize: '12px', fontWeight: 700,
                                            cursor: 'pointer', transition: 'all 0.15s',
                                            background: active ? '#3B82F6' : 'rgb(var(--bg-primary))',
                                            color:      active ? '#fff'    : 'rgb(var(--text-secondary))',
                                            border: `1px solid ${active ? '#3B82F6' : 'rgb(var(--border-primary))'}`,
                                        }}
                                    >
                                        {label}
                                    </button>
                                );
                            })}
                        </div>

                        <input
                            type="date"
                            value={form.scheduled_date}
                            onChange={e => setForm(f => ({ ...f, scheduled_date: e.target.value }))}
                            style={{ ...inputStyle, marginBottom: '16px' }}
                        />

                        {/* Priority */}
                        <label style={labelStyle}>Prioridade</label>
                        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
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

                        {/* Actions */}
                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                            <button type="button" onClick={closeForm} style={{ ...actionBtn }}>Cancelar</button>
                            <button type="submit" disabled={isSaving || !form.title.trim()} style={{
                                ...actionBtn,
                                background: '#3B82F6', color: '#fff', borderColor: '#3B82F6',
                                opacity: (!form.title.trim() || isSaving) ? 0.55 : 1,
                            }}>
                                {isSaving ? 'Salvando...' : editingTask ? 'Salvar alterações' : 'Criar tarefa'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* ── Task List ── */}
            {isLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {[1, 2, 3].map(i => (
                        <div key={i} style={{ height: '72px', background: 'rgb(var(--bg-secondary))', border: '1px solid rgb(var(--border-primary))', borderRadius: '12px', animation: 'pulse 1.5s infinite' }} />
                    ))}
                </div>
            ) : dayTasks.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '64px 20px', background: 'rgb(var(--bg-secondary))', border: '2px dashed rgb(var(--border-primary))', borderRadius: '16px' }}>
                    <CalendarDaysIcon style={{ width: '48px', height: '48px', color: 'rgb(var(--text-tertiary))', margin: '0 auto 12px', display: 'block', opacity: 0.45 }} />
                    <p style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'rgb(var(--text-secondary))' }}>
                        {statusFilter !== 'all' ? 'Nenhuma tarefa com este filtro.' : 'Nenhuma tarefa para este dia.'}
                    </p>
                    <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'rgb(var(--text-tertiary))' }}>
                        Clique em "Nova tarefa" para adicionar — você pode agendar para qualquer data.
                    </p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {dayTasks.map((task, idx) => (
                        <TaskCard
                            key={task.id}
                            task={task}
                            idx={idx}
                            isDragging={draggedId === task.id}
                            isOver={overIdx === idx}
                            onToggle={handleToggle}
                            onEdit={openEditForm}
                            onDelete={handleDelete}
                            onDragStart={handleDragStart}
                            onDragOver={handleDragOver}
                            onDrop={handleDrop}
                            onDragEnd={handleDragEnd}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

// ─── Task Card ────────────────────────────────────────────────────────────────
function TaskCard({
    task, idx, isDragging, isOver,
    onToggle, onEdit, onDelete,
    onDragStart, onDragOver, onDrop, onDragEnd,
}: {
    task: LocalTask;
    idx: number;
    isDragging: boolean;
    isOver: boolean;
    onToggle:    (t: LocalTask) => void;
    onEdit:      (t: LocalTask) => void;
    onDelete:    (id: string)   => void;
    onDragStart: (id: string)   => void;
    onDragOver:  (e: React.DragEvent, idx: number) => void;
    onDrop:      (idx: number)  => void;
    onDragEnd:   ()             => void;
}) {
    const done = task.status === 'completed';
    const pc   = PRIORITY_CONFIG[task.priority];
    const sc   = STATUS_CONFIG[task.status];
    const [expanded, setExpanded] = useState(false);
    const hasDesc = Boolean(task.description?.trim());

    const scheduledIsNotToday = task.scheduled_date && task.scheduled_date !== todayStr();
    const scheduledLabel = scheduledIsNotToday
        ? new Date(task.scheduled_date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
        : null;

    return (
        <div
            draggable
            onDragStart={() => onDragStart(task.id)}
            onDragOver={e  => onDragOver(e, idx)}
            onDrop={()     => onDrop(idx)}
            onDragEnd={onDragEnd}
            style={{
                background:   'rgb(var(--bg-secondary))',
                border:       isOver  ? '2px solid #3B82F6'
                            : isDragging ? '2px dashed rgba(59,130,246,0.4)'
                            : '1px solid rgb(var(--border-primary))',
                borderRadius: '12px',
                overflow:     'hidden',
                opacity:      isDragging ? 0.45 : done ? 0.65 : 1,
                transition:   'border 0.12s, opacity 0.12s',
                transform:    isOver ? 'translateY(-2px)' : 'none',
            }}
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px' }}>

                {/* Drag handle */}
                <div
                    title="Arraste para reordenar"
                    style={{
                        cursor: 'grab', color: 'rgb(var(--text-tertiary))',
                        display: 'flex', alignItems: 'center', flexShrink: 0,
                        opacity: 0.5,
                    }}
                >
                    <Bars3Icon style={{ width: '16px', height: '16px' }} />
                </div>

                {/* Checkbox */}
                <button onClick={() => onToggle(task)} style={{
                    width: '24px', height: '24px', borderRadius: '50%', flexShrink: 0,
                    border:     done ? 'none' : '2px solid rgb(var(--border-secondary))',
                    background: done ? '#10B981' : 'transparent',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.18s',
                }}>
                    {done && <CheckIcon style={{ width: '14px', height: '14px', color: '#fff', strokeWidth: 3 }} />}
                </button>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                        margin: 0, fontSize: '14px', fontWeight: 600,
                        color: 'rgb(var(--text-primary))',
                        textDecoration: done ? 'line-through' : 'none',
                        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>
                        {task.title}
                    </p>
                    <div style={{ display: 'flex', gap: '10px', marginTop: '3px', flexWrap: 'wrap', alignItems: 'center' }}>
                        {/* Status badge */}
                        <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '6px', background: sc.bg, color: sc.color }}>
                            {sc.label}
                        </span>
                        {/* Created */}
                        <span style={{ fontSize: '11px', color: 'rgb(var(--text-tertiary))', display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <ClockIcon style={{ width: '11px', height: '11px' }} />
                            Criada {new Date(task.created_at).toLocaleDateString('pt-BR')}
                        </span>
                        {/* Completed */}
                        {task.completed_at && (
                            <span style={{ fontSize: '11px', color: '#10B981', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '3px' }}>
                                <CheckIcon style={{ width: '11px', height: '11px', strokeWidth: 3 }} />
                                {new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(task.completed_at))}
                            </span>
                        )}
                        {/* Scheduled label if different day */}
                        {scheduledLabel && (
                            <span style={{ fontSize: '11px', color: '#6366F1', fontWeight: 700, background: 'rgba(99,102,241,0.10)', padding: '2px 8px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <CalendarDaysIcon style={{ width: '11px', height: '11px' }} />
                                {scheduledLabel}
                            </span>
                        )}
                        {/* Recurring badge */}
                        {task.recurring_task_id && (
                            <span style={{ fontSize: '11px', color: '#3B82F6', fontWeight: 700, background: 'rgba(59,130,246,0.10)', padding: '2px 8px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <ArrowPathIcon style={{ width: '11px', height: '11px' }} />
                                Recorrente
                            </span>
                        )}
                    </div>
                </div>

                {/* Priority */}
                <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '8px', background: pc.bg, color: pc.color, textTransform: 'uppercase', letterSpacing: '0.04em', flexShrink: 0 }}>
                    <FlagIcon style={{ width: '10px', height: '10px', display: 'inline', marginRight: '3px' }} />
                    {pc.label}
                </span>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                    {hasDesc && (
                        <button onClick={() => setExpanded(x => !x)} style={actionIconBtn} title="Ver descrição">
                            <ChevronDownIcon style={{ width: '15px', height: '15px', transition: 'transform 0.2s', transform: expanded ? 'rotate(180deg)' : 'rotate(0)' }} />
                        </button>
                    )}
                    <button onClick={() => onEdit(task)} style={actionIconBtn} title="Editar">
                        <PencilIcon style={{ width: '15px', height: '15px' }} />
                    </button>
                    <button onClick={() => onDelete(task.id)}
                        style={actionIconBtn}
                        onMouseEnter={e => (e.currentTarget.style.color = '#EF4444')}
                        onMouseLeave={e => (e.currentTarget.style.color = 'rgb(var(--text-tertiary))')}
                        title="Excluir"
                    >
                        <TrashIcon style={{ width: '15px', height: '15px' }} />
                    </button>
                </div>
            </div>

            {/* Description expand */}
            {hasDesc && expanded && (
                <div style={{
                    padding: '0 16px 14px 52px',
                    fontSize: '13px', color: 'rgb(var(--text-secondary))',
                    lineHeight: '1.6', borderTop: '1px solid rgb(var(--border-primary))',
                    paddingTop: '10px',
                }}>
                    {task.description}
                </div>
            )}
        </div>
    );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const iconBtn: React.CSSProperties = {
    padding: '6px 10px', borderRadius: '8px',
    border: '1px solid rgb(var(--border-primary))',
    background: 'transparent', color: 'rgb(var(--text-primary))',
    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'all 0.15s',
};
const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: '12px', fontWeight: 700,
    color: 'rgb(var(--text-secondary))', marginBottom: '6px',
    textTransform: 'uppercase', letterSpacing: '0.05em',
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
const actionIconBtn: React.CSSProperties = {
    padding: '6px', borderRadius: '7px', border: 'none',
    background: 'transparent', color: 'rgb(var(--text-tertiary))',
    cursor: 'pointer', transition: 'all 0.15s',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
};
