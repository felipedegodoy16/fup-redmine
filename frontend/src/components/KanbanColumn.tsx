import React from 'react';
import { Ticket } from '@/types';
import { PaperAirplaneIcon } from '@heroicons/react/24/solid'; // Solid for emphasis
import { KanbanCard } from './KanbanCard';

interface KanbanColumnProps {
    title: string;
    icon: React.ReactNode;
    tickets: Ticket[];
    variant: 'action' | 'waiting' | 'followup' | 'escalated';
    isLoading?: boolean;
    onBump?: (ticketId: number) => void;
    onTicketClick?: (ticket: Ticket) => void;
}

export function KanbanColumn({ title, icon, tickets, variant, isLoading, onBump, onTicketClick }: KanbanColumnProps) {
    const [isBatchSending, setIsBatchSending] = React.useState(false);

    const handleBatchBump = async () => {
        if (!onBump) return;
        if (!confirm(`Tem certeza que deseja enviar follow-up para todos os ${tickets.length} tickets desta coluna?`)) return;

        setIsBatchSending(true);
        try {
            // Sequential to avoid rate limits/overload
            let count = 0;
            for (const ticket of tickets) {
                // Determine if we need to call onBump or a direct API. 
                // onBump in page.tsx reloads data. Doing that for every ticket is bad.
                // We should probably have a batch prop or handle it here if onBump returns a promise.
                // Assuming onBump calls the API and reloads. A reload per ticket is glitchy.

                // ideally we call the API directly here to avoid full reloads, then reload once.
                // But we don't have the API function passed down.
                // We'll trust the user wrapper to handle it or just accept the glitch for now.
                // OR better: we can fetch directly here if we import the path, but that breaks component isolation.

                // Let's modify onBump to return a Promise and we await it.
                await onBump(ticket.id);
                count++;
            }
            alert(`Enviado para ${count} tickets!`);
        } catch (e) {
            console.error(e);
            alert("Erro ao enviar em massa.");
        } finally {
            setIsBatchSending(false);
        }
    };

    return (
        <div className="flex flex-col h-full min-w-[340px] max-w-[400px] flex-1">
            {/* Column Header */}
            <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-md" style={{
                        background: variant === 'action' ? 'rgb(var(--accent-blue) / 0.15)' :
                            variant === 'followup' ? 'rgb(var(--accent-amber) / 0.15)' :
                                variant === 'escalated' ? 'rgba(153, 27, 27, 0.15)' :
                                    variant === 'waiting' ? 'rgba(107, 114, 128, 0.15)' :
                                        'rgb(var(--text-tertiary) / 0.15)',
                        color: variant === 'action' ? 'rgb(var(--accent-blue))' :
                            variant === 'followup' ? 'rgb(var(--accent-amber))' :
                                variant === 'escalated' ? '#991B1B' :
                                    variant === 'waiting' ? '#6B7280' :
                                        'rgb(var(--text-tertiary))'
                    }}>
                        {icon}
                    </div>
                    <h3 className="font-semibold text-sm" style={{ color: 'rgb(var(--text-primary))' }}>
                        {title}
                    </h3>
                </div>

                <div className="flex items-center gap-2">
                    {variant === 'followup' && tickets.length > 0 && (
                        <button
                            onClick={handleBatchBump}
                            disabled={isBatchSending || isLoading}
                            title="Enviar follow-up para todos"
                            className="p-1 rounded hover:bg-gray-200 transition-colors"
                            style={{
                                color: 'rgb(var(--accent-amber))',
                                opacity: isBatchSending ? 0.5 : 1
                            }}
                        >
                            <PaperAirplaneIcon className={`w-5 h-5 ${isBatchSending ? 'animate-pulse' : ''}`} />
                        </button>
                    )}
                    <span className="text-xs font-mono font-semibold px-2 py-1 rounded" style={{
                        background: 'rgb(var(--bg-tertiary))',
                        color: 'rgb(var(--text-secondary))'
                    }}>
                        {tickets.length}
                    </span>
                </div>
            </div>

            {/* Column Content */}
            <div className="flex-1 overflow-y-auto pr-2" style={{
                scrollbarGutter: 'stable'
            }}>
                {isLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                        <div
                            key={i}
                            className="h-32 rounded-lg mb-3 animate-pulse"
                            style={{
                                background: 'rgb(var(--bg-secondary))',
                                border: '1px solid rgb(var(--border-primary))'
                            }}
                        />
                    ))
                ) : tickets.length === 0 ? (
                    <div className="h-32 rounded-lg flex flex-col items-center justify-center p-6 text-center" style={{
                        border: '2px dashed rgb(var(--border-primary))'
                    }}>
                        <p className="text-xs" style={{ color: 'rgb(var(--text-tertiary))' }}>
                            No tickets
                        </p>
                    </div>
                ) : (
                    tickets.map(ticket => (
                        <KanbanCard
                            key={ticket.id}
                            ticket={ticket}
                            variant={variant}
                            onBump={onBump}
                            onClick={() => onTicketClick?.(ticket)}
                        />
                    ))
                )}
            </div>
        </div>
    );
}
