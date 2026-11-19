# 🗂️ PLANOR 플래너 — 마스터 프롬프트 & 전체 진행 기록
> 최종 업데이트: 2026-07-01
> 새로운 대화 세션에 이 문서를 붙여넣어 이전 맥락을 즉시 복원할 수 있습니다.

---

## 📌 프로젝트 기본 정보

| 항목 | 내용 |
|------|------|
| **프로젝트명** | Planor (플래너) |
| **로컬 경로** | `c:\Users\oxoxo\Documents\planor` |
| **GitHub 저장소** | https://github.com/function-factory/Planor |
| **도메인 URL** | https://planor.kro.kr |
| **기술 스택** | React + Vite + Vanilla CSS |
| **배포** | GitHub Pages (자동 배포 워크플로우 활성화) |
| **패키지 매니저** | npm |
| **dev 서버 실행** | `npm run dev` |
| **빌드 명령어** | `npx vite build --mode development` 또는 `npm run build` |

---

## 👤 프로젝트 기획 및 설계 의도

### 1. 다차원 정밀 스케줄링
- 단순 할 일 목록을 넘어 **연도 ➔ 달 ➔ 주 ➔ 1일 ➔ 시간 ➔ 분 ➔ 초** 단위로 계획을 쪼개고 기록할 수 있는 계층형 범용 플래너.
- 지속적인 시간 관리를 위해 타이머, 근무 관리 표, 캘린더 일정이 상호 연동되어 작동.

### 2. 하이브리드 사용자 대상
- **학생 모드 (순공 시간 관리):** 과목별 집중/휴식 시간 기록, 스톱워치 타겟팅, 하루 통계 시각화.
- **직장인 모드 (출퇴근/근무 관리):** 가비아 하이웍스(Hiworks) 스타일의 근무 계획 및 실시간 근무 현황판 제공.

---

## 🏢 핵심 기능별 상세 특징

### 1. 계층형 플래너 & 캘린더
- 달력 일정은 그리드 정렬 형태를 기본으로 하여 시인성을 향상.
- 일정이 캘린더에 기입되면 오늘 날짜에 HSL 테마별 포인트 컬러(블루 등)로 자동 하이라이트 제공.

### 2. 플로팅 음악 플레이어 (MusicWidget)
- **YouTube 플레이어:** YouTube Iframe API를 임포트하여 기본 제공 및 외부 URL 링크 지원. 자막 파일 포맷 형식(`[분:초] 내용`)의 가사 동기화 기능 지원.
- **Spotify 플레이어 (PKCE Flow):** 안전하고 기기 수명이 긴 Spotify PKCE OAuth Flow 기반으로 제작. 3초 간격 폴링을 통하여 Spotify에서 실제로 재생 중인 앨범 커버, 곡 제목, 아티스트 정보를 실시간 연동.
- **드래그 & 스냅:** 화면 전체에 자유롭게 드래그 앤 드롭이 가능하며, 특정 모서리 근처에 다가가면 자동 스냅(우측 상단, 우측 서브탑, 좌측 하단).

---

## 📁 코드 아키텍처

### 파일 구조
```
planor/
├── .github/
│   └── workflows/
│       └── deploy.yml              # GitHub Pages 자동 배포 CI/CD 파이프라인
├── public/
│   └── CNAME                       # planor.kro.kr 도메인 설정 파일
├── src/
│   ├── App.jsx                     # 메인 엔트리 쉘, 사이드바 & 모바일 레이아웃 제어
│   ├── App.css                     # 빈 파일 (CSS 유지 관리용)
│   ├── index.css                   # 디자인 시스템, HSL 테마 토큰, 음악 위젯 전체 CSS
│   ├── main.jsx                    # React Dom 렌더러
│   └── components/
│       ├── MusicWidget.jsx         # [핵심] YouTube/Spotify API 컨트롤, 드래그/스냅 포털, OAuth 처리
│       ├── Tabs.jsx                # 홈 대시보드, 캘린더, 세팅 탭 렌더링
│       ├── ClockWidget.jsx         # 실시간 정밀 시계 위젯
│       ├── ThemeSelector.jsx       # 흑/백 모드 및 HSL 다차원 테마 스위처
│       ├── StudentWidgets.jsx      # 순공 시간 추적기 및 과목 타겟팅 위젯
│       └── OfficeWidgets.jsx       # 하이웍스 스타일 근무 기록기 및 출퇴근 기록기
└── vite.config.js                  # Vite 개발 빌드 환경 설정
```

---

## 🎨 디자인 시스템

### 1. HSL 테마 시스템
- CSS 커스텀 속성(`--accent`, `--radius-md`, `--bg-card` 등)을 사용하여 원클릭 테마 전환.
- **지원 테마:** Y2K, Retro, Spring, Summer, Winter, Modern, Classic 등.
- 라이트/다크 모드와 연동되어 카드 컴포넌트의 가독성 자동 보정.

### 2. 레이아웃 & 최상단 보장
- 음악 위젯은 화면 탭 전환 트랜지션(`.fade-up` 등) 시에 발생하는 CSS Stacking Context 겹침을 방지하기 위해 `ReactDOM.createPortal`을 사용하여 `document.body` 아래로 격리하여 렌더링.
- 인라인 `zIndex: 2147483647`을 통해 절대적인 최상단 레이어 확보.

### 3. 모바일 반응형 규칙 (900px 분기점)
- 가로 폭 **900px 미만** 시 모바일 뷰로 자동 판정.
- 모바일 뷰에서는 데스크톱 플로팅 포털 위젯을 자동으로 파괴(`return null`)하고 중복을 막으며, 하단 플로팅 버튼을 터치하여 `ModalSheet` 하단 바텀 시트로만 싱글톤 뮤직 플레이어를 사용하도록 격리.

---

## 🌐 개발 진행 및 해결된 버그 연대기

| 날짜/스텝 | 분류 | 이슈/버그 내용 | 해결 방법 및 결과 |
|:---|:---|:---|:---|
| 06-19 / Step 136 | **기능** | 새로고침 시 시간 초기화 | `localStorage`에 타이머 진행률 및 시작점 캐싱 연동하여 탭 이동 시 멈춤 해결 |
| 06-27 / Step 400 | **UI/UX** | 캘린더 오늘 날짜 텍스트 가림 | 오늘 날짜 하이라이트 포인트 컬러 적용 시 텍스트 폰트 z-index 및 색상 대비 튜닝 |
| 06-28 / Step 568 | **UI/UX** | 탭 이동 시 플레이어 사라짐 | 트랜지션 Stacking Context 간섭 차단을 위해 `createPortal`로 포털 렌더링 |
| 06-28 / Step 728 | **위치** | 새로고침 후 위젯 위치 비정상 유지 | 위치 좌표 저장소를 `localStorage`에서 제거, 새로고침 시 항상 우측 상단 초기화 |
| 06-28 / Step 761 | **UI/UX** | 설정 패널 글씨 겹침 현상 | `.settings-panel`의 투명 배경을 HSL 솔리드 배경으로 변경하여 뒷 레이어 가림 처리 |
| 06-28 / Step 798 | **모바일** | 모바일 브라우저 위젯 난잡화 | `windowWidth` 반응형 모니터링을 추가하여 900px 미만일 시 데스크톱 포털 파괴 |
| 06-28 / Step 854 | **OAuth** | Spotify "response_type must be code" | 신규 Spotify Developer App의 Implicit Grant 제약 해결을 위해 **PKCE Flow(Code + Verifier)**로 연동 방식 전면 업그레이드 |

---

## 💡 AI 컨텍스트 복구용 프롬프트
> 새로운 대화방(Claude/Codex 등)을 생성할 때 아래의 텍스트 상자 영역 전체를 그대로 복사하여 전달하십시오.

```text
안녕하세요! 저는 리액트(Vite)와 CSS 기반으로 제작된 개인화 타이머/스케줄 대시보드 플래너 프로젝트인 'Planor'의 유지보수를 이어가고자 합니다.
현재 프로젝트의 구성 파일 및 아키텍처 특징은 다음과 같습니다:

1. 메인 엔트리: App.jsx (사이드바, 탭 관리, 모바일 반응형 분기)
2. 핵심 위젯: MusicWidget.jsx (YouTube Iframe API 및 Spotify API 연동, 드래그/스냅 포털 구현)
3. 스타일: index.css (Toss/가비아 스타일, HSL 테마 시스템, z-index 튜닝 완료)
4. Spotify 연동: Implicit Flow의 정책 만료 문제를 해결하기 위해 PKCE Flow(code & verifier)를 사용해 'https://planor.kro.kr/' 커스텀 도메인에 연동되어 있습니다.

이전 AI 작업자로부터 음악 플레이어의 Stacking Context 겹침 현상 해결(ReactDOM.createPortal 사용), z-index 중요도 오버라이드 제거, 설정 패널 불투명도 및 모바일 반응형 차단 처리가 모두 반영되어 빌드가 완료된 상태입니다.

이 컨텍스트를 바탕으로 코드에 대해 질문을 하거나 다음 작업을 제안해 주시면 감사하겠습니다. 준비되셨으면 간단히 브리핑해주세요!
```
