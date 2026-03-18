'use client'

import { useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { useRouter } from '@/i18n/navigation'
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Globe2,
  IdCard,
  Mail,
  Phone,
  Shield,
  Sparkles,
  UserRound,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { CurrentUser, getCurrentUser } from '@/lib/auth/api'

function displayValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '-'
  return String(value)
}

export default function ProfilePage() {
  const t = useTranslations('profile')
  const router = useRouter()
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const nextUser = await getCurrentUser()
        if (!cancelled) {
          setUser(nextUser)
        }
      } catch {
        if (!cancelled) {
          router.replace('/login')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [router])

  const initials = useMemo(() => {
    const seed = user?.nickname || user?.username || 'User'
    return seed
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'US'
  }, [user])

  if (loading) {
    return <div className="min-h-[60vh] flex items-center justify-center text-sm text-muted-foreground">{t('loading')}</div>
  }

  if (!user) {
    return null
  }

  const orgs = user.account_profile?.orgs ?? []

  return <ProfileContent user={user} orgs={orgs} initials={initials} />
}

function ProfileContent({
  user,
  orgs,
  initials,
}: {
  user: CurrentUser
  orgs: NonNullable<CurrentUser['account_profile']>['orgs']
  initials: string
}) {
  const t = useTranslations('profile')
  const resolvedOrgs = orgs ?? []

  const identityItems = useMemo(() => [
    { label: t('email'), value: user.email, icon: Mail },
    { label: t('phone'), value: user.phone, icon: Phone },
    { label: t('nickname'), value: user.nickname, icon: UserRound },
    { label: t('nicknameEn'), value: user.nickname_en, icon: Globe2 },
    { label: t('localUserId'), value: user.id, icon: IdCard },
    { label: t('bohriumUserId'), value: user.bohrium_user_id, icon: Shield },
  ], [t, user])

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="group inline-flex items-center gap-3 rounded-full py-1 pr-4 transition-all duration-300 hover:bg-white/5"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-muted-foreground shadow-sm transition-all duration-300 group-hover:border-primary/50 group-hover:bg-primary/10 group-hover:text-primary">
              <ArrowLeft className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium tracking-wide text-muted-foreground transition-colors duration-300 group-hover:text-foreground">
              {t('backToDashboard')}
            </span>
          </Link>
          <div className="mt-4 space-y-2">
            <Badge className="rounded-full bg-primary/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-primary shadow-none">
              {t('profileCenter')}
            </Badge>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">{t('title')}</h1>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              {t('subtitle')}
            </p>
          </div>
        </div>
      </div>

      <section className="overflow-hidden rounded-[28px] border border-border/60 bg-gradient-to-br from-background via-background to-muted/40 shadow-[0_24px_80px_-48px_rgba(15,23,42,0.45)]">
        <div className="relative px-6 py-8 sm:px-8">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.12),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.10),transparent_24%)]" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-18 w-18 items-center justify-center rounded-[24px] border border-primary/20 bg-primary/10 text-xl font-semibold text-primary shadow-inner">
                {initials}
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-semibold text-foreground">{user.nickname || user.username}</h2>
                  <Badge variant="secondary" className="rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-700">
                    <BadgeCheck className="mr-1 h-3.5 w-3.5" />
                    {t('synced')}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{user.email || user.account_profile?.name || user.username}</p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className="rounded-full bg-background/70">
                    Bohrium ID {user.bohrium_user_id}
                  </Badge>
                  <Badge variant="outline" className="rounded-full bg-background/70">
                    Org {displayValue(user.org_id)}
                  </Badge>
                  <Badge variant="outline" className="rounded-full bg-background/70">
                    Source {displayValue(user.login_source)}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="grid min-w-[280px] gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-border/50 bg-background/75 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  {t('displayName')}
                </div>
                <div className="mt-3 text-lg font-semibold text-foreground">{displayValue(user.nickname || user.username)}</div>
              </div>
              <div className="rounded-2xl border border-border/50 bg-background/75 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  <Shield className="h-3.5 w-3.5 text-primary" />
                  {t('userNo')}
                </div>
                <div className="mt-3 text-lg font-semibold text-foreground">{displayValue(user.user_no)}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-[24px] border border-border/60 bg-background p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <UserRound className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold uppercase tracking-[0.22em] text-muted-foreground">{t('identitySnapshot')}</h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {identityItems.map((item) => (
              <div key={item.label} className="rounded-2xl border border-border/50 bg-muted/30 p-4">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  <item.icon className="h-3.5 w-3.5 text-primary/80" />
                  {item.label}
                </div>
                <div className="mt-3 break-all text-sm font-semibold text-foreground">{displayValue(item.value)}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[24px] border border-border/60 bg-background p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold uppercase tracking-[0.22em] text-muted-foreground">{t('organizations')}</h3>
          </div>

          <div className="space-y-3">
            {resolvedOrgs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border/70 px-4 py-6 text-sm text-muted-foreground">
                {t('noOrgs')}
              </div>
            ) : resolvedOrgs.map((org) => (
              <div key={`${org.id}-${org.orgNo}`} className="rounded-2xl border border-border/50 bg-muted/30 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{org.name || org.fullName || org.orgNo || `Org ${org.id}`}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Org ID {org.id}</p>
                  </div>
                  <Badge variant="outline" className="rounded-full bg-background/70">
                    {t('status')} {displayValue(org.status)}
                  </Badge>
                </div>
                <div className="mt-3 grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
                  <div className="rounded-xl border border-border/40 bg-background/70 px-3 py-2">
                    <span className="font-medium text-foreground">{t('orgNo')}:</span> {displayValue(org.orgNo)}
                  </div>
                  <div className="rounded-xl border border-border/40 bg-background/70 px-3 py-2">
                    <span className="font-medium text-foreground">{t('fullName')}:</span> {displayValue(org.fullName)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
