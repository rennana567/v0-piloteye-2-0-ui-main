import React, { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FileText, Download, CheckCircle, ExternalLink, FileJson, FileSpreadsheet, FileImage, Share2, Printer, Box, AlertCircle } from 'lucide-react'
import { motion } from 'framer-motion'

export function TaskResults() {
    const [hasReport, setHasReport] = useState(true)

    // Stagger animation container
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
            className="space-y-8 pb-12"
            variants={container}
            initial="hidden"
            animate="show"
        >

            {/* 1. Key Metrics Strip */}
            <motion.div variants={item}>
                <Card className="bg-white border-zinc-200 overflow-hidden relative">
                    <div className="absolute top-0 left-0 w-full h-[1px] bg-zinc-100" />

                    <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-8 divide-x divide-zinc-100 bg-white">
                        {[
                            { label: 'Ionic Conductivity', value: '1.24', unit: 'mS/cm', status: 'optimal' },
                            { label: 'Viscosity', value: '3.4', unit: 'cP', status: 'optimal' },
                            { label: 'Transference No.', value: '0.38', unit: '', status: 'warning' },
                            { label: 'Stability Window', value: '4.5', unit: 'V vs Li/Li+', status: 'optimal' },
                        ].map((metric, i) => (
                            <div key={i} className={`pl-8 first:pl-0 flex flex-col gap-2`}>
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">{metric.label}</div>
                                <div className="flex items-baseline gap-2">
                                    <span className="text-3xl font-display font-bold text-foreground">{metric.value}</span>
                                    <span className="text-sm font-mono text-muted-foreground">{metric.unit}</span>
                                </div>
                                <div>
                                    {metric.status === 'optimal' ?
                                        <Badge variant="outline" className="bg-emerald-500/5 text-emerald-500 border-emerald-500/20 text-[10px] uppercase py-0 h-5">Optimal</Badge> :
                                        <Badge variant="outline" className="bg-amber-500/5 text-amber-500 border-amber-500/20 text-[10px] uppercase py-0 h-5">Attention</Badge>
                                    }
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            </motion.div>

            {/* 2. Output Files */}
            <motion.div variants={item}>
                <Card className="bg-white border-zinc-200 flex flex-col overflow-hidden">
                    <div className="p-6 border-b border-zinc-200 flex items-center justify-between bg-zinc-50/50">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-600">
                                <Box className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="font-display font-bold text-lg">Generated Output Files</h3>
                                <p className="text-xs text-muted-foreground mt-0.5">4 files generated during post-processing</p>
                            </div>
                        </div>
                        <Button variant="outline" size="sm" className="bg-white border-zinc-200 hover:bg-zinc-50 gap-2 text-muted-foreground hover:text-foreground">
                            <Download className="h-4 w-4" /> Download All (ZIP)
                        </Button>
                    </div>

                    <div className="divide-y divide-zinc-100">
                        {[
                            { name: 'optimized_structure.xyz', type: 'XYZ Model', size: '45 KB', icon: FileJson, color: 'text-blue-500' },
                            { name: 'property_calculation.csv', type: 'Data Table', size: '12 KB', icon: FileSpreadsheet, color: 'text-green-500' },
                            { name: 'density_field.cube', type: 'Volumetric Data', size: '1.4 MB', icon: Box, color: 'text-orange-500' },
                            { name: 'rendering_preview.png', type: 'Image Preview', size: '2.1 MB', icon: FileImage, color: 'text-purple-500' },
                        ].map((file, i) => (
                            <div key={i} className="flex items-center justify-between p-5 hover:bg-zinc-50 transition-colors group cursor-pointer border-l-2 border-transparent hover:border-primary/50">
                                <div className="flex items-center gap-4">
                                    <div className={`p-3 rounded-xl bg-zinc-50 ${file.color} bg-opacity-10 group-hover:scale-110 transition-transform`}>
                                        <file.icon className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <div className="font-semibold text-sm text-foreground/90 group-hover:text-primary transition-colors">{file.name}</div>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                                            <span className="font-mono">{file.size}</span>
                                            <span className="w-1 h-1 rounded-full bg-zinc-200" />
                                            <span>{file.type}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0 duration-200">
                                    <Button variant="ghost" size="sm" className="h-9 px-4 hover:bg-zinc-200">Preview</Button>
                                    <Button variant="outline" size="icon" className="h-9 w-9 border-zinc-200 hover:bg-zinc-100"><Download className="h-4 w-4" /></Button>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            </motion.div>

            {/* 3. Analysis Report Section */}
            <motion.div variants={item} className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 px-1">
                        <FileText className="h-5 w-5 text-blue-500" />
                        <h3 className="text-lg font-bold font-display">Analysis Report</h3>
                    </div>
                    {/* Toggle for demo purposes */}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground bg-zinc-100 rounded-full px-2 py-1">
                        <span>Has Report?</span>
                        <div
                            className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors ${hasReport ? 'bg-green-500' : 'bg-zinc-300'}`}
                            onClick={() => setHasReport(!hasReport)}
                        >
                            <div className={`w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${hasReport ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                    </div>
                </div>

                {hasReport ? (
                    <Card className="bg-white border-zinc-200 overflow-hidden shadow-sm">
                        {/* Report Header */}
                        <div className="bg-zinc-50 border-b border-zinc-200 p-6 flex items-start justify-between">
                            <div>
                                <h2 className="text-xl font-bold font-serif text-zinc-900">Electrolyte Screening Analysis Summary</h2>
                                <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                                    <span>Generated on Oct 27, 2023</span>
                                    <span className="w-1 h-1 rounded-full bg-zinc-300" />
                                    <span>v1.2.0</span>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button variant="outline" size="sm" className="gap-2 bg-white"><Printer className="h-4 w-4" /> Print</Button>
                                <Button size="sm" className="gap-2"><Download className="h-4 w-4" /> Download PDF</Button>
                            </div>
                        </div>

                        {/* Report Content Demo */}
                        <div className="p-8 max-w-4xl mx-auto space-y-8">
                            <section>
                                <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">Abstract</h4>
                                <p className="text-zinc-700 leading-relaxed text-sm">
                                    This report summarizes the high-throughput screening results for the batch <strong>EL-2023-A</strong>.
                                    A total of 500 candidate molecules were evaluated for ionic conductivity and electrochemical stability window.
                                    The primary objective was to identify candidates exceeding the baseline performance of LiPF6 in EC/DMC.
                                </p>
                            </section>

                            <div className="h-px w-full bg-zinc-100" />

                            <section>
                                <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">Key Findings</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-lg">
                                        <div className="flex items-start gap-3">
                                            <CheckCircle className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                                            <div>
                                                <div className="font-semibold text-emerald-900 text-sm">Top Performer Identified</div>
                                                <p className="text-emerald-800/80 text-xs mt-1 leading-relaxed">
                                                    Candidate <strong>C-492</strong> demonstrated a 15% increase in conductivity compared to baseline.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="bg-blue-50 border border-blue-100 p-4 rounded-lg">
                                        <div className="flex items-start gap-3">
                                            <Box className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
                                            <div>
                                                <div className="font-semibold text-blue-900 text-sm">Stability Confirmed</div>
                                                <p className="text-blue-800/80 text-xs mt-1 leading-relaxed">
                                                    All top 5 candidates showed stability windows &gt; 4.5V vs Li/Li+.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <section>
                                <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">Conclusion & Recommendations</h4>
                                <p className="text-zinc-700 leading-relaxed text-sm">
                                    Based on the simulation results, it is recommended to proceed with experimental validation for the top 5 candidates.
                                    Specifically, synthesis of C-492 and C-103 should be prioritized. Further structural optimization of the side chains could yield additional gains in viscosity reduction.
                                </p>
                            </section>

                            {/* Fake Footer */}
                            <div className="pt-8 mt-8 border-t border-zinc-100 flex justify-between items-center text-xs text-muted-foreground">
                                <span>CONFIDENTIAL - INTERNAL USE ONLY</span>
                                <span className="font-mono">Page 1 of 5</span>
                            </div>
                        </div>
                    </Card>
                ) : (
                    <Card className="bg-zinc-50 border-zinc-200 border-dashed p-12 flex flex-col items-center justify-center text-center">
                        <div className="h-12 w-12 rounded-full bg-zinc-100 flex items-center justify-center mb-4">
                            <AlertCircle className="h-6 w-6 text-zinc-400" />
                        </div>
                        <h3 className="font-semibold text-zinc-900">No Report Available</h3>
                        <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                            The analysis report has not been generated yet or this task type does not support automated reporting.
                        </p>
                    </Card>
                )}
            </motion.div>
        </motion.div>
    )
}
