import React from 'react';
import { Ticket } from '@/types';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';

interface ActionListProps {
    tickets: Ticket[];
    isLoading: boolean;
}

export function ActionList({ tickets, isLoading }: ActionListProps) {
    if (isLoading) return <div className="h-24 bg-slate-800/50 rounded-xl animate-pulse"></div>;

    return (
        <div className="glass-panel rounded-xl p-6">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <ExclamationTriangleIcon className="w-5 h-5 text-indigo-400" />
                Action Required (My Turn)
            </h3>

            {tickets.length === 0 ? (
                <p className="text-indigo-300/50 text-sm">You're all caught up! No tickets waiting for you.</p>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {tickets.map(t => (
                        <div key={t.id} className="bg-indigo-950/30 border border-indigo-500/10 hover:border-indigo-400/50 p-4 rounded-lg transition-all group">
                            <div className="flex justify-between items-start mb-2">
                                <span className="bg-indigo-500/20 text-indigo-300 text-xs px-2 py-0.5 rounded">#{t.id}</span>
                                <span className="text-xs text-slate-400">{new Date(t.updated_on).toLocaleDateString()}</span>
                            </div>
                            <h4 className="text-indigo-100 font-medium text-sm leading-snug mb-3 group-hover:text-white">
                                {t.subject}
                            </h4>
                            <div className="flex items-center justify-between text-xs mt-auto pt-2 border-t border-indigo-500/10">
                                <span className="text-indigo-300/70">{t.status}</span>
                                <span className="text-indigo-400 font-semibold">{t.priority}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
