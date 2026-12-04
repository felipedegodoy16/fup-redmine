import React, { useState } from 'react';
import { Ticket } from '@/types';
import { CalendarIcon, ArrowPathIcon, CheckCircleIcon, PaperAirplaneIcon, ArrowTopRightOnSquareIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline';

interface KanbanCardProps {
    ticket: Ticket;
    variant: 'action' | 'waiting' | 'followup' | 'escalated';
    onBump?: (ticketId: number) => void;
    onClick?: () => void;
}

export function KanbanCard({ ticket, variant, onBump, onClick }: KanbanCardProps) {
    const [isHovered, setIsHovered] = useState(false);

    // Calculate if overdue or due today
    let isUrgent = false;
    if (ticket.due_date) {
        const today = new Date().toISOString().split('T')[0];
        if (ticket.due_date <= today) {
            isUrgent = true;
        }
    }

    const getVariantConfig = () => {
        switch (variant) {
            case 'action':
                return {
                    accentColor: 'rgb(var(--accent-blue))',
                    badgeClass: 'badge-blue',
                    badgeText: ticket.priority || 'Normal'
                };
            case 'followup':
                return {
                    accentColor: 'rgb(var(--accent-amber))',
                    badgeClass: 'badge-amber',
                    badgeText: 'Pending 2d+'
                };
            case 'waiting':
                return {
                    accentColor: 'rgb(var(--text-tertiary))',
                    badgeClass: 'badge-blue',
                    badgeText: 'Waiting'
                };
            case 'escalated':
                return {
                    accentColor: '#991B1B',
                    badgeClass: 'badge-red',
                    badgeText: 'Escalated'
                };
            default:
                return {
                    accentColor: 'rgb(var(--text-tertiary))',
                    badgeClass: 'badge-gray',
                    badgeText: 'Unknown'
                };
        }
    };

    const config = getVariantConfig();

    return (
        <div
            className={`card p-4 mb-3 cursor-pointer group relative hover:shadow-md transition-shadow ${isUrgent ? 'animate-pulse' : ''}`}
            style={{
                borderLeft: `3px solid ${isUrgent ? '#EF4444' : config.accentColor}`,
                borderColor: isUrgent ? '#EF4444' : undefined,
                boxShadow: isUrgent ? '0 0 8px rgba(239, 68, 68, 0.4)' : undefined
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={onClick}
        >
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-semibold" style={{ color: 'rgb(var(--text-tertiary))' }}>
                        #{ticket.id}
                    </span>
                    <span className={`badge ${config.badgeClass}`}>
                        {config.badgeText}
                    </span>
                    {isUrgent && (
                        <div title="Data prevista atingida ou atrasada" className="text-red-500 flex items-center">
                            <ExclamationCircleIcon className="w-4 h-4" />
                        </div>
                    )}
                </div>
                <div className="flex items-center gap-1 text-xs" style={{ color: 'rgb(var(--text-tertiary))' }}>
                    <CalendarIcon className="w-3 h-3" />
                    <span>{new Date(ticket.updated_on).toLocaleDateString('pt-BR')}</span>
                </div>
            </div>

            {/* Title */}
            <h4 className="text-sm font-medium leading-snug mb-3 line-clamp-2" style={{ color: 'rgb(var(--text-primary))' }}>
                {ticket.subject}
            </h4>

            {/* Last Note (for followup) */}
            {ticket.last_note && variant === 'followup' && (
                <div className="mb-3 p-2 rounded text-xs italic line-clamp-2" style={{
                    background: 'rgb(var(--bg-tertiary))',
                    color: 'rgb(var(--text-secondary))',
                    borderLeft: '2px solid rgb(var(--border-secondary))'
                }}>
                    "{ticket.last_note}"
                </div>
            )}

            {/* Actions */}
            <div className="mt-3 pt-3 border-t flex flex-col gap-2" style={{ borderColor: 'rgb(var(--border-primary))' }}>
                {/* Auto Reply */}
                {onBump && variant === 'followup' && (
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onBump(ticket.id);
                        }}
                        className="w-full btn-secondary text-xs py-2 flex items-center justify-center gap-2 text-blue-600 bg-blue-50 border-blue-100 hover:bg-blue-100 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-300"
                    >
                        <PaperAirplaneIcon className="w-4 h-4" />
                        Auto Reply
                    </button>
                )}

                {/* Direct Link Button */}
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        window.open(`https://redmine.platform.brobot.com.br/issues/${ticket.id}`, '_blank');
                    }}
                    className="w-full flex items-center justify-center gap-2 text-xs py-1.5 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                >
                    <ArrowTopRightOnSquareIcon className="w-3 h-3" />
                    Abrir Ticket
                </button>
            </div>

            {variant === 'action' && ticket.status && (
                <div className="flex items-center gap-2 mt-2 pt-2 border-t" style={{ borderColor: 'rgb(var(--border-primary))' }}>
                    <div className="flex items-center gap-1 text-xs" style={{ color: 'rgb(var(--text-secondary))' }}>
                        <CheckCircleIcon className="w-3 h-3" />
                        <span>{ticket.status}</span>
                    </div>
                </div>
            )}
        </div>
    );
}
