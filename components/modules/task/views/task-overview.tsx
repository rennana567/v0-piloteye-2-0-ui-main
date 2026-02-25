import React from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { Terminal, Download, Eye, FileText, CheckCircle2, Clock, Play, Box, User, Calendar, Database, HardDrive, ArrowRight } from 'lucide-react'
import { motion } from 'framer-motion'

export function TaskOverview({ details }: { details: any }) {
    const container = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    }

    const item = {
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0 }
    }

    return (
        <motion.div
            className="space-y-10 pb-12"
            variants={container}
            initial="hidden"
            animate="show"
        >
            {/* 1. Information Card - Full Width */}
            <motion.div variants={item}>
                <Card className="bg-background/20 backdrop-blur-md border-white/5 p-6 overflow-hidden relative">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none" />

                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 rounded-lg bg-primary/10 text-primary">
                            <Box className="h-5 w-5" />
                        </div>
                        <h3 className="font-display font-bold text-lg">Task Information</h3>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider">
                                <FileText className="h-3.5 w-3.5" /> Task Name
                            </div>
                            <div className="font-medium text-base truncate">{details.name}</div>
                        </div>
                        <div className="space-y-1">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider">
                                <User className="h-3.5 w-3.5" /> Creator
                            </div>
                            <div className="font-medium text-base">{details.author}</div>
                        </div>
                        <div className="space-y-1">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider">
                                <Calendar className="h-3.5 w-3.5" /> Created At
                            </div>
                            <div className="font-mono text-base">{details.startedAt}</div>
                        </div>
                        <div className="space-y-1">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider">
                                <Clock className="h-3.5 w-3.5" /> Duration
                            </div>
                            <div className="font-mono text-base">{details.duration}</div>
                        </div>
                    </div>
                </Card>
            </motion.div>

            {/* 2. Progress Stepper - Full Width */}
            <motion.div variants={item}>
                <Card className="bg-background/20 backdrop-blur-md border-white/5 p-8 relative overflow-hidden">
                    <div className="flex items-center gap-3 mb-10">
                        <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
                            <Play className="h-5 w-5" />
                        </div>
                        <h3 className="font-display font-bold text-lg">Task Progress</h3>
                    </div>

                    <div className="relative flex items-center justify-between w-full px-8">
                        {/* Progress Line Background */}
                        <div className="absolute left-0 top-[15px] w-full h-0.5 bg-white/10 z-0" />

                        {/* Active Progress Line */}
                        <div className="absolute left-0 top-[15px] w-1/2 h-0.5 bg-gradient-to-r from-primary/50 to-primary z-0" />

                        {['Initialization', 'Pre-processing', 'Simulation Run', 'Post-processing', 'Success'].map((step, i) => {
                            const status = i < 2 ? 'completed' : i === 2 ? 'running' : 'pending'
                            return (
                                <div key={step} className="relative z-10 flex flex-col items-center gap-4 group min-w-[80px]">
                                    <div className={`
                                        w-8 h-8 rounded-full flex items-center justify-center border transition-all duration-300 relative
                                        ${i < 2 ? 'bg-primary border-primary text-primary-foreground shadow-[0_0_15px_rgba(var(--primary),0.3)]' :
                                            i === 2 ? 'bg-background border-primary text-primary shadow-[0_0_20px_rgba(var(--primary),0.4)] ring-4 ring-primary/10' :
                                                'bg-background border-white/10 text-muted-foreground'}
                                    `}>
                                        {i < 2 ? <CheckCircle2 className="h-4 w-4" /> :
                                            i === 2 ? (
                                                <div className="relative">
                                                    <div className="absolute inset-0 animate-ping rounded-full bg-primary/50 opacity-75" />
                                                    <div className="h-2.5 w-2.5 rounded-full bg-current animate-pulse" />
                                                </div>
                                            ) :
                                                <span className="text-xs font-mono">{i + 1}</span>}
                                    </div>
                                    <span className={`text-xs font-medium text-center transition-colors duration-300 ${i <= 2 ? 'text-foreground' : 'text-muted-foreground'}`}>
                                        {step}
                                    </span>
                                </div>
                            )
                        })}
                    </div>
                </Card>
            </motion.div>

            {/* 3. Logs - Full Width */}
            <motion.div variants={item}>
                <Card className="bg-slate-950 border-slate-800 flex flex-col font-mono text-sm overflow-hidden shadow-2xl">
                    <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
                        <div className="flex items-center gap-3">
                            <Terminal className="h-4 w-4 text-emerald-500" />
                            <span className="font-semibold tracking-wide text-slate-200">Live Execution Logs</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="text-slate-400">Live Stream</span>
                            </div>
                            <Badge variant="outline" className="font-mono text-[10px] bg-slate-900 border-slate-800 text-slate-400">v2.4.0</Badge>
                        </div>
                    </div>
                    <ScrollArea className="h-[300px]">
                        <div className="p-6 space-y-2 text-slate-300 leading-relaxed font-mono text-xs md:text-sm">
                            <div className="flex gap-4 border-l-2 border-transparent pl-3">
                                <span className="text-slate-500 select-none">10:30:05</span>
                                <span>[INFO] Task initialized successfully</span>
                            </div>
                            <div className="flex gap-4 border-l-2 border-transparent pl-3">
                                <span className="text-slate-500 select-none">10:30:08</span>
                                <span>[INFO] Loading parameters configuration...</span>
                            </div>
                            <div className="flex gap-4 border-l-2 border-transparent pl-3">
                                <span className="text-slate-500 select-none">10:30:12</span>
                                <span>[INFO] Allocating GPU resources (A100 x2)...</span>
                            </div>
                            <div className="flex gap-4 border-l-2 border-transparent pl-3">
                                <span className="text-slate-500 select-none">10:30:15</span>
                                <span>[PROCESS] Starting pre-processing pipeline</span>
                            </div>
                            <div className="flex gap-4 border-l-2 border-transparent pl-3">
                                <span className="text-slate-500 select-none">10:30:45</span>
                                <span>[INFO] Data loaded: 1024 samples verified</span>
                            </div>
                            <div className="flex gap-4 border-l-2 border-transparent pl-3">
                                <span className="text-slate-500 select-none">10:31:20</span>
                                <span>[WARN] High memory usage detected (85%), optimizing...</span>
                            </div>
                            <div className="flex gap-4 border-l-2 border-transparent pl-3">
                                <span className="text-slate-500 select-none">10:32:00</span>
                                <span>[SUCCESS] Optimization complete. continuing...</span>
                            </div>
                            <div className="flex gap-4 border-l-2 border-transparent pl-3">
                                <span className="text-slate-500 select-none">10:32:10</span>
                                <span>[RUN] Entering main simulation loop (Epoch 1/100)</span>
                            </div>

                            <div className="flex gap-4 border-l-2 border-transparent pl-3 animate-pulse">
                                <span className="text-slate-600">...</span>
                                <span className="italic text-slate-500">Waiting for new output...</span>
                            </div>
                        </div>
                    </ScrollArea>
                </Card>
            </motion.div>

            {/* 4. Workspace - Full Width */}
            <motion.div variants={item}>
                <Card className="bg-background/20 backdrop-blur-md border-white/5 flex flex-col overflow-hidden">
                    <div className="p-6 border-b border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-orange-500/10 text-orange-500">
                                <HardDrive className="h-5 w-5" />
                            </div>
                            <h3 className="font-display font-bold text-lg">Workspace Files</h3>
                        </div>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" className="h-8 text-xs border-dashed gap-2">
                                <ArrowRight className="h-3.5 w-3.5" /> View All Files
                            </Button>
                            <Button size="sm" className="h-8 text-xs gap-2">
                                <Download className="h-3.5 w-3.5" /> Download All
                            </Button>
                        </div>
                    </div>

                    <div className="divide-y divide-white/5">
                        <div className="grid grid-cols-[2fr_1fr_1fr_100px] gap-4 px-6 py-3 bg-white/5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            <div>File Name</div>
                            <div>Size</div>
                            <div>Modified</div>
                            <div className="text-right">Actions</div>
                        </div>
                        {[
                            { name: 'config.json', size: '2 KB', time: '10:30 AM', icon: Box },
                            { name: 'input_data.csv', size: '1.2 MB', time: '10:31 AM', icon: Database },
                            { name: 'temp_result.log', size: '45 KB', time: '10:35 AM', icon: FileText },
                            { name: 'preview_image.png', size: '3.5 MB', time: '10:32 AM', icon: Eye },
                        ].map((file, i) => (
                            <div key={i} className="grid grid-cols-[2fr_1fr_1fr_100px] items-center gap-4 px-6 py-4 hover:bg-white/5 transition-colors group cursor-pointer">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded bg-white/5 text-primary/70 group-hover:text-primary group-hover:bg-primary/10 transition-colors">
                                        <file.icon className="h-4 w-4" />
                                    </div>
                                    <span className="font-medium text-sm text-foreground/80 group-hover:text-foreground transition-colors">{file.name}</span>
                                </div>
                                <div className="text-sm font-mono text-muted-foreground">{file.size}</div>
                                <div className="text-sm font-mono text-muted-foreground">{file.time}</div>
                                <div className="flex justify-end gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-white/10">
                                        <Eye className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-white/10">
                                        <Download className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            </motion.div>
        </motion.div>
    )
}
