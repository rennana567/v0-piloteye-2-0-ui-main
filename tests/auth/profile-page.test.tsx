import React from 'react'
import { act } from 'react'
import { createRoot, Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { ProfileContent } from '@/app/dashboard/profile/page'

describe('ProfilePage', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    ;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => {
      root.unmount()
    })
    container.remove()
  })

  it('renders the current user profile details', async () => {
    const user = {
      id: 9,
      bohrium_user_id: '150477',
      org_id: '133519',
      username: 'bohr2d5532',
      email: 'chy3188018553@gmail.com',
      phone: '',
      nickname: 'bohr2d5532',
      nickname_en: '',
      user_no: '7dbc173c',
      login_source: 'google_oauth',
      account_profile: {
        id: 150477,
        name: 'chy3188018553@gmail.com',
        countryCode: 'CN',
        orgs: [{ id: 133519, orgNo: '2EC9BEF', status: 1 }],
      },
    }

    act(() => {
      root.render(
        <ProfileContent
          user={user}
          orgs={user.account_profile.orgs}
          initials="BO"
        />,
      )
    })

    expect(container.textContent).toContain('bohr2d5532')
    expect(container.textContent).toContain('chy3188018553@gmail.com')
    expect(container.textContent).toContain('7dbc173c')
    expect(container.textContent).toContain('2EC9BEF')
  })
})
