import React from 'react';
import { HistoryRecord } from '@/types';
import { ArrowPathIcon } from '@heroicons/react/24/outline';

interface HistoryTableProps {
    history: HistoryRecord[];
    isLoading: boolean;
}

export function HistoryTable({ history, isLoading }: HistoryTableProps) {
    return (
        <div className="glass-panel rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 bg-slate-900/80">
                <h3 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                    <ArrowPathIcon className="w-4 h-4 text-slate-500" />
                    Automation History
                </h3>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-400">
                    <thead className="text-xs text-slate-500 uppercase bg-slate-900/50">
                        <tr>
                            <th className="px-6 py-3">Time</th>
                            <th className="px-6 py-3">Ticket</th>
                            <th className="px-6 py-3">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                        {isLoading ? (
                            <tr><td colSpan={3} className="px-6 py-4 text-center">Loading...</td></tr>
                        ) : history.length === 0 ? (
                            <tr><td colSpan={3} className="px-6 py-4 text-center text-slate-600">No activity recorded yet.</td></tr>
                        ) : (
                            history.map((record, i) => (
                                <tr key={i} className="hover:bg-slate-800/30 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap opacity-70">
                                        {new Date(record.timestamp).toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4 font-medium text-slate-300">
                                        #{record.id} - {record.subject.substring(0, 40)}...
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2 py-1 rounded-full text-xs border ${record.action.includes("Dry Run")
                                            ? "bg-slate-700/20 text-slate-400 border-slate-600"
                                            : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                            }`}>
                                            {record.action}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
