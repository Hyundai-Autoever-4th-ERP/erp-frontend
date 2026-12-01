// AU-01 로그인
import { useNavigate } from 'react-router'
import { DEV_USERS } from '@/features/auth/model/devUsers'
import { ROLE_HOME, ROLE_LABEL } from '@/shared/session/roles'
import { useSessionStore } from '@/shared/session/sessionStore'

export function LoginPage() {
  const login = useSessionStore((state) => state.login)
  const navigate = useNavigate()

  return (
    <div className="flex min-h-screen items-center justify-center bg-soft">
      <div className="flex w-110 flex-col gap-4.5 rounded-modal border border-line bg-card p-9 shadow-sm">
        <div className="flex flex-col gap-1">
          <h1 className="text-title-focus text-ink">로그인</h1>
          <p className="text-caption text-sub">
            임시 로그인입니다. 역할을 골라 들어갑니다.
          </p>
        </div>
        <ul className="flex flex-col gap-2">
          {DEV_USERS.map((user) => (
            <li key={user.employeeNo}>
              <button
                onClick={() => {
                  login(user)
                  navigate(ROLE_HOME[user.role], { replace: true })
                }}
                className="flex w-full items-center justify-between rounded-ctl border border-line px-4 py-3 text-left hover:bg-hover"
              >
                <span className="text-body-strong text-ink">
                  {user.name} ({user.employeeNo})
                </span>
                <span className="text-caption text-sub">
                  {ROLE_LABEL[user.role]}
                  {user.branchName ? ` - ${user.branchName}` : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
