# erp-frontend

현대파츠 부품 ERP 웹 프론트엔드 (현대오토에버 모빌리티 SW스쿨 4차 프로젝트)

## 스택

React + Vite + TypeScript, Zustand, TanStack Query, Tailwind

## 협업 규칙

조직 공통 [팀 컨벤션](https://github.com/Hyundai-Autoever-4th-ERP/.github)을 따른다.

- 이슈 제목의 `[도메인]`에는 업무 도메인을 쓴다: `[Auth]` `[User]` `[Item]` `[Inventory]` `[Procurement]` `[Sales]`, 여러 도메인에 걸친 설정·공통 작업은 `[공통]`
- 프론트엔드 담당이 1명이므로 PR은 담당자가 셀프 리뷰(Files changed 확인) 후 직접 머지한다.

## 실행

```bash
cp .env.example .env
npm install
npm run dev # 개발 서버 http://localhost:5173
```

Vite는 브라우저의 `/api` 요청을 `.env`의 `VITE_API_URL`로 전달한다. 팀 개발 서버를 쓸 때는 예제 값을 그대로 사용하고, 로컬 Gateway를 쓸 때는 `http://localhost:8080`으로 설정한다. 주소에는 `/api`를 붙이지 않는다. [통합 Swagger](https://cog-erp.duckdns.org/swagger-ui/index.html)

## 스크립트

| 명령                   | 설명                                       |
| ---------------------- | ------------------------------------------ |
| `npm run dev`          | 개발 서버 실행                             |
| `npm run build`        | 타입 검사 후 빌드                          |
| `npm run lint`         | oxlint 검사 (층 구조 import 규칙 포함)     |
| `npm run format`       | Prettier로 코드 모양 정리                  |
| `npm run format:check` | 고치지 않고 Prettier 규칙 위반 여부만 확인 |
