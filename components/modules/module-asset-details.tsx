'use client'

import React from 'react'
import { useTranslations } from 'next-intl'
import {
    User,
    Calendar,
    Tag,
    UploadCloud,
    FileText,
    Search,
    Plus,
    Eye,
    Trash2,
    ArrowRight
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

// Type definition (should match ModuleAssets)
export interface DataAsset {
    id: string
    name: string
    description: string
    createdAt: string
    creator: string
    tags: string[]
    size: string
    fileCount: number
}

// Mock Helper (Duplicate from module-assets for now, or could be shared)
const getMockFiles = (assetId: string) => {
    switch (assetId) {
        case '1': // EIS
            return [
                { name: 'channel_01_impedance.csv', size: '150 MB', type: 'CSV' },
                { name: 'channel_02_impedance.csv', size: '148 MB', type: 'CSV' },
                { name: 'channel_03_impedance.csv', size: '152 MB', type: 'CSV' },
                { name: 'metadata.json', size: '12 KB', type: 'JSON' },
                { name: 'experiment_log.txt', size: '4 KB', type: 'TXT' },
            ]
        case '2': // Cycle Life
            return Array.from({ length: 15 }).map((_, i) => ({
                name: `cycle_${i + 1}_data.parquet`,
                size: '2.4 MB',
                type: 'PARQUET'
            }))
        default:
            return [
                { name: 'results.xlsx', size: '1.2 MB', type: 'XLSX' }
            ]
    }
}

// Mock Data for Linked Tasks
const LINKED_TASKS = [
    { id: '101', name: 'Baseline Conductivity Test', type: 'EIS Analysis', status: 'completed', createdAt: '2024-03-12', author: 'Reeve Ni' },
    { id: '102', name: 'High Temp Cycle - Batch 1', type: 'Cycle Life', status: 'running', createdAt: '2024-03-15', author: 'System' },
]

export function ModuleAssetDetails({ assetId, initialAsset }: { assetId: string, initialAsset?: DataAsset }) {
    const t = useTranslations('moduleAssets')
    // In a real app, you'd fetch the asset by ID here.
    // For now, we use the passed initialAsset or a mock.

    // Fallback mock if initialAsset isn't passed (e.g. deep link)
    const asset = initialAsset || {
        id: assetId,
        name: 'Raw Impedance Data - Set A', // Placeholder
        description: 'EIS data from channel 1-8',
        createdAt: '2024-03-10',
        creator: 'Reeve Ni',
        tags: ['EIS', 'Raw'],
        size: '1.2 GB',
        fileCount: 8
    }

    const files = getMockFiles(asset.id)
    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Header */}
            <div className="flex items-center gap-4 border-b border-border/40 pb-6">

                <div>
                    <h2 className="text-2xl font-bold">{asset.name}</h2>
                    <p className="text-muted-foreground text-sm flex items-center gap-4 mt-1">
                        <span className="flex items-center gap-1"><User className="h-3 w-3" /> {asset.creator}</span>
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {asset.createdAt}</span>
                        <span className="flex items-center gap-1">
                            <Tag className="h-3 w-3" />
                            {asset.tags ? asset.tags.join(', ') : ''}
                        </span>
                    </p>
                </div>
            </div>

            <Tabs defaultValue="overview" className="w-full">
                <div className="flex items-center justify-between mb-6">
                    <TabsList className="bg-white/5 border border-white/10">
                        <TabsTrigger value="overview">{t('overview')}</TabsTrigger>
                        <TabsTrigger value="browser">{t('dataBrowser')}</TabsTrigger>
                        <TabsTrigger value="tasks">{t('linkedTasks')}</TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="overview" className="mt-0 space-y-6 focus-visible:outline-none animate-in slide-in-from-bottom-4 duration-500">
                    {/* Key Stats Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="group p-5 rounded-xl bg-muted/20 border border-border hover:border-primary/30 transition-all duration-300 hover:bg-muted/40 flex flex-col gap-3">
                            <div className="flex items-center gap-2.5 text-muted-foreground">
                                <div className="p-1.5 rounded-md bg-blue-500/10 text-blue-500">
                                    <UploadCloud className="h-4 w-4" />
                                </div>
                                <span className="text-xs font-semibold uppercase tracking-wider">{t('totalSize')}</span>
                            </div>
                            <div className="text-2xl font-mono font-bold text-foreground pl-1">{asset.size}</div>
                        </div>

                        <div className="group p-5 rounded-xl bg-muted/20 border border-border hover:border-primary/30 transition-all duration-300 hover:bg-muted/40 flex flex-col gap-3">
                            <div className="flex items-center gap-2.5 text-muted-foreground">
                                <div className="p-1.5 rounded-md bg-purple-500/10 text-purple-500">
                                    <FileText className="h-4 w-4" />
                                </div>
                                <span className="text-xs font-semibold uppercase tracking-wider">{t('fileCount')}</span>
                            </div>
                            <div className="text-2xl font-mono font-bold text-foreground pl-1">{asset.fileCount}</div>
                        </div>

                        <div className="group p-5 rounded-xl bg-muted/20 border border-border hover:border-primary/30 transition-all duration-300 hover:bg-muted/40 flex flex-col gap-3">
                            <div className="flex items-center gap-2.5 text-muted-foreground">
                                <div className="p-1.5 rounded-md bg-orange-500/10 text-orange-500">
                                    <User className="h-4 w-4" />
                                </div>
                                <span className="text-xs font-semibold uppercase tracking-wider">{t('owner')}</span>
                            </div>
                            <div className="text-lg font-bold text-foreground pl-1 truncate" title={asset.creator}>{asset.creator}</div>
                        </div>

                        <div className="group p-5 rounded-xl bg-muted/20 border border-border hover:border-primary/30 transition-all duration-300 hover:bg-muted/40 flex flex-col gap-3">
                            <div className="flex items-center gap-2.5 text-muted-foreground">
                                <div className="p-1.5 rounded-md bg-green-500/10 text-green-500">
                                    <Tag className="h-4 w-4" />
                                </div>
                                <span className="text-xs font-semibold uppercase tracking-wider">{t('access')}</span>
                            </div>
                            <div className="text-lg font-bold text-foreground pl-1">{t('private')}</div>
                        </div>
                    </div>

                    {/* Description & Tags Card */}
                    <div className="bg-muted/20 border border-border rounded-xl overflow-hidden">
                        <div className="p-8 space-y-8">
                            {/* Description Section */}
                            <div className="space-y-4">
                                <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-foreground/80">
                                    <FileText className="h-4 w-4 text-primary" />
                                    {t('description')}
                                </h3>
                                <div className="pl-6 border-l-2 border-primary/20">
                                    <p className="text-base leading-relaxed text-muted-foreground/90 whitespace-pre-wrap">
                                        {asset.description || t('noDescription')}
                                    </p>
                                </div>
                            </div>

                            <div className="h-px bg-border/50" />

                            {/* Tags Section */}
                            <div className="space-y-4">
                                <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-foreground/80">
                                    <Tag className="h-4 w-4 text-primary" />
                                    {t('tags')}
                                </h3>
                                <div className="pl-6 flex flex-wrap gap-2">
                                    {asset.tags && asset.tags.map(tag => (
                                        <Badge key={tag} variant="secondary" className="px-3 py-1 bg-background border border-border text-muted-foreground hover:text-primary hover:border-primary/30 transition-all">
                                            {tag}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </TabsContent>

                {/* 2. Data Browser Tab */}
                <TabsContent value="browser" className="mt-0 space-y-4 focus-visible:outline-none animate-in slide-in-from-bottom-4 duration-500">
                    <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-lg flex items-center gap-2">
                            <FileText className="h-5 w-5 text-primary" />
                            {t('nFilesTitle', { count: files.length })}
                        </h3>
                        <div className="flex gap-2">
                            <div className="relative w-64">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input className="pl-9 bg-white/5 border-white/10" placeholder={t('searchFiles')} />
                            </div>
                            <Button variant="outline" className="gap-2">
                                <Plus className="h-4 w-4" /> {t('uploadFile')}
                            </Button>
                            <Button variant="default" className="gap-2">
                                {t('downloadAll')}
                            </Button>
                        </div>
                    </div>

                    <div className="rounded-xl border border-white/10 overflow-hidden bg-white/5">
                        <div className="grid grid-cols-[1fr_150px_150px_100px] gap-4 px-6 py-3 bg-white/5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                            <div>{t('headerFileName')}</div>
                            <div>{t('headerSize')}</div>
                            <div>{t('headerType')}</div>
                            <div className="text-right">{t('headerActions')}</div>
                        </div>
                        <div className="divide-y divide-white/5">
                            {files.map((file, i) => (
                                <div key={i} className="grid grid-cols-[1fr_150px_150px_100px] items-center gap-4 px-6 py-4 hover:bg-white/5 transition-colors group">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="p-2 rounded bg-primary/10 text-primary">
                                            <FileText className="h-4 w-4" />
                                        </div>
                                        <span className="truncate text-sm font-medium text-foreground/90">{file.name}</span>
                                    </div>
                                    <div className="text-sm text-muted-foreground font-mono">{file.size}</div>
                                    <div>
                                        <Badge variant="outline" className="text-[10px] border-white/10">{file.type}</Badge>
                                    </div>
                                    <div className="flex justify-end gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-white/10 text-muted-foreground hover:text-foreground">
                                            <Eye className="h-4 w-4" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-red-500/10 text-muted-foreground hover:text-red-500">
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </TabsContent>

                {/* 3. Linked Tasks Tab */}
                <TabsContent value="tasks" className="mt-0 space-y-4 focus-visible:outline-none animate-in slide-in-from-bottom-4 duration-500">
                    <div className="grid gap-3">
                        {LINKED_TASKS.map((task) => (
                            <div
                                key={task.id}
                                className="group grid grid-cols-[auto_1fr_200px_140px_auto] items-center gap-6 p-4 rounded-xl bg-white/5 border border-white/10 hover:border-primary/20 hover:bg-white/10 transition-all duration-200"
                            >
                                {/* Icon */}
                                <div className="h-12 w-12 rounded-lg bg-orange-500/10 flex items-center justify-center shrink-0 border border-orange-500/20 text-orange-500">
                                    <UploadCloud className="h-6 w-6" />
                                </div>

                                {/* Main Info */}
                                <div className="min-w-0 flex flex-col gap-1">
                                    <h4 className="font-bold text-base truncate group-hover:text-primary transition-colors">
                                        {task.name}
                                    </h4>
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <span className="font-medium">{task.author}</span>
                                        <span className="text-border">•</span>
                                        <span className="font-mono">{task.createdAt}</span>
                                    </div>
                                </div>

                                {/* Type */}
                                <div className="flex justify-start">
                                    <Badge variant="outline" className="text-xs h-7 px-3 bg-background/50 text-muted-foreground font-medium">
                                        {task.type}
                                    </Badge>
                                </div>

                                {/* Status */}
                                <div className="flex justify-end w-full">
                                    {task.status === 'completed' && (
                                        <Badge variant="secondary" className="bg-green-500/10 text-green-500 border-green-500/20">{t('completed')}</Badge>
                                    )}
                                    {task.status === 'running' && (
                                        <Badge variant="secondary" className="bg-blue-500/10 text-blue-500 border-blue-500/20">{t('running')}</Badge>
                                    )}
                                </div>

                                {/* Actions */}
                                <div className="pl-2 border-l border-white/10">
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                                        <ArrowRight className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                </TabsContent>
            </Tabs>
        </div >
    )
}
