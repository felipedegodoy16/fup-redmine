import React, { useState } from 'react';
import { PlayIcon, BeakerIcon } from '@heroicons/react/24/solid';

interface ControlPanelProps {
    onRun: (dryRun: boolean) => Promise<void>;
    isRunning: boolean;
}

export function ControlPanel({ onRun, isRunning }: ControlPanelProps) {
    return (
        <div className="flex gap-4">
            <button
                onClick={() => onRun(true)}
                disabled={isRunning}
                className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 active:bg-slate-800 text-slate-200 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <BeakerIcon className="w-4 h-4" />
                {isRunning ? 'Running...' : 'Test (Dry Run)'}
            </button>

            <button
                onClick={() => onRun(false)}
                disabled={isRunning}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white rounded-lg font-bold shadow-lg shadow-emerald-900/20 transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
                <PlayIcon className="w-4 h-4" />
                {isRunning ? 'Running...' : 'Run Automation'}
            </button>
        </div>
    );
}
