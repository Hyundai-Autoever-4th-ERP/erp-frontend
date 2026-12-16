import { Button } from '@/shared/ui/button/Button'
import { Notice } from '@/shared/ui/notice/Notice'
import { toast } from '@/shared/ui/toast/toastStore'

/**
 * 임시 비밀번호를 한 번만 보여 주는 칸과 복사 버튼 (사용자 등록, 비밀번호 초기화 공용)
 * - 화면 상태로만 들고 있고 저장하지 않음, 창을 닫으면 다시 볼 수 없음
 */
export function TemporaryPassword({ value }: { value: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      toast.success('임시 비밀번호를 복사했습니다.')
    } catch {
      toast.danger('복사하지 못했습니다. 직접 선택해서 복사하세요.')
    }
  }

  return (
    <>
      <div className="flex items-center gap-2 rounded-ctl border border-line bg-fog px-4 py-3">
        <span className="flex-1 font-mono text-body-strong tracking-wider text-ink select-all">
          {value}
        </span>
        <Button size="sm" icon="copy" onClick={copy}>
          복사
        </Button>
      </div>
      <Notice tone="warn">
        창을 닫으면 임시 비밀번호를 다시 볼 수 없습니다. 사용자에게 전달한 뒤
        닫으세요.
      </Notice>
    </>
  )
}
