import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon } from '../icon/Icon'

type ModalProps = {
  open: boolean
  /**
   * 닫기 버튼, Esc 키, 바깥 어두운 곳을 눌렀을 때 닫을지 말지는 화면이 정함
   * 넘기지 않으면 닫을 수 없는 모달 (닫기 버튼이 없고 Esc, 바깥 클릭도 무시)
   */
  onClose?: () => void
  title: string
  /** 제목 아래 회색 설명 */
  description?: ReactNode
  /** px, 기본 520 */
  width?: number
  /** 오른쪽 아래 버튼 자리 (취소, 확인 등) */
  footer?: ReactNode
  children?: ReactNode
}

/**
 * 모달
 * - 브라우저 기본 dialog를 showModal()로 열기, 뒤 화면 눌리지 않고 Tab은 모달 안에서만 돌게
 * - 열고 닫는 값은 화면 재량, 내용은 열려있을 때만 그려서 닫으면 입력값 지워짐
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  width = 520,
  footer,
  children,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  // open 값에 맞춰 브라우저 dialog를 열고 닫음
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      // showModal은 첫 버튼(닫기)에 커서를 둠 -> 안쪽 data-autofocus칸이 있으면 그 칸으로 옮김
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // Esc 키: 브라우저가 바로 닫지 않게 막고, 닫을지는 화면 재량으로 설정
      onCancel={(event) => {
        event.preventDefault()
        onClose?.()
      }}
      // 브라우저가 Esc 막지 못하고 강제로 닫는 경우 있음 (사용자 동작 없이 Esc 누를 때)
      // 아직 열려 있어야 하면 다시 엶
      onClose={() => {
        if (open) dialogRef.current?.showModal()
      }}
      // 모달 바깥을 누르면 dialog 자신이 늘림, 안쪽 누르면 안쪽 요소가 눌림
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose?.()
      }}
      style={{ width }}
      className="m-auto max-h-[calc(100vh-32px)] max-w-[calc(100vw-32px)] overflow-hidden rounded-modal bg-card p-0 shadow-lg backdrop:bg-ink/45"
    >
      {/* 내용이 길면 제목과 버튼은 두고 가운데만 스크롤 (스크롤바가 모서리를 각지게 만들지 않게 dialog는 overflow-hidden) */}
      {open && (
        <div className="flex max-h-[calc(100vh-32px)] flex-col">
          <div className="flex items-start gap-3 px-6 pt-6">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h2 id={titleId} className="text-title-modal break-keep text-ink">
                {title}
              </h2>
              {description && (
                <p className="text-caption break-keep text-sub">
                  {description}
                </p>
              )}
            </div>
            {onClose && (
              <button
                type="button"
                aria-label="닫기"
                onClick={onClose}
                className="flex size-7 shrink-0 items-center justify-center rounded-badge text-sub hover:bg-fog"
              >
                <Icon name="x" size={16} strokeWidth={2} />
              </button>
            )}
          </div>
          {/* py-1: 위아래 끝 입력칸의 초점 테두리가 잘리지 않게 (간격은 mt, pt와 합쳐 18px) */}
          {children && (
            <div className="mt-3.5 flex min-h-0 flex-1 flex-col gap-4.5 overflow-y-auto px-6 py-1">
              {children}
            </div>
          )}
          {footer ? (
            <div
              className={`flex justify-end gap-2 px-6 pb-6 ${children ? 'pt-3.5' : 'pt-4.5'}`}
            >
              {footer}
            </div>
          ) : (
            <div className={children ? 'pb-5' : 'pb-6'} />
          )}
        </div>
      )}
    </dialog>
  )
}
