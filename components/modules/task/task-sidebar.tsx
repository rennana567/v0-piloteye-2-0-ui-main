'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { BarChart3, Terminal, FileText, Settings, PieChart, ClipboardCheck } from 'lucide-react'
import { Card } from '@/components/ui/card'

interface TaskSidebarProps {
    activeSection: string
    setActiveSection: (section: string) => void
}

export function TaskSidebar({ activeSection, setActiveSection }: TaskSidebarProps) {
    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="col-span-2 flex flex-col gap-2"
        >
            <NavButton
                active={activeSection === 'overview'}
                onClick={() => setActiveSection('overview')}
                icon={BarChart3}
                label="Overview"
            />
            <NavButton
                active={activeSection === 'analysis'}
                onClick={() => setActiveSection('analysis')}
                icon={PieChart}
                label="Analysis"
            />
            <NavButton
                active={activeSection === 'results'}
                onClick={() => setActiveSection('results')}
                icon={FileText}
                label="Results"
            />


        </motion.div>
    )
}

function NavButton({ active, onClick, icon: Icon, label, indicator }: { active: boolean, onClick: () => void, icon: any, label: string, indicator?: boolean }) {
    return (
        <button
            onClick={onClick}
            className={`
                w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200
                ${active
                    ? 'bg-primary/10 text-primary border border-primary/20'
                    : 'text-muted-foreground hover:bg-white/5 hover:text-foreground border border-transparent'}
            `}
        >
            <div className="flex items-center gap-3">
                <Icon className={`h-4 w-4 ${active ? 'opacity-100' : 'opacity-70'}`} />
                {label}
            </div>
            {indicator && (
                <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
            )}
        </button>
    )
}
