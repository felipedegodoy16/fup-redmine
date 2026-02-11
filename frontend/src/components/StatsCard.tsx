import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface StatsCardProps {
    title: string;
    value: string | number;
    icon?: React.ReactNode;
    trend?: string;
    className?: string;
}

export function StatsCard({ title, value, icon, trend, className }: StatsCardProps) {
    return (
        <div className={twMerge("bg-slate-800/50 backdrop-blur-md border border-slate-700/50 rounded-xl p-6 shadow-xl hover:bg-slate-800/70 transition-colors duration-300", className)}>
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-slate-400 text-sm font-medium uppercase tracking-wider">{title}</h3>
                {icon && <div className="text-emerald-400 bg-emerald-400/10 p-2 rounded-lg">{icon}</div>}
            </div>
            <div className="flex items-end justify-between">
                <h2 className="text-3xl font-bold text-white tracking-tight">{value}</h2>
                {trend && <span className="text-xs font-medium px-2 py-1 rounded-full bg-slate-700 text-slate-300">{trend}</span>}
            </div>
        </div>
    );
}
