'use client'

import React, { useState } from 'react'
import { Sliders } from 'lucide-react'
import { cn } from '@/lib/utils'
import { GroupField, AppContext } from './schema-types'
import { SmartFileInput } from './smart-file-input'
import { SmartParamInput } from './smart-param-input'

interface SmartGroupProps {
    field: GroupField
    context?: AppContext | null
    values: any
    onChange: (id: string, value: any) => void
    errors?: Record<string, string>
}

export function SmartGroup({ field, context, values, onChange, errors }: SmartGroupProps) {
    // Calculate how many fields inside have values set (for summary)
    const activeCount = field.children.filter(child => {
        const val = values[child.id]
        return val !== undefined && val !== null && val !== '' && val !== false
    }).length

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-6">
            {/* Render Children Directly */}
            {field.children.map((child) => (
                <div
                    key={child.id}
                    className={cn(
                        child.hidden ? "hidden" : "",
                        // Groups and Files take full width, Parameters take half width (unless there's only 1)
                        (child.type === 'group' || child.type === 'file' || field.children.length === 1)
                            ? "col-span-1 lg:col-span-2"
                            : "col-span-1"
                    )}
                >
                    {child.type === 'file' ? (
                        <SmartFileInput
                            field={child as any}
                            context={context}
                            value={values[child.id]}
                            onChange={(val) => onChange(child.id, val)}
                            error={errors?.[child.id]}
                        />
                    ) : child.type === 'group' ? (
                        // Nested groups
                        <SmartGroup
                            field={child as GroupField}
                            context={context}
                            values={values}
                            onChange={onChange}
                            errors={errors}
                        />
                    ) : (
                        <SmartParamInput
                            field={child}
                            value={values[child.id]}
                            onChange={(val) => onChange(child.id, val)}
                            error={errors?.[child.id]}
                        />
                    )}
                </div>
            ))}
        </div>
    )
}
