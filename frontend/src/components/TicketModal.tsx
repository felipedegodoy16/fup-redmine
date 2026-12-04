import React from 'react';
import { Ticket } from '@/types';
import { XMarkIcon, PaperAirplaneIcon, ArrowTopRightOnSquareIcon, SparklesIcon, PaperClipIcon, TrashIcon, PlusIcon } from '@heroicons/react/24/outline';

interface TicketModalProps {
    ticket: Ticket | null;
    isOpen: boolean;
    onClose: () => void;
    onBump: (ticketId: number) => void;
    onSuccess?: () => void;
    onCreateSubtask?: (parentId: number) => void;
}

export function TicketModal({ ticket, isOpen, onClose, onBump, onSuccess, onCreateSubtask }: TicketModalProps) {
    const [replyText, setReplyText] = React.useState('');
    const [sendEmail, setSendEmail] = React.useState(true);
    const [isSending, setIsSending] = React.useState(false);
    const [history, setHistory] = React.useState<any[]>([]);
    const [ticketDetails, setTicketDetails] = React.useState<any>(null);
    const [selectedDoneRatio, setSelectedDoneRatio] = React.useState<number | null>(null);
    const [isLoadingHistory, setIsLoadingHistory] = React.useState(false);
    const [statuses, setStatuses] = React.useState<{ id: number, name: string }[]>([]);
    const [selectedStatus, setSelectedStatus] = React.useState<number | null>(null);
    const [isGeneratingAI, setIsGeneratingAI] = React.useState(false);
    const [uploadedFiles, setUploadedFiles] = React.useState<Array<{ token: string, filename: string, content_type: string }>>([]);
    const [isUploading, setIsUploading] = React.useState(false);
    const [selectedDueDate, setSelectedDueDate] = React.useState<string | null>(null);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    // Reset state and fetch details when modal opens
    React.useEffect(() => {
        if (isOpen && ticket) {
            setReplyText('');
            setSendEmail(true);
            setIsSending(false);
            setHistory([]);
            setTicketDetails(null);
            setSelectedDoneRatio(null);
            setUploadedFiles([]);
            setSelectedStatus(null);
            setSelectedDueDate(null);
            fetchTicketDetails(ticket.id);
            fetchStatuses();
        }
    }, [ticket?.id, isOpen]);

    const fetchStatuses = async () => {
        if (statuses.length > 0) return;
        try {
            const res = await fetch(`http://localhost:8000/api/statuses`);
            if (res.ok) {
                const data = await res.json();
                setStatuses(data);
            }
        } catch (error) {
            console.error("Failed to fetch statuses:", error);
        }
    };

    const fetchTicketDetails = async (id: number) => {
        setIsLoadingHistory(true);
        try {
            const res = await fetch(`http://localhost:8000/api/ticket/${id}`);
            if (res.ok) {
                const data = await res.json();
                setHistory(data.history || []);
                setTicketDetails(data);
                setSelectedDoneRatio(data.done_ratio !== undefined ? data.done_ratio : null);
                setSelectedDueDate(data.due_date ? data.due_date : null);
            }
        } catch (error) {
            console.error("Failed to fetch history:", error);
        } finally {
            setIsLoadingHistory(false);
        }
    };

    const handleAIAssist = async () => {
        if (!ticket) return;
        setIsGeneratingAI(true);
        try {
            const res = await fetch(`http://localhost:8000/api/ai/assist/${ticket.id}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ draft: replyText })
            });
            if (res.ok) {
                const data = await res.json();
                setReplyText(data.suggestion);
            } else {
                alert("Erro ao gerar sugestão de AI.");
            }
        } catch (error) {
            console.error("AI Error:", error);
            alert("Erro ao chamar AI.");
        } finally {
            setIsGeneratingAI(false);
        }
    };

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return;

        const file = e.target.files[0];
        setIsUploading(true);

        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch('http://localhost:8000/api/upload', {
                method: 'POST',
                body: formData
            });

            if (res.ok) {
                const data = await res.json();
                setUploadedFiles(prev => [...prev, data]);
            } else {
                alert('Erro ao fazer upload do arquivo.');
            }
        } catch (error) {
            console.error('Error uploading file:', error);
            alert('Erro ao fazer upload do arquivo.');
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const removeFile = (token: string) => {
        setUploadedFiles(prev => prev.filter(f => f.token !== token));
    };

    if (!isOpen || !ticket) return null;

    const handleReply = async () => {
        if (!ticket) return;
        if (!replyText.trim() && uploadedFiles.length === 0 && selectedStatus === null && selectedDoneRatio === null) return;
        setIsSending(true);
        try {
            const response = await fetch(`http://localhost:8000/api/reply/${ticket.id}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    note: replyText,
                    send_email: sendEmail,
                    uploads: uploadedFiles,
                    status_id: selectedStatus,
                    done_ratio: selectedDoneRatio,
                    due_date: selectedDueDate
                })
            });
            if (response.ok) {
                alert('Resposta enviada com sucesso!');
                setReplyText('');
                setUploadedFiles([]);
                onSuccess?.();
                onClose(); // Close modal on success for now
            } else {
                alert('Erro ao enviar resposta.');
            }
        } catch (error) {
            console.error('Error sending reply:', error);
            alert('Erro ao enviar resposta.');
        } finally {
            setIsSending(false);
        }
    };

    // Logic replicated from TicketRow to ensure exact visual match
    const getAccentColor = (status: string | undefined) => {
        if (!status) return 'rgb(var(--border-primary))';
        const s = status.toLowerCase();
        if (s.includes('ação necessária')) return 'rgb(var(--accent-orange))';
        if (s.includes('aguardando retorno')) return 'rgb(var(--accent-blue))';
        if (s.includes('follow-up')) return 'rgb(var(--accent-red))';
        if (s.includes('escalat')) return '#991B1B';
        return 'rgb(var(--border-primary))';
    };

    const getTagStyle = (status: string | undefined) => {
        if (!status) return { bg: '#F3F4F6', color: '#374151', border: 'none' };
        const s = status.toLowerCase();
        if (s.includes('ação necessária')) return { bg: '#FFEDD5', color: '#9A3412', border: 'none' };
        if (s.includes('aguardando retorno')) return { bg: '#DBEAFE', color: '#1E40AF', border: 'none' };
        if (s.includes('follow-up')) return { bg: '#FEE2E2', color: '#991B1B', border: 'none' };
        if (s.includes('escalat')) return { bg: '#991B1B', color: '#FFFFFF', border: 'none' };
        return { bg: '#F3F4F6', color: '#374151', border: 'none' };
    };

    const accentColor = getAccentColor(ticket.status);
    const tagStyle = getTagStyle(ticket.status);

    return (
        <div
            className="fixed inset-0 z-[9999]"
            style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(0, 0, 0, 0.5)',
                backdropFilter: 'blur(4px)',
                padding: '16px', // p-4 equivalent
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100vw',
                height: '100vh',
                zIndex: 9999
            }}
            onClick={onClose}
        >
            <div
                // Card Container - Matching TicketRow styles
                style={{
                    background: 'rgb(var(--bg-secondary))',
                    borderRadius: '12px',
                    border: '1px solid rgb(var(--border-primary))',
                    borderLeft: `6px solid ${accentColor}`, // Thicker left border for modal emphasis
                    width: '100%',
                    maxWidth: '800px',
                    maxHeight: '90vh',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                    overflow: 'hidden',
                    animation: 'zoomIn 0.2s ease-out'
                }}
                onClick={e => e.stopPropagation()}
            >
                {/* Header Section (Like the row top part) */}
                <div style={{
                    padding: '24px 32px',
                    borderBottom: '1px solid rgb(var(--border-primary))',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'start'
                }}>
                    <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                            <span style={{ fontSize: '14px', fontWeight: '700', color: accentColor }}>
                                #{ticket.id}
                            </span>
                            <span style={{
                                padding: '4px 10px',
                                borderRadius: '4px',
                                background: tagStyle.bg,
                                color: tagStyle.color,
                                fontSize: '12px',
                                fontWeight: '600',
                                textTransform: 'uppercase'
                            }}>
                                {ticket.status}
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
                        </div>
                        <h2 style={{
                            fontSize: '20px',
                            fontWeight: '700',
                            color: 'rgb(var(--text-primary))',
                            margin: 0,
                            lineHeight: '1.4'
                        }}>
                            {ticket.subject}
                        </h2>
                    </div>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            color: 'rgb(var(--text-tertiary))',
                            padding: '4px'
                        }}
                    >
                        <XMarkIcon style={{ width: '24px', height: '24px' }} />
                    </button>
                </div>

                {/* Content Body */}
                <div style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '32px',
                    background: 'rgb(var(--bg-primary))' // Slightly distinct bg for content area if needed, or keep secondary
                }}>
                    {/* Description */}
                    <div style={{ marginBottom: '32px' }}>
                        <h3 style={{
                            fontSize: '14px',
                            fontWeight: '600',
                            color: 'rgb(var(--text-secondary))',
                            marginBottom: '12px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                        }}>
                            Descrição
                        </h3>
                        <div style={{
                            fontSize: '15px',
                            lineHeight: '1.6',
                            color: 'rgb(var(--text-primary))',
                            whiteSpace: 'pre-wrap'
                        }}>
                            {ticketDetails?.description || ticket.description || "Sem descrição."}
                        </div>
                    </div>

                    {/* Related Tasks */}
                    {ticketDetails && (ticketDetails.parent || (ticketDetails.children && ticketDetails.children.length > 0) || (ticketDetails.relations && ticketDetails.relations.length > 0)) && (
                        <div style={{ marginBottom: '32px' }}>
                            <h3 style={{
                                fontSize: '14px',
                                fontWeight: '600',
                                color: 'rgb(var(--text-secondary))',
                                marginBottom: '12px',
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em'
                            }}>
                                Tarefas Relacionadas
                            </h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {ticketDetails.parent && (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
                                        <span style={{ color: 'rgb(var(--text-tertiary))', fontWeight: '500', width: '90px' }}>Tarefa Pai:</span>
                                        <a href={`https://redmine.platform.brobot.com.br/issues/${ticketDetails.parent.id}`} target="_blank" rel="noopener noreferrer" style={{ color: 'rgb(var(--accent-blue))', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px', background: 'rgb(var(--bg-secondary))', padding: '4px 8px', borderRadius: '4px', border: '1px solid rgb(var(--border-primary))' }}>
                                            {ticketDetails.parent.subject} <ArrowTopRightOnSquareIcon style={{ width: '12px', height: '12px' }} />
                                        </a>
                                    </div>
                                )}
                                {ticketDetails.children && ticketDetails.children.length > 0 && (
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '14px' }}>
                                        <span style={{ color: 'rgb(var(--text-tertiary))', fontWeight: '500', marginTop: '4px', width: '90px' }}>Subtarefas:</span>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                            {ticketDetails.children.map((child: any) => (
                                                <a key={child.id} href={`https://redmine.platform.brobot.com.br/issues/${child.id}`} target="_blank" rel="noopener noreferrer" style={{ color: 'rgb(var(--accent-blue))', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px', background: 'rgb(var(--bg-secondary))', padding: '4px 8px', borderRadius: '4px', border: '1px solid rgb(var(--border-primary))', width: 'fit-content' }}>
                                                    {child.subject} <ArrowTopRightOnSquareIcon style={{ width: '12px', height: '12px' }} />
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                {ticketDetails.relations && ticketDetails.relations.length > 0 && (
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '14px' }}>
                                        <span style={{ color: 'rgb(var(--text-tertiary))', fontWeight: '500', marginTop: '4px', width: '90px' }}>Relacionadas:</span>
                                        <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: '6px' }}>
                                            {ticketDetails.relations.map((rel: any) => (
                                                <a key={rel.id} href={`https://redmine.platform.brobot.com.br/issues/${rel.id}`} target="_blank" rel="noopener noreferrer" style={{ color: 'rgb(var(--accent-blue))', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px', background: 'rgb(var(--bg-secondary))', padding: '4px 8px', borderRadius: '4px', border: '1px solid rgb(var(--border-primary))' }}>
                                                    #{rel.id} ({rel.relation_type}) <ArrowTopRightOnSquareIcon style={{ width: '12px', height: '12px' }} />
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Last Note (Matching Row Style) */}
                    {/* History Section */}
                    <div style={{ marginBottom: '32px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <h3 style={{
                                fontSize: '14px',
                                fontWeight: '600',
                                color: 'rgb(var(--text-secondary))',
                                margin: 0,
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em'
                            }}>
                                Histórico ({history.length})
                            </h3>
                        </div>

                        {isLoadingHistory ? (
                            <div style={{ padding: '20px', textAlign: 'center', color: 'rgb(var(--text-tertiary))' }}>
                                Carregando histórico...
                            </div>
                        ) : (
                            <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '16px',
                                maxHeight: '300px', // Limit height for history
                                overflowY: 'auto',  // Enable scrolling
                                paddingRight: '8px' // Space for scrollbar
                            }}>
                                {history.map((note, index) => (
                                    <div key={index} style={{
                                        padding: '16px',
                                        background: 'rgb(var(--bg-secondary))',
                                        borderLeft: `3px solid ${note.author === 'Brobot' ? 'rgb(var(--accent-blue))' : 'rgb(var(--border-primary))'}`,
                                        borderRadius: '8px',
                                        fontSize: '14px'
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '12px', color: 'rgb(var(--text-tertiary))' }}>
                                            <span style={{ fontWeight: '600', color: 'rgb(var(--text-primary))' }}>{note.author}</span>
                                            <span>{new Date(note.created_on).toLocaleString()}</span>
                                        </div>
                                        <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.5', color: 'rgb(var(--text-secondary))' }}>
                                            {note.notes}
                                        </div>
                                    </div>
                                ))}
                                {history.length === 0 && (
                                    <div style={{ fontStyle: 'italic', color: 'rgb(var(--text-tertiary))' }}>Nenhuma nota encontrada.</div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Quick Reply Section */}
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <h3 style={{
                                fontSize: '14px',
                                fontWeight: '600',
                                color: 'rgb(var(--text-secondary))',
                                margin: 0,
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em'
                            }}>
                                Nova Resposta
                            </h3>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <input
                                    type="date"
                                    value={selectedDueDate || ''}
                                    onChange={(e) => setSelectedDueDate(e.target.value || null)}
                                    title="Data Prevista"
                                    style={{
                                        padding: '6px 12px',
                                        borderRadius: '6px',
                                        border: '1px solid rgb(var(--border-primary))',
                                        background: 'rgb(var(--bg-secondary))',
                                        color: 'rgb(var(--text-primary))',
                                        fontSize: '13px',
                                        cursor: 'pointer'
                                    }}
                                />
                                <select
                                    value={selectedDoneRatio !== null ? selectedDoneRatio : ''}
                                    onChange={(e) => setSelectedDoneRatio(e.target.value ? Number(e.target.value) : null)}
                                    style={{
                                        padding: '6px 12px',
                                        borderRadius: '6px',
                                        border: '1px solid rgb(var(--border-primary))',
                                        background: 'rgb(var(--bg-secondary))',
                                        color: 'rgb(var(--text-primary))',
                                        fontSize: '13px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <option value="">Manter % atual</option>
                                    {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(val => (
                                        <option key={val} value={val}>{val}% Concluído</option>
                                    ))}
                                </select>
                                {statuses.length > 0 && (
                                    <select
                                        value={selectedStatus || ''}
                                        onChange={(e) => setSelectedStatus(e.target.value ? Number(e.target.value) : null)}
                                        style={{
                                            padding: '6px 12px',
                                            borderRadius: '6px',
                                            border: '1px solid rgb(var(--border-primary))',
                                            background: 'rgb(var(--bg-secondary))',
                                            color: 'rgb(var(--text-primary))',
                                            fontSize: '13px',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <option value="">Manter status atual</option>
                                        {statuses.map(s => (
                                            <option key={s.id} value={s.id}>{s.name}</option>
                                        ))}
                                    </select>
                                )}
                            </div>
                        </div>
                        <textarea
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Escreva sua resposta aqui..."
                            style={{
                                width: 'calc(100% - 34px)',
                                minHeight: '100px',
                                maxHeight: '300px', // Matches history limit
                                overflowY: 'auto',
                                padding: '16px',
                                borderRadius: '8px',
                                border: '1px solid rgb(var(--border-primary))',
                                background: 'rgb(var(--bg-secondary))',
                                color: 'rgb(var(--text-primary))',
                                fontSize: '14px',
                                resize: 'vertical',
                                marginBottom: '12px'
                            }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                <input
                                    type="checkbox"
                                    checked={sendEmail}
                                    onChange={(e) => setSendEmail(e.target.checked)}
                                    style={{ width: '16px', height: '16px', accentColor: accentColor }}
                                />
                                <span style={{ fontSize: '14px', color: 'rgb(var(--text-secondary))' }}>Enviar notas</span>
                            </label>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    style={{ display: 'none' }}
                                    onChange={handleFileSelect}
                                />
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploading}
                                    title="Anexar arquivo"
                                    style={{
                                        padding: '8px',
                                        borderRadius: '8px',
                                        border: '1px solid rgb(var(--border-primary))',
                                        background: 'transparent',
                                        color: 'rgb(var(--text-secondary))',
                                        cursor: isUploading ? 'wait' : 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        marginRight: '4px'
                                    }}
                                >
                                    <PaperClipIcon style={{ width: '18px', height: '18px' }} />
                                </button>

                                <button
                                    onClick={handleAIAssist}
                                    disabled={isGeneratingAI}
                                    style={{
                                        padding: '8px 16px',
                                        borderRadius: '8px',
                                        border: '1px solid #8B5CF6', // Violet for AI
                                        background: 'transparent',
                                        color: '#8B5CF6',
                                        fontSize: '14px',
                                        fontWeight: '600',
                                        cursor: isGeneratingAI ? 'wait' : 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        marginRight: '12px'
                                    }}
                                >
                                    <SparklesIcon style={{ width: '18px', height: '18px' }} />
                                    {isGeneratingAI ? 'Gerando...' : 'AI Assist'}
                                </button>
                                <button
                                    onClick={handleReply}
                                    disabled={isSending || (!replyText.trim() && uploadedFiles.length === 0 && selectedStatus === null && selectedDoneRatio === null && selectedDueDate === (ticketDetails?.due_date || null))}
                                    style={{
                                        padding: '10px 24px',
                                        borderRadius: '8px',
                                        border: 'none',
                                        background: isSending ? '#9CA3AF' : '#10B981', // Green for manual send
                                        color: 'white',
                                        fontSize: '14px',
                                        fontWeight: '600',
                                        cursor: isSending || (!replyText.trim() && uploadedFiles.length === 0 && selectedStatus === null && selectedDoneRatio === null && selectedDueDate === (ticketDetails?.due_date || null)) ? 'not-allowed' : 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        boxShadow: '0 4px 6px -1px rgba(16, 185, 129, 0.3)'
                                    }}
                                >
                                    <PaperAirplaneIcon style={{ width: '18px', height: '18px' }} />
                                    {isSending ? 'Enviando...' : 'Enviar Resposta'}
                                </button>
                            </div>
                        </div>
                        {/* Uploaded Files List */}
                        {uploadedFiles.length > 0 && (
                            <div style={{
                                marginTop: '12px',
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '8px'
                            }}>
                                {uploadedFiles.map((file, idx) => (
                                    <div key={idx} style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        background: 'rgb(var(--bg-secondary))',
                                        border: '1px solid rgb(var(--border-primary))',
                                        padding: '4px 8px',
                                        borderRadius: '6px',
                                        fontSize: '12px',
                                        color: 'rgb(var(--text-secondary))'
                                    }}>
                                        <PaperClipIcon style={{ width: '14px', height: '14px' }} />
                                        <span style={{ maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {file.filename}
                                        </span>
                                        <button
                                            onClick={() => removeFile(file.token)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                cursor: 'pointer',
                                                padding: '2px',
                                                color: 'rgb(var(--text-tertiary))',
                                                display: 'flex',
                                                alignItems: 'center'
                                            }}
                                        >
                                            <XMarkIcon style={{ width: '14px', height: '14px' }} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer Actions */}
                <div style={{
                    padding: '20px 32px',
                    background: 'rgb(var(--bg-secondary))',
                    borderTop: '1px solid rgb(var(--border-primary))',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <div>
                        {onCreateSubtask && (
                            <button
                                onClick={() => onCreateSubtask(ticket.id)}
                                style={{
                                    padding: '10px 20px',
                                    borderRadius: '8px',
                                    border: `1px solid ${accentColor}`,
                                    background: 'transparent',
                                    color: accentColor,
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    transition: 'all 0.2s'
                                }}
                            >
                                <PlusIcon style={{ width: '18px', height: '18px' }} />
                                Criar Subtarefa
                            </button>
                        )}
                    </div>

                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button
                            onClick={() => window.open(`https://redmine.platform.brobot.com.br/issues/${ticket.id}`, '_blank')}
                            style={{
                                padding: '10px 20px',
                                borderRadius: '8px',
                                border: `1px solid ${accentColor}`,
                                background: 'transparent',
                                color: accentColor,
                                fontSize: '14px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                transition: 'all 0.2s'
                            }}
                        >
                            <ArrowTopRightOnSquareIcon style={{ width: '18px', height: '18px' }} />
                            Abrir Ticket
                        </button>

                        {ticket.type === 'Follow-up' && (
                            <button
                                onClick={async () => {
                                    await onBump(ticket.id);
                                    onSuccess?.();
                                }}
                                style={{
                                    padding: '10px 24px',
                                    borderRadius: '8px',
                                    border: 'none',
                                    background: '#3B82F6', // Blue default for primary action
                                    color: 'white',
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    boxShadow: '0 4px 6px -1px rgba(59, 130, 246, 0.3)'
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <PaperAirplaneIcon style={{ width: '18px', height: '18px' }} />
                                    <span style={{ fontSize: '12px' }}>Auto</span>
                                </div>
                                Auto Reply
                            </button>
                        )}
                    </div>
                </div>
            </div>
            <style jsx>{`
                @keyframes zoomIn {
                    from { transform: scale(0.95); opacity: 0; }
                    to { transform: scale(1); opacity: 1; }
                }
            `}</style>
        </div >
    );
}
