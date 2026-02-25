import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FluidBackground } from '@/components/visuals/fluid-background'
import { AICopilotShowcase } from '@/components/landing/ai-copilot-showcase'
import { ModulesShowcase } from '@/components/landing/modules-showcase'
import { FeaturesGrid } from '@/components/landing/features-grid'
import { SocialProof } from '@/components/landing/social-proof'
import { FinalCTA } from '@/components/landing/final-cta'
import {
  Sparkles,
  ArrowRight,
  Check,
  Atom
} from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-lg">
        <div className="container mx-auto flex h-16 items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <Atom className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold text-foreground">Piloteye 2.0</span>
          </div>
          <div className="hidden items-center gap-8 md:flex">
            <Link href="#features" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              Features
            </Link>
            <Link href="#ai-copilot" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              AI Copilot
            </Link>
            <Link href="#modules" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              Modules
            </Link>
            <Link href="#pricing" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              Pricing
            </Link>
            <Link href="/dashboard/overview">
              <Button variant="ghost" size="sm">Sign in</Button>
            </Link>
            <Link href="/dashboard/overview">
              <Button size="sm" className="shadow-lg shadow-primary/20">Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Interactive 3D Fluid Background */}
        <FluidBackground />
        <div className="container relative mx-auto px-6 py-20 md:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="secondary" className="mb-6">
              <Sparkles className="mr-1 h-3 w-3" />
              Next-Generation Platform
            </Badge>
            <h1 className="mb-6 text-balance text-5xl font-bold tracking-tight text-foreground md:text-6xl lg:text-7xl">
              Create Infinite Possibilities
            </h1>
            <p className="mb-8 text-pretty text-lg text-muted-foreground md:text-xl">
              Next-generation electrochemical R&D collaboration platform powered by AI. Accelerate research, streamline workflows, and unlock discoveries.
            </p>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/dashboard/overview">
                <Button size="lg" className="gap-2 shadow-lg shadow-primary/25">
                  Quick Start
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="#ai-copilot">
                <Button size="lg" variant="outline">
                  View Document
                </Button>
              </Link>
            </div>
            <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                <span>AI Research Copilot</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                <span>Collaborative Workflows</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                <span>Real-Time Results</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI Copilot Showcase - NEW! */}
      <div id="ai-copilot">
        <AICopilotShowcase />
      </div>

      {/* Core Modules Section - Enhanced */}
      <ModulesShowcase />

      {/* Features Section - Reorganized */}
      <FeaturesGrid />

      {/* Social Proof - NEW! */}
      <SocialProof />

      {/* Final CTA - Enhanced */}
      <FinalCTA />

      {/* Footer */}
      <footer className="border-t border-border bg-muted/30 py-12">
        <div className="container mx-auto px-6">
          <div className="grid gap-8 md:grid-cols-4">
            <div>
              <div className="mb-4 flex items-center gap-2">
                <Atom className="h-5 w-5 text-primary" />
                <span className="font-bold text-foreground">Piloteye 2.0</span>
              </div>
              <p className="text-sm text-muted-foreground">
                AI-powered electrochemical R&D collaboration platform
              </p>
            </div>
            <div>
              <h4 className="mb-4 font-semibold text-foreground">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="#features" className="text-muted-foreground hover:text-foreground">Features</Link></li>
                <li><Link href="#ai-copilot" className="text-muted-foreground hover:text-foreground">AI Copilot</Link></li>
                <li><Link href="#modules" className="text-muted-foreground hover:text-foreground">Modules</Link></li>
                <li><Link href="#pricing" className="text-muted-foreground hover:text-foreground">Pricing</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-semibold text-foreground">Resources</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="#" className="text-muted-foreground hover:text-foreground">Documentation</Link></li>
                <li><Link href="#" className="text-muted-foreground hover:text-foreground">API Reference</Link></li>
                <li><Link href="#" className="text-muted-foreground hover:text-foreground">Tutorials</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-semibold text-foreground">Company</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="#" className="text-muted-foreground hover:text-foreground">About</Link></li>
                <li><Link href="#" className="text-muted-foreground hover:text-foreground">Contact</Link></li>
                <li><Link href="#" className="text-muted-foreground hover:text-foreground">Careers</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-border pt-8 text-center text-sm text-muted-foreground">
            © 2026 Piloteye 2.0. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  )
}
