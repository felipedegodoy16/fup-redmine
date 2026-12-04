"use client";

import React, { useEffect, useState } from 'react';
import { fetchKanbanData, triggerAutomation } from '@/lib/api';
import { KanbanData, Ticket } from '@/types';
import { TicketModal } from '@/components/TicketModal';

import {
    PlayIcon,
    BeakerIcon,
    ArrowPathIcon,
    CheckCircleIcon,
    XCircleIcon,
    ClockIcon,
    ExclamationTriangleIcon,
    SunIcon,
    MoonIcon,
    PaperAirplaneIcon,
    FireIcon,
    PlusIcon,
    BellIcon,
    ExclamationCircleIcon
} from '@heroicons/react/24/outline';
import { CreateTaskModal } from '@/components/CreateTaskModal';

export default function Home() {
    const [kanbanData, setKanbanData] = useState<KanbanData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isRunning, setIsRunning] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedFilter, setSelectedFilter] = useState<'all' | 'action' | 'waiting' | 'followup' | 'escalated' | 'urgent'>('all');
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [createModalParentId, setCreateModalParentId] = useState<number | null>(null);
    const [selectedTicketIds, setSelectedTicketIds] = useState<number[]>([]);
    const [isNotificationPanelOpen, setIsNotificationPanelOpen] = useState(false);

    const toggleTicketSelection = (id: number) => {
        setSelectedTicketIds(prev =>
            prev.includes(id) ? prev.filter(tId => tId !== id) : [...prev, id]
        );
    };

    const loadData = async () => {
        setIsLoading(true);
        try {
            const data = await fetchKanbanData();
            setKanbanData(data);
            setError(null);
        } catch (err) {
            setError('Erro ao carregar dados');
        } finally {
            setIsLoading(false);
        }
    };

    const [theme, setTheme] = useState('light');

    useEffect(() => {
        // Init theme
        if (typeof window !== 'undefined') {
            const savedTheme = localStorage.getItem('theme');
            if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                setTheme('dark');
                document.documentElement.classList.add('dark');
            } else {
                setTheme('light');
                document.documentElement.classList.remove('dark');
            }
        }
        loadData();
    }, []);

    const toggleTheme = () => {
        const newTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
        if (newTheme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    };

    const handleRun = async (dryRun: boolean) => {
        setIsRunning(true);
        try {
            await triggerAutomation(dryRun);
            await loadData();
        } finally {
            setIsRunning(false);
        }
    };

    const openTicket = (ticketId: number) => {
        window.open(`https://redmine.platform.brobot.com.br/issues/${ticketId}`, '_blank');
    };

    // Filter tickets
    const getFilteredTickets = () => {
        const tickets: Array<Ticket & { type: string; color: string }> = [];

        if (selectedFilter === 'all' || selectedFilter === 'action') {
            kanbanData?.action_required?.forEach(t => tickets.push({ ...t, type: 'Ação Necessária', color: '#F59E0B' }));
        }
        if (selectedFilter === 'all' || selectedFilter === 'waiting') {
            kanbanData?.waiting_return?.forEach(t => tickets.push({ ...t, type: 'Aguardando Retorno', color: '#3B82F6' }));
        }
        if (selectedFilter === 'all' || selectedFilter === 'followup') {
            kanbanData?.followup_needed?.forEach(t => tickets.push({ ...t, type: 'Follow-up', color: '#EF4444' }));
        }
        if (selectedFilter === 'all' || selectedFilter === 'escalated') {
            kanbanData?.escalated?.forEach(t => tickets.push({ ...t, type: 'Escalated', color: '#991B1B' }));
        }

        if (selectedFilter === 'urgent') {
            const today = new Date().toISOString().split('T')[0];
            const allTickets = [
                ...(kanbanData?.action_required || []),
                ...(kanbanData?.waiting_return || []),
                ...(kanbanData?.followup_needed || []),
                ...(kanbanData?.escalated || [])
            ];
            allTickets.forEach(t => {
                if (t.due_date && t.due_date <= today && !tickets.some(existing => existing.id === t.id)) {
                    // Try to guess color based on status or use red
                    tickets.push({ ...t, type: 'Prazo em Atenção', color: '#EF4444' });
                }
            });
        }

        return tickets;
    };

    const tickets = getFilteredTickets();
    const stats = {
        total: (kanbanData?.action_required?.length || 0) + (kanbanData?.waiting_return?.length || 0) + (kanbanData?.followup_needed?.length || 0) + (kanbanData?.escalated?.length || 0),
        action: kanbanData?.action_required?.length || 0,
        waiting: kanbanData?.waiting_return?.length || 0,
        followup: kanbanData?.followup_needed?.length || 0,
        escalated: kanbanData?.escalated?.length || 0,
        urgent: 0 // Calculated below
    };

    // Calculate urgent tickets globally
    const today = new Date().toISOString().split('T')[0];
    const urgentTickets: Ticket[] = [];
    if (kanbanData) {
        [kanbanData.action_required, kanbanData.waiting_return, kanbanData.followup_needed, kanbanData.escalated].forEach(list => {
            list.forEach(t => {
                if (t.due_date && t.due_date <= today && !urgentTickets.some(u => u.id === t.id)) {
                    urgentTickets.push(t);
                }
            });
        });
    }
    stats.urgent = urgentTickets.length;

    const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);

    const handleTicketClick = (ticket: Ticket) => {
        setSelectedTicket(ticket);
    };

    const handleCloseModal = () => {
        setSelectedTicket(null);
    };

    const handleBump = async (ticketId: number) => {
        try {
            // Optimistic update could happen here
            await fetch(`http://localhost:8000/api/bump/${ticketId}`, { method: 'POST' });
            // Reload to see the note
            await loadData();
        } catch (e) {
            console.error(e);
            alert("Failed to auto-reply");
        }
    };

    const handleBatchBump = async () => {
        if (!kanbanData?.followup_needed || kanbanData.followup_needed.length === 0) return;
        if (!confirm(`Tem certeza que deseja enviar follow-up para todos os ${kanbanData.followup_needed.length} tickets de Follow-up?`)) return;

        setIsLoading(true); // Reuse global loading to block interaction
        try {
            let count = 0;
            // Iterate serial to be safe
            for (const ticket of kanbanData.followup_needed) {
                await fetch(`http://localhost:8000/api/bump/${ticket.id}`, { method: 'POST' });
                count++;
            }
            alert(`Follow-up enviado para ${count} tickets!`);
            setSelectedTicketIds([]); // Clear selection after batch
            await loadData();
        } catch (e) {
            console.error(e);
            alert("Erro ao enviar em massa.");
            setIsLoading(false); // Only needed if loadData fails or isn't called
        }
    };

    const handleSelectedBatchBump = async () => {
        if (selectedTicketIds.length === 0) return;
        if (!confirm(`Tem certeza que deseja enviar follow-up para os ${selectedTicketIds.length} tickets selecionados?`)) return;

        setIsLoading(true);
        try {
            let count = 0;
            for (const ticketId of selectedTicketIds) {
                await fetch(`http://localhost:8000/api/bump/${ticketId}`, { method: 'POST' });
                count++;
            }
            alert(`Follow-up enviado para ${count} tickets!`);
            setSelectedTicketIds([]); // Clear selection
            await loadData();
        } catch (e) {
            console.error(e);
            alert("Erro ao enviar para os selecionados.");
            setIsLoading(false);
        }
    };

    return (
        <div style={{ minHeight: '100vh', background: 'rgb(var(--bg-primary))', color: 'rgb(var(--text-primary))', transition: 'background 0.3s' }}>

            {/* Enhanced Global Loading Overlay */}
            {isLoading && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    backgroundColor: theme === 'dark' ? 'rgba(0, 0, 0, 0.75)' : 'rgba(255, 255, 255, 0.7)',
                    backdropFilter: 'blur(8px)',
                    zIndex: 99999,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.3s ease'
                }}>
                    <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '24px',
                        padding: '40px',
                        background: theme === 'dark' ? '#1F2937' : 'white', // Darker gray for dark mode card
                        borderRadius: '24px',
                        boxShadow: '0 20px 50px -12px rgba(0, 0, 0, 0.25)',
                        border: theme === 'dark' ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)'
                    }}>
                        {/* Animated Hourglass (CSS-only or SVG) */}
                        <div className="hourglass-container">
                            <style jsx>{`
                                .hourglass-container {
                                    width: 60px;
                                    height: 60px;
                                    animation: rotate 2s infinite ease-in-out;
                                }
                                @keyframes rotate {
                                    0% { transform: rotate(0deg); }
                                    50% { transform: rotate(180deg); }
                                    100% { transform: rotate(360deg); }
                                }
                             `}</style>
                            <svg width="60" height="60" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M12 4V2M12 22V20M6 8H18L12 12L6 8ZM6 16H18L12 12L6 16Z" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M6 8V4H18V8C18 10.2091 16.2091 12 14 12H10C7.79086 12 6 10.2091 6 8Z" fill="rgba(96, 165, 250, 0.2)" stroke="#60A5FA" strokeWidth="2" />
                                <path d="M6 16V20H18V16C18 13.7909 16.2091 12 14 12H10C7.79086 12 6 13.7909 6 16Z" fill="rgba(96, 165, 250, 0.1)" stroke="#60A5FA" strokeWidth="2" />
                            </svg>
                        </div>

                        <div style={{ textAlign: 'center' }}>
                            <h3 style={{
                                fontSize: '18px',
                                fontWeight: '700',
                                color: theme === 'dark' ? '#F3F4F6' : '#1F2937',
                                marginBottom: '4px',
                                letterSpacing: '-0.02em'
                            }}>
                                Carregando
                            </h3>
                            <p style={{
                                fontSize: '14px',
                                color: theme === 'dark' ? '#9CA3AF' : '#6B7280',
                                margin: 0
                            }}>
                                Atualizando as informações...
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <TicketModal
                ticket={selectedTicket}
                isOpen={!!selectedTicket}
                onClose={handleCloseModal}
                onBump={handleBump}
                onSuccess={loadData}
                onCreateSubtask={(parentId: number) => {
                    setCreateModalParentId(parentId);
                    setIsCreateModalOpen(true);
                }}
            />

            <CreateTaskModal
                isOpen={isCreateModalOpen}
                onClose={() => {
                    setIsCreateModalOpen(false);
                    setCreateModalParentId(null);
                }}
                onSuccess={loadData}
                initialParentId={createModalParentId}
            />

            {/* Header */}
            <div style={{
                background: 'rgb(var(--bg-secondary))',
                borderBottom: '1px solid rgb(var(--border-primary))',
                padding: '24px 0'
            }}>
                <div style={{
                    maxWidth: '1400px',
                    margin: '0 auto',
                    padding: '0 32px'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                        <div>
                            <h1 style={{
                                fontSize: '32px',
                                fontWeight: '700',
                                color: 'rgb(var(--text-primary))',
                                margin: '0 0 8px 0'
                            }}>
                                Dashboard Redmine
                            </h1>
                            <p style={{
                                fontSize: '14px',
                                color: 'rgb(var(--text-secondary))',
                                margin: 0
                            }}>
                                Automação e monitoramento de tickets
                            </p>
                        </div>

                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                            {/* Batch Action Button - Selected */}
                            {selectedTicketIds.length > 0 && (
                                <button
                                    onClick={handleSelectedBatchBump}
                                    disabled={isLoading}
                                    style={{
                                        padding: '10px 20px',
                                        borderRadius: '8px',
                                        border: 'none',
                                        background: isLoading ? '#9CA3AF' : '#2563EB',
                                        color: 'white',
                                        fontSize: '14px',
                                        fontWeight: '600',
                                        cursor: isLoading ? 'wait' : 'pointer',
                                        boxShadow: '0 4px 6px -1px rgba(37, 99, 235, 0.3)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        transition: 'all 0.2s transform'
                                    }}
                                    onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                                    onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                                >
                                    <PaperAirplaneIcon style={{ width: '18px', height: '18px' }} />
                                    Enviar Selecionados ({selectedTicketIds.length})
                                </button>
                            )}

                            {/* Batch Action Button - Moved here */}
                            {(kanbanData?.followup_needed?.length || 0) > 0 && selectedFilter === 'followup' && (
                                <button
                                    onClick={handleBatchBump}
                                    disabled={isLoading}
                                    style={{
                                        padding: '10px 20px',
                                        borderRadius: '8px',
                                        border: 'none',
                                        background: isLoading ? '#9CA3AF' : '#EF4444',
                                        color: 'white',
                                        fontSize: '14px',
                                        fontWeight: '600',
                                        cursor: isLoading ? 'wait' : 'pointer',
                                        boxShadow: '0 4px 6px -1px rgba(239, 68, 68, 0.3)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        transition: 'all 0.2s transform'
                                    }}
                                    onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                                    onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                                >
                                    <PaperAirplaneIcon style={{ width: '18px', height: '18px' }} />
                                    Enviar para Todos ({kanbanData?.followup_needed?.length || 0})
                                </button>
                            )}

                            {/* Notification Bell */}
                            <div style={{ position: 'relative' }}>
                                <button
                                    onClick={() => setIsNotificationPanelOpen(!isNotificationPanelOpen)}
                                    style={{
                                        padding: '10px',
                                        borderRadius: '8px',
                                        border: '1px solid rgb(var(--border-primary))',
                                        background: isNotificationPanelOpen ? 'rgb(var(--bg-tertiary))' : 'rgb(var(--bg-secondary))',
                                        color: 'rgb(var(--text-primary))',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        transition: 'all 0.2s',
                                        position: 'relative'
                                    }}
                                    onMouseEnter={e => { if (!isNotificationPanelOpen) e.currentTarget.style.background = 'rgb(var(--bg-tertiary))'; }}
                                    onMouseLeave={e => { if (!isNotificationPanelOpen) e.currentTarget.style.background = 'rgb(var(--bg-secondary))'; }}
                                    title="Notificações de Prazos"
                                >
                                    <BellIcon style={{ width: '20px', height: '20px' }} />
                                    {stats.urgent > 0 && (
                                        <div style={{
                                            position: 'absolute',
                                            top: '-4px',
                                            right: '-4px',
                                            background: '#EF4444',
                                            color: 'white',
                                            fontSize: '10px',
                                            fontWeight: 'bold',
                                            width: '18px',
                                            height: '18px',
                                            borderRadius: '50%',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            animation: 'pulse 2s infinite'
                                        }}>
                                            {stats.urgent}
                                        </div>
                                    )}
                                </button>

                                {/* Notification Dropdown Panel */}
                                {isNotificationPanelOpen && (
                                    <div style={{
                                        position: 'absolute',
                                        top: '100%',
                                        right: 0,
                                        marginTop: '12px',
                                        width: '360px',
                                        background: 'rgb(var(--bg-secondary))',
                                        border: '1px solid rgb(var(--border-primary))',
                                        borderRadius: '12px',
                                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
                                        zIndex: 50,
                                        overflow: 'hidden'
                                    }}>
                                        <div style={{ padding: '16px', borderBottom: '1px solid rgb(var(--border-primary))', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '600', color: 'rgb(var(--text-primary))' }}>
                                                Prazos Vencidos / Hoje
                                            </h3>
                                            <span style={{ fontSize: '12px', background: '#FEE2E2', color: '#991B1B', padding: '2px 8px', borderRadius: '12px', fontWeight: '600' }}>
                                                {stats.urgent} tickets
                                            </span>
                                        </div>
                                        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                            {stats.urgent === 0 ? (
                                                <div style={{ padding: '32px 16px', textAlign: 'center', color: 'rgb(var(--text-tertiary))', fontSize: '14px' }}>
                                                    Tudo em dia! Nenhuma tarefa atrasada. 🎉
                                                </div>
                                            ) : (
                                                urgentTickets.map(ticket => (
                                                    <div
                                                        key={ticket.id}
                                                        onClick={() => {
                                                            handleTicketClick(ticket);
                                                            setIsNotificationPanelOpen(false);
                                                        }}
                                                        style={{
                                                            padding: '16px',
                                                            borderBottom: '1px solid rgb(var(--border-primary))',
                                                            cursor: 'pointer',
                                                            display: 'flex',
                                                            gap: '12px',
                                                            alignItems: 'flex-start',
                                                            transition: 'background 0.2s',
                                                        }}
                                                        onMouseEnter={e => e.currentTarget.style.background = 'rgb(var(--bg-tertiary))'}
                                                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                                    >
                                                        <ExclamationCircleIcon style={{ width: '20px', height: '20px', color: '#EF4444', flexShrink: 0, marginTop: '2px' }} />
                                                        <div>
                                                            <div style={{ fontSize: '12px', color: '#EF4444', fontWeight: '600', marginBottom: '4px' }}>
                                                                #{ticket.id} • Vence: {new Date(ticket.due_date!).toLocaleDateString('pt-BR')}
                                                            </div>
                                                            <div style={{ fontSize: '14px', color: 'rgb(var(--text-primary))', fontWeight: '500', lineHeight: '1.4' }}>
                                                                {ticket.subject}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <button
                                onClick={toggleTheme}
                                style={{
                                    padding: '10px',
                                    borderRadius: '8px',
                                    border: '1px solid rgb(var(--border-primary))',
                                    background: 'rgb(var(--bg-secondary))',
                                    color: 'rgb(var(--text-primary))',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'all 0.2s',
                                }}
                                onMouseEnter={e => { e.currentTarget.style.background = 'rgb(var(--bg-tertiary))'; }}
                                onMouseLeave={e => { e.currentTarget.style.background = 'rgb(var(--bg-secondary))'; }}
                                title={theme === 'light' ? "Mudar para modo escuro" : "Mudar para modo claro"}
                            >
                                {theme === 'light' ? (
                                    <MoonIcon style={{ width: '20px', height: '20px' }} />
                                ) : (
                                    <SunIcon style={{ width: '20px', height: '20px' }} />
                                )}
                            </button>
                            <button
                                onClick={loadData}
                                disabled={isLoading}
                                style={{
                                    padding: '10px 20px',
                                    borderRadius: '8px',
                                    border: '1px solid #D1D5DB',
                                    background: '#FFFFFF',
                                    color: '#374151',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    cursor: isLoading ? 'not-allowed' : 'pointer',
                                    opacity: isLoading ? 0.6 : 1,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    transition: 'all 0.2s',
                                }}
                                onMouseEnter={e => { if (!isLoading) e.currentTarget.style.background = '#F3F4F6'; }}
                                onMouseLeave={e => { if (!isLoading) e.currentTarget.style.background = '#FFFFFF'; }}
                            >
                                <ArrowPathIcon style={{ width: '16px', height: '16px' }} />
                                Atualizar
                            </button>
                            <button
                                onClick={() => setIsCreateModalOpen(true)}
                                style={{
                                    padding: '10px 20px',
                                    borderRadius: '8px',
                                    border: 'none',
                                    background: '#10B981', // Green for creation
                                    color: '#FFFFFF',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    boxShadow: '0 4px 6px -1px rgba(16, 185, 129, 0.3)',
                                    transition: 'all 0.2s transform'
                                }}
                                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                                onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                            >
                                <PlusIcon style={{ width: '18px', height: '18px' }} />
                                Nova Tarefa
                            </button>

                        </div>
                    </div>


                </div>
            </div>

            {/* Main Content */}
            <div style={{
                maxWidth: '1400px',
                margin: '0 auto',
                padding: '32px'
            }}>
                {/* Error */}
                {error && (
                    <div style={{
                        background: '#FEE2E2',
                        border: '1px solid #FCA5A5',
                        borderRadius: '8px',
                        padding: '16px',
                        marginBottom: '24px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px'
                    }}>
                        <XCircleIcon style={{ width: '20px', height: '20px', color: '#EF4444' }} />
                        <span style={{ color: '#991B1B', fontSize: '14px' }}>{error}</span>
                    </div>
                )}

                {/* Stats Cards - Interactive Filters */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                    gap: '20px',
                    marginBottom: '32px'
                }}>
                    <StatCard
                        title="Total de Tickets"
                        value={stats.total}
                        color="#6B7280" // Gray-500 for better background solid color
                        icon={<CheckCircleIcon style={{ width: '24px', height: '24px' }} />}
                        isLoading={isLoading}
                        isSelected={selectedFilter === 'all'}
                        onClick={() => setSelectedFilter('all')}
                    />
                    <StatCard
                        title="Ação Necessária"
                        value={stats.action}
                        color="rgb(var(--accent-orange-dark))"
                        icon={<ExclamationTriangleIcon style={{ width: '24px', height: '24px' }} />}
                        isLoading={isLoading}
                        isSelected={selectedFilter === 'action'}
                        onClick={() => setSelectedFilter('action')}
                    />
                    <StatCard
                        title="Aguardando Retorno"
                        value={stats.waiting}
                        color="rgb(var(--accent-blue))"
                        icon={<ClockIcon style={{ width: '24px', height: '24px' }} />}
                        isLoading={isLoading}
                        isSelected={selectedFilter === 'waiting'}
                        onClick={() => setSelectedFilter('waiting')}
                    />
                    <StatCard
                        title="Follow-up Necessário"
                        value={stats.followup}
                        color="rgb(var(--accent-red))"
                        icon={<ArrowPathIcon style={{ width: '24px', height: '24px' }} />}
                        isLoading={isLoading}
                        isSelected={selectedFilter === 'followup'}
                        onClick={() => setSelectedFilter('followup')}
                    />
                    <StatCard
                        title="Escalated"
                        value={stats.escalated}
                        color="#991B1B"
                        icon={<FireIcon style={{ width: '24px', height: '24px' }} />}
                        isLoading={isLoading}
                        isSelected={selectedFilter === 'escalated'}
                        onClick={() => setSelectedFilter('escalated')}
                    />
                    <StatCard
                        title="Prazos em Atenção"
                        value={stats.urgent}
                        color="#EF4444"
                        icon={<ExclamationCircleIcon style={{ width: '24px', height: '24px' }} />}
                        isLoading={isLoading}
                        isSelected={selectedFilter === 'urgent'}
                        onClick={() => setSelectedFilter('urgent')}
                    />
                </div>

                {/* Tickets List */}
                <div style={{
                    background: 'rgb(var(--bg-secondary))',
                    borderRadius: '12px',
                    border: '1px solid rgb(var(--border-primary))',
                    overflow: 'hidden'
                }}>
                    <div style={{
                        padding: '20px 24px',
                        borderBottom: '1px solid rgb(var(--border-primary))'
                    }}>
                        <h2 style={{
                            fontSize: '18px',
                            fontWeight: '600',
                            color: 'rgb(var(--text-primary))',
                            margin: 0
                        }}>
                            Tickets ({tickets.length})
                        </h2>
                    </div>

                    <div>
                        {isLoading ? (
                            Array.from({ length: 3 }).map((_, i) => (
                                <div
                                    key={i}
                                    style={{
                                        padding: '24px',
                                        borderBottom: '1px solid #F3F4F6'
                                    }}
                                >
                                    <div style={{
                                        height: '80px',
                                        background: '#F3F4F6',
                                        borderRadius: '8px',
                                        animation: 'pulse 2s infinite'
                                    }} />
                                </div>
                            ))
                        ) : tickets.length === 0 ? (
                            <div style={{
                                padding: '64px 24px',
                                textAlign: 'center'
                            }}>
                                <CheckCircleIcon style={{
                                    width: '48px',
                                    height: '48px',
                                    color: '#D1D5DB',
                                    margin: '0 auto 16px'
                                }} />
                                <p style={{
                                    fontSize: '16px',
                                    color: '#6B7280',
                                    margin: 0
                                }}>
                                    Nenhum ticket encontrado
                                </p>
                            </div>
                        ) : (
                            tickets.map((ticket, index) => (
                                <TicketRow
                                    key={ticket.id}
                                    ticket={ticket}
                                    type={ticket.type}
                                    color={ticket.color}
                                    isLast={index === tickets.length - 1}
                                    isSelected={selectedTicketIds.includes(ticket.id)}
                                    onToggleSelection={() => toggleTicketSelection(ticket.id)}
                                    onClick={() => handleTicketClick(ticket)}
                                    onBump={() => handleBump(ticket.id)}
                                />
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

// Stat Card Component
function StatCard({ title, value, color, icon, isLoading, isSelected, onClick }: any) {
    const [isHovered, setIsHovered] = useState(false);

    // Determines styles based on selection state
    const cardStyle = {
        background: isSelected ? color : 'rgb(var(--bg-secondary))',
        borderRadius: '12px',
        border: '1px solid',
        borderColor: isSelected ? 'transparent' : 'rgb(var(--border-primary))',
        padding: '24px',
        transition: 'all 0.2s',
        cursor: 'pointer',
        transform: isHovered ? 'translateY(-4px)' : 'translateY(0)',
        boxShadow: (isHovered || isSelected) ? '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)' : 'none',
        position: 'relative' as const,
        overflow: 'hidden',
        color: isSelected ? '#FFFFFF' : 'rgb(var(--text-secondary))'
    };

    const iconStyle = {
        width: '48px',
        height: '48px',
        borderRadius: '10px',
        // Use a semi-transparent white for selected, or a subtle tint for unselected (using CSS variable hack or just hardcoded opacity)
        background: isSelected ? 'rgba(255, 255, 255, 0.2)' : 'rgba(156, 163, 175, 0.1)', // generic gray tint for unselected
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: isSelected ? '#FFFFFF' : color,
        transition: 'all 0.2s'
    };

    const valueStyle = {
        fontSize: '36px',
        fontWeight: '700',
        color: isSelected ? '#FFFFFF' : color // Value takes the color when not selected
    };

    const titleStyle = {
        fontSize: '13px',
        fontWeight: '500',
        color: isSelected ? 'rgba(255, 255, 255, 0.9)' : 'rgb(var(--text-secondary))',
        marginBottom: '4px'
    };


    return (
        <div
            onClick={onClick}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={cardStyle}
        >
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '16px'
            }}>
                <div style={iconStyle}>
                    {icon}
                </div>
            </div>
            <div style={titleStyle}>
                {title}
            </div>
            {isLoading ? (
                <div style={{
                    height: '36px',
                    width: '80px',
                    background: isSelected ? 'rgba(255,255,255,0.2)' : '#F3F4F6',
                    borderRadius: '6px'
                }} />
            ) : (
                <div style={valueStyle}>
                    {value}
                </div>
            )}
        </div>
    );
}

// Ticket Row Component
function TicketRow({ ticket, type, color, isLast, isSelected, onToggleSelection, onClick, onBump }: any) {
    const [isHovered, setIsHovered] = useState(false);
    const daysSince = Math.floor((Date.now() - new Date(ticket.updated_on).getTime()) / (1000 * 60 * 60 * 24));

    // Subtle background colors for each type
    const getBgColor = () => {
        if (isHovered) return 'rgb(var(--bg-tertiary))';
        return 'rgb(var(--bg-secondary))';
    };

    const getBorderColor = () => {
        if (type === 'Ação Necessária') return 'rgb(var(--accent-orange))';
        if (type === 'Aguardando Retorno') return 'rgb(var(--accent-blue))';
        if (type === 'Follow-up') return 'rgb(var(--accent-red))';
        if (type === 'Escalated') return '#991B1B';
        return 'rgb(var(--border-primary))';
    };

    const getAccentColor = () => {
        if (type === 'Ação Necessária') return 'rgb(var(--accent-orange-dark))';
        if (type === 'Aguardando Retorno') return 'rgb(var(--accent-blue))';
        if (type === 'Follow-up') return 'rgb(var(--accent-red))';
        if (type === 'Escalated') return '#991B1B';
        return 'rgb(var(--text-secondary))';
    };

    // Tag styles
    const getTagStyle = () => {
        if (type === 'Ação Necessária') return { bg: '#FFEDD5', color: '#9A3412', border: 'none' };
        if (type === 'Aguardando Retorno') return { bg: '#DBEAFE', color: '#1E40AF', border: 'none' };
        if (type === 'Follow-up') return { bg: '#FEE2E2', color: '#991B1B', border: 'none' };
        if (type === 'Escalated') return { bg: '#991B1B', color: '#FFFFFF', border: 'none' };
        return { bg: '#F3F4F6', color: '#374151', border: 'none' };
    };

    const tagStyle = getTagStyle();
    const accentColor = getAccentColor();

    return (
        <div
            onClick={onClick}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{
                margin: '12px 16px',
                padding: '20px 24px',
                borderRadius: '12px',
                border: `1px solid ${getBorderColor()}`,
                borderLeftWidth: '4px',
                cursor: 'pointer',
                background: getBgColor(),
                transition: 'all 0.2s ease',
                boxShadow: isHovered
                    ? `0 4px 12px rgba(0,0,0,0.05)`
                    : '0 1px 3px rgba(0,0,0,0.02)',
                transform: isHovered ? 'translateY(-2px)' : 'translateY(0)'
            }}
        >
            <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                {/* Selection Checkbox */}
                <div
                    onClick={(e) => {
                        e.stopPropagation();
                        onToggleSelection();
                    }}
                    style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '6px',
                        border: `2px solid ${isSelected ? accentColor : 'rgb(var(--border-primary))'}`,
                        background: isSelected ? accentColor : 'transparent',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                    }}
                >
                    {isSelected && (
                        <CheckCircleIcon style={{ width: '16px', height: '16px', color: '#FFFFFF' }} />
                    )}
                </div>

                {/* Content */}
                <div style={{ flex: 1 }}>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        marginBottom: '8px'
                    }}>
                        <span style={{
                            fontSize: '13px',
                            fontWeight: '600',
                            color: accentColor
                        }}>
                            #{ticket.id}
                        </span>
                        <span style={{
                            padding: '4px 10px',
                            borderRadius: '4px',
                            background: tagStyle.bg,
                            color: tagStyle.color,
                            border: tagStyle.border,
                            fontSize: '12px',
                            fontWeight: '600'
                        }}>
                            {type}
                        </span>
                        {ticket.priority && (
                            <span style={{
                                padding: '4px 10px',
                                borderRadius: '4px',
                                background: '#FEF3C7',
                                color: '#92400E',
                                fontSize: '12px',
                                fontWeight: '500'
                            }}>
                                {ticket.priority}
                            </span>
                        )}
                        {ticket.due_date && (() => {
                            const today = new Date().toISOString().split('T')[0];
                            const isUrgent = ticket.due_date <= today;
                            return isUrgent ? (
                                <span style={{
                                    padding: '4px 10px',
                                    borderRadius: '4px',
                                    background: '#FEE2E2',
                                    color: '#991B1B',
                                    fontSize: '12px',
                                    fontWeight: '600',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    animation: 'pulse 2s infinite'
                                }}>
                                    <ExclamationCircleIcon style={{ width: '14px', height: '14px' }} />
                                    Previsto: {new Date(ticket.due_date).toLocaleDateString('pt-BR')}
                                </span>
                            ) : null;
                        })()}
                        <span style={{
                            fontSize: '12px',
                            color: 'rgb(var(--text-tertiary))',
                            marginLeft: 'auto'
                        }}>
                            {daysSince === 0 ? 'Hoje' : `${daysSince} dia${daysSince > 1 ? 's' : ''} atrás`}
                        </span>
                        <span style={{
                            padding: '4px 10px',
                            borderRadius: '4px',
                            background: '#F3E8FF', // Purple 100
                            color: '#6B21A8', // Purple 800
                            fontSize: '12px',
                            fontWeight: '600'
                        }}>
                            {ticket.status}
                        </span>
                    </div>

                    <h3 style={{
                        fontSize: '15px',
                        fontWeight: '600',
                        color: 'rgb(var(--text-primary))',
                        margin: '0 0 8px 0',
                        lineHeight: '1.5'
                    }}>
                        {ticket.subject}
                    </h3>

                    {ticket.last_note && (
                        <div style={{
                            padding: '12px',
                            background: 'rgb(var(--bg-tertiary))',
                            borderLeft: `3px solid ${accentColor}`,
                            borderRadius: '4px',
                            marginTop: '12px'
                        }}>
                            <p style={{
                                fontSize: '13px',
                                color: 'rgb(var(--text-secondary))',
                                margin: 0,
                                fontStyle: 'italic',
                                lineHeight: '1.5'
                            }}>
                                "{ticket.last_note.substring(0, 150)}{ticket.last_note.length > 150 ? '...' : ''}"
                            </p>
                        </div>
                    )}
                </div>

                {/* Buttons */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {type === 'Follow-up' && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onBump();
                            }}
                            style={{
                                padding: '8px 16px',
                                borderRadius: '6px',
                                border: '1px solid #93C5FD', // Blue 300
                                background: '#EFF6FF', // Blue 50
                                color: '#1D4ED8', // Blue 700
                                fontSize: '13px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                transition: 'all 0.15s'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#DBEAFE'; // Blue 100
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = '#EFF6FF'; // Blue 50
                            }}
                        >
                            {/* Replace with Icon if needed, but text is fine */}
                            Auto Reply
                        </button>
                    )}

                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            window.open(`https://redmine.platform.brobot.com.br/issues/${ticket.id}`, '_blank');
                        }}
                        style={{
                            padding: '8px 16px',
                            borderRadius: '6px',
                            border: `1px solid ${accentColor}`,
                            background: 'rgb(var(--bg-secondary))',
                            color: accentColor,
                            fontSize: '13px',
                            fontWeight: '500',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            transition: 'all 0.15s'
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.background = accentColor;
                            e.currentTarget.style.color = '#FFFFFF';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'rgb(var(--bg-secondary))';
                            e.currentTarget.style.color = accentColor;
                        }}
                    >
                        Abrir Ticket
                    </button>
                </div>
            </div>
        </div>
    );
}
