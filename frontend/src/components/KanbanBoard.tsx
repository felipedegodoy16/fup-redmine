import React from 'react';
import { KanbanData, Ticket } from '@/types';
import { KanbanColumn } from './KanbanColumn';
import {
    ExclamationCircleIcon,
    ClockIcon,
    ArrowPathIcon
} from '@heroicons/react/24/outline';

interface KanbanBoardProps {
    data: KanbanData | null;
    isLoading: boolean;
    onBump?: (ticketId: number) => void;
    onTicketClick?: (ticket: Ticket) => void;
}

export function KanbanBoard({ data, isLoading, onBump, onTicketClick }: KanbanBoardProps) {
    // Assuming handleBump is defined or passed as a prop.
    const handleBump = onBump;

    return (
        <div className="flex gap-6 h-full overflow-x-auto pb-4">
            <KanbanColumn
                title="Action Required"
                variant="action"
                icon={<ExclamationCircleIcon className="w-5 h-5" />}
                tickets={data?.action_required || []}
                isLoading={isLoading}
                onBump={handleBump}
                onTicketClick={onTicketClick}
            />

            <KanbanColumn
                title="Waiting Return"
                variant="waiting"
                icon={<ClockIcon className="w-5 h-5" />}
                tickets={data?.waiting_return || []}
                isLoading={isLoading}
                onBump={handleBump}
                onTicketClick={onTicketClick}
            />

            <KanbanColumn
                title="Follow-up Needed"
                variant="followup"
                icon={<ArrowPathIcon className="w-5 h-5" />}
                tickets={data?.followup_needed || []}
                isLoading={isLoading}
                onBump={handleBump}
                onTicketClick={onTicketClick}
            />
        </div>
    );
}
