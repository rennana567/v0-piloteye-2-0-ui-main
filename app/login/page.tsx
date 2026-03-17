'use client'

import { useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  AlertCircle,
  ArrowRight,
  Atom,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getOAuthStartUrl } from '@/lib/auth/api'

const ERROR_MESSAGES: Record<string, string> = {
  invalid_state: '登录校验失败，请重试',
  missing_code: '缺少授权码，请重新登录',
  missing_state: '登录状态已失效，请重新发起登录',
  exchange_failed: '授权换取失败，请重试',
  user_info_failed: '获取用户信息失败，请重试',
  identity_missing: '未获取到用户身份，请联系管理员',
  login_failed: '登录失败，请稍后重试',
}

export default function LoginPage() {
  const searchParams = useSearchParams()
  const errorMessage = useMemo(() => {
    const error = searchParams.get('error')
    if (!error) return null
    return ERROR_MESSAGES[error] ?? ERROR_MESSAGES.login_failed
  }, [searchParams])

  return (
    <div className="relative min-h-screen overflow-hidden bg-[linear-gradient(180deg,#f8fbff_0%,#eef4ff_46%,#f8fbff_100%)] text-foreground">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(37,99,235,0.14),transparent_28%),radial-gradient(circle_at_80%_20%,rgba(6,182,212,0.16),transparent_24%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.1),transparent_28%)]" />
        <div className="absolute inset-0 opacity-50 [background-image:linear-gradient(rgba(148,163,184,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.15)_1px,transparent_1px)] [background-size:72px_72px]" />
        <div className="absolute left-[8%] top-[12%] h-56 w-56 rounded-full bg-blue-300/20 blur-3xl" />
        <div className="absolute bottom-[10%] right-[12%] h-64 w-64 rounded-full bg-cyan-300/20 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div data-testid="login-shell" className="w-full max-w-2xl">
          <section className="relative overflow-hidden rounded-[32px] border border-white/70 bg-white/78 shadow-[0_24px_80px_-40px_rgba(37,99,235,0.32)] backdrop-blur-xl">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.16),transparent_24%),radial-gradient(circle_at_bottom_left,rgba(6,182,212,0.12),transparent_26%)]" />
            <div className="relative flex h-full flex-col justify-between gap-7 p-6 sm:px-8 sm:py-9 lg:px-9 lg:py-10">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary shadow-inner">
                      <Atom className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold uppercase tracking-[0.28em] text-primary/80">PilotEye</p>
                      <p className="text-xs text-muted-foreground">Scientific Control Panel</p>
                    </div>
                  </div>
                  <Badge className="rounded-full border border-white/70 bg-white/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.26em] text-primary shadow-none">
                    OAuth Access
                  </Badge>
                </div>

                <div className="space-y-3">
                  <h1 className="max-w-lg text-3xl font-semibold tracking-tight text-slate-950 sm:text-[2.15rem] sm:leading-tight">
                    使用玻尔平台账号登录
                  </h1>
                  <p className="max-w-xl text-sm leading-7 text-slate-600 sm:text-[15px]">
                    PilotEye 通过 Bohrium OAuth 完成账号授权，登录成功后会自动进入 Dashboard，
                    并在进入系统时同步你的账户资料与组织信息。
                  </p>
                </div>

                {errorMessage ? (
                  <div className="flex items-start gap-3 rounded-2xl border border-red-200/80 bg-red-50/90 px-4 py-3 text-sm text-red-700 shadow-sm">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-medium">登录出现问题</p>
                      <p className="mt-1 text-red-600/90">{errorMessage}</p>
                    </div>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2.5">
                  {['OAuth Secure', 'Profile Sync', 'Direct to Dashboard'].map((item) => (
                    <Badge
                      key={item}
                      variant="outline"
                      className="rounded-full border-primary/15 bg-white/70 px-3 py-1 text-[11px] font-medium text-slate-700"
                    >
                      {item}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <Button
                  asChild
                  className="h-12 w-full rounded-2xl bg-[linear-gradient(135deg,#2563eb_0%,#1d4ed8_45%,#0f766e_100%)] text-sm font-semibold shadow-[0_22px_50px_-24px_rgba(37,99,235,0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_28px_60px_-22px_rgba(37,99,235,0.75)] sm:h-13"
                >
                  <a href={getOAuthStartUrl()}>
                    使用玻尔平台账号登录
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </Button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
