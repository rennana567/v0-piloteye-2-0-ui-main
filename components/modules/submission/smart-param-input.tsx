'use client'

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Info, Check, X, ChevronDown } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

import { cn } from '@/lib/utils'
import {
    TextField,
    NumberField,
    BooleanField,
    SelectField,
    SubmissionField
} from './schema-types'

interface SmartParamInputProps {
    field: SubmissionField
    value: any
    onChange: (value: any) => void
    error?: string
}

export function SmartParamInput({ field, value, onChange, error }: SmartParamInputProps) {

    // Render Tooltip / Description
    const Description = () => (
        field.description ? (
            <div className="text-[10px] text-muted-foreground mt-1.5 leading-snug">
                {field.description}
            </div>
        ) : null
    )

    // Render Label
    const FieldLabel = () => (
        <div className="flex items-center justify-between mb-2">
            <Label htmlFor={field.id} className="text-sm font-medium text-foreground flex items-center gap-1.5">
                {field.label}
                {field.required && <span className="text-primary text-xs">*</span>}
                {field.description && <Info className="h-3 w-3 text-muted-foreground/50 hover:text-primary transition-colors cursor-help" />}
            </Label>
            {field.type === 'number' && (field as NumberField).unit && (
                <span className="text-xs text-muted-foreground/70 font-mono">{(field as NumberField).unit}</span>
            )}
        </div>
    )

    // SWITCH (Boolean)
    if (field.type === 'boolean') {
        const boolField = field as BooleanField
        return (
            <div className="flex flex-row items-center justify-between rounded-xl border border-border/40 bg-secondary/10 p-4 transition-all hover:bg-secondary/20 hover:border-border/60">
                <div className="space-y-0.5">
                    <Label className="text-sm font-medium text-foreground">
                        {field.label}
                    </Label>
                    {field.description && (
                        <p className="text-xs text-muted-foreground">
                            {field.description}
                        </p>
                    )}
                </div>
                <Switch
                    checked={value ?? boolField.defaultValue ?? false}
                    onCheckedChange={onChange}
                />
            </div>
        )
    }

    // SELECT
    if (field.type === 'select') {
        const selectField = field as SelectField
        return (
            <div className="space-y-1">
                <FieldLabel />
                <Select
                    value={value ?? selectField.defaultValue}
                    onValueChange={onChange}
                >
                    <SelectTrigger className="w-full h-11 bg-background/50 backdrop-blur-sm border-input/60 rounded-xl focus:ring-primary/20 hover:bg-accent/30 transition-all">
                        <SelectValue placeholder="Select an option" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover/95 backdrop-blur-xl border-border/50 rounded-xl overflow-hidden shadow-2xl">
                        {selectField.options.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value} className="cursor-pointer focus:bg-primary/10 focus:text-primary py-2.5">
                                {opt.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Description />
            </div>
        )
    }

    // NUMBER
    if (field.type === 'number') {
        const numField = field as NumberField
        const hasRange = numField.min !== undefined && numField.max !== undefined
        const currentValue = value ?? numField.defaultValue ?? 0

        return (
            <div className="space-y-3 p-0.5">
                <FieldLabel />

                <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground">
                        <span className="text-xs font-mono">#</span>
                    </div>
                    <input
                        type="number"
                        value={currentValue}
                        onChange={(e) => onChange(parseFloat(e.target.value))}
                        min={numField.min}
                        max={numField.max}
                        step={numField.step || 'any'}
                        className="flex h-11 w-full rounded-xl border border-input/60 bg-background/50 pl-8 pr-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary/50 disabled:cursor-not-allowed disabled:opacity-50 transition-all font-mono"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-muted-foreground/50">
                        <span className="text-xs font-mono">{numField.unit}</span>
                    </div>
                </div>

                <Description />
            </div>
        )
    }

    // TEXT (Default)
    const textField = field as TextField
    return (
        <div className="space-y-1">
            <FieldLabel />
            <input
                type="text"
                value={value ?? textField.defaultValue ?? ''}
                onChange={(e) => onChange(e.target.value)}
                placeholder={textField.placeholder}
                className="flex h-11 w-full rounded-xl border border-input/60 bg-background/50 px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary/50 disabled:cursor-not-allowed disabled:opacity-50 transition-all"
            />
            <Description />
        </div>
    )
}
