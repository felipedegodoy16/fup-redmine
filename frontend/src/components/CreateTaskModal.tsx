import React, { useState, useEffect } from 'react';
import { XMarkIcon, PaperAirplaneIcon } from '@heroicons/react/24/outline';

interface CreateTaskModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
    initialParentId?: number | null;
}

export function CreateTaskModal({ isOpen, onClose, onSuccess, initialParentId = null }: CreateTaskModalProps) {
    const [projects, setProjects] = useState<{ id: number; name: string }[]>([]);
    const [users, setUsers] = useState<{ id: number; name: string }[]>([]);
    const [openTasks, setOpenTasks] = useState<{ id: number; subject: string, status: string }[]>([]);

    const [projectId, setProjectId] = useState<number | ''>('');
    const [subject, setSubject] = useState('');
    const [description, setDescription] = useState('');
    const [assigneeId, setAssigneeId] = useState<number | ''>('');
    const [watcherIds, setWatcherIds] = useState<number[]>([]);
    const [parentId, setParentId] = useState<string>(initialParentId ? String(initialParentId) : '');
    const [relationType, setRelationType] = useState<'parent' | 'relates'>('parent');
    const [parentPreview, setParentPreview] = useState<{ id: number, subject: string, status: string } | null>(null);
    const [isLoadingPreview, setIsLoadingPreview] = useState(false);

    const [isLoadingData, setIsLoadingData] = useState(false);
    const [isCreating, setIsCreating] = useState(false);

    // Search and Dropdown states
    const [assigneeSearch, setAssigneeSearch] = useState('');
    const [isAssigneeDropdownOpen, setIsAssigneeDropdownOpen] = useState(false);
    const [watcherSearch, setWatcherSearch] = useState('');
    const [isWatcherDropdownOpen, setIsWatcherDropdownOpen] = useState(false);
    const [taskSearch, setTaskSearch] = useState('');
    const [isTaskDropdownOpen, setIsTaskDropdownOpen] = useState(false);
    const [isSearchingTasks, setIsSearchingTasks] = useState(false);

    // Debounce preview fetch
    useEffect(() => {
        if (!parentId || parentId.length < 2) {
            setParentPreview(null);
            return;
        }

        const timeoutId = setTimeout(async () => {
            setIsLoadingPreview(true);
            try {
                const res = await fetch(`http://localhost:8000/api/ticket/${parentId}/preview`);
                if (res.ok) {
                    const data = await res.json();
                    setParentPreview(data);
                } else {
                    setParentPreview(null);
                }
            } catch (err) {
                setParentPreview(null);
            } finally {
                setIsLoadingPreview(false);
            }
        }, 800);

        return () => clearTimeout(timeoutId);
    }, [parentId]);

    // Search tasks on query change
    useEffect(() => {
        if (!isTaskDropdownOpen) return;

        const timeoutId = setTimeout(async () => {
            setIsSearchingTasks(true);
            try {
                const res = await fetch(`http://localhost:8000/api/issues/open?q=${encodeURIComponent(taskSearch)}`);
                if (res.ok) {
                    const data = await res.json();
                    setOpenTasks(data);
                }
            } catch (err) {
                console.error("Failed to search tasks:", err);
            } finally {
                setIsSearchingTasks(false);
            }
        }, 500);

        return () => clearTimeout(timeoutId);
    }, [taskSearch, isTaskDropdownOpen]);

    useEffect(() => {
        if (isOpen) {
            setParentId(initialParentId ? String(initialParentId) : '');
            fetchData();
        }
    }, [isOpen, initialParentId]);

    const fetchData = async () => {
        setIsLoadingData(true);
        try {
            const [projectsRes, usersRes] = await Promise.all([
                fetch('http://localhost:8000/api/projects'),
                fetch('http://localhost:8000/api/users')
            ]);

            if (projectsRes.ok) {
                const data = await projectsRes.json();
                setProjects(data);
                if (data.length > 0) setProjectId(data[0].id); // Auto select first project
            }
            if (usersRes.ok) {
                const data = await usersRes.json();
                setUsers(data);
            }
            // Fetch initial recent tasks for the dropdown
            const tasksRes = await fetch('http://localhost:8000/api/issues/open');
            if (tasksRes.ok) {
                const data = await tasksRes.json();
                setOpenTasks(data);
            }
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setIsLoadingData(false);
        }
    };

    const handleCreate = async () => {
        if (!projectId || !subject.trim()) {
            alert('Projeto e Título são origatórios.');
            return;
        }

        setIsCreating(true);
        try {
            // Se for relação do tipo "relates" e não "parent", criamos a issue sem parent e ligamos depois.
            // Para "parent", passamos parent_issue_id na criação.

            const payload = {
                project_id: Number(projectId),
                subject,
                description,
                assignee_id: assigneeId ? Number(assigneeId) : null,
                watcher_user_ids: watcherIds,
                parent_issue_id: (relationType === 'parent' && parentId) ? Number(parentId) : null
            };

            const res = await fetch('http://localhost:8000/api/issues', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                const createdData = await res.json();

                // Se foi sucesso e é do "relates", temos que criar a relação agora
                if (relationType === 'relates' && parentId && createdData.issue_id) {
                    try {
                        await fetch(`http://localhost:8000/api/ticket/${createdData.issue_id}/relations`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ issue_to_id: Number(parentId), relation_type: 'relates' })
                        });
                    } catch (relErr) {
                        console.error("Failed to create relation:", relErr);
                        // Don't block success message for the issue itself
                    }
                }

                alert('Tarefa criada com sucesso!');
                // Reset form
                setSubject('');
                setDescription('');
                setAssigneeId('');
                setWatcherIds([]);
                setParentId(initialParentId ? String(initialParentId) : '');

                onSuccess?.();
                onClose();
            } else {
                const err = await res.json();
                alert(`Erro ao criar tarefa: ${err.detail || 'Erro desconhecido'}`);
            }
        } catch (error) {
            console.error('Error creating task:', error);
            alert('Erro ao criar tarefa.');
        } finally {
            setIsCreating(false);
        }
    };

    const toggleWatcher = (userId: number) => {
        setWatcherIds(prev =>
            prev.includes(userId)
                ? prev.filter(id => id !== userId)
                : [...prev, userId]
        );
    };

    const filteredAssignees = users.filter(u =>
        u.name.toLowerCase().includes(assigneeSearch.toLowerCase())
    );

    const filteredWatchers = users.filter(u =>
        u.name.toLowerCase().includes(watcherSearch.toLowerCase())
    );

    // Filtering is now done on the server, but we keep this for instant response on current batch
    const filteredTasks = openTasks;

    const selectedAssigneeName = users.find(u => u.id === assigneeId)?.name || '(Nenhum)';
    const selectedTaskSubject = openTasks.find(t => String(t.id) === parentId)?.subject || '';

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[10000]" style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            padding: '16px',
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh'
        }} onClick={onClose}>
            <div style={{
                background: 'rgb(var(--bg-secondary))',
                borderRadius: '12px',
                border: '1px solid rgb(var(--border-primary))',
                width: '100%',
                maxWidth: '600px',
                maxHeight: '90vh',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                overflow: 'hidden',
                animation: 'zoomIn 0.2s ease-out'
            }} onClick={e => e.stopPropagation()}>

                {/* Header Container styling matching TicketModal */}
                <div style={{
                    padding: '24px 32px',
                    borderBottom: '1px solid rgb(var(--border-primary))',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'start' // Changed from center to match TicketModal header layout
                }}>
                    <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                            <span style={{ fontSize: '12px', fontWeight: '700', color: 'rgb(var(--accent-blue))' }}>
                                AÇÃO
                            </span>
                            <span style={{
                                padding: '4px 10px',
                                borderRadius: '4px',
                                background: 'rgb(var(--bg-tertiary))',
                                color: 'rgb(var(--text-secondary))',
                                fontSize: '12px',
                                fontWeight: '600',
                                textTransform: 'uppercase'
                            }}>
                                CRIAÇÃO DE TAREFA
                            </span>
                        </div>
                        <h2 style={{ fontSize: '20px', fontWeight: '700', color: 'rgb(var(--text-primary))', margin: 0, lineHeight: '1.4' }}>
                            {initialParentId ? `Criar Subtarefa para #${initialParentId}` : 'Criar Nova Tarefa'}
                        </h2>
                    </div>
                    <button onClick={onClose} style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'rgb(var(--text-tertiary))',
                        padding: '4px'
                    }}>
                        <XMarkIcon style={{ width: '24px', height: '24px' }} />
                    </button>
                </div>

                {/* Body */}
                <div style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '32px',
                    background: 'rgb(var(--bg-primary))',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '20px'
                }}>
                    {isLoadingData ? (
                        <div style={{ textAlign: 'center', padding: '20px', color: 'rgb(var(--text-tertiary))' }}>
                            Carregando dados...
                        </div>
                    ) : (
                        <>
                            {/* Project */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <label style={{ fontSize: '14px', fontWeight: '600', color: 'rgb(var(--text-secondary))' }}>
                                    Projeto *
                                </label>
                                <select
                                    value={projectId}
                                    onChange={e => setProjectId(Number(e.target.value))}
                                    style={{
                                        padding: '10px 12px',
                                        borderRadius: '8px',
                                        border: '1px solid rgb(var(--border-primary))',
                                        background: 'rgb(var(--bg-secondary))',
                                        color: 'rgb(var(--text-primary))',
                                        fontSize: '14px'
                                    }}
                                >
                                    <option value="" disabled>Selecione um projeto...</option>
                                    {projects.map(p => (
                                        <option key={p.id} value={p.id}>{p.name}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Subject */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <label style={{ fontSize: '14px', fontWeight: '600', color: 'rgb(var(--text-secondary))' }}>
                                    Título *
                                </label>
                                <input
                                    type="text"
                                    value={subject}
                                    onChange={e => setSubject(e.target.value)}
                                    placeholder="Resumo da tarefa"
                                    style={{
                                        padding: '10px 12px',
                                        borderRadius: '8px',
                                        border: '1px solid rgb(var(--border-primary))',
                                        background: 'rgb(var(--bg-secondary))',
                                        color: 'rgb(var(--text-primary))',
                                        fontSize: '14px'
                                    }}
                                />
                            </div>

                            {/* Description */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <label style={{ fontSize: '14px', fontWeight: '600', color: 'rgb(var(--text-secondary))' }}>
                                    Descrição
                                </label>
                                <textarea
                                    value={description}
                                    onChange={e => setDescription(e.target.value)}
                                    placeholder="Detalhes adicionais"
                                    style={{
                                        width: 'calc(100% - 24px)',
                                        minHeight: '100px',
                                        padding: '10px 12px',
                                        borderRadius: '8px',
                                        border: '1px solid rgb(var(--border-primary))',
                                        background: 'rgb(var(--bg-secondary))',
                                        color: 'rgb(var(--text-primary))',
                                        fontSize: '14px',
                                        resize: 'vertical'
                                    }}
                                />
                            </div>

                            {/* Assignee & Parent ID */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    <label style={{ fontSize: '14px', fontWeight: '600', color: 'rgb(var(--text-secondary))' }}>
                                        Responsável
                                    </label>
                                    <div style={{ position: 'relative' }}>
                                        <div
                                            onClick={() => setIsAssigneeDropdownOpen(!isAssigneeDropdownOpen)}
                                            style={{
                                                padding: '10px 12px',
                                                borderRadius: '8px',
                                                border: '1px solid rgb(var(--border-primary))',
                                                background: 'rgb(var(--bg-secondary))',
                                                color: 'rgb(var(--text-primary))',
                                                fontSize: '14px',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center'
                                            }}
                                        >
                                            <span style={{ color: assigneeId ? 'rgb(var(--text-primary))' : 'rgb(var(--text-tertiary))' }}>
                                                {selectedAssigneeName}
                                            </span>
                                            <svg style={{ width: '16px', height: '16px', color: 'rgb(var(--text-tertiary))' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                            </svg>
                                        </div>

                                        {isAssigneeDropdownOpen && (
                                            <div style={{
                                                position: 'absolute',
                                                top: '100%',
                                                left: 0,
                                                width: '100%',
                                                marginTop: '4px',
                                                background: 'rgb(var(--bg-secondary))',
                                                border: '1px solid rgb(var(--border-primary))',
                                                borderRadius: '8px',
                                                zIndex: 100,
                                                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                                                maxHeight: '200px',
                                                display: 'flex',
                                                flexDirection: 'column'
                                            }}>
                                                <input
                                                    autoFocus
                                                    type="text"
                                                    value={assigneeSearch}
                                                    onChange={e => setAssigneeSearch(e.target.value)}
                                                    placeholder="Buscar usuário..."
                                                    onClick={e => e.stopPropagation()}
                                                    style={{
                                                        padding: '10px',
                                                        border: 'none',
                                                        borderBottom: '1px solid rgb(var(--border-primary))',
                                                        background: 'transparent',
                                                        color: 'rgb(var(--text-primary))',
                                                        fontSize: '14px',
                                                        outline: 'none',
                                                        width: 'calc(100% - 20px)'
                                                    }}
                                                />
                                                <div style={{ overflowY: 'auto', flex: 1 }}>
                                                    <div
                                                        onClick={() => {
                                                            setAssigneeId('');
                                                            setIsAssigneeDropdownOpen(false);
                                                            setAssigneeSearch('');
                                                        }}
                                                        style={{
                                                            padding: '10px 12px',
                                                            cursor: 'pointer',
                                                            fontSize: '14px',
                                                            color: 'rgb(var(--text-secondary))',
                                                            background: assigneeId === '' ? 'rgb(var(--bg-tertiary))' : 'transparent'
                                                        }}
                                                    >
                                                        (Nenhum)
                                                    </div>
                                                    {filteredAssignees.map(u => (
                                                        <div
                                                            key={u.id}
                                                            onClick={() => {
                                                                setAssigneeId(u.id);
                                                                setIsAssigneeDropdownOpen(false);
                                                                setAssigneeSearch('');
                                                            }}
                                                            style={{
                                                                padding: '10px 12px',
                                                                cursor: 'pointer',
                                                                fontSize: '14px',
                                                                color: 'rgb(var(--text-primary))',
                                                                background: assigneeId === u.id ? 'rgb(var(--bg-tertiary))' : 'transparent'
                                                            }}
                                                        >
                                                            {u.name}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', position: 'relative' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <label style={{ fontSize: '14px', fontWeight: '600', color: 'rgb(var(--text-secondary))' }}>
                                            Referência / Vínculo
                                        </label>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <label style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', color: 'rgb(var(--text-secondary))', cursor: 'pointer' }}>
                                                <input
                                                    type="radio"
                                                    checked={relationType === 'parent'}
                                                    onChange={() => setRelationType('parent')}
                                                    style={{ accentColor: 'rgb(var(--accent-blue))' }}
                                                /> Subtarefa (Pai)
                                            </label>
                                            <label style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', color: 'rgb(var(--text-secondary))', cursor: 'pointer' }}>
                                                <input
                                                    type="radio"
                                                    checked={relationType === 'relates'}
                                                    onChange={() => setRelationType('relates')}
                                                    style={{ accentColor: 'rgb(var(--accent-blue))' }}
                                                /> Relacionada
                                            </label>
                                        </div>
                                    </div>

                                    <div style={{ position: 'relative' }}>
                                        <div
                                            onClick={() => setIsTaskDropdownOpen(!isTaskDropdownOpen)}
                                            style={{
                                                padding: '10px 12px',
                                                borderRadius: '8px',
                                                border: '1px solid rgb(var(--border-primary))',
                                                background: 'rgb(var(--bg-secondary))',
                                                color: 'rgb(var(--text-primary))',
                                                fontSize: '14px',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                minHeight: '42px'
                                            }}
                                        >
                                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                {parentId ? (
                                                    <>
                                                        <span style={{ fontSize: '12px', fontWeight: '600', color: 'rgb(var(--accent-blue))' }}>#{parentId}</span>
                                                        <span style={{ fontSize: '13px', color: 'rgb(var(--text-primary))', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '180px' }}>
                                                            {selectedTaskSubject}
                                                        </span>
                                                    </>
                                                ) : (
                                                    <span style={{ color: 'rgb(var(--text-tertiary))' }}>Pesquisar tarefa...</span>
                                                )}
                                            </div>
                                            <svg style={{ width: '16px', height: '16px', color: 'rgb(var(--text-tertiary))' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                            </svg>
                                        </div>

                                        {isTaskDropdownOpen && (
                                            <div style={{
                                                position: 'absolute',
                                                top: '100%',
                                                left: 0,
                                                width: '100%',
                                                marginTop: '4px',
                                                background: 'rgb(var(--bg-secondary))',
                                                border: '1px solid rgb(var(--border-primary))',
                                                borderRadius: '8px',
                                                zIndex: 100,
                                                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                                                maxHeight: '250px',
                                                display: 'flex',
                                                flexDirection: 'column'
                                            }}>
                                                <div style={{ padding: '8px 12px', borderBottom: '1px solid rgb(var(--border-primary))', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <input
                                                        autoFocus
                                                        type="text"
                                                        value={taskSearch}
                                                        onChange={e => setTaskSearch(e.target.value)}
                                                        placeholder="Buscar por ID ou Título..."
                                                        onClick={e => e.stopPropagation()}
                                                        style={{
                                                            padding: '6px',
                                                            border: 'none',
                                                            background: 'transparent',
                                                            color: 'rgb(var(--text-primary))',
                                                            fontSize: '14px',
                                                            outline: 'none',
                                                            width: '100%'
                                                        }}
                                                    />
                                                    {isSearchingTasks && (
                                                        <div style={{ width: '12px', height: '12px', border: '2px solid rgb(var(--accent-blue))', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }}></div>
                                                    )}
                                                </div>
                                                <div style={{ overflowY: 'auto', flex: 1 }}>
                                                    <div
                                                        onClick={() => {
                                                            setParentId('');
                                                            setIsTaskDropdownOpen(false);
                                                            setTaskSearch('');
                                                        }}
                                                        style={{
                                                            padding: '10px 12px',
                                                            cursor: 'pointer',
                                                            fontSize: '14px',
                                                            color: 'rgb(var(--text-secondary))',
                                                            background: parentId === '' ? 'rgb(var(--bg-tertiary))' : 'transparent'
                                                        }}
                                                    >
                                                        (Nenhuma)
                                                    </div>
                                                    {filteredTasks.length === 0 && !isSearchingTasks && taskSearch && (
                                                        <div style={{ padding: '20px', textAlign: 'center', fontSize: '13px', color: 'rgb(var(--text-tertiary))' }}>
                                                            Nenhuma tarefa encontrada.
                                                        </div>
                                                    )}
                                                    {filteredTasks.map(t => (
                                                        <div
                                                            key={t.id}
                                                            onClick={() => {
                                                                setParentId(String(t.id));
                                                                setIsTaskDropdownOpen(false);
                                                                setTaskSearch('');
                                                            }}
                                                            style={{
                                                                padding: '10px 12px',
                                                                cursor: 'pointer',
                                                                borderBottom: '1px solid rgb(var(--border-primary))',
                                                                background: parentId === String(t.id) ? 'rgb(var(--bg-tertiary))' : 'transparent'
                                                            }}
                                                        >
                                                            <div style={{ fontSize: '11px', fontWeight: '700', color: 'rgb(var(--accent-blue))', display: 'flex', justifyContent: 'space-between' }}>
                                                                <span>#{t.id}</span>
                                                                <span style={{ fontSize: '9px', background: 'rgb(var(--bg-tertiary))', padding: '1px 4px', borderRadius: '3px', color: 'rgb(var(--text-secondary))' }}>{t.status}</span>
                                                            </div>
                                                            <div style={{ fontSize: '13px', color: 'rgb(var(--text-primary))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                {t.subject}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Watchers */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <label style={{ fontSize: '14px', fontWeight: '600', color: 'rgb(var(--text-secondary))' }}>
                                    Observadores
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <div
                                        onClick={() => setIsWatcherDropdownOpen(!isWatcherDropdownOpen)}
                                        style={{
                                            padding: '10px 12px',
                                            borderRadius: '8px',
                                            border: '1px solid rgb(var(--border-primary))',
                                            background: 'rgb(var(--bg-secondary))',
                                            color: 'rgb(var(--text-primary))',
                                            fontSize: '14px',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            minHeight: '42px',
                                            flexWrap: 'wrap',
                                            gap: '8px'
                                        }}
                                    >
                                        {watcherIds.length === 0 ? (
                                            <span style={{ color: 'rgb(var(--text-tertiary))' }}>Clique para selecionar observadores...</span>
                                        ) : (
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                                {watcherIds.map(id => {
                                                    const u = users.find(user => user.id === id);
                                                    return (
                                                        <span key={id} style={{
                                                            background: 'rgb(var(--bg-tertiary))',
                                                            padding: '2px 8px',
                                                            borderRadius: '4px',
                                                            fontSize: '12px',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '4px'
                                                        }}>
                                                            {u?.name}
                                                            <XMarkIcon
                                                                onClick={(e) => { e.stopPropagation(); toggleWatcher(id); }}
                                                                style={{ width: '12px', height: '12px', cursor: 'pointer' }}
                                                            />
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                        )}
                                        <svg style={{ width: '16px', height: '16px', color: 'rgb(var(--text-tertiary))', marginLeft: 'auto' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </div>

                                    {isWatcherDropdownOpen && (
                                        <div style={{
                                            position: 'absolute',
                                            bottom: '100%',
                                            left: 0,
                                            width: '100%',
                                            marginBottom: '4px',
                                            background: 'rgb(var(--bg-secondary))',
                                            border: '1px solid rgb(var(--border-primary))',
                                            borderRadius: '8px',
                                            zIndex: 100,
                                            boxShadow: '0 -4px 12px rgba(0, 0, 0, 0.1)',
                                            maxHeight: '200px',
                                            display: 'flex',
                                            flexDirection: 'column'
                                        }}>
                                            <input
                                                autoFocus
                                                type="text"
                                                value={watcherSearch}
                                                onChange={e => setWatcherSearch(e.target.value)}
                                                placeholder="Buscar observador..."
                                                onClick={e => e.stopPropagation()}
                                                style={{
                                                    padding: '10px',
                                                    border: 'none',
                                                    borderBottom: '1px solid rgb(var(--border-primary))',
                                                    background: 'transparent',
                                                    color: 'rgb(var(--text-primary))',
                                                    fontSize: '14px',
                                                    outline: 'none',
                                                    width: 'calc(100% - 20px)'
                                                }}
                                            />
                                            <div style={{ overflowY: 'auto', flex: 1 }}>
                                                {filteredWatchers.map(u => (
                                                    <div
                                                        key={u.id}
                                                        onClick={(e) => {
                                                            toggleWatcher(u.id);
                                                            // Optional: don't close for multi-select
                                                        }}
                                                        style={{
                                                            padding: '10px 12px',
                                                            cursor: 'pointer',
                                                            fontSize: '14px',
                                                            color: 'rgb(var(--text-primary))',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '8px',
                                                            background: watcherIds.includes(u.id) ? 'rgb(var(--bg-tertiary))' : 'transparent'
                                                        }}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={watcherIds.includes(u.id)}
                                                            readOnly
                                                            style={{ pointerEvents: 'none' }}
                                                        />
                                                        {u.name}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* Footer */}
                <div style={{
                    padding: '20px 32px',
                    background: 'rgb(var(--bg-secondary))',
                    borderTop: '1px solid rgb(var(--border-primary))',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '12px'
                }}>
                    <button
                        onClick={onClose}
                        style={{
                            padding: '10px 20px',
                            borderRadius: '8px',
                            border: '1px solid rgb(var(--border-primary))',
                            background: 'transparent',
                            color: 'rgb(var(--text-primary))',
                            fontSize: '14px',
                            fontWeight: '600',
                            cursor: 'pointer',
                        }}
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleCreate}
                        disabled={isCreating || !projectId || !subject.trim()}
                        style={{
                            padding: '10px 24px',
                            borderRadius: '8px',
                            border: 'none',
                            background: (isCreating || !projectId || !subject.trim()) ? '#9CA3AF' : '#10B981',
                            color: 'white',
                            fontSize: '14px',
                            fontWeight: '600',
                            cursor: (isCreating || !projectId || !subject.trim()) ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            boxShadow: '0 4px 6px -1px rgba(16, 185, 129, 0.3)'
                        }}
                    >
                        <PaperAirplaneIcon style={{ width: '18px', height: '18px' }} />
                        {isCreating ? 'Criando...' : 'Criar Tarefa'}
                    </button>
                </div>
            </div>
            <style jsx>{`
                @keyframes zoomIn {
                    from { transform: scale(0.95); opacity: 0; }
                    to { transform: scale(1); opacity: 1; }
                }
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
}
