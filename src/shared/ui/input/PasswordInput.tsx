import { useState, type KeyboardEvent } from 'react'
import { FieldMessage } from '../form-field/FormField'
import { Icon } from '../icon/Icon'
import { Input, type InputProps } from './Input'

// 일반 Input의 기능은 그대로 물려받되 직접 관리할 것들은 못 건드리게 잠근 비번 전용 Input의 Props 타입
type PasswordInputProps = Omit<InputProps, 'type' | 'suffix'>

// Omit<A, '키'>는 A 타입에서 해당 키를 뺀 새 타입
// InputProps에서 type과 suffix를 빼서 PasswordInputProps 생성
// type을 빼는 이유: 비밀번호 입력창은 항상 password 타입, 보기 버튼 누르면 text로 변경됨
// ㄴ PasswordInput 내부가 직접 관리해야 해서 바깥에서 type 넘기지 못하게 막음
// suffix 빼는 이유: 입력창 오른쪽 끝 영역에 눈 아이콘 버튼을 PasswordInput이 직접 입력 예정, 다른 거 못 들어가게 함

/**
 * 비밀번호 입력창 (Figma field의 pw)
 * - 오른쪽 눈 아이콘으로 입력한 글자를 보이거나 숨긴다
 * - Caps Lock이 켜진 채 입력하면 아래에 주의 문구를 띄운다 (AU-01)
 * - FormField 안에 넣어 쓴다. 주의 문구가 입력창 바로 아래 같은 간격으로 붙는다
 */
export function PasswordInput({
  // props 받기
  onKeyDown,
  onKeyUp,
  onBlur,
  disabled,
  ...props // 위 4개 제외 나머지는 ...props로 묶어서 그대로 Input에 전달함
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false) // 비밀번호를 보여주는 중인가?
  const [capsLock, setCapsLock] = useState(false) // Caps Lock이 켜져 있는가?

  // 키를 누르고 뗄 때마다 Caps Lock 상태를 다시 읽는다 (Caps Lock 키 자체를 눌렀을 때도 반영)
  const checkCapsLock = (event: KeyboardEvent<HTMLInputElement>) => {
    setCapsLock(event.getModifierState('CapsLock'))
  }

  return (
    <>
      <Input
        {...props}
        type={visible ? 'text' : 'password'} // visible이 true면 text, false면 password
        disabled={disabled}
        onKeyDown={(event) => {
          checkCapsLock(event) // 1) Caps Lock 확인
          onKeyDown?.(event) // 2) 바깥에서 받은 핸들러 실행
        }}
        onKeyUp={(event) => {
          checkCapsLock(event)
          onKeyUp?.(event)
        }}
        onBlur={(event) => {
          setCapsLock(false) // 입력창에서 포커스 벗어나면 경고 off
          onBlur?.(event)
        }}
        suffix={
          // 눈 아이콘 버튼
          <button
            type="button"
            aria-label={visible ? '비밀번호 숨기기' : '비밀번호 보기'}
            aria-pressed={visible}
            disabled={disabled}
            onClick={() => setVisible((prev) => !prev)}
            className="shrink-0 text-sub enabled:hover:text-ink"
          >
            <Icon name={visible ? 'eyeOff' : 'eye'} size={16} />
          </button>
        }
      />
      {capsLock && ( // capsLock이 true일 때만 입력창 아래 경고 문구 나옴
        <FieldMessage tone="warn">Caps Lock이 켜져 있습니다.</FieldMessage>
      )}
    </>
  )
}
