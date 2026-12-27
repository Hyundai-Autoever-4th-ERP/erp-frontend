# erp-frontend

현대파츠 통합 부품 ERP 웹 프론트엔드
현대오토에버 모빌리티 SW스쿨 4차 팀 프로젝트 (2026.11.25 ~ 12.28), 팀 Cog

본사와 지점이 부품, 재고, 발주, 지점 요청을 한 화면에서 처리하는 사내 ERP입니다.

## 시연 영상
https://drive.google.com/drive/folders/173YfGEgN9pebSI4kV48_Q0KhBc5O_J4G?usp=drive_link

## 주요 기능

- 로그인, 토큰 자동 재발급, 비밀번호 변경 (첫 로그인 시 필수)
- 대시보드: 할 일 (승인 대기, 출고 대기, 도착 지연), 최근 7일 현황
- 사용자 관리 (시스템 관리자)
- 부품, 창고, 공급사 관리
- 재고 조회와 입출고 이력
- 본사 발주 (공급사 대상)
- 지점 발주 요청: 작성, 승인, 출고, 도착 확인

## 역할과 접근 화면

| 역할                           | 대표 화면                                |
| ------------------------------ | ---------------------------------------- |
| 시스템 관리자 (ADMIN)          | 사용자 관리, 전체 화면                   |
| 본사 매니저 (HQ_MANAGER)       | 대시보드, 발주, 공급사, 요청 승인과 출고 |
| 본사 담당자 (HQ_STAFF)         | 대시보드, 발주, 출고                     |
| 지점장, 지점 담당자 (BRANCH_*) | 재고, 발주 요청 작성과 도착 확인         |

화면별 접근 권한은 `src/app/access.ts` 한 곳에서 관리하고, 사이드바 메뉴와 주소 가드가 같은 표를 씁니다.
프론트의 권한 처리는 화면 안내용이며, 실제 차단은 서버가 합니다.

## 스택

React, TypeScript, Vite, React Router, TanStack Query, Zustand, axios, React Hook Form, Zod, Tailwind CSS

## 시작하기

```bash
npm install
cp .env.example .env   # VITE_API_URL: API 서버 주소 (로컬 백엔드면 http://localhost:8080)
npm run dev            # http://localhost:5173
```

개발 서버는 `/api` 요청을 `VITE_API_URL`로 전달합니다 (`vite.config.ts`).

## 스크립트

| 명령                   | 설명                                       |
| ---------------------- | ------------------------------------------ |
| `npm run dev`          | 개발 서버 실행                             |
| `npm run build`        | 타입 검사 후 빌드                          |
| `npm run preview`      | 빌드 결과 미리 보기                        |
| `npm run lint`         | oxlint 검사 (층 구조 import 규칙 포함)     |
| `npm run format`       | Prettier로 코드 모양 정리                  |
| `npm run format:check` | 고치지 않고 Prettier 규칙 위반 여부만 확인 |

## 폴더 구조

```
src/
  app/       라우터, 가드, 레이아웃, 권한 표 (access.ts)
  pages/     화면 단위 컴포넌트
  features/  업무 도메인별 API, 모델, UI (auth, user, item, inventory, procurement, sales, notification)
  shared/    공통 API 클라이언트, 세션, UI 컴포넌트, 유틸
```

import는 아래 방향으로만 할 수 있고, `npm run lint`가 검사합니다.

- `shared`는 다른 층을 import하지 않음
- `features`끼리는 직접 import하지 않음 (도메인 조합은 `pages`에서)
- `pages`는 `app`을 import하지 않음

개발 서버에서는 `/dev/components`에서 공통 UI 컴포넌트를 미리 볼 수 있습니다.

## 인증 처리

- access 토큰은 요청 헤더에, refresh 토큰은 서버가 HttpOnly 쿠키로 관리
- 401을 받으면 refresh로 재발급 후 원래 요청을 한 번 다시 보냄
- 여러 요청이 동시에 401을 받아도 재발급 요청은 한 번만 보냄 (refresh 토큰이 한 번 쓰면 폐기되기 때문)
- 재발급이 거절되면 세션을 지우고 로그인 화면으로 이동

자세한 흐름은 `src/shared/api/client.ts` 참고

## 배포

Vercel에 배포합니다. `vercel.json`에서 `/api` 요청은 API 서버로 전달하고, 나머지 주소는 `index.html`로 보내 화면 이동을 React Router가 처리합니다.

## 협업 규칙

조직 공통 [팀 컨벤션](https://github.com/Hyundai-Autoever-4th-ERP/.github)을 따른다.

- 이슈 제목의 `[도메인]`에는 업무 도메인을 쓴다: `[Auth]` `[User]` `[Item]` `[Inventory]` `[Procurement]` `[Sales]`, 여러 도메인에 걸친 설정과 공통 작업은 `[공통]`
- 프론트엔드 담당이 1명이므로 PR은 담당자가 셀프 리뷰(Files changed 확인) 후 직접 머지한다.
