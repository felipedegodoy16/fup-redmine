"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    CalendarDaysIcon,
    TicketIcon,
    ClockIcon,
    SunIcon,
    MoonIcon,
    ArrowPathIcon,
} from '@heroicons/react/24/outline';

export function Sidebar() {
    const pathname = usePathname();
    const [theme, setTheme] = React.useState<'light' | 'dark'>('light');

    React.useEffect(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('theme');
            const isDark = saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
            setTheme(isDark ? 'dark' : 'light');
            document.documentElement.classList.toggle('dark', isDark);
        }
    }, []);

    const toggleTheme = () => {
        const next = theme === 'light' ? 'dark' : 'light';
        setTheme(next);
        localStorage.setItem('theme', next);
        document.documentElement.classList.toggle('dark', next === 'dark');
    };

    const navItems = [
        { href: '/',             label: 'Agenda',       icon: CalendarDaysIcon },
        { href: '/historico',    label: 'Histórico',    icon: ClockIcon },
        { href: '/recorrentes',  label: 'Recorrentes',  icon: ArrowPathIcon },
        { href: '/redmine',      label: 'Redmine',      icon: TicketIcon },
    ];

    return (
        <aside style={{
            position: 'fixed',
            left: 0,
            top: 0,
            width: '240px',
            height: '100vh',
            display: 'flex',
            flexDirection: 'column',
            background: 'rgb(var(--bg-secondary))',
            borderRight: '1px solid rgb(var(--border-primary))',
            zIndex: 50,
        }}>
            {/* Logo */}
            <div style={{
                padding: '28px 24px 20px',
                borderBottom: '1px solid rgb(var(--border-primary))',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                        width: '36px', height: '36px',
                        borderRadius: '10px',
                        background: 'linear-gradient(135deg, #3B82F6, #6366F1)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        boxShadow: '0 4px 12px rgba(99,102,241,0.35)',
                        flexShrink: 0,
                    }}>
                        <CalendarDaysIcon style={{ width: '20px', height: '20px', color: 'white' }} />
                    </div>
                    <div>
                        <p style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'rgb(var(--text-primary))', lineHeight: 1.2 }}>Brobot</p>
                        <p style={{ margin: 0, fontSize: '11px', color: 'rgb(var(--text-tertiary))', fontWeight: 500 }}>Painel Pessoal</p>
                    </div>
                </div>
            </div>

            {/* Nav */}
            <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {navItems.map(({ href, label, icon: Icon }) => {
                    const active = pathname === href;
                    return (
                        <Link key={href} href={href} style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            padding: '10px 14px',
                            borderRadius: '10px',
                            textDecoration: 'none',
                            fontWeight: active ? 600 : 500,
                            fontSize: '14px',
                            color: active ? '#3B82F6' : 'rgb(var(--text-secondary))',
                            background: active ? 'rgba(59,130,246,0.10)' : 'transparent',
                            border: active ? '1px solid rgba(59,130,246,0.20)' : '1px solid transparent',
                            transition: 'all 0.18s',
                        }}>
                            <Icon style={{ width: '18px', height: '18px', flexShrink: 0 }} />
                            {label}
                        </Link>
                    );
                })}
            </nav>

            {/* Footer */}
            <div style={{ padding: '16px 12px', borderTop: '1px solid rgb(var(--border-primary))' }}>
                <button onClick={toggleTheme} style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid rgb(var(--border-primary))',
                    background: 'transparent',
                    color: 'rgb(var(--text-secondary))',
                    fontSize: '14px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.18s',
                }}>
                    {theme === 'light'
                        ? <><MoonIcon style={{ width: '18px', height: '18px' }} /> Modo Escuro</>
                        : <><SunIcon  style={{ width: '18px', height: '18px' }} /> Modo Claro</>
                    }
                </button>
            </div>
        </aside>
    );
}
