'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Box, Sparkles, ChevronRight } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ModuleTab } from './module-shell'
import { ModuleStudioSubmission } from './module-studio-submission'

export interface StudioFunction {
    id: string
    name: string
    description?: string
    isNew?: boolean
    icon?: LucideIcon
    beta?: boolean
}

export interface StudioCategory {
    id: string
    title: string
    description?: string
    icon?: LucideIcon
    items: StudioFunction[]
}

interface ModuleStudioProps {
    navigate: (tab: ModuleTab) => void
    categories: StudioCategory[]
    activeGroupId?: string // e.g., 'group-1', 'group-2'
}

export function ModuleStudio({ navigate, categories, activeGroupId }: ModuleStudioProps) {
    // Filter categories based on activeGroupId
    // group-1 -> index 0, group-2 -> index 1, etc.
    const filteredCategories = React.useMemo(() => {
        if (!activeGroupId || !activeGroupId.startsWith('group-')) {
            return categories // Show all if no group filter
        }

        const groupIndex = parseInt(activeGroupId.replace('group-', '')) - 1
        if (groupIndex >= 0 && groupIndex < categories.length) {
            return [categories[groupIndex]] // Show only the selected group's category
        }

        return categories // Fallback to all
    }, [activeGroupId, categories])

    // 1. Initialize with the first available function to ensure "Direct Entry"
    const [selectedFunction, setSelectedFunction] = useState<StudioFunction | null>(null)

    useEffect(() => {
        if (filteredCategories.length > 0 && filteredCategories[0].items.length > 0) {
            setSelectedFunction(filteredCategories[0].items[0])
        }
    }, [filteredCategories])

    const totalFunctions = filteredCategories.reduce((sum, category) => sum + category.items.length, 0)
    const hideSidebar = totalFunctions <= 1

    if (!selectedFunction) return null

    return (
        <div className="flex gap-6 pb-12">
            {/* --- Left Sidebar: Function Navigation --- */}
            {!hideSidebar ? (
                <motion.aside
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="w-[280px] shrink-0 sticky top-6 self-start"
                >
                    <div className="space-y-6">
                        {filteredCategories.map((category) => (
                            <div key={category.id}>
                                <div className="flex items-center gap-2 px-3 py-2 text-foreground font-semibold mb-1">
                                    {(() => {
                                        const CategoryIcon: LucideIcon = category.icon || Box
                                        return <CategoryIcon className="h-4 w-4 text-primary" />
                                    })()}
                                    <span>{category.title}</span>
                                </div>

                                <div className="space-y-1">
                                    {category.items.map((item) => {
                                        const isSelected = selectedFunction.id === item.id
                                        return (
                                            <button
                                                key={item.id}
                                                onClick={() => setSelectedFunction(item)}
                                                className={`
                                                        w-full text-left relative group flex items-start gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 outline-none
                                                        ${isSelected
                                                        ? 'bg-primary/10 text-primary'
                                                        : 'hover:bg-muted/50 text-muted-foreground hover:text-foreground'
                                                    }
                                                    `}
                                            >
                                                {isSelected && (
                                                    <motion.div
                                                        layoutId="sidebar-active"
                                                        className="absolute left-0 top-1 bottom-1 w-[3px] bg-primary rounded-r-full"
                                                        initial={{ opacity: 0 }}
                                                        animate={{ opacity: 1 }}
                                                    />
                                                )}

                                                <div className={`mt-0.5 ${isSelected ? 'text-primary' : 'opacity-70 group-hover:opacity-100'}`}>
                                                    {(() => {
                                                        const ItemIcon: LucideIcon = item.icon || Sparkles
                                                        return <ItemIcon className="h-4 w-4" />
                                                    })()}
                                                </div>

                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className={`text-sm font-medium truncate ${isSelected ? 'text-primary' : ''}`}>
                                                            {item.name}
                                                        </span>
                                                        {item.isNew && (
                                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                                                        )}
                                                    </div>
                                                </div>

                                                {isSelected && (
                                                    <ChevronRight className="h-3 w-3 text-primary opacity-50 self-center" />
                                                )}
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </motion.aside>
            ) : null}

            {/* --- Right Content: Parameter Configuration --- */}
            <main className="flex-1 min-w-0">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={selectedFunction.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, transition: { duration: 0.15 } }}
                        transition={{ duration: 0.3 }}
                        className="w-full"
                    >
                        {/* Pass selected function data to submission form */}
                        <ModuleStudioSubmission
                            targetFunction={selectedFunction}
                        />
                    </motion.div>
                </AnimatePresence>
            </main>
        </div>
    )
}

