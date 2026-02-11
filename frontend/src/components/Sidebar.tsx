import React from 'react';
import { HomeIcon, ClockIcon, Cog6ToothIcon, UserCircleIcon } from '@heroicons/react/24/outline';

export function Sidebar() {
    return (
        <aside className="fixed left-0 top-0 h-screen w-64 border-r flex flex-col" style={{
            background: 'rgb(var(--bg-sidebar))',
            borderColor: 'rgb(var(--border-primary))'
        }}>
            {/* Logo/Branding */}
            <div className="p-6 border-b" style={{ borderColor: 'rgb(var(--border-light))' }}>
                <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{
                        background: 'rgb(var(--accent-orange))',
                        boxShadow: '0 2px 8px rgba(244, 164, 96, 0.3)'
                    }}>
                        <span className="text-white font-bold text-lg">@</span>
                    </div>
                    <div>
                        <h1 className="text-lg font-bold tracking-tight" style={{ color: 'rgb(var(--text-primary))' }}>
                            robot
                        </h1>
                    </div>
                </div>
                <p className="text-xs mt-1" style={{ color: 'rgb(var(--text-tertiary))' }}>
                    Conferencia V2
                </p>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-1">
                <NavItem icon={<HomeIcon className="w-5 h-5" />} label="Conferencia V2" active />
                <NavItem icon={<ClockIcon className="w-5 h-5" />} label="Último Login" />
                <NavItem icon={<HomeIcon className="w-5 h-5" />} label="Conexão @robot" />
                <NavItem icon={<Cog6ToothIcon className="w-5 h-5" />} label="Configurar SMTP" />
                <NavItem icon={<UserCircleIcon className="w-5 h-5" />} label="Gestão de Clientes" />
                <NavItem icon={<UserCircleIcon className="w-5 h-5" />} label="Usuários" />
            </nav>

            {/* Footer */}
            <div className="p-4 border-t" style={{ borderColor: 'rgb(var(--border-light))' }}>
                <div className="text-xs mb-3" style={{ color: 'rgb(var(--text-tertiary))' }}>
                    <div className="flex items-center gap-1 mb-1">
                        <div className="w-2 h-2 rounded-full" style={{ background: 'rgb(var(--accent-green))' }}></div>
                        <span>felipe-groupware@brobot.com.br</span>
                    </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg" style={{
                    background: 'rgb(var(--bg-secondary))',
                    border: '1px solid rgb(var(--border-light))'
                }}>
                    <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{
                        background: 'rgb(var(--accent-orange))',
                        color: 'white'
                    }}>
                        <span className="text-sm font-semibold">F</span>
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: 'rgb(var(--text-primary))' }}>
                            Felipe Godoy
                        </p>
                        <p className="text-xs truncate" style={{ color: 'rgb(var(--text-tertiary))' }}>
                            felipe.godoy@brobot.com.br
                        </p>
                    </div>
                </div>
                <button className="w-full mt-3 text-xs font-medium py-2 rounded-lg transition-all" style={{
                    color: 'rgb(var(--text-secondary))',
                    background: 'transparent',
                    border: '1px solid rgb(var(--border-primary))'
                }}>
                    Sair
                </button>
            </div>
        </aside>
    );
}

interface NavItemProps {
    icon: React.ReactNode;
    label: string;
    active?: boolean;
}

function NavItem({ icon, label, active }: NavItemProps) {
    return (
        <button
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-left group"
            style={{
                background: active ? 'rgb(var(--bg-secondary))' : 'transparent',
                color: active ? 'rgb(var(--text-primary))' : 'rgb(var(--text-secondary))',
                border: active ? '1px solid rgb(var(--border-light))' : '1px solid transparent',
                fontWeight: active ? 600 : 500
            }}
        >
            <div style={{ color: active ? 'rgb(var(--accent-orange))' : 'inherit' }}>
                {icon}
            </div>
            <span className="text-sm">{label}</span>
        </button>
    );
}
