'use client'

import { FlaskConical } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'

export function UniElfUnavailablePanel() {
  return (
    <Card className="border-dashed border-white/10 bg-background/40">
      <CardContent className="flex min-h-[320px] flex-col items-center justify-center gap-4 text-center">
        <div className="rounded-2xl border border-primary/20 bg-primary/10 p-4 text-primary">
          <FlaskConical className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">UniELF-QSAR is not in this round</h3>
          <p className="max-w-xl text-sm leading-6 text-muted-foreground">
            Group2.3 stays reserved for a later phase. The current delivery focuses on 1.1, 1.3, 1.4, 2.1, and 2.2 while keeping the existing DoE module intact.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
