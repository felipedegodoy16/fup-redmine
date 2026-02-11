import React from 'react';
import { Ticket } from '@/types';
import { ClockIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

interface CandidateListProps {
    candidates: Ticket[];
    isLoading: boolean;
}

export function CandidateList({ candidates, isLoading }: CandidateListProps) {
    if (isLoading) {
        return <div className="animate-pulse h-48 bg-slate-800/50 rounded-xl"></div>;
    }

    if (candidates.length === 0) {
        return (
            <div className="bg-slate-800/30 border border-dashed border-slate-700 rounded-xl p-8 text-center">
                <p className="text-slate-500">No tickets currently waiting for follow-up.</p>
            </div>
        );
    }

    return (
        <div className="glass-panel rounded-xl overflow-hidden shadow-xl">
            <div className="p-6 border-b border-slate-700/50 flex justify-between items-center">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <ClockIcon className="w-5 h-5 text-amber-400" />
                    Pending Client Response
                </h3>
                <span className="bg-amber-500/10 text-amber-400 text-xs px-2 py-1 rounded-full border border-amber-500/20">
                    {candidates.length} Candidates
                </span>
            </div>
            <div className="divide-y divide-slate-700/50 max-h-[400px] overflow-y-auto">
                {candidates.map((ticket) => (
                    <div key={ticket.id} className="p-4 hover:bg-slate-700/30 transition-colors group">
                        <div className="flex justify-between items-start mb-2">
                            <a
                                href={`${process.env.NEXT_PUBLIC_REDMINE_URL}/issues/${ticket.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-slate-200 font-medium hover:text-emerald-400 transition-colors"
                                title="View in Redmine"
                            >
                                #{ticket.id} - {ticket.subject}
                            </a>
                            <span className="text-xs text-slate-500 whitespace-nowrap">
                                Last updated: {new Date(ticket.updated_on).toLocaleDateString()}
                            </span>
                        </div>
                        {ticket.last_note && (
                            <p className="text-sm text-slate-400 line-clamp-2 bg-slate-900/50 p-2 rounded border border-slate-800/50">
                                <span className="text-xs text-slate-500 block mb-1">My last note:</span>
                                "{ticket.last_note}"
                            </p>
                        )}
                        <div className="mt-3 flex justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                            {/* Future actions specific to single ticket could go here */}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
