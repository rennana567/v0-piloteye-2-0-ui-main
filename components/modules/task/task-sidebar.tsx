'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { BarChart3, PieChart, FileText, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface TaskSidebarProps {
    activeSection: string
    setActiveSection: (section: string) => void
    collapsed: boolean
    onToggleCollapsed: () => void
}

export function TaskSidebar({ activeSection, setActiveSection, collapsed, onToggleCollapsed }: TaskSidebarProps) {
    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-col gap-2"
        >
            <div className={`group/top flex ${collapsed ? 'justify-center' : 'justify-end'}`}>
                <div className="relative group/collapse">
                    <button
                        type="button"
                        aria-label={collapsed ? 'Expand task sidebar' : 'Collapse task sidebar'}
                        onClick={onToggleCollapsed}
                        className={`h-8 w-8 rounded-lg inline-flex items-center justify-center text-muted-foreground transition-all ${
                            collapsed
                                ? 'bg-muted/20 opacity-55 group-hover/top:opacity-100 group-hover/top:bg-muted/70'
                                : 'bg-muted/30 opacity-70 hover:opacity-100 hover:bg-muted/60'
                        }`}
                    >
                        {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
                    </button>
                    <span className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black text-white text-[11px] px-2 py-0.5 opacity-0 group-hover/collapse:opacity-100 transition-opacity">
                        {collapsed ? '展开导航栏' : '关闭导航栏'}
                    </span>
                </div>
            </div>
            <NavButton
                active={activeSection === 'overview'}
                onClick={() => setActiveSection('overview')}
                icon={BarChart3}
                label="Overview"
                collapsed={collapsed}
            />
            <NavButton
                active={activeSection === 'analysis'}
                onClick={() => setActiveSection('analysis')}
                icon={PieChart}
                label="Analysis"
                collapsed={collapsed}
            />
            <NavButton
                active={activeSection === 'results'}
                onClick={() => setActiveSection('results')}
                icon={FileText}
                label="Results"
                collapsed={collapsed}
            />
        </motion.div>
    )
}

function NavButton({
    active,
    onClick,
    icon: Icon,
    label,
    collapsed,
}: {
    active: boolean
    onClick: () => void
    icon: LucideIcon
    label: string
    collapsed: boolean
}) {
    return (
        <button
            onClick={onClick}
            className={`
                w-full flex items-center rounded-lg text-sm font-medium transition-all duration-200
                ${collapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2.5'}
                ${active
                    ? 'bg-primary/10 text-primary border border-primary/20'
                    : 'text-muted-foreground hover:bg-white/5 hover:text-foreground border border-transparent'}
            `}
            title={collapsed ? label : undefined}
        >
            <div className={`flex items-center ${collapsed ? 'gap-0' : 'gap-3'}`}>
                <Icon className={`h-4 w-4 ${active ? 'opacity-100' : 'opacity-70'}`} />
                {!collapsed ? label : null}
            </div>
        </button>
    )
}
