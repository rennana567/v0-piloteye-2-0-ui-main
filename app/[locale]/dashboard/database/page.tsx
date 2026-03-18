'use client'

import React, { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
    Search,
    Filter,
    ArrowUpDown,
    MoreHorizontal,
    Database,
    FileText,
    HardDrive,
    Plus,
    Upload,
    Tag
} from "lucide-react"

// --- Mock Data ---

interface Batch {
    id: string
    name: string
    creator: string
    creatorName: string
    createdAt: string
    fileCount: number
    tags: string[]
    size: string
}

const MOCK_BATCHES: Batch[] = [
    {
        id: 'BATCH-001',
        name: 'Electrolyte Conductivity Dataset',
        creator: 'User',
        creatorName: 'Dr. Sarah Chen',
        createdAt: '2026-01-20 14:30',
        fileCount: 3,
        tags: ['UNI-ELF', 'Property Prediction'],
        size: '450 MB'
    },
    {
        id: 'BATCH-002',
        name: 'CV Analysis - Li-ion Battery',
        creator: 'User',
        creatorName: 'Dr. Michael Wong',
        createdAt: '2026-01-19 09:15',
        fileCount: 5,
        tags: ['ETA', 'Cyclic Voltammetry'],
        size: '1.2 GB'
    },
    {
        id: 'BATCH-003',
        name: 'QSAR Training Set - Ionic Liquids',
        creator: 'User',
        creatorName: 'Dr. Sarah Chen',
        createdAt: '2026-01-18 16:45',
        fileCount: 2,
        tags: ['UNI-ELF', 'QSAR'],
        size: '150 MB'
    },
    {
        id: 'BATCH-004',
        name: 'DoE Results - Formulation Study',
        creator: 'User',
        creatorName: 'Dr. Lisa Park',
        createdAt: '2026-01-17 11:20',
        fileCount: 4,
        tags: ['Uni-AIMS', 'DoE'],
        size: '800 MB'
    },
    {
        id: 'BATCH-005',
        name: 'Impedance Spectroscopy Raw Data',
        creator: 'User',
        creatorName: 'Dr. James Lee',
        createdAt: '2026-01-16 13:00',
        fileCount: 7,
        tags: ['ETA', 'EIS'],
        size: '2.8 GB'
    },
    {
        id: 'BATCH-006',
        name: 'Microstructure SEM Images',
        creator: 'User',
        creatorName: 'Dr. Michael Wong',
        createdAt: '2026-01-15 10:30',
        fileCount: 12,
        tags: ['Uni-AIMS', 'SEM', 'Imaging'],
        size: '4.5 GB'
    },
    {
        id: 'BATCH-007',
        name: 'Thermal Stability Tests',
        creator: 'User',
        creatorName: 'Dr. Lisa Park',
        createdAt: '2026-01-14 15:45',
        fileCount: 6,
        tags: ['ETA', 'Safety'],
        size: '900 MB'
    }
]

export default function DatabasePage() {
    const t = useTranslations('database')
    const tc = useTranslations('common')
    const [searchTerm, setSearchTerm] = useState('')
    const [creatorFilters, setCreatorFilters] = useState<string[]>([])
    const [tagFilters, setTagFilters] = useState<string[]>([])
    const [currentPage, setCurrentPage] = useState(1)
    const itemsPerPage = 5

    // Extract unique tags and creators
    const allTags = Array.from(new Set(MOCK_BATCHES.flatMap(b => b.tags)))
    const allCreators = Array.from(new Set(MOCK_BATCHES.map(b => b.creatorName)))

    // Filter Logic
    const filteredBatches = MOCK_BATCHES.filter(batch => {
        const matchesSearch = batch.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            batch.id.toLowerCase().includes(searchTerm.toLowerCase())

        const matchesCreator = creatorFilters.length === 0 || creatorFilters.includes(batch.creatorName)
        const matchesTags = tagFilters.length === 0 || tagFilters.some(tag => batch.tags.includes(tag))

        return matchesSearch && matchesCreator && matchesTags
    })

    // Pagination Logic
    const totalPages = Math.ceil(filteredBatches.length / itemsPerPage)
    const startIndex = (currentPage - 1) * itemsPerPage
    const paginatedBatches = filteredBatches.slice(startIndex, startIndex + itemsPerPage)

    const handlePageChange = (page: number) => {
        setCurrentPage(page)
    }

    // Stats
    const totalFiles = MOCK_BATCHES.reduce((acc, curr) => acc + curr.fileCount, 0)
    // Mock storage total (simplified)
    const totalStorage = "2.4 GB"

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-col gap-2">
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">{t('title')}</h1>
                    <p className="text-muted-foreground">{t('description')}</p>
                </div>
                <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                    <Plus className="h-4 w-4 mr-2" />
                    {t('newBatch')}
                </Button>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-6 md:grid-cols-3">
                {/* Batches Stat */}
                <div className="relative overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-500/5 via-blue-500/10 to-transparent p-6 shadow-sm transition-all hover:shadow-md hover:border-blue-500/30 group animate-in zoom-in-50 fade-in duration-500 fill-mode-both">
                    <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-blue-500/10 blur-2xl transition-all group-hover:bg-blue-500/20" />
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-blue-600/80 mb-1">{t('batches')}</p>
                            <div className="flex items-baseline gap-2">
                                <h3 className="text-4xl font-extrabold text-blue-700 dark:text-blue-400">{MOCK_BATCHES.length}</h3>
                                <span className="text-sm font-medium text-blue-600/60">{t('total')}</span>
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground flex items-center gap-1.5">
                                <Database className="h-3.5 w-3.5 text-blue-500" />
                                {t('activeDatasets')}
                            </p>
                        </div>
                        <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-600 ring-1 ring-inset ring-blue-500/20">
                            <Database className="h-6 w-6" />
                        </div>
                    </div>
                </div>

                {/* Files Stat */}
                <div className="relative overflow-hidden rounded-2xl border border-purple-500/20 bg-gradient-to-br from-purple-500/5 via-purple-500/10 to-transparent p-6 shadow-sm transition-all hover:shadow-md hover:border-purple-500/30 group animate-in zoom-in-50 fade-in duration-500 fill-mode-both" style={{ animationDelay: '100ms' }}>
                    <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-purple-500/10 blur-2xl transition-all group-hover:bg-purple-500/20" />
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-purple-600/80 mb-1">{t('files')}</p>
                            <div className="flex items-baseline gap-2">
                                <h3 className="text-4xl font-extrabold text-purple-700 dark:text-purple-400">{totalFiles}</h3>
                                <span className="text-sm font-medium text-purple-600/60">{t('documents')}</span>
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground flex items-center gap-1.5">
                                <FileText className="h-3.5 w-3.5 text-purple-500" />
                                {t('acrossAllBatches')}
                            </p>
                        </div>
                        <div className="rounded-xl bg-purple-500/10 p-2.5 text-purple-600 ring-1 ring-inset ring-purple-500/20">
                            <FileText className="h-6 w-6" />
                        </div>
                    </div>
                </div>

                {/* Storage Stat */}
                <div className="relative overflow-hidden rounded-2xl border border-orange-500/20 bg-gradient-to-br from-orange-500/5 via-orange-500/10 to-transparent p-6 shadow-sm transition-all hover:shadow-md hover:border-orange-500/30 group animate-in zoom-in-50 fade-in duration-500 fill-mode-both" style={{ animationDelay: '200ms' }}>
                    <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-orange-500/10 blur-2xl transition-all group-hover:bg-orange-500/20" />
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-orange-600/80 mb-1">{t('storage')}</p>
                            <div className="flex items-baseline gap-2">
                                <h3 className="text-4xl font-extrabold text-orange-700 dark:text-orange-400">{totalStorage}</h3>
                                <span className="text-sm font-medium text-orange-600/60">{t('used')}</span>
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground flex items-center gap-1.5">
                                <HardDrive className="h-3.5 w-3.5 text-orange-500" />
                                {t('cloudStorage')}
                            </p>
                        </div>
                        <div className="rounded-xl bg-orange-500/10 p-2.5 text-orange-600 ring-1 ring-inset ring-orange-500/20">
                            <Upload className="h-6 w-6" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Card */}
            <Card className="border shadow-sm animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-both" style={{ animationDelay: '300ms' }}>
                <CardHeader className="pb-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <CardTitle>{t('allBatches')}</CardTitle>
                            <div className="text-sm text-muted-foreground">
                                {t('showingBatches', { start: startIndex + 1, end: Math.min(startIndex + itemsPerPage, filteredBatches.length), total: filteredBatches.length })}
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder={t('searchBatches')}
                                    className="pl-9 w-[250px]"
                                    value={searchTerm}
                                    onChange={(e) => {
                                        setSearchTerm(e.target.value)
                                        setCurrentPage(1)
                                    }}
                                />
                            </div>

                            {/* Tags Filter */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm" className={`h-9 border-dashed ${tagFilters.length > 0 ? "bg-accent" : ""}`}>
                                        <Filter className="mr-2 h-4 w-4" />
                                        {t('tags')}
                                        {tagFilters.length > 0 && (
                                            <>
                                                <div className="mx-2 h-4 w-[1px] bg-accent-foreground/20" />
                                                <Badge variant="secondary" className="rounded-sm px-1 font-normal lg:hidden">
                                                    {tagFilters.length}
                                                </Badge>
                                                <div className="hidden space-x-1 lg:flex">
                                                    {tagFilters.length > 1 ? (
                                                        <Badge variant="secondary" className="rounded-sm px-1 font-normal">
                                                            {tagFilters.length} {tc('selected')}
                                                        </Badge>
                                                    ) : (
                                                        tagFilters.map((tag) => (
                                                            <Badge variant="secondary" key={tag} className="rounded-sm px-1 font-normal">
                                                                {tag}
                                                            </Badge>
                                                        ))
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-[200px]">
                                    <DropdownMenuLabel>{t('filterByTags')}</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {allTags.map((tag) => (
                                        <DropdownMenuCheckboxItem
                                            key={tag}
                                            checked={tagFilters.includes(tag)}
                                            onCheckedChange={(checked) => {
                                                if (checked) {
                                                    setTagFilters([...tagFilters, tag])
                                                } else {
                                                    setTagFilters(tagFilters.filter((f) => f !== tag))
                                                }
                                                setCurrentPage(1)
                                            }}
                                        >
                                            {tag}
                                        </DropdownMenuCheckboxItem>
                                    ))}
                                    {tagFilters.length > 0 && (
                                        <>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                onClick={() => setTagFilters([])}
                                                className="justify-center text-center"
                                            >
                                                {tc('clearFilters')}
                                            </DropdownMenuItem>
                                        </>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>

                            {/* Creator Filter */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm" className={`h-9 border-dashed ${creatorFilters.length > 0 ? "bg-accent" : ""}`}>
                                        <Plus className="mr-2 h-4 w-4" />
                                        {t('creator')}
                                        {creatorFilters.length > 0 && (
                                            <>
                                                <div className="mx-2 h-4 w-[1px] bg-accent-foreground/20" />
                                                <Badge variant="secondary" className="rounded-sm px-1 font-normal lg:hidden">
                                                    {creatorFilters.length}
                                                </Badge>
                                                <div className="hidden space-x-1 lg:flex">
                                                    {creatorFilters.length > 1 ? (
                                                        <Badge variant="secondary" className="rounded-sm px-1 font-normal">
                                                            {creatorFilters.length} {tc('selected')}
                                                        </Badge>
                                                    ) : (
                                                        creatorFilters.map((creator) => (
                                                            <Badge variant="secondary" key={creator} className="rounded-sm px-1 font-normal">
                                                                {creator}
                                                            </Badge>
                                                        ))
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-[200px]">
                                    <DropdownMenuLabel>{t('filterByCreator')}</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {allCreators.map((creator) => (
                                        <DropdownMenuCheckboxItem
                                            key={creator}
                                            checked={creatorFilters.includes(creator)}
                                            onCheckedChange={(checked) => {
                                                if (checked) {
                                                    setCreatorFilters([...creatorFilters, creator])
                                                } else {
                                                    setCreatorFilters(creatorFilters.filter((f) => f !== creator))
                                                }
                                                setCurrentPage(1)
                                            }}
                                        >
                                            {creator}
                                        </DropdownMenuCheckboxItem>
                                    ))}
                                    {creatorFilters.length > 0 && (
                                        <>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                onClick={() => setCreatorFilters([])}
                                                className="justify-center text-center"
                                            >
                                                {tc('clearFilters')}
                                            </DropdownMenuItem>
                                        </>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>

                            {(tagFilters.length > 0 || creatorFilters.length > 0) && (
                                <Button
                                    variant="ghost"
                                    onClick={() => {
                                        setTagFilters([])
                                        setCreatorFilters([])
                                        setSearchTerm('')
                                    }}
                                    className="h-8 px-2 lg:px-3"
                                >
                                    {tc('reset')}
                                </Button>
                            )}
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[350px]">
                                    <div className="flex items-center gap-1 cursor-pointer hover:text-foreground transition-colors group">
                                        {t('batchName')}
                                        <ArrowUpDown className="h-3 w-3 opacity-50 group-hover:opacity-100" />
                                    </div>
                                </TableHead>
                                <TableHead>{t('creator')}</TableHead>
                                <TableHead>{t('createdAt')}</TableHead>
                                <TableHead>{t('files')}</TableHead>
                                <TableHead>{t('tags')}</TableHead>
                                <TableHead className="text-right w-[80px]">{tc('actions')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedBatches.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-24 text-center">
                                        {t('noBatchesFound')}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                paginatedBatches.map((batch, index) => (
                                    <TableRow key={batch.id} className="group hover:bg-muted/50 transition-colors animate-in fade-in slide-in-from-left-4 duration-500 fill-mode-both" style={{ animationDelay: `${index * 50}ms` }}>
                                        <TableCell className="font-medium">
                                            <div className="flex flex-col">
                                                <span className="text-base text-foreground font-semibold">
                                                    {batch.name}
                                                </span>
                                                <span className="text-xs text-muted-foreground font-normal">{batch.id}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center text-[10px] font-bold border border-slate-200">
                                                    U
                                                </div>
                                                <span className="text-sm text-foreground/80">{batch.creatorName}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground text-sm">
                                            {batch.createdAt}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200 font-normal">
                                                {t('filesCount', { count: batch.fileCount })}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-wrap gap-1">
                                                {batch.tags.slice(0, 2).map((tag) => (
                                                    <Badge key={tag} variant="secondary" className="font-normal text-xs bg-slate-100 text-slate-600 hover:bg-slate-200">
                                                        {tag}
                                                    </Badge>
                                                ))}
                                                {batch.tags.length > 2 && (
                                                    <Badge variant="secondary" className="font-normal text-xs bg-slate-100 text-slate-600 hover:bg-slate-200">
                                                        +{batch.tags.length - 2}
                                                    </Badge>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-muted">
                                                        <span className="sr-only">{tc('openMenu')}</span>
                                                        <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuLabel>{tc('actions')}</DropdownMenuLabel>
                                                    <DropdownMenuItem onClick={() => navigator.clipboard.writeText(batch.id)}>
                                                        {t('copyBatchId')}
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`/dashboard/database/${batch.id}`}>
                                                            {t('viewDetails')}
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem>{t('downloadBatch')}</DropdownMenuItem>
                                                    <DropdownMenuItem>{t('share')}</DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem className="text-red-600">
                                                        {t('deleteBatch')}
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>

                    {/* Pagination Controls */}
                    <div className="mt-4 border-t pt-4 flex items-center justify-end">
                        <Pagination className="w-auto mx-0">
                            <PaginationContent>
                                <PaginationItem>
                                    <PaginationPrevious
                                        href="#"
                                        onClick={(e) => {
                                            e.preventDefault()
                                            if (currentPage > 1) handlePageChange(currentPage - 1)
                                        }}
                                        className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                    />
                                </PaginationItem>

                                {Array.from({ length: totalPages }).map((_, i) => (
                                    <PaginationItem key={i}>
                                        <PaginationLink
                                            isActive={currentPage === i + 1}
                                            onClick={(e) => {
                                                e.preventDefault()
                                                handlePageChange(i + 1)
                                            }}
                                            href="#"
                                        >
                                            {i + 1}
                                        </PaginationLink>
                                    </PaginationItem>
                                ))}

                                <PaginationItem>
                                    <PaginationNext
                                        href="#"
                                        onClick={(e) => {
                                            e.preventDefault()
                                            if (currentPage < totalPages) handlePageChange(currentPage + 1)
                                        }}
                                        className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                    />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </div>

                </CardContent>
            </Card>
        </div>
    )
}
