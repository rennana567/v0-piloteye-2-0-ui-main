'use client'

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Database, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { AppContext } from './schema-types'

interface DatabaseSelectorModalProps {
    isOpen: boolean
    onClose: () => void
    onSelect: (database: AppContext) => void
    availableDatabases: AppContext[]
}

export function DatabaseSelectorModal({
    isOpen,
    onClose,
    onSelect,
    availableDatabases
}: DatabaseSelectorModalProps) {
    const [selectedId, setSelectedId] = useState<string | null>(null)

    const handleConfirm = () => {
        const selected = availableDatabases.find(db => db.id === selectedId)
        if (selected) {
            onSelect(selected)
            setSelectedId(null)
            onClose()
        }
    }

    const handleCancel = () => {
        setSelectedId(null)
        onClose()
    }

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={handleCancel}
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
                    />

                    {/* Modal */}
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-background border border-border rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col pointer-events-auto"
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between p-6 border-b border-border">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                                        <Database className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-foreground">Select Database</h2>
                                        <p className="text-sm text-muted-foreground">Choose a personal database to load assets from</p>
                                    </div>
                                </div>
                                <button
                                    onClick={handleCancel}
                                    className="h-8 w-8 rounded-lg hover:bg-muted flex items-center justify-center transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            {/* Database List */}
                            <div className="flex-1 overflow-y-auto p-6">
                                {availableDatabases.length === 0 ? (
                                    <div className="text-center py-12 text-muted-foreground">
                                        <Database className="h-12 w-12 mx-auto mb-3 opacity-20" />
                                        <p>No databases available</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {availableDatabases.map((database) => {
                                            const isSelected = selectedId === database.id
                                            return (
                                                <button
                                                    key={database.id}
                                                    onClick={() => setSelectedId(database.id)}
                                                    className={cn(
                                                        "w-full flex items-center gap-4 p-4 rounded-xl border transition-all text-left",
                                                        isSelected
                                                            ? "border-primary bg-primary/5 shadow-sm"
                                                            : "border-border hover:border-primary/50 hover:bg-muted/50"
                                                    )}
                                                >
                                                    <div className={cn(
                                                        "h-10 w-10 rounded-lg flex items-center justify-center shrink-0",
                                                        isSelected ? "bg-primary text-primary-foreground" : "bg-muted"
                                                    )}>
                                                        {isSelected ? (
                                                            <Check className="h-5 w-5" />
                                                        ) : (
                                                            <Database className="h-5 w-5" />
                                                        )}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-medium text-foreground truncate">{database.name}</p>
                                                        <p className="text-sm text-muted-foreground">
                                                            {database.type} • {database.files.length} file{database.files.length !== 1 ? 's' : ''}
                                                        </p>
                                                    </div>
                                                </button>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Footer */}
                            <div className="flex items-center justify-between gap-3 p-6 border-t border-border">
                                <p className="text-sm text-muted-foreground">
                                    {selectedId
                                        ? `${availableDatabases.find(db => db.id === selectedId)?.name || ''} selected`
                                        : 'No database selected'
                                    }
                                </p>
                                <div className="flex gap-3">
                                    <Button
                                        variant="outline"
                                        onClick={handleCancel}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        onClick={handleConfirm}
                                        disabled={!selectedId}
                                    >
                                        Connect Database
                                    </Button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </>
            )}
        </AnimatePresence>
    )
}
