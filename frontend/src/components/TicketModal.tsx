import React from 'react';
import { Ticket } from '@/types';
import { XMarkIcon, PaperAirplaneIcon, ArrowTopRightOnSquareIcon, SparklesIcon, PaperClipIcon, TrashIcon } from '@heroicons/react/24/outline';

interface TicketModalProps {
    ticket: Ticket | null;
    isOpen: boolean;
    onClose: () => void;
    onBump: (ticketId: number) => void;
    onSuccess?: () => void;
}

export function TicketModal({ ticket, isOpen, onClose, onBump, onSuccess }: TicketModalProps) {
    const [replyText, setReplyText] = React.useState('');
    const [sendEmail, setSendEmail] = React.useState(true);
    const [isSending, setIsSending] = React.useState(false);
    const [history, setHistory] = React.useState<any[]>([]);
    const [isLoadingHistory, setIsLoadingHistory] = React.useState(false);
    const [isGeneratingAI, setIsGeneratingAI] = React.useState(false);
    const [uploadedFiles, setUploadedFiles] = React.useState<Array<{ token: string, filename: string, content_type: string }>>([]);
    const [isUploading, setIsUploading] = React.useState(false);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    // Reset state and fetch details when modal opens
    React.useEffect(() => {
        if (isOpen && ticket) {
            setReplyText('');
            setSendEmail(true);
            setIsSending(false);
            setHistory([]);
            setUploadedFiles([]);
            fetchTicketDetails(ticket.id);
        }
    }, [ticket?.id, isOpen]);

    const fetchTicketDetails = async (id: number) => {
        setIsLoadingHistory(true);
        try {
            const res = await fetch(`http://localhost:8000/api/ticket/${id}`);
            if (res.ok) {
                const data = await res.json();
                setHistory(data.history || []);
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
        if (!replyText.trim() || !ticket) return;
        setIsSending(true);
        try {
            const response = await fetch(`http://localhost:8000/api/reply/${ticket.id}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    note: replyText,
                    send_email: sendEmail,
                    uploads: uploadedFiles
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
    const getAccentColor = (type: string | undefined) => {
        if (!type) return 'rgb(var(--border-primary))';
        if (type === 'Ação Necessária') return 'rgb(var(--accent-orange))'; // Orange
        if (type === 'Aguardando Retorno') return 'rgb(var(--accent-blue))'; // Blue
        if (type === 'Follow-up') return 'rgb(var(--accent-red))'; // Red
        return 'rgb(var(--border-primary))';
    };

    const getTagStyle = (type: string | undefined) => {
        if (type === 'Ação Necessária') return { bg: '#FFEDD5', color: '#9A3412', border: 'none' };
        if (type === 'Aguardando Retorno') return { bg: '#DBEAFE', color: '#1E40AF', border: 'none' };
        if (type === 'Follow-up') return { bg: '#FEE2E2', color: '#991B1B', border: 'none' };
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
                            {ticket.description || "Sem descrição."}
                        </div>
                    </div>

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
                        <h3 style={{
                            fontSize: '14px',
                            fontWeight: '600',
                            color: 'rgb(var(--text-secondary))',
                            marginBottom: '12px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                        }}>
                            Nova Resposta
                        </h3>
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
                                    disabled={isSending || (!replyText.trim() && uploadedFiles.length === 0)}
                                    style={{
                                        padding: '10px 24px',
                                        borderRadius: '8px',
                                        border: 'none',
                                        background: isSending ? '#9CA3AF' : '#10B981', // Green for manual send
                                        color: 'white',
                                        fontSize: '14px',
                                        fontWeight: '600',
                                        cursor: isSending || (!replyText.trim() && uploadedFiles.length === 0) ? 'not-allowed' : 'pointer',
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
                    justifyContent: 'flex-end',
                    gap: '12px'
                }}>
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
            <style jsx>{`
                @keyframes zoomIn {
                    from { transform: scale(0.95); opacity: 0; }
                    to { transform: scale(1); opacity: 1; }
                }
            `}</style>
        </div>
    );
}
