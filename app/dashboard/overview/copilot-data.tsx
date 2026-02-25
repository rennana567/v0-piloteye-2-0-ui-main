
import {
    BookOpen,
    MessageSquare,
    Bot,
    FileText,
    Link as LinkIcon,
    CheckCircle2,
    Loader2,
    Download,
    ExternalLink,
    Search,
    Database,
    Terminal,
    Sparkles
} from 'lucide-react'

export type Message = {
    id: string
    role: 'user' | 'ai'
    content: React.ReactNode
    timestamp?: string
}

export type ToolCall = {
    id: string
    name: string
    status: 'running' | 'completed' | 'failed'
    args?: string
    result?: string
}

export type Step =
    | { type: 'message'; data: Message; delay: number }
    | { type: 'tool'; data: ToolCall; delay: number }

export type ExampleScenario = {
    id: string
    title: string
    description: string
    icon: any
    color: string
    gradient: string
    steps: Step[]
}

export const SCENARIOS: ExampleScenario[] = [
    {
        id: 'literature',
        title: 'Literature Retrieval',
        description: 'Rapidly find and summarize relevant academic papers from trusted sources.',
        icon: BookOpen,
        color: 'text-blue-500',
        gradient: 'from-blue-500/20 to-cyan-500/20',
        steps: [
            {
                type: 'message',
                delay: 0,
                data: {
                    id: 'm1',
                    role: 'user',
                    content: "Find recent papers (2024-2025) on sulfide-based solid-state electrolytes stability."
                }
            },
            {
                type: 'tool',
                delay: 800,
                data: {
                    id: 't1',
                    name: 'scholar_search',
                    status: 'running',
                    args: '{ "query": "sulfide solid electrolytes stability", "year_min": 2024 }'
                }
            },
            {
                type: 'tool',
                delay: 2000,
                data: {
                    id: 't1',
                    name: 'scholar_search',
                    status: 'completed',
                    result: 'Found 142 results. Top 3 selected.'
                }
            },
            {
                type: 'message',
                delay: 500,
                data: {
                    id: 'm2',
                    role: 'ai',
                    content: (
                        <div className="space-y-4">
                            <p>I found 3 highly relevant papers regarding sulfide-based SE stability:</p>
                            <div className="space-y-3">
                                {[
                                    {
                                        title: "Interfacial Stability of Argyrodite Sulfide Electrolytes",
                                        journal: "Nature Energy (2024)",
                                        abstract: "Proposes a new halide-doping strategy to suppress side reactions at the anode interface...",
                                        citations: 45
                                    },
                                    {
                                        title: "Moisture Stability Mechanisms in LPSCl Electrolytes",
                                        journal: "Joule (2025)",
                                        abstract: "A comprehensive study on the degradation pathway of Li6PS5Cl in ambient air...",
                                        citations: 12
                                    },
                                    {
                                        title: "High-Voltage Cathode Compatibility in Sulfide ASSBs",
                                        journal: "Advanced Materials (2024)",
                                        abstract: "Introduces a bi-functional coating layer that enables 4.5V operation...",
                                        citations: 38
                                    }
                                ].map((paper, i) => (
                                    <div key={i} className="p-3 bg-card/50 border border-border/50 rounded-lg hover:bg-card/80 transition-colors">
                                        <div className="flex justify-between items-start">
                                            <h4 className="font-semibold text-primary text-sm">{paper.title}</h4>
                                            <span className="text-xs font-mono bg-primary/10 text-primary px-1.5 py-0.5 rounded">{paper.journal}</span>
                                        </div>
                                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{paper.abstract}</p>
                                        <div className="flex items-center gap-3 mt-2">
                                            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                <FileText className="w-3 h-3" /> PDF
                                            </span>
                                            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                <LinkIcon className="w-3 h-3" /> Citations: {paper.citations}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )
                }
            }
        ]
    },
    {
        id: 'qa',
        title: 'Intelligent Q&A',
        description: 'Ask complex questions requiring synthesis of your data and general scientific knowledge.',
        icon: MessageSquare,
        color: 'text-purple-500',
        gradient: 'from-purple-500/20 to-pink-500/20',
        steps: [
            {
                type: 'message',
                delay: 0,
                data: {
                    id: 'qa1',
                    role: 'user',
                    content: "What are the main challenges in improving the air stability of sulfide solid electrolytes, and do we have any related experimental data?"
                }
            },
            {
                type: 'tool',
                delay: 1000,
                data: {
                    id: 't_kb_search',
                    name: 'search_knowledge_base',
                    status: 'running',
                    args: '{ "query": "sulfide electrolyte air stability moisture", "sources": ["experiments", "papers"] }'
                }
            },
            {
                type: 'tool',
                delay: 2000,
                data: {
                    id: 't_kb_search',
                    name: 'search_knowledge_base',
                    status: 'completed',
                    result: 'Found 3 experimental records and 2 related papers.'
                }
            },
            {
                type: 'message',
                delay: 800,
                data: {
                    id: 'qa2',
                    role: 'ai',
                    content: (
                        <div className="space-y-4">
                            <p className="text-sm leading-relaxed">
                                Based on scientific literature and your experimental data, the main challenges in improving air stability of sulfide solid electrolytes include:
                            </p>

                            {/* Key Challenges */}
                            <div className="space-y-2">
                                <div className="flex items-start gap-2 text-sm">
                                    <span className="text-purple-500 font-bold mt-0.5">1.</span>
                                    <div>
                                        <b>H₂S Gas Evolution:</b> Sulfide materials react with moisture to produce toxic H₂S gas, limiting practical handling.
                                    </div>
                                </div>
                                <div className="flex items-start gap-2 text-sm">
                                    <span className="text-purple-500 font-bold mt-0.5">2.</span>
                                    <div>
                                        <b>Surface Degradation:</b> Exposure to air causes formation of insulating Li₂S/Li₂SO₄ layers at interfaces.
                                    </div>
                                </div>
                                <div className="flex items-start gap-2 text-sm">
                                    <span className="text-purple-500 font-bold mt-0.5">3.</span>
                                    <div>
                                        <b>Conductivity Loss:</b> Interfacial resistance increases significantly after air exposure (typically 2-5x).
                                    </div>
                                </div>
                            </div>

                            {/* Divider */}
                            <div className="h-px bg-border/50" />

                            {/* Your Experimental Data */}
                            <div className="bg-purple-500/5 border border-purple-500/20 rounded-lg p-3">
                                <div className="flex items-center gap-2 mb-2">
                                    <Database className="w-4 h-4 text-purple-500" />
                                    <h5 className="text-xs font-bold text-purple-600">From Your Knowledge Base</h5>
                                </div>
                                <div className="space-y-2 text-xs">
                                    <div className="bg-background/50 rounded p-2 border border-border/30">
                                        <div className="font-semibold mb-1">Experiment: LPSCl-Batch-08 (2024-12-15)</div>
                                        <p className="text-muted-foreground">
                                            Tested air stability with <b>Al₂O₃ coating</b>. Result: H₂S emission reduced by <b className="text-green-600">78%</b> after 48h exposure.
                                        </p>
                                    </div>
                                    <div className="bg-background/50 rounded p-2 border border-border/30">
                                        <div className="font-semibold mb-1">Paper: "Halide-Coated Sulfides" (Nature Energy, 2024)</div>
                                        <p className="text-muted-foreground">
                                            LiX (X=Cl, Br) surface coating effectively blocks moisture penetration while maintaining ionic pathways.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Recommendation */}
                            <div className="p-3 bg-blue-500/5 border border-blue-500/10 rounded-md">
                                <h5 className="text-xs font-bold text-blue-600 flex items-center gap-2 mb-2">
                                    <Sparkles className="w-3 h-3" />
                                    Recommendation
                                </h5>
                                <p className="text-xs text-foreground/80 leading-relaxed">
                                    Consider combining <b>Al₂O₃ ALD coating</b> (proven in your Batch-08) with <b>LiBr surface treatment</b> for enhanced moisture resistance.
                                </p>
                            </div>
                        </div>
                    )
                }
            }
        ]
    },
    {
        id: 'agent',
        title: 'Agent Task Execution',
        description: 'Delegate complex, multi-step tasks. The Agent plans, executes, and reports back.',
        icon: Bot,
        color: 'text-green-500',
        gradient: 'from-green-500/20 to-emerald-500/20',
        steps: [
            {
                type: 'message',
                delay: 0,
                data: {
                    id: 'at1',
                    role: 'user',
                    content: "Run a comparative CV analysis on 'Prototype-A' and 'Prototype-B' datasets and generate a report."
                }
            },
            {
                type: 'message',
                delay: 1000,
                data: {
                    id: 'at2',
                    role: 'ai',
                    content: "I'll handle that. I'm initiating the analysis task for both prototypes."
                }
            },
            {
                type: 'tool',
                delay: 500,
                data: {
                    id: 'tool_load',
                    name: 'load_datasets',
                    status: 'completed',
                    args: '["Prototype-A.csv", "Prototype-B.csv"]'
                }
            },
            {
                type: 'tool',
                delay: 1500,
                data: {
                    id: 'tool_calc',
                    name: 'calculate_cv_metrics',
                    status: 'completed',
                    result: 'Peak separation: A=0.4V, B=0.15V'
                }
            },
            {
                type: 'tool',
                delay: 1500,
                data: {
                    id: 'tool_gen',
                    name: 'generate_report',
                    status: 'running'
                }
            },
            {
                type: 'tool',
                delay: 2000,
                data: {
                    id: 'tool_gen',
                    name: 'generate_report',
                    status: 'completed',
                    result: 'Report_CV_Compare.pdf generated.'
                }
            },
            {
                type: 'message',
                delay: 500,
                data: {
                    id: 'at3',
                    role: 'ai',
                    content: (
                        <div className="space-y-4">
                            <p>Task completed successfully. Prototype-B shows significantly better kinetics.</p>

                            {/* Task Result Card */}
                            <div className="bg-card border border-border rounded-lg p-4 shadow-sm">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                                        <span className="font-semibold">Analysis Task #3902</span>
                                    </div>
                                    <span className="text-xs bg-green-500/10 text-green-600 px-2 py-1 rounded-full">Success</span>
                                </div>

                                <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                                    <div className="bg-muted/50 p-2 rounded">
                                        <span className="text-xs text-muted-foreground block">Peak Separation (A)</span>
                                        <span className="font-mono font-medium">0.40 V</span>
                                    </div>
                                    <div className="bg-muted/50 p-2 rounded">
                                        <span className="text-xs text-muted-foreground block">Peak Separation (B)</span>
                                        <span className="font-mono font-medium text-green-600">0.15 V</span>
                                    </div>
                                </div>

                                <div className="flex gap-2">
                                    <button className="flex-1 flex items-center justify-center gap-2 bg-primary text-primary-foreground h-9 rounded-md text-sm font-medium hover:bg-primary/90 transition-colors">
                                        <ExternalLink className="w-4 h-4" />
                                        View Task Details
                                    </button>
                                    <button className="flex-1 flex items-center justify-center gap-2 border border-border bg-background h-9 rounded-md text-sm font-medium hover:bg-muted transition-colors">
                                        <Download className="w-4 h-4" />
                                        Download Report
                                    </button>
                                </div>
                            </div>
                        </div>
                    )
                }
            }
        ]
    }
]
