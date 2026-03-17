'use client'

import React from 'react'
import { FlaskConical, Sparkles } from 'lucide-react'

export default function UniLabPage() {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-2">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border/60 bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          Mock preview
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Uni-Lab
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          A dedicated workspace for upcoming Uni-Lab capabilities. This page is intentionally mocked for now.
        </p>
      </div>

      <section className="rounded-2xl border border-dashed border-border/70 bg-muted/20 p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-background px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
              <FlaskConical className="h-3.5 w-3.5 text-primary" />
              Mock workspace
            </div>
            <h2 className="text-xl font-semibold text-foreground">Content coming soon</h2>
            <p className="max-w-xl text-sm text-muted-foreground">
              We have reserved this route and navigation slot so future Uni-Lab modules can land here without changing the dashboard structure again.
            </p>
          </div>
          <div className="rounded-2xl border border-border/60 bg-background/80 px-5 py-4 text-sm text-muted-foreground shadow-sm">
            Placeholder only
          </div>
        </div>
      </section>
    </div>
  )
}
