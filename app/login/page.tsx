'use client'

import { useMemo } from 'react'
import { useSearchParams } from 'next/navigation'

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
    <div className="flex min-h-screen items-center justify-center bg-muted/20 px-4">
      <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-sm">
        <h1 className="text-xl font-semibold">使用玻尔平台账号登录</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          PilotEye 通过中台 OAuth 完成账号授权，登录成功后会自动进入 Dashboard。
        </p>

        {errorMessage ? <p className="mt-4 text-sm text-red-600">{errorMessage}</p> : null}

        <Button asChild className="mt-6 w-full">
          <a href={getOAuthStartUrl()}>使用玻尔平台账号登录</a>
        </Button>
      </div>
    </div>
  )
}
