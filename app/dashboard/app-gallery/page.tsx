'use client'

import React from 'react'
import { motion } from 'framer-motion'
import {
    ExternalLink,
    FlaskConical,
    Atom,
    Cpu,
    Microscope,
    Dna,
    Globe2,
    DatabaseZap,
    Bot
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

// Mock Data for the App Gallery
const apps = [
    {
        id: 1,
        title: "Bohrium Molecular Studio",
        description: "Advanced molecular dynamics simulation and visualization suite.",
        icon: Atom,
        category: "Simulation",
        url: "#",
        popular: true,
        image: "/hero-molecular.jpg"
    },
    {
        id: 2,
        title: "DeepPotential Lab",
        description: "Next-generation neural network potential generation.",
        icon: Cpu,
        category: "AI Training",
        url: "#",
        popular: true,
        image: "/molecular-flow-bg.jpg"
    },
    {
        id: 3,
        title: "ChemiScope",
        description: "Interactive structure-property explorer for massive datasets.",
        icon: Microscope,
        category: "Analysis",
        url: "#",
        popular: false,
        image: "/eta_card_bg.png"
    },
    {
        id: 4,
        title: "BioFold Alpha",
        description: "Protein structure prediction and folding dynamics analysis tool.",
        icon: Dna,
        category: "Biology",
        url: "#",
        popular: false,
        image: "/hero-background.jpg"
    },
    {
        id: 5,
        title: "Global Data Hub",
        description: "Unified access point for worldwide material science databases.",
        icon: Globe2,
        category: "Data",
        url: "#",
        popular: false,
        image: "/uni_elf_card_bg.png"
    },
    {
        id: 6,
        title: "Reaction Pathway Solver",
        description: "Automated transition state finding and reaction mechanism analysis.",
        icon: FlaskConical,
        category: "Chemistry",
        url: "#",
        popular: false,
        image: "/uni_aims_card_bg.png"
    },
    {
        id: 7,
        title: "Knowledge Graph Explorer",
        description: "Semantic search and relationship mapping for scientific literature.",
        icon: DatabaseZap,
        category: "Research",
        url: "#",
        popular: false,
        image: "/hero-molecular.jpg"
    },
    {
        id: 8,
        title: "Experiment Copilot",
        description: "AI-assisted experimental design and parameter optimization.",
        icon: Bot,
        category: "AI Assistant",
        url: "#",
        popular: true,
        image: "/molecular-flow-bg.jpg"
    }
]

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1
        }
    }
}

const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
        y: 0,
        opacity: 1,
        transition: {
            type: "spring" as const,
            stiffness: 100,
            damping: 15
        }
    }
}

export default function AppGalleryPage() {
    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Header Section */}
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                    App Gallery
                </h1>
                <p className="text-muted-foreground w-full max-w-2xl">
                    Explore the ecosystem of specialized applications powered by Bohrium.
                    Seamlessly integrate these tools into your Piloteye workflow.
                </p>
            </div>

            {/* Grid Section */}
            <motion.div
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
            >
                {apps.map((app) => (
                    <motion.div key={app.id} variants={itemVariants}>
                        <Card
                            className="group relative h-[280px] flex flex-col overflow-hidden rounded-xl border border-border/40 shadow-sm bg-muted/20 cursor-pointer backface-hidden transform-gpu hover:shadow-lg transition-shadow duration-300"
                            style={{ WebkitMaskImage: 'linear-gradient(white, white)', maskImage: 'linear-gradient(white, white)' }}
                        >

                            {/* Background Image with Hover Scaling */}
                            <div className="absolute inset-0 z-0 will-change-transform">
                                <img
                                    src={app.image}
                                    alt={app.title}
                                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                                />
                                {/* Light Gradient Overlay - Fades to background color at the bottom */}
                                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/90 via-30% to-transparent" />
                            </div>

                            {/* Thin Border Ring on Hover */}
                            <div className="absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none ring-1 ring-foreground/10 shadow-[inset_0_0_20px_rgba(0,0,0,0.02)]" />

                            {/* Content Overlay */}
                            <div className="absolute bottom-0 left-0 right-0 z-20 flex flex-col gap-2 p-5 transition-transform duration-300">

                                {/* Top of Content: Icon & Badge - Floating above */}
                                <div className="flex justify-between items-center mb-1">
                                    <div className="p-1.5 rounded-lg bg-background/80 backdrop-blur-md ring-1 ring-border shadow-sm">
                                        <app.icon className="w-4 h-4 text-primary" />
                                    </div>
                                    {app.popular && (
                                        <Badge variant="secondary" className="bg-background/80 backdrop-blur-md text-foreground/80 border border-border/50 text-[10px] h-5 px-1.5 shadow-sm">
                                            Popular
                                        </Badge>
                                    )}
                                </div>

                                {/* Text Content - Dark text on light gradient */}
                                <div className="space-y-1">
                                    <h3 className="font-semibold text-foreground leading-tight tracking-tight">{app.title}</h3>
                                    <p className="text-xs text-muted-foreground line-clamp-2 font-medium">
                                        {app.description}
                                    </p>
                                </div>

                                {/* Action Link */}
                                <div className="pt-2 flex items-center text-xs font-semibold text-primary opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0">
                                    <span>Open Application</span>
                                    <ExternalLink className="ml-2 w-3 h-3" />
                                </div>
                            </div>
                        </Card>
                    </motion.div>
                ))}
            </motion.div>
        </div>
    )
}
