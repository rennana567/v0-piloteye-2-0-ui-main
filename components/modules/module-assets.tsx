'use client'

import React, { useState } from 'react'
import {
    Plus,
    Search,
    FileText,
    Trash2,
    Eye,
    UploadCloud,
    Filter,
    Calendar,
    User,
    Tag,
    ChevronLeft,
    ArrowRight
} from 'lucide-react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { ModuleTab } from './module-shell'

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

const MOCK_ASSETS: DataAsset[] = [
    { id: '1', name: 'Raw Impedance Data - Set A', description: 'EIS data from channel 1-8', createdAt: '2024-03-10', creator: 'Reeve Ni', tags: ['EIS', 'Raw'], size: '1.2 GB', fileCount: 8 },
    { id: '2', name: 'Cycle Life Training Set', description: 'Pre-processed cycle data for model training', createdAt: '2024-03-09', creator: 'System', tags: ['Training', 'Cycle'], size: '450 MB', fileCount: 120 },
    { id: '3', name: 'Electrolyte Formulation v2', description: 'Optimized solvent candidates', createdAt: '2024-03-08', creator: 'Reeve Ni', tags: ['Formulation', 'Design'], size: '2.5 MB', fileCount: 1 },
]

export function ModuleAssets({ navigate, onViewAsset }: { navigate: (tab: ModuleTab) => void, onViewAsset?: (assetId: string) => void }) {
    // Simplified: Just render list, delegation of details to parent via onViewAsset

    // Fallback for independent usage or testing
    const handleView = (asset: DataAsset) => {
        if (onViewAsset) {
            onViewAsset(asset.id)
        } else {
            console.warn('onViewAsset not provided')
        }
    }

    return <AssetListView onView={handleView} />
}

function AssetListView({ onView }: { onView: (asset: DataAsset) => void }) {
    const [isUploadOpen, setIsUploadOpen] = useState(false)
    const [mockUploadedFiles, setMockUploadedFiles] = useState([
        { name: 'batch_data_001.csv', size: '12.4 MB' },
        { name: 'batch_data_002.csv', size: '15.1 MB' },
        { name: 'config_params.json', size: '2 KB' }
    ])

    return (
        <div className="space-y-8">
            {/* 1. New Asset Entry Card - Top Priority & Animated */}
            <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
                <DialogTrigger asChild>
                    <motion.button
                        initial={{ opacity: 0, filter: 'blur(4px)' }}
                        animate={{ opacity: 1, filter: 'blur(0px)' }}
                        transition={{ duration: 0.4 }}
                        whileHover={{ transition: { duration: 0.2 } }}
                        whileTap={{ scale: 0.99 }}
                        className="w-full group relative p-6 rounded-2xl border border-dashed border-primary/20 hover:border-primary/50 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent hover:to-primary/5 transition-colors duration-200 flex items-center justify-between text-left shadow-sm hover:shadow-xl hover:shadow-primary/5"
                    >
                        <div className="flex items-center gap-5">
                            <div className="h-14 w-14 rounded-full bg-primary/20 flex items-center justify-center text-primary group-hover:scale-110 group-hover:rotate-12 transition-all duration-500 shadow-inner">
                                <UploadCloud className="h-7 w-7" />
                            </div>
                            <div className="space-y-1">
                                <h3 className="text-xl font-bold font-display group-hover:text-primary transition-colors">New Data Asset</h3>
                                <p className="text-muted-foreground text-sm font-medium opacity-80 group-hover:opacity-100 transition-opacity">
                                    Upload multi-file datasets (CSV, JSON, Parquet, etc.)
                                </p>
                            </div>
                        </div>

                        <div className="pr-6 opacity-30 group-hover:opacity-100 group-hover:translate-x-2 transition-[opacity,transform] duration-500">
                            <ArrowRight className="h-6 w-6 text-primary" />
                        </div>

                        {/* Decorative shimmer */}
                        <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/5 group-hover:ring-primary/20 transition-all duration-500" />
                    </motion.button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[600px] bg-background/95 backdrop-blur-xl border-white/10">
                    <DialogHeader>
                        <DialogTitle>Upload New Data Asset</DialogTitle>
                        <DialogDescription>
                            Upload multiple files or folder structures. Supports .csv, .json, .parquet, .xls.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="border-2 border-dashed border-border rounded-xl p-8 flex flex-col items-center justify-center text-center hover:bg-muted/50 transition-colors cursor-pointer group">
                            <div className="p-4 rounded-full bg-primary/10 text-primary mb-3 group-hover:scale-110 transition-transform">
                                <UploadCloud className="h-6 w-6" />
                            </div>
                            <p className="text-sm font-medium">Click to select files or folders</p>
                            <p className="text-xs text-muted-foreground mt-1">Drag and drop supported</p>
                        </div>

                        {/* Uploaded Files Mock List */}
                        <div className="space-y-2">
                            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Files to upload ({mockUploadedFiles.length})</Label>
                            <div className="max-h-[120px] overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                                {mockUploadedFiles.map((file, i) => (
                                    <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-white/5 border border-white/5 text-sm">
                                        <div className="flex items-center gap-2">
                                            <FileText className="h-4 w-4 text-primary" />
                                            <span>{file.name}</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="text-xs text-muted-foreground">{file.size}</span>
                                            <button className="text-muted-foreground hover:text-red-500 transition-colors">
                                                <Trash2 className="h-3 w-3" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Asset Name</Label>
                                <Input id="name" defaultValue="New Dataset 2024-03-29" />
                            </div>
                            <div className="grid gap-2">
                                <Label>Data Type Tag</Label>
                                <Select>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="eis">EIS Analysis</SelectItem>
                                        <SelectItem value="cycle">Cycle Life</SelectItem>
                                        <SelectItem value="design">Material Design</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="desc">Description</Label>
                            <Textarea id="desc" placeholder="Brief description of the asset contents..." />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsUploadOpen(false)}>Cancel</Button>
                        <Button onClick={() => setIsUploadOpen(false)}>Upload {mockUploadedFiles.length} Files</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* 2. Header Actions & Filter */}
            <div className="flex flex-col md:flex-row gap-4 justify-between items-end md:items-center border-b border-border/40 pb-6">
                <div>
                    <h2 className="text-xl font-bold font-display">All Assets</h2>
                    <p className="text-muted-foreground text-sm mt-1">
                        Total <span className="text-foreground font-mono">{MOCK_ASSETS.length}</span> assets available
                    </p>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto">
                    <div className="relative flex-1 md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Search assets..." className="pl-10 bg-white/5 border-white/10 focus:bg-white/10 transition-colors" />
                    </div>
                    <Button variant="outline" size="icon" className="border-dashed shrink-0">
                        <Filter className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* Asset List - Redesigned to match Task List */}
            <div className="grid gap-3">
                {/* Header Row */}
                <div className="grid grid-cols-[60px_1.5fr_1fr_180px_100px] gap-6 px-4 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <div></div>
                    <div>Asset Name</div>
                    <div>Tags</div>
                    <div>Created Info</div>
                    <div className="text-right">Actions</div>
                </div>

                <motion.div
                    className="grid gap-3"
                    initial="hidden"
                    animate="show"
                    variants={{
                        hidden: { opacity: 0 },
                        show: {
                            opacity: 1,
                            transition: {
                                delayChildren: 0.1,
                                staggerChildren: 0.08
                            }
                        }
                    }}
                >
                    {MOCK_ASSETS.map((asset) => (
                        <motion.div
                            key={asset.id}
                            variants={{
                                hidden: { opacity: 0, scale: 0.98, filter: 'blur(4px)' },
                                show: { opacity: 1, scale: 1, filter: 'blur(0px)', transition: { duration: 0.3, ease: "easeOut" } }
                            }}
                            className="group grid grid-cols-[60px_1.5fr_1fr_180px_100px] items-center gap-6 p-4 rounded-xl bg-white/5 border border-white/10 hover:border-primary/20 hover:bg-white/10 transition-colors duration-200 shadow-sm"
                        >
                            {/* 1. Icon */}
                            <div className="h-12 w-12 rounded-lg bg-muted/40 flex items-center justify-center shrink-0 border border-white/5 group-hover:scale-105 transition-transform duration-300">
                                <FileText className="h-6 w-6 text-foreground/70" />
                            </div>

                            {/* 2. Main Info */}
                            <div className="min-w-0 flex flex-col gap-1">
                                <button
                                    onClick={() => onView(asset)}
                                    className="text-left font-bold text-base truncate hover:text-primary hover:underline transition-colors decoration-primary/50 underline-offset-4"
                                >
                                    {asset.name}
                                </button>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <span className="font-mono text-xs bg-white/5 px-1.5 py-0.5 rounded">{asset.size}</span>
                                    <span className="text-border">•</span>
                                    <span>{asset.fileCount} files</span>
                                </div>
                            </div>

                            {/* 3. Tags - Now centered via grid and flex */}
                            < div className="flex flex-wrap gap-1.5" >
                                {
                                    asset.tags.map(tag => (
                                        <Badge key={tag} variant="outline" className="text-xs h-7 px-2.5 bg-background/30 text-muted-foreground border-white/10 group-hover:border-primary/20 transition-colors">
                                            {tag}
                                        </Badge>
                                    ))
                                }
                            </div>

                            {/* 4. Creator/Date */}
                            <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                                <div className="flex items-center gap-2">
                                    <User className="h-3 w-3" />
                                    <span className="font-medium text-foreground/80">{asset.creator}</span>
                                </div>
                                <div className="flex items-center gap-2 text-xs opacity-70">
                                    <Calendar className="h-3 w-3" />
                                    <span>{asset.createdAt}</span>
                                </div>
                            </div>

                            {/* 5. Actions - Always Visible */}
                            <div className="flex justify-end gap-2 text-muted-foreground opacity-70 group-hover:opacity-100 transition-opacity">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 hover:text-primary hover:bg-primary/10 transition-colors"
                                    onClick={() => onView(asset)}
                                >
                                    <Eye className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </motion.div>
                    ))
                    }
                </motion.div >
            </div >
        </div >
    )
}
