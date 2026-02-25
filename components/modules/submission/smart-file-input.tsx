'use client'

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Database, X, FolderOpen } from 'lucide-react'
import { AppContext, FileField } from './schema-types'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { FileBrowserModal } from './file-browser-modal'

interface SmartFileInputProps {
    field: FileField
    context?: AppContext | null
    value?: string[] | null // Array of file IDs
    onChange: (fileIds: string[] | null) => void
    error?: string
}

export function SmartFileInput({ field, context, value, onChange, error }: SmartFileInputProps) {
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [uploadedFiles, setUploadedFiles] = useState<File[]>([])

    // Get available files from context - filter by contextKey if specified
    const availableFiles = context?.files.filter(f =>
        !field.contextKey || f.type === field.contextKey
    ) || []

    // Get selected file objects from database
    const selectedDbFiles = context && value
        ? availableFiles.filter(f => value.includes(f.id))
        : []

    const handleSelect = (files: any[]) => {
        const fileIds = files.map(f => f.id)
        onChange(fileIds.length > 0 ? fileIds : null)
        setUploadedFiles([]) // Clear uploaded files when selecting from DB
    }

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const filesArray = Array.from(e.target.files)
            setUploadedFiles(prev => [...prev, ...filesArray])
            onChange(null) // Clear DB selection when uploading local files
        }
    }

    const removeDbFile = (fileId: string, e: React.MouseEvent) => {
        e.stopPropagation()
        const newValue = value?.filter(id => id !== fileId) || []
        onChange(newValue.length > 0 ? newValue : null)
    }

    const removeUploadedFile = (index: number, e: React.MouseEvent) => {
        e.stopPropagation()
        setUploadedFiles(prev => prev.filter((_, i) => i !== index))
    }

    return (
        <div className="space-y-3">
            <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-foreground flex items-center gap-2">
                    {field.label}
                    {field.required && <span className="text-red-500">*</span>}
                </label>
            </div>

            {/* File Selection/Upload Area */}
            {context ? (
                // Database is connected - show database file selection
                <>
                    {selectedDbFiles.length === 0 ? (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsModalOpen(true)}
                            className="w-full h-12 border-dashed border-2 hover:border-primary/50 hover:bg-primary/5"
                        >
                            <FolderOpen className="h-4 w-4 mr-2" />
                            Select from {context.name}
                        </Button>
                    ) : (
                        <div className="space-y-2">
                            {/* Selected Database Files */}
                            {selectedDbFiles.map((file) => (
                                <motion.div
                                    key={file.id}
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="relative group overflow-hidden rounded-xl border border-primary/20 bg-primary/5 p-3 flex items-center gap-3"
                                >
                                    <div className="h-10 w-10 rounded-lg flex items-center justify-center shrink-0 bg-primary/20 text-primary">
                                        <Database className="h-5 w-5" />
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium truncate text-foreground">
                                            {file.name}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {file.type} • {file.size}
                                        </p>
                                    </div>

                                    <button
                                        onClick={(e) => removeDbFile(file.id, e)}
                                        className="h-8 w-8 rounded-full hover:bg-destructive/10 hover:text-destructive flex items-center justify-center transition-colors"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </motion.div>
                            ))}

                            {/* Add More Button */}
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsModalOpen(true)}
                                className="w-full"
                                size="sm"
                            >
                                <FolderOpen className="h-3 w-3 mr-2" />
                                Add More Files
                            </Button>
                        </div>
                    )}
                </>
            ) : (
                // No database connected - show local file upload
                <>
                    {uploadedFiles.length === 0 ? (
                        <div
                            onClick={() => document.getElementById(`file-upload-${field.id}`)?.click()}
                            className="relative cursor-pointer rounded-xl border-dashed border-2 border-border/40 hover:border-primary/50 hover:bg-primary/5 py-8 transition-all flex flex-col items-center justify-center text-center gap-2"
                        >
                            <input
                                id={`file-upload-${field.id}`}
                                type="file"
                                className="hidden"
                                accept={field.accept?.join(',')}
                                onChange={handleFileUpload}
                                multiple
                            />
                            <div className="h-10 w-10 rounded-full flex items-center justify-center bg-muted text-muted-foreground mb-1">
                                <FolderOpen className="h-5 w-5" />
                            </div>
                            <div className="space-y-1">
                                <p className="text-sm font-medium text-foreground">
                                    Click to upload local files
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {field.accept ? `Supports ${field.accept.join(', ')}` : 'Any file type'}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {/* Uploaded Local Files */}
                            {uploadedFiles.map((file, index) => (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="relative group overflow-hidden rounded-xl border border-border/60 bg-muted/30 p-3 flex items-center gap-3"
                                >
                                    <div className="h-10 w-10 rounded-lg flex items-center justify-center shrink-0 bg-muted text-muted-foreground">
                                        <FolderOpen className="h-5 w-5" />
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium truncate text-foreground">
                                            {file.name}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {(file.size / 1024 / 1024).toFixed(2)} MB
                                        </p>
                                    </div>

                                    <button
                                        onClick={(e) => removeUploadedFile(index, e)}
                                        className="h-8 w-8 rounded-full hover:bg-destructive/10 hover:text-destructive flex items-center justify-center transition-colors"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </motion.div>
                            ))}

                            {/* Add More Button */}
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => document.getElementById(`file-upload-${field.id}`)?.click()}
                                className="w-full"
                                size="sm"
                            >
                                <FolderOpen className="h-3 w-3 mr-2" />
                                Add More Files
                            </Button>
                        </div>
                    )}
                </>
            )}

            {error && <p className="text-xs text-destructive">{error}</p>}

            {/* File Browser Modal (only for database files) */}
            {context && (
                <FileBrowserModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSelect={handleSelect}
                    availableFiles={availableFiles}
                    multiSelect={true}
                    title={`Select ${field.label}`}
                />
            )}
        </div>
    )
}
