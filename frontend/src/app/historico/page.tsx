"use client";

import React, { useEffect, useState, useCallback } from 'react';
import {
    CheckIcon,
    FlagIcon,
    ClockIcon,
    CalendarDaysIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    ChevronDownIcon,
} from '@heroicons/react/24/outline';
import { fetchLocalTasks } from '@/lib/api';
import { LocalTask } from '@/types';

const PRIORITY_CONFIG = {
    low:    { label: 'Baixa',  color: '#10B981', bg: 'rgba(16,185,129,0.12)'  },
    medium: { label: 'Média',  color: '#F59E0B', bg: 'rgba(245,158,11,0.12)'  },
    high:   { label: 'Alta',   color: '#EF4444', bg: 'rgba(239,68,68,0.12)'   },
};

function sameDay(a: Date, b: Date) {
    return a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
}

export default function HistoricoPage() {
    const [allTasks, setAllTasks] = useState<LocalTask[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [calMonth, setCalMonth] = useState(() => {
        const d = new Date(); d.setDate(1); return d;
    });
    const [selected, setSelected] = useState<Date>(new Date());

    const load = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await fetchLocalTasks();
            setAllTasks(data);
        } catch (e) { console.error(e); }
        finally { setIsLoading(false); }
    }, []);

    useEffect(() => { load(); }, [load]);

    // Dates that have any task activity this month
    const activeDates = new Set<string>();
    allTasks.forEach(t => {
        // Primary: scheduled_date (the planned day). Fallback: created_at date
        const planned    = t.scheduled_date || t.created_at.split('T')[0];
        const completed  = t.completed_at?.split('T')[0];
        if (planned)   activeDates.add(planned);
        if (completed) activeDates.add(completed);
    });

    // Tasks for selected date
    const ds = selected.toISOString().split('T')[0];
    const dayTasks = allTasks.filter(t => {
        const planned   = t.scheduled_date || t.created_at.split('T')[0];
        const completed = t.completed_at?.split('T')[0];
        return planned === ds || completed === ds;
    });

    // Calendar grid
    const firstOfMonth = new Date(calMonth.getFullYear(), calMonth.getMonth(), 1);
    const lastOfMonth  = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 0);
    // weekday of first (0=Sun) → shift to Mon-based
    const startOffset = (firstOfMonth.getDay() + 6) % 7; // Mon=0
    const days: (Date | null)[] = [];
    for (let i = 0; i < startOffset; i++) days.push(null);
    for (let d = 1; d <= lastOfMonth.getDate(); d++) {
        days.push(new Date(calMonth.getFullYear(), calMonth.getMonth(), d));
    }
    while (days.length % 7 !== 0) days.push(null);

    const monthLabel = calMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

    const prevMonth = () => { const d = new Date(calMonth); d.setMonth(d.getMonth() - 1); setCalMonth(d); };
    const nextMonth = () => { const d = new Date(calMonth); d.setMonth(d.getMonth() + 1); setCalMonth(d); };

    return (
        <div style={{ padding: '36px 40px', maxWidth: '1000px', margin: '0 auto' }}>
            {/* Header */}
            <div style={{ marginBottom: '32px' }}>
                <h1 style={{ margin: 0, fontSize: '28px', fontWeight: 800, color: 'rgb(var(--text-primary))', letterSpacing: '-0.03em' }}>
                    Histórico de Tarefas
                </h1>
                <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'rgb(var(--text-secondary))' }}>
                    Clique em um dia no calendário para ver as tarefas daquele dia.
                </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '28px', alignItems: 'start' }}>

                {/* ── Calendar ── */}
                <div style={{ background: 'rgb(var(--bg-secondary))', border: '1px solid rgb(var(--border-primary))', borderRadius: '16px', padding: '20px', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
                    {/* Month nav */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                        <button onClick={prevMonth} style={iconBtn}>
                            <ChevronLeftIcon style={{ width: '18px', height: '18px' }} />
                        </button>
                        <span style={{ fontSize: '15px', fontWeight: 700, color: 'rgb(var(--text-primary))', textTransform: 'capitalize' }}>
                            {monthLabel}
                        </span>
                        <button onClick={nextMonth} style={iconBtn}>
                            <ChevronRightIcon style={{ width: '18px', height: '18px' }} />
                        </button>
                    </div>

                    {/* Weekday labels */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', marginBottom: '8px' }}>
                        {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(d => (
                            <div key={d} style={{ textAlign: 'center', fontSize: '11px', fontWeight: 700, color: 'rgb(var(--text-tertiary))', textTransform: 'uppercase', letterSpacing: '0.05em', padding: '4px 0' }}>{d}</div>
                        ))}
                    </div>

                    {/* Day cells */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
                        {days.map((day, idx) => {
                            if (!day) return <div key={`empty-${idx}`} />;
                            const dayKey = day.toISOString().split('T')[0];
                            const isActive  = activeDates.has(dayKey);
                            const isSel     = sameDay(day, selected);
                            const isCurrentDay = sameDay(day, new Date());
                            return (
                                <button
                                    key={dayKey}
                                    onClick={() => { setSelected(day); setCalMonth(new Date(day.getFullYear(), day.getMonth(), 1)); }}
                                    style={{
                                        position: 'relative',
                                        aspectRatio: '1',
                                        borderRadius: '10px',
                                        border: isSel ? '2px solid #3B82F6' : isCurrentDay ? '2px solid rgba(59,130,246,0.35)' : '1px solid transparent',
                                        background: isSel ? '#3B82F6' : isCurrentDay ? 'rgba(59,130,246,0.08)' : 'transparent',
                                        color: isSel ? '#fff' : 'rgb(var(--text-primary))',
                                        fontSize: '13px',
                                        fontWeight: isSel || isCurrentDay ? 700 : 400,
                                        cursor: 'pointer',
                                        transition: 'all 0.15s',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '2px',
                                        padding: '6px 2px',
                                    }}
                                >
                                    {day.getDate()}
                                    {isActive && (
                                        <span style={{
                                            width: '5px', height: '5px', borderRadius: '50%',
                                            background: isSel ? 'rgba(255,255,255,0.8)' : '#10B981',
                                            display: 'block',
                                        }} />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* ── Day Detail ── */}
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                        <CalendarDaysIcon style={{ width: '20px', height: '20px', color: '#3B82F6' }} />
                        <span style={{ fontSize: '16px', fontWeight: 700, color: 'rgb(var(--text-primary))' }}>
                            {selected.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
                        </span>
                        {sameDay(selected, new Date()) && (
                            <span style={{ background: '#3B82F6', color: '#fff', fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '20px', textTransform: 'uppercase' }}>Hoje</span>
                        )}
                    </div>

                    {isLoading ? (
                        <div style={{ padding: '40px', textAlign: 'center', color: 'rgb(var(--text-tertiary))' }}>Carregando...</div>
                    ) : dayTasks.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '48px 20px', background: 'rgb(var(--bg-secondary))', border: '1px solid rgb(var(--border-primary))', borderRadius: '14px' }}>
                            <p style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: 'rgb(var(--text-secondary))' }}>Nenhuma atividade registrada.</p>
                            <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'rgb(var(--text-tertiary))' }}>Os dias com atividade aparecem com um ponto verde no calendário.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {/* Stats */}
                            <div style={{ display: 'flex', gap: '10px', marginBottom: '4px', flexWrap: 'wrap' }}>
                                {[
                                    { label: `${dayTasks.filter(t => t.status === 'completed').length} concluídas`, color: '#10B981' },
                                    { label: `${dayTasks.filter(t => t.status !== 'completed').length} pendentes`, color: '#F59E0B' },
                                ].map(s => (
                                    <span key={s.label} style={{ fontSize: '12px', fontWeight: 700, color: s.color, background: 'transparent', padding: '3px 0' }}>{s.label}</span>
                                ))}
                            </div>

                            {dayTasks.map(task => (
                                <HistoricoTaskCard key={task.id} task={task} />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

const iconBtn: React.CSSProperties = {
    padding: '6px', borderRadius: '8px', border: '1px solid rgb(var(--border-primary))',
    background: 'transparent', color: 'rgb(var(--text-primary))',
    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
};

// ─── Task card with expandable description ───────────────────────────────────
function HistoricoTaskCard({ task }: { task: LocalTask }) {
    const [expanded, setExpanded] = useState(false);
    const done    = task.status === 'completed';
    const pc      = PRIORITY_CONFIG[task.priority];
    const hasDesc = Boolean(task.description?.trim());

    return (
        <div style={{
            background: 'rgb(var(--bg-secondary))',
            border: '1px solid rgb(var(--border-primary))',
            borderRadius: '12px', overflow: 'hidden',
            opacity: done ? 0.72 : 1,
            transition: 'all 0.18s',
        }}>
            {/* Main row */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '12px 14px' }}>
                {/* Check circle */}
                <div style={{
                    width: '22px', height: '22px', borderRadius: '50%', flexShrink: 0,
                    border:     done ? 'none' : '2px solid rgb(var(--border-secondary))',
                    background: done ? '#10B981' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: '1px',
                }}>
                    {done && <CheckIcon style={{ width: '13px', height: '13px', color: '#fff', strokeWidth: 3 }} />}
                </div>

                {/* Text */}
                <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                        margin: 0, fontSize: '14px', fontWeight: 600,
                        color: 'rgb(var(--text-primary))',
                        textDecoration: done ? 'line-through' : 'none',
                    }}>
                        {task.title}
                    </p>
                    <div style={{ display: 'flex', gap: '10px', marginTop: '4px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '11px', color: 'rgb(var(--text-tertiary))', display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <ClockIcon style={{ width: '11px', height: '11px' }} />
                            Criada {new Date(task.created_at).toLocaleDateString('pt-BR')}
                        </span>
                        {task.completed_at && (
                            <span style={{ fontSize: '11px', color: '#10B981', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '3px' }}>
                                <CheckIcon style={{ width: '11px', height: '11px', strokeWidth: 3 }} />
                                Concluída {new Date(task.completed_at).toLocaleDateString('pt-BR')} às {new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date(task.completed_at))}
                            </span>
                        )}
                    </div>
                </div>

                {/* Priority + expand button */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                    <span style={{
                        fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '8px',
                        background: pc.bg, color: pc.color,
                        textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap',
                    }}>
                        <FlagIcon style={{ width: '10px', height: '10px', display: 'inline', marginRight: '3px' }} />
                        {pc.label}
                    </span>

                    {hasDesc && (
                        <button
                            onClick={() => setExpanded(x => !x)}
                            title={expanded ? 'Esconder descrição' : 'Ver descrição'}
                            style={{
                                padding: '4px 6px', borderRadius: '7px', border: '1px solid rgb(var(--border-primary))',
                                background: expanded ? 'rgba(59,130,246,0.08)' : 'transparent',
                                color: expanded ? '#3B82F6' : 'rgb(var(--text-tertiary))',
                                cursor: 'pointer', display: 'flex', alignItems: 'center', transition: 'all 0.15s',
                            }}
                        >
                            <ChevronDownIcon style={{
                                width: '14px', height: '14px',
                                transition: 'transform 0.2s',
                                transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                            }} />
                        </button>
                    )}
                </div>
            </div>

            {/* Expandable description */}
            {hasDesc && expanded && (
                <div style={{
                    margin: '0 14px 14px 48px',
                    padding: '10px 14px',
                    background: 'rgb(var(--bg-primary))',
                    border: '1px solid rgb(var(--border-primary))',
                    borderRadius: '10px',
                    fontSize: '13px',
                    color: 'rgb(var(--text-secondary))',
                    lineHeight: '1.6',
                    whiteSpace: 'pre-wrap',
                }}>
                    {task.description}
                </div>
            )}
        </div>
    );
}
