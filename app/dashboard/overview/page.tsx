'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Sparkles,
  ArrowRight,
  Search,
  History
} from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { SCENARIOS, ExampleScenario } from './copilot-data'
import { ExampleViewer } from './example-viewer'
import { cn } from '@/lib/utils'

export default function OverviewPage() {
  const [query, setQuery] = useState('')
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isSearching, setIsSearching] = useState(false)

  // Get active scenario from URL
  const activeScenarioId = searchParams.get('scenario')

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return

    setIsSearching(true)
    // Mock simulation of AI processing
    setTimeout(() => {
      setIsSearching(false)
      // In a real app, this would route to a chat interface
    }, 1500)
  }

  const activeScenario = SCENARIOS.find(s => s.id === activeScenarioId)

  // If a scenario is active, show the Example Viewer
  if (activeScenario) {
    return (
      <ExampleViewer
        scenario={activeScenario}
        onBack={() => router.push('/dashboard/overview')}
      />
    )
  }

  return (
    <div className="flex flex-col h-full min-h-[calc(100vh-8rem)] items-center justify-center p-4 md:p-8 animate-in fade-in duration-500 relative">

      {/* Ambient Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-[10%] left-[15%] w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] animate-float" />
        <div className="absolute bottom-[10%] right-[15%] w-[400px] h-[400px] bg-purple-500/5 rounded-full blur-[100px] animate-float" style={{ animationDelay: '-3s' }} />
      </div>

      {/* 1. Dynamic Greeting */}
      <div className="text-center space-y-5 mb-16 animate-in slide-in-from-bottom-8 fade-in duration-1000 ease-out fill-mode-both">
        <div className="inline-flex items-center justify-center w-12 h-12 bg-gradient-to-br from-primary/10 to-primary/5 rounded-full mb-2 ring-1 ring-primary/20 shadow-lg shadow-primary/5 animate-pulse-slow backdrop-blur-sm">
          <Sparkles className="h-8 w-8 text-primary" />
        </div>
        <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-foreground bg-clip-text text-transparent bg-gradient-to-br from-foreground via-foreground/90 to-foreground/50 pb-2">
          Good Afternoon, Dr. Chen
        </h1>
        <p className="text-xl text-muted-foreground/80 font flex items-center justify-center gap-2">
          Your AI Copilot is ready. What would you like to research today?
        </p>
      </div>

      {/* 2. Central AI Input (Perplexity Style - Enhanced) */}
      <div className="w-full max-w-3xl relative mb-20 group z-10 animate-in slide-in-from-bottom-8 fade-in duration-1000 ease-out fill-mode-both delay-100">
        <div className="absolute inset-x-4 -inset-y-2 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 rounded-3xl blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        <form onSubmit={handleSearch} className="relative">
          <div className="relative flex items-center bg-background/60 backdrop-blur-2xl border border-white/10 dark:border-white/5 shadow-2xl rounded-2xl overflow-hidden focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/30 transition-all duration-500 transform focus-within:scale-[1.01] hover:shadow-primary/5">
            <Search className="absolute left-6 w-6 h-6 text-muted-foreground group-focus-within:text-primary transition-colors duration-300" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask Piloteye about simulations, retrieval, or analysis..."
              className="w-full h-20 pl-16 pr-20 bg-transparent text-base md:text-lg border-none focus:outline-none placeholder:text-muted-foreground/40 font-medium text-foreground"
              autoFocus
            />
            <div className="absolute right-4 flex items-center gap-2">
              <Button
                size="icon"
                disabled={!query.trim() || isSearching}
                className={cn(
                  "h-12 w-12 rounded-xl transition-all duration-300 shadow-lg",
                  query.trim()
                    ? 'bg-primary text-primary-foreground shadow-primary/25 hover:scale-105'
                    : 'bg-muted/50 text-muted-foreground/50'
                )}
              >
                {isSearching ? <span className="animate-spin text-xl">⟳</span> : <ArrowRight className="h-6 w-6" />}
              </Button>
            </div>
          </div>
        </form>
      </div>

      {/* 3. Feature Suggestions Cards (Interactive Manual) */}
      <div className="w-full max-w-6xl px-4">
        <div className="flex items-center justify-center mb-8 animate-in slide-in-from-bottom-4 fade-in duration-1000 ease-out fill-mode-both delay-200">
          <h3 className="text-sm font-mono font-bold text-muted-foreground uppercase tracking-[0.2em]">
            Capabilities Explorer
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SCENARIOS.map((scenario, idx) => (
            <button
              key={scenario.id}
              onClick={() => router.push(`/dashboard/overview?scenario=${scenario.id}`)}
              className="relative group flex flex-col h-full overflow-hidden rounded-3xl border border-white/10 bg-white/5 dark:bg-black/5 p-6 md:p-8 text-left transition-all duration-500 hover:border-primary/20 hover:shadow-2xl hover:shadow-primary/5 hover:-translate-y-1 animate-in slide-in-from-bottom-8 fade-in duration-1000 ease-out fill-mode-both"
              style={{ animationDelay: `${300 + (idx * 100)}ms` }}
            >
              {/* Card Gradient Background */}
              <div className={cn(
                "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br touch-none pointer-events-none rounded-3xl",
                scenario.gradient
              )} />

              <div className="relative z-10 flex flex-col h-full">
                <div className={cn("inline-flex self-start p-3.5 rounded-2xl mb-5 transition-transform duration-500 group-hover:scale-110 shadow-inner bg-background/50 backdrop-blur-sm", scenario.color)}>
                  <scenario.icon className="h-7 w-7" />
                </div>

                <h3 className="text-xl font-bold text-foreground mb-3 group-hover:text-primary transition-colors duration-300">
                  {scenario.title}
                </h3>

                <p className="text-sm text-muted-foreground leading-relaxed flex-grow group-hover:text-foreground/80 transition-colors duration-300">
                  {scenario.description}
                </p>

                <div className="mt-8 flex items-center gap-2 text-xs font-bold text-primary opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                  <span>View Example</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

    </div>
  )
}
