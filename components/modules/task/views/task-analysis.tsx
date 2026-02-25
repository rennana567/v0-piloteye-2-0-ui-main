import React from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
    ScanSearch, LineChart, Table as TableIcon, Settings2, BarChart2, ZoomIn, Download, Info,
    Maximize2, MousePointer2, TrendingDown, Layers, Activity
} from 'lucide-react'
import { motion } from 'framer-motion'

export function TaskAnalysis({ type }: { type: string }) {

    const container = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: { staggerChildren: 0.1 }
        }
    }

    const item = {
        hidden: { opacity: 0, y: 15 },
        show: { opacity: 1, y: 0 }
    }

    return (
        <motion.div
            className="space-y-12 pb-12"
            variants={container}
            initial="hidden"
            animate="show"
        >
            {/* --- Section 1: Image Processing (AIMS Style) --- */}
            <motion.div variants={item} className="space-y-4">
                <div className="flex items-center gap-2 px-1">
                    <ScanSearch className="h-5 w-5 text-primary" />
                    <h3 className="text-lg font-bold font-display">Image Analysis & Segmentation</h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[500px]">
                    {/* Left: Interactive Image Area */}
                    <Card className="lg:col-span-2 bg-white border-zinc-200 relative overflow-hidden group">

                        {/* Clean Content Area */}
                        <div className="absolute inset-0 flex items-center justify-center p-8">
                            <div className="w-full h-full rounded-xl bg-zinc-50 border border-dashed border-zinc-200 relative overflow-hidden">
                                {/* Simulated Image Features */}
                                <div className="absolute top-1/4 left-1/4 w-32 h-24 border-2 border-red-400 rounded-lg opacity-60" />
                                <div className="absolute bottom-1/3 right-1/4 w-24 h-24 border-2 border-blue-400 rounded-full opacity-60" />
                                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-32 border-2 border-amber-400 rounded-md opacity-40 border-dashed" />
                                <div className="absolute bottom-1/4 left-1/3 w-12 h-12 border-2 border-emerald-400 rounded-full opacity-60" />
                            </div>
                        </div>

                        {/* Controls Overlay */}
                        <div className="absolute top-4 right-4 flex flex-col gap-2">
                            <Button variant="secondary" size="icon" className="h-8 w-8 bg-black/50 border-white/10 text-white hover:bg-black/80"><ZoomIn className="h-4 w-4" /></Button>
                            <Button variant="secondary" size="icon" className="h-8 w-8 bg-black/50 border-white/10 text-white hover:bg-black/80"><Maximize2 className="h-4 w-4" /></Button>
                        </div>
                    </Card>

                    {/* Right: Region Details & Config */}
                    <Card className="bg-white border-zinc-200 flex flex-col">
                        <div className="p-4 border-b border-zinc-200 font-semibold text-sm flex items-center justify-between">
                            <span>Analysis Details</span>
                            <Settings2 className="h-4 w-4 text-muted-foreground cursor-pointer hover:text-foreground" />
                        </div>
                        <div className="p-6 space-y-6 flex-1">
                            <div className="space-y-2">
                                <label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold flex items-center gap-2">
                                    <MousePointer2 className="h-3 w-3" /> Selected Region
                                </label>
                                <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 space-y-2">
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm font-medium">ROI-045-A</span>
                                        <Badge variant="secondary" className="bg-green-500/10 text-green-500 text-[10px] border-0">High Conf.</Badge>
                                    </div>
                                    <div className="h-px bg-white/5" />
                                    <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                                        <div>Area: 1024px²</div>
                                        <div>Mean Int: 0.85</div>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Tuning Parameters</label>
                                <div className="space-y-3">
                                    <div className="space-y-1.5">
                                        <div className="flex justify-between text-xs">
                                            <span>Threshold</span>
                                            <span className="font-mono">0.75</span>
                                        </div>
                                        <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                                            <div className="h-full w-[75%] bg-primary rounded-full" />
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <div className="flex justify-between text-xs">
                                            <span>Sensitivity</span>
                                            <span className="font-mono">High</span>
                                        </div>
                                        <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                                            <div className="h-full w-[90%] bg-blue-500 rounded-full" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <Button className="w-full mt-auto" size="sm">Update Analysis</Button>
                        </div>
                    </Card>
                </div>
            </motion.div>

            {/* --- Section 2: Training Statistics (Model Training Style) --- */}
            <motion.div variants={item} className="space-y-4">
                <div className="flex items-center gap-2 px-1">
                    <Activity className="h-5 w-5 text-purple-500" />
                    <h3 className="text-lg font-bold font-display">Model Training Statistics</h3>
                </div>

                <Card className="bg-white border-zinc-200 p-6">
                    {/* Metrics Row */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                        <div className="space-y-1">
                            <div className="text-xs text-muted-foreground uppercase tracking-wider">Current Loss</div>
                            <div className="flex items-baseline gap-2">
                                <span className="text-2xl font-mono font-bold">0.0245</span>
                                <span className="text-xs text-green-500 flex items-center"><TrendingDown className="h-3 w-3 mr-0.5" /> 12%</span>
                            </div>
                        </div>
                        <div className="space-y-1">
                            <div className="text-xs text-muted-foreground uppercase tracking-wider">Accuracy</div>
                            <div className="flex items-baseline gap-2">
                                <span className="text-2xl font-mono font-bold">98.2%</span>
                                <span className="text-xs text-muted-foreground">Epoch 45</span>
                            </div>
                        </div>
                        <div className="space-y-1">
                            <div className="text-xs text-muted-foreground uppercase tracking-wider">Learning Rate</div>
                            <div className="font-mono text-xl">1e-4</div>
                        </div>
                        <div className="space-y-1">
                            <div className="text-xs text-muted-foreground uppercase tracking-wider">Time Remaining</div>
                            <div className="font-mono text-xl">1h 24m</div>
                        </div>
                    </div>

                    {/* Mock Chart Area */}
                    <div className="h-[250px] w-full bg-zinc-50 border border-zinc-200 rounded-xl flex items-end justify-between px-4 pb-4 pt-8 gap-2 relative overflow-hidden">

                        {/* CSS-only Mock Curve */}
                        <div className="absolute bottom-0 left-0 right-0 top-0 opacity-50">
                            <svg className="w-full h-full p-4 overflow-visible" preserveAspectRatio="none">
                                <path
                                    d="M0,20 C100,20 200,150 400,180 S800,200 1200,210"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    className="text-purple-500"
                                />

                            </svg>
                        </div>
                    </div>
                </Card>
            </motion.div>

            {/* --- Section 3: Data Analysis (ETA Style) --- */}
            <motion.div variants={item} className="space-y-4">
                <div className="flex items-center gap-2 px-1">
                    <BarChart2 className="h-5 w-5 text-emerald-500" />
                    <h3 className="text-lg font-bold font-display">Experimental Data Analysis</h3>
                </div>

                <div className="space-y-6">
                    {/* Summary Data Table - Full Width */}
                    <Card className="bg-white border-zinc-200 overflow-hidden">
                        <div className="p-4 bg-zinc-50 border-b border-zinc-200 flex justify-between items-center">
                            <h4 className="text-sm font-semibold flex items-center gap-2"><TableIcon className="h-3.5 w-3.5" /> Summary Data</h4>
                            <Button variant="ghost" size="icon" className="h-6 w-6"><Download className="h-3 w-3" /></Button>
                        </div>
                        <div className="p-0">
                            {[
                                { cycle: 1, ce: '98.5%', cap: '145.2 mAh/g' },
                                { cycle: 2, ce: '99.1%', cap: '144.8 mAh/g' },
                                { cycle: 3, ce: '99.4%', cap: '144.5 mAh/g' },
                                { cycle: 4, ce: '99.5%', cap: '144.1 mAh/g' },
                                { cycle: 5, ce: '99.6%', cap: '143.9 mAh/g' },
                            ].map((row, i) => (
                                <div key={i} className="grid grid-cols-3 gap-4 px-6 py-3 text-sm border-b border-zinc-100 last:border-0 hover:bg-zinc-50">
                                    <div className="font-mono text-muted-foreground">Cycle {row.cycle}</div>
                                    <div className="text-right text-emerald-400 font-mono">{row.ce}</div>
                                    <div className="text-right font-mono">{row.cap}</div>
                                </div>
                            ))}
                        </div>
                    </Card>

                    {/* Chart - Full Width, moved below table */}
                    <Card className="bg-white border-zinc-200 p-6 h-[400px] flex flex-col">
                        <div className="flex justify-between items-center mb-4">
                            <h4 className="text-sm font-semibold">Voltage vs. Capacity</h4>
                            <div className="flex gap-2 text-xs">
                                <Badge variant="outline" className="border-emerald-500/20 text-emerald-500 bg-emerald-500/5">Cycle 1</Badge>
                                <Badge variant="outline" className="border-white/10 text-muted-foreground">Cycle 10</Badge>
                            </div>
                        </div>
                        <div className="flex-1 bg-zinc-50 rounded-lg border border-zinc-200 overflow-hidden relative">
                            {/* Simple CSS Chart Mock */}
                            <div className="absolute inset-0 p-4">
                                <div className="w-full h-full flex items-end gap-1">
                                    {[40, 65, 45, 80, 55, 70, 40, 60, 50, 75, 60, 85, 55, 70, 40, 60, 50, 75, 60, 85].map((h, i) => (
                                        <div key={i} className="flex-1 bg-emerald-500/20 hover:bg-emerald-500/40 transition-colors rounded-t-sm" style={{ height: `${h}%` }} />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>
            </motion.div>

        </motion.div>
    )
}
