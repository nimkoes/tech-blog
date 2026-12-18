---
title: 'CLAUDE.md와 자동 메모리'
description: >-
  CLAUDE.md 가 어디에 놓이고 언제 로드되며 왜 매 요청 토큰을 쓰는지 정리한다. 가져오기, 경로 범위 규칙, 자동 메모리로 지시를 짧고 정확하게 유지하는 방법을 확인한다.
publishedAt: '2026-12-19'
updatedAt: '2026-12-19'
tags:
  - 'AI'
  - 'Claude Code'
  - 'CLAUDE.md'
status: published
reviewedAt: '2026-12-19'
sources:
  - 'https://code.claude.com/docs/en/memory.md'
  - 'https://code.claude.com/docs/en/best-practices.md'
  - 'https://code.claude.com/docs/en/context-window.md'
  - 'https://code.claude.com/docs/en/commands.md'
  - 'https://academy.claude.com/courses/claude-code-101'
---
# CLAUDE.md와 자동 메모리

> AI 실무 학습 09 / 17, 파트 2. Claude Code 101

## 0. 한눈에 보기

- 원전 학습 목표는 다음 문장이다. "Create and maintain a CLAUDE.md file to give Claude persistent project memory"
  - 풀이: Claude 에게 세션을 넘어 이어지는 프로젝트 기억을 주는 `CLAUDE.md` 를 만들고 관리한다. 이 회차는 만들기(위치, 쓰는 법, `/init`)와 관리하기(가져오기, 규칙 폴더, 점검, 자동 메모리)를 모두 다룬다.
- 모델은 요청 사이에 아무것도 기억하지 않는다([01회차](/tech-blog/post/0154-ai-practice-ai-llm-model-basics/)). `CLAUDE.md` 는 Claude Code 가 세션마다 모델 입력에 넣어 주는 글이다. 모델이 배우는 것이 아니다.
- **`CLAUDE.md` 는 매 요청 입력에 들어가 토큰을 쓴다.** 길수록 비용이 늘고 지시를 따르는 정도가 떨어진다. 파일당 200줄 아래를 목표로 한다.
- `@경로` 가져오기는 파일을 정리할 뿐 토큰을 줄이지 못한다. 토큰을 줄이는 수단은 `paths` 를 지정한 규칙 파일과 스킬이다.
- 자동 메모리는 Claude 가 스스로 쓰는 노트다. `MEMORY.md` 의 첫 200줄 또는 25KB 만 세션 시작 때 들어간다.
- `CLAUDE.md` 는 강제가 아니라 맥락이다. 예외 없이 지켜야 하는 규칙은 훅이나 권한 규칙으로 보낸다.

## 1. 핵심 개념

### 1.1 CLAUDE.md 와 자동 메모리

Claude Code 세션은 매번 빈 **컨텍스트 창**(context window: 모델이 한 번의 요청에서 읽을 수 있는 입력의 범위)에서 시작한다. 어제 알려 준 빌드 명령을 오늘 세션은 모른다. 같은 설명을 반복하지 않게 하는 장치가 두 가지 있다.

| 구분 | `CLAUDE.md` 파일 | 자동 메모리 |
|---|---|---|
| 누가 쓰는가 | 사용자 | Claude |
| 무엇을 담는가 | 지시와 규칙 | 배운 것과 패턴 |
| 범위 | 프로젝트, 사용자, 조직 | 저장소마다. 같은 저장소의 worktree 끼리 공유 |
| 세션 시작 때 들어가는 양 | 파일 전체 (4 MiB 초과 파일은 건너뜀) | `MEMORY.md` 의 첫 200줄 또는 25KB |
| 쓰임 | 코딩 표준, 작업 흐름, 프로젝트 구조 | 사용자 선호, 교정 내용, 코드에서 알 수 없는 맥락 |

공식 문서의 요약은 다음과 같다.

> "Use CLAUDE.md files when you want to guide Claude's behavior. Auto memory lets Claude learn from your corrections without manual effort."

> 풀이: Claude 의 행동을 이끌고 싶으면 `CLAUDE.md` 를 쓴다. 자동 메모리는 손으로 적지 않아도 Claude 가 교정에서 배우게 한다.

**worktree**(git worktree: 한 저장소의 여러 브랜치를 서로 다른 폴더에 동시에 꺼내 두는 기능)는 [07회차](/tech-blog/post/0160-ai-practice-explore-plan-code-commit-worktree/)에서 다뤘다. 두 장치 모두 Claude 에게는 "context, not enforced configuration"(강제 설정이 아니라 맥락)이다.

### 1.2 토큰 관점: 매 요청마다 들어간다

`CLAUDE.md` 는 사용자가 아무것도 입력하기 전에 컨텍스트에 들어간다. 공식 문서는 `CLAUDE.md` 가 시스템 프롬프트의 일부가 아니라 시스템 프롬프트 뒤에 사용자 메시지로 전달된다고 적었다. Claude Code 는 요청마다 전체 컨텍스트를 다시 보내므로([01회차](/tech-blog/post/0154-ai-practice-ai-llm-model-basics/)), 파일의 모든 줄이 모든 요청의 입력 토큰이 된다.

| 사실 | 결과 |
|---|---|
| 모든 세션, 모든 요청에 실린다 | 쓰지 않는 줄도 매번 토큰을 쓴다 ([03회차](/tech-blog/post/0156-ai-practice-token-context-window-cost/)) |
| 길수록 지시를 따르는 정도가 떨어진다 | 공식 문서: 200줄 넘는 파일은 컨텍스트를 더 쓰고 지시 준수가 떨어질 수 있다 |
| 세션 시작 때 한 번 읽는다 | 요청 앞부분이 바뀌지 않아 캐시를 잘 탄다 ([11회차](/tech-blog/post/0164-ai-practice-prompt-caching/)) |

세 번째 줄이 뜻하는 바는 이렇다. `CLAUDE.md` 의 토큰은 캐시에서 읽힐 때 싸다. 그래도 컨텍스트 창은 차지한다. 그래서 파일이 짧아야 한다. 모범 사례 문서의 표현으로는 모든 줄이 관련 있든 없든 모든 작업에서 Claude 의 주의를 조금씩 가져간다.

### 1.3 네 가지 위치와 로드 방식

`CLAUDE.md` 는 네 범위에 둘 수 있다. 표는 로드 순서(넓은 범위가 먼저)다. 프로젝트 지시가 사용자 지시보다 컨텍스트에서 뒤에 온다.

| 범위 | 위치 | 공유 대상 |
|---|---|---|
| 관리 정책 | macOS `/Library/Application Support/ClaudeCode/CLAUDE.md`, Linux 와 WSL `/etc/claude-code/CLAUDE.md`, Windows `C:\Program Files\ClaudeCode\CLAUDE.md` | 조직의 모든 사용자 |
| 사용자 | `~/.claude/CLAUDE.md` (`CLAUDE_CONFIG_DIR` 을 지정했으면 그 폴더의 `CLAUDE.md`) | 나 혼자, 모든 프로젝트 |
| 프로젝트 | `./CLAUDE.md` 또는 `./.claude/CLAUDE.md` | 버전 관리로 팀 전체 |
| 로컬 | `./CLAUDE.local.md` (`.gitignore` 에 추가) | 나 혼자, 현재 프로젝트 |

로드 규칙은 세 가지다.

1. 작업 디렉터리와 **위쪽** 모든 디렉터리의 `CLAUDE.md` 와 `CLAUDE.local.md` 는 세션 시작 때 로드한다.
2. 파일은 서로 덮어쓰지 않고 **이어 붙는다**. 시작한 디렉터리에 가까운 지시가 마지막에 읽힌다. 두 파일이 충돌하면 Claude 가 하나를 임의로 고를 수 있다.
3. 작업 디렉터리 **아래** 하위 디렉터리의 파일은 시작 때 읽지 않는다. Claude 가 하위 디렉터리의 파일을 처음 읽거나 쓸 때 로드한다.

```mermaid
flowchart TB
    subgraph START["세션 시작 때 (위에서 아래 순서로 이어 붙음)"]
        M["관리 정책 CLAUDE.md"] --> U["~/.claude/CLAUDE.md"]
        U --> P1["foo/CLAUDE.md"]
        P1 --> P2["foo/bar/CLAUDE.md<br/>(Claude 시작 위치)"]
        P2 --> L["foo/bar/CLAUDE.local.md"]
    end
    subgraph LAZY["필요할 때"]
        S["foo/bar/api/CLAUDE.md<br/>(foo/bar/api 의 파일을 처음 다룰 때)"]
    end
    L -.-> S
```

다이어그램 설명: `foo/bar/` 에서 Claude Code 를 시작한 예다. 위쪽 상자의 파일은 시작 때 순서대로 컨텍스트에 붙는다. 아래쪽 상자의 하위 디렉터리 파일은 그 폴더의 파일을 처음 다룰 때 대화 끝에 들어온다.

알아 둘 동작이 몇 가지 더 있다.

- 블록 수준 HTML 주석(`<!-- 메모 -->`)은 컨텍스트에 넣기 전에 지워진다. 사람용 메모를 토큰 없이 남길 수 있다. 코드 블록 안의 주석은 남는다.
- 루트와 사용자 `CLAUDE.md` 는 세션 시작 때 한 번 읽어 메모리에 둔다. 세션 중에 고쳐도 `/clear`, `/compact`, 재시작 전까지 반영되지 않는다. 캐시가 깨지지 않는 이유와 같다([11회차](/tech-blog/post/0164-ai-practice-prompt-caching/)).
- 압축 뒤에는 루트 `CLAUDE.md` 를 디스크에서 다시 읽어 넣는다. 대화로만 준 지시는 요약에서 사라질 수 있다. 계속 지킬 지시는 `CLAUDE.md` 에 옮긴다.
- `--add-dir` 로 추가한 디렉터리의 `CLAUDE.md` 는 기본으로 읽지 않는다. `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD=1` 을 설정하면 읽는다.

### 1.4 좋은 지시 쓰기

`CLAUDE.md` 가 맥락이라면 쓰는 방식이 준수율을 정한다. 공식 기준은 "concrete enough to verify"(검증할 수 있을 만큼 구체적으로)다.

| 피할 문장 | 쓸 문장 |
|---|---|
| 코드를 제대로 정리한다 | 들여쓰기는 공백 두 칸을 쓴다 |
| 변경을 테스트한다 | 커밋 전에 `./gradlew test` 를 실행한다 |
| 파일을 정리해 둔다 | API 핸들러는 `src/api/handlers/` 에 둔다 |

오른쪽 문장은 지켰는지 누구나 확인할 수 있다. 왼쪽 문장은 "제대로" 의 뜻을 Claude 가 짐작해야 한다.

넣을 것과 뺄 것은 다음과 같다.

| 넣는다 | 뺀다 |
|---|---|
| 테스트, 타입 검사, 린트의 정확한 명령. 테스트 파일 하나만 돌리는 방법 | 코드를 읽으면 알 수 있는 내용 (폴더 배치, 의존성 목록) |
| 코드가 오해를 부르는 곳. 새 코드가 따라 하면 안 되는 옛 패턴 | 일부 디렉터리에만 쓰는 규칙 (경로 범위 규칙으로) |
| 저장소에 없는 결정. 팀이 정한 오류 처리 방식, 배포 방식 | 여러 단계로 된 절차 (스킬로) |
| 이미 두 번 교정한 내용 | 개인 선호 (`CLAUDE.local.md` 로) |

구조는 마크다운 제목과 목록으로 묶는다. 빽빽한 문단보다 정돈된 절이 따르기 쉽다. 강조 표현은 효과가 약하다. 공식 문서는 "adding IMPORTANT probably won't fix it" 이라고 적었다. 풀이하면 IMPORTANT 를 붙여도 아마 고쳐지지 않는다는 뜻이다.

### 1.5 CLAUDE.md 는 맥락이지 강제가 아니다

공식 문서는 `CLAUDE.md` 에 엄격한 준수 보장이 없다고 적었다. 모호하거나 충돌하는 지시는 더 그렇다. Claude Code 의 지시는 두 종류다.

| 종류 | 예 | 성질 |
|---|---|---|
| **비결정적 지시**(non-deterministic instruction: 모델이 읽고 무엇을 할지 스스로 판단하는 지시) | 프롬프트, `CLAUDE.md`, 스킬 | 보통 따르지만 보장은 없다 |
| **결정적 지시**(deterministic instruction: 모델의 판단과 상관없이 Claude Code 가 매번 적용하는 지시) | 훅, 거부 규칙, 관리 정책 설정 | 항상 적용된다 |

`CLAUDE.md` 한 줄에 강조를 계속 더하는데 Claude 가 놓친다면, 그 줄은 훅이나 권한 규칙에 있어야 한다는 신호다. 훅은 [15회차](/tech-blog/post/0168-ai-practice-hooks-deterministic-control/)에서 다룬다. 반대로 단순한 선호를 훅으로 만들었다면 지우고 Claude 가 판단하게 둔다.

### 1.6 `/init` 으로 시작하고 줄을 지운다

처음부터 손으로 쓰지 않아도 된다. 대화형 세션에서 `/init` 을 실행하면 Claude 가 코드베이스를 분석해 빌드 명령, 테스트 방법, 관례를 담은 시작 파일을 만든다. `CLAUDE.md` 가 이미 있으면 덮어쓰지 않고 개선안을 제안한다. 환경 변수 `CLAUDE_CODE_NEW_INIT=1` 을 두면 여러 단계 흐름으로 바뀐다. 만들 산출물(`CLAUDE.md`, 스킬, 훅)을 먼저 묻는다.

모범 사례 문서는 `/init` 다음 일을 "the work is mostly removing lines"(대부분 줄을 지우는 일)라고 적었다. 코드에서 알아낸 내용이 섞이기 때문이다. 정리를 돕는 명령은 두 가지다.

| 명령 | 하는 일 |
|---|---|
| `/doctor` | 설치, 설정, `CLAUDE.md` 를 점검하고 코드에서 알 수 있는 내용을 덜어 내는 수정안을 제안 |
| `/doctor prompt-audit` | 옛 모델용 지시, 없는 파일과 명령을 가리키는 지시, 서로 모순되는 파일을 찾아 보고서와 수정안을 보여 줌. 요청 전에는 파일을 바꾸지 않음 (v2.1.283 이상). 번들 `/claude-api` 스킬로 실행되므로 스킬을 꺼 두면 쓸 수 없음 (2026-12-19 확인) |

만든 뒤에는 키운다. 같은 교정을 두 번 하게 되면 한 줄로 적는다. 처음부터 완벽한 파일을 쓰려 하지 않는다.

### 1.7 가져오기(@import)와 규칙 폴더(.claude/rules)

`CLAUDE.md` 안에 `@path/to/file` 을 쓰면 Claude Code 가 파일 내용을 펼쳐 함께 컨텍스트에 넣는다.

| 항목 | 규칙 |
|---|---|
| 경로 | 상대 경로, 절대 경로, `~` 로 시작하는 경로 모두 가능 |
| 상대 경로 기준 | 작업 디렉터리가 아니라 가져오기를 적은 파일이 있는 위치 |
| 재귀 | 가져온 파일이 다른 파일을 가져올 수 있다. 최대 깊이 4단계 |
| 공백이 있는 경로 | 공백마다 역슬래시를 붙인다. 따옴표로 감싼 경로는 가져오지 않는다 |
| 코드 표기 안 | 백틱과 코드 블록 안의 `@경로` 는 가져오지 않는다 |
| 외부 가져오기 | 작업 디렉터리 밖을 가리키면 처음에 승인 대화상자가 뜬다. 거절하면 꺼진 채로 남는다 |

**가져오기는 컨텍스트 비용을 줄이지 않는다.** 공식 문서의 문장이다.

> "Imports help you organize a long file but don't reduce its context cost"
>
> 풀이: 가져오기는 긴 파일의 정리를 돕지만 비용은 줄이지 못한다. 가져온 파일이 함께 로드되기 때문이다.

쓸모는 두 경우에 있다. `AGENTS.md` 처럼 파일 하나를 여러 도구가 공유할 때다. 여러 worktree 가 같은 개인 지시(`@~/.claude/my-rules.md`)를 쓸 때도 있다.

비용을 줄이려면 **규칙 폴더**(`.claude/rules/`: 주제별 지시 파일을 모아 두는 폴더)를 쓴다. 한 파일에 한 주제를 두고 하위 폴더도 재귀로 읽는다. 로드 시점은 frontmatter 의 `paths` 로 갈린다.

| 종류 | 로드 시점 | 토큰 비용 |
|---|---|---|
| `paths` 없는 규칙 | 세션 시작 때 | `CLAUDE.md` 에 적은 것과 같다 |
| `paths` 있는 규칙 (경로 범위 규칙) | Claude 가 일치하는 파일을 읽거나 쓸 때 | 일치하는 파일을 다루기 전까지 없다 |

```markdown
---
paths:
  - "src/api/**/*.ts"
---
- 모든 엔드포인트는 입력 검증을 포함한다
```

- `paths` 는 규칙 파일에서 읽는 유일한 필드다. `description` 이나 `priority` 를 적어도 오류 없이 무시된다.
- frontmatter 의 YAML 이 해석되지 않으면 `paths` 가 없는 규칙처럼 매 세션 로드된다. `claude --debug` 로 오류를 본다.
- 사용자 규칙 `~/.claude/rules/` 는 모든 프로젝트에 적용되고 프로젝트 규칙보다 먼저 로드된다. 두 규칙이 충돌하면 Claude 가 어느 쪽을 따를지 알 수 없으므로 맞춰 둔다.
- 시작 때가 아니라 필요할 때 로드되는 파일(하위 디렉터리 `CLAUDE.md`, 경로 범위 규칙)에는 파일당 글자 수 한도가 있다. 200K 창은 40,000자다. 넘으면 앞부분만 받는다 (v2.1.309 이상).

### 1.8 어디에 둘까

```mermaid
flowchart TD
    Q["새 지시"] --> H{"예외 없이<br/>지켜야 하는가"}
    H -->|"예"| K["훅 또는 권한 거부 규칙"]
    H -->|"아니오"| A{"모든 세션에<br/>늘 필요한가"}
    A -->|"예"| S{"짧은가"}
    S -->|"예"| C["CLAUDE.md 에 직접"]
    S -->|"아니오"| D["가져오기나 paths 없는 규칙으로 정리<br/>(비용은 그대로) 또는 줄이기"]
    A -->|"아니오"| F{"특정 파일이나<br/>폴더에만 쓰는가"}
    F -->|"예"| R["paths 있는 규칙"]
    F -->|"아니오"| SK["스킬 (13회차)"]
```

다이어그램 설명: 반드시 지켜야 하는 규칙은 훅이나 권한 규칙으로 간다. 나머지는 필요한 빈도가 기준이다. 매 세션 필요하고 짧으면 `CLAUDE.md`, 특정 경로에만 필요하면 경로 범위 규칙, 가끔 쓰는 절차는 스킬이다.

### 1.9 AGENTS.md 와의 관계

**`AGENTS.md`**(여러 AI 코딩 도구가 함께 읽도록 만든 프로젝트 지시 파일)는 Claude Code v2.1.277 이상에서 직접 읽는다. 기본값에서는 아래 세 파일이 작업 디렉터리나 위쪽에 **없을 때만** 읽는다. 세 파일은 `CLAUDE.md`, `.claude/CLAUDE.md`, `CLAUDE.local.md` 다. `~/.claude/CLAUDE.md`, 관리 정책 `CLAUDE.md`, `.claude/rules/` 는 세어지지 않는다.

- `CLAUDE.local.md` 하나만 만들어도 `AGENTS.md` 가 읽히지 않는다.
- 둘을 함께 쓰는 가장 쉬운 방법은 `CLAUDE.md` 에 `@AGENTS.md` 한 줄을 적는 것이다. 이 저장소가 쓰는 방식이다.
- `/config` 의 **Project instructions** 값을 `claude-md-and-agents-md` 로 바꿔도 된다. 기본값은 `claude-md-or-agents-md` 다.
- `AGENTS.local.md`, `AGENTS.override.md`, `.agents/` 아래 파일은 읽지 않는다.

### 1.10 자동 메모리와 /memory

자동 메모리는 사람이 쓰지 않아도 Claude 가 세션을 넘어 지식을 쌓는 장치다. 로컬 세션에서는 기본으로 켜져 있다.

| `type` | 담는 내용 |
|---|---|
| `user` | 사용자의 역할, 전문성, 작업 선호 |
| `feedback` | 사용자가 고쳐 준 내용과 확인해 준 접근 방식 |
| `project` | 코드와 git 기록에 없는 진행 중인 일, 마감, 결정 |
| `reference` | 이슈 트래커나 대시보드처럼 프로젝트 밖 정보의 위치 |

코드에서 알 수 있는 내용과 `CLAUDE.md` 에 이미 있는 내용은 저장하지 않는다. 저장 위치와 로드 규칙은 다음과 같다.

```text
~/.claude/projects/<project>/memory/
├── MEMORY.md           # 색인. 한 줄에 메모리 하나. 세션 시작 때 로드
├── user_role.md        # 주제 파일. Claude 가 필요할 때 읽음
└── feedback_testing.md
```

- `<project>` 는 git 저장소로 정해져 같은 저장소의 worktree 와 하위 디렉터리가 하나를 공유한다. 저장한 기기에만 있다.
- `MEMORY.md` 의 첫 200줄 또는 25KB 중 먼저 닿는 쪽까지만 시작 때 들어간다. 주제 파일은 시작 때 들어가지 않는다. 그래서 색인은 한 줄 요약만 두고 내용은 주제 파일로 옮긴다.
- 세션 기록은 `cleanupPeriodDays` 가 지나면 지워지지만 메모리 파일은 정리 대상이 아니다.
- 끄는 방법은 세 가지다.
  - `/memory` 의 토글(`autoMemoryEnabled`)
  - 프로젝트 설정의 `"autoMemoryEnabled": false`
  - 환경 변수 `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`
- 저장 위치는 `autoMemoryDirectory` 로 바꾼다.
- 주 대화의 자동 메모리는 서브에이전트에 로드되지 않는다. 포크(대화 전체를 물려받는 서브에이전트)는 예외다([12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/)).

`/memory` 는 `CLAUDE.md` 와 `CLAUDE.local.md` 와 자동 메모리 폴더의 위치를 목록으로 보여 주고 편집기로 연다. 같은 화면에서 자동 메모리를 켜고 끈다.

대화로도 시킬 수 있다. "always use pnpm, not npm" 처럼 기억해 달라고 하면 자동 메모리에 저장된다. `CLAUDE.md` 에 넣으려면 "add this to CLAUDE.md" 라고 말한다. 팀이 지켜야 할 규칙은 `CLAUDE.md` 에 둔다. 자동 메모리는 저장한 기기에만 있어 동료에게 전해지지 않는다.

### 1.11 조직과 모노레포

여러 팀에 배포하는 조직은 관리 정책 `CLAUDE.md` 를 MDM 같은 도구로 기기에 배포한다. 관리 설정 `managed-settings.json` 의 `claudeMd` 키에 내용을 직접 넣어도 된다. 개발자는 `claudeMdExcludes` 로 관리 정책 `CLAUDE.md` 를 건너뛸 수 없다.

역할은 나눈다. 행동 안내(코드 스타일, 규정 안내)는 관리 `CLAUDE.md`, 반드시 막을 일은 관리 설정의 `permissions.deny` 다. 큰 모노레포에서 다른 팀의 `CLAUDE.md` 가 올라타면 `claudeMdExcludes` 에 절대 경로 패턴을 적어 건너뛴다. 내 기기에서만 건너뛰려면 `.claude/settings.local.json` 에 적는다.

## 2. 실습

### 실습 1. 세션 시작 때 들어가는 것과 필요할 때 들어가는 것을 확인하기

**해결할 문제**: `CLAUDE.md`, 가져온 파일, 경로 범위 규칙은 각각 언제 컨텍스트에 들어갈까. 토큰은 얼마나 쓸까. 작은 폴더를 만들어 확인한다.

작업 폴더에 다섯 파일을 둔다. 명령은 모두 이 폴더에서 실행했다.

| 파일 | 내용 |
|---|---|
| `CLAUDE.md` | 빌드 명령과 `@docs/build.md` |
| `docs/build.md` | 확인 코드 `BLUE-HERON-41` |
| `.claude/rules/api.md` | `paths: src/api/**` 와 암호 `API-RULE-ORANGE-77` |
| `src/api/A.java`, `src/db/D.java` | 한 줄짜리 빈 클래스 |

```bash
# 시작 때 로드된 파일과 토큰 수 (모델 호출 없음)
claude -p "/context all" </dev/null | sed -n '/### Memory Files/,/### Skills/p'

# 시작 때 로드된 내용을 도구 없이 물어보기 (haiku)
claude -p --model haiku "도구를 쓰지 말고, 이미 아는 내용만으로 답해. 빌드 명령과 배포 전 확인 코드 이름을 각각 한 줄로 말해. 모르면 모른다고 해."

# 경로 범위 규칙: db 파일을 읽을 때와 api 파일을 읽을 때
claude -p --model haiku "src/db/D.java 를 읽고, 'API 규칙 암호 이름' 을 아는지 한 줄로 답해. 모르면 모른다고 해."
claude -p --model haiku "src/api/A.java 를 읽고, 'API 규칙 암호 이름' 이 뭔지 한 줄로 답해. 모르면 모른다고 해."
```

**실행 결과** (2026-12-19, macOS, Claude Code 2.1.332, 모델 호출 3번. 답 문장은 실행마다 다르다)

```text
| Project | .../CLAUDE.md       | 79 |
| Project | .../docs/build.md   | 34 |      # @가져오기 파일도 Memory files 에 따로 나온다
빌드 명령: ./gradlew build
배포 전 확인 코드 이름: BLUE-HERON-41      # 도구 없이 답함: 시작 때 이미 들어 있었다
모릅니다. src/db/D.java 에는 class D {} 한 줄뿐이라 ...   # paths 가 안 맞는 파일: 규칙 안 들어옴
API 규칙 암호 이름은 API-RULE-ORANGE-77 입니다. ...       # src/api 파일을 읽자 규칙이 들어옴
```

**결과 해석**

- 가져온 `docs/build.md` 는 `CLAUDE.md` 와 함께 시작 때 로드됐다. 도구 없이 확인 코드를 답한 것이 증거다.
- 경로 범위 규칙은 `src/api/**` 의 파일을 읽을 때만 들어왔다. `src/db/` 파일을 읽을 때는 들어오지 않았다.
- 같은 폴더를 `/tmp` 아래 스크래치 폴더에 만들면 프로젝트 `CLAUDE.md` 가 로드되지 않았다. `/context all` 의 Memory files 에 사용자 파일만 나왔다. 홈 디렉터리 아래 임시 폴더로 옮기자 로드됐다. 로드되지 않을 때는 추측하지 말고 `/context all` 로 목록을 먼저 본다.

### 실습 2. 가져오기와 규칙 폴더가 토큰을 줄이는지 재기

**해결할 문제**: 200줄짜리 `CLAUDE.md` 를 쪼개면 토큰이 줄까. 같은 197줄 규칙을 네 가지 배치로 두고 `/context all` 의 Memory files 를 비교한다(모델 호출 없음).

| 배치 | Memory files 의 프로젝트 토큰 |
|---|---|
| A. 기본 파일 (`CLAUDE.md` 3줄, 가져오기 1개) | 79 + 34 |
| B. 198줄을 `CLAUDE.md` 하나에 | 9.3k |
| C. 같은 내용을 `@docs/a.md`, `@docs/b.md` 둘로 쪼개 가져옴 | 33 + 4.7k + 4.6k = 약 9.3k |
| D. 같은 내용을 `paths: src/api/**` 규칙 파일로 옮김 | 18 (규칙은 시작 때 0) |

**결과 해석**

- B 와 C 의 합계가 같다. 가져오기는 정리일 뿐 토큰을 줄이지 못한다.
- D 는 시작 때 토큰이 들지 않는다. `src/api` 파일을 다루는 순간에만 들어온다. 앞 실습의 동작과 맞는다.
- 9.3k 는 요청마다 입력에 실린다. [03회차](/tech-blog/post/0156-ai-practice-token-context-window-cost/)의 비용 계산에 그대로 곱해지는 양이다.

## 3. 실무 요령과 자주 하는 실수

| 증상 | 원인 | 해결 |
|---|---|---|
| `CLAUDE.md` 를 가져오기로 쪼갰는데 토큰이 그대로다 | 가져온 파일이 함께 로드된다 | 일부 경로에만 필요한 내용은 `paths` 규칙으로 옮긴다 |
| `.claude/CLAUDE.md` 의 `@docs/build.md` 가 로드되지 않는다 | 상대 경로가 `.claude/` 기준으로 풀린다 | `@../docs/build.md` 로 고친다 |
| `@~/rules.md` 내용이 반영되지 않는다 | 외부 가져오기 승인을 거절해 꺼졌다 | 사용자 `CLAUDE.md` 에서 가져오거나 `~/.claude/rules/` 에 둔다 |
| 규칙 파일의 `description` 이 효과가 없다 | 규칙 파일에서 읽는 필드는 `paths` 하나다 | 다른 필드를 지우고 본문 문장으로 쓴다 |
| 경로 범위 규칙이 매 세션 로드된다 | frontmatter YAML 해석 오류 | `claude --debug` 로 오류를 확인한다 |
| 세션 중에 `CLAUDE.md` 를 고쳤는데 모른다 | 세션 시작 때 한 번 읽는다 | `/clear`, `/compact`, 재시작 뒤 `/context all` 로 확인한다 |
| `AGENTS.md` 가 갑자기 안 읽힌다 | `CLAUDE.md` 나 `CLAUDE.local.md` 가 생겼다 | `@AGENTS.md` 로 가져오거나 Project instructions 값을 바꾼다 |
| 같은 규칙을 계속 놓친다 | 파일이 길어 묻혔거나, 강제가 필요한 규칙이다 | 줄이거나 훅과 권한 규칙으로 보낸다 |
| "pnpm 을 쓰라" 고 기억시켰는데 동료는 모른다 | 대화로 시킨 기억은 자동 메모리(내 기기 전용)에 들어간다 | "add this to CLAUDE.md" 로 `CLAUDE.md` 에 넣고 커밋한다 |
| 자동 메모리 색인 뒷부분을 모른다 | `MEMORY.md` 는 첫 200줄 또는 25KB 만 로드된다 | 색인은 한 줄 요약만 두고 내용은 주제 파일로 옮긴다 |
| `/compact` 뒤 대화로 준 지시가 사라졌다 | 대화는 요약으로 바뀐다 | 계속 지킬 지시는 `CLAUDE.md` 에 둔다 |
| `claudeMdExcludes` 로 회사 `CLAUDE.md` 를 못 뺀다 | 관리 정책 `CLAUDE.md` 는 제외할 수 없다 | 정상 동작이다. 내용은 관리 부서에 요청한다 |

운영 습관은 네 가지다.

- 팀 저장소의 프로젝트 `CLAUDE.md` 는 코드처럼 PR 로 바꾸고 리뷰한다. 기준은 "검증할 수 있는가" 와 "코드에서 알 수 있는 내용인가" 다.
- 개인 선호는 `~/.claude/CLAUDE.md` 나 `CLAUDE.local.md` 로 분리한다.
- 분기마다 `/doctor prompt-audit` 로 낡은 지시와 모순을 찾는다. 200줄을 넘기 시작하면 경로 범위 규칙과 스킬로 나눈다.
- 한 달에 한 번 `/memory` 로 자동 메모리를 읽고 틀린 줄을 지운다. 팀이 알아야 할 사실은 `CLAUDE.md` 로 옮긴다.

## 4. 이해 확인

1. 새 세션에서 Claude 가 어제 알려 준 빌드 명령을 모른다. `CLAUDE.md` 에 적으면 Claude 가 "배우는" 것인가?
   - 정답: 배우지 않는다. 모델은 요청 사이에 기억하지 않는다. Claude Code 가 세션마다 `CLAUDE.md` 내용을 입력에 넣어 보낼 뿐이다. 그래서 모든 요청에서 토큰을 쓴다.
2. 300줄 `CLAUDE.md` 를 `@` 가져오기로 100줄씩 셋으로 나눴다. 토큰은 어떻게 되는가? 토큰을 줄이려면 무엇을 쓰는가?
   - 정답: 그대로다. 가져온 파일이 함께 로드되기 때문이다. 일부 경로에만 필요한 내용은 `paths` 규칙으로, 가끔 쓰는 절차는 스킬로 옮긴다.
3. "운영 DB 에 절대 접속하지 않는다" 를 `CLAUDE.md` 에 적고 강조까지 붙였다. 충분한가?
   - 정답: 충분하지 않다. `CLAUDE.md` 는 맥락이라 준수가 보장되지 않는다. 예외가 없어야 하는 규칙은 거부 규칙이나 훅으로 강제한다.
4. 저장소에 `AGENTS.md` 만 있었는데 개인 메모용 `CLAUDE.local.md` 를 만들었다. 무슨 일이 생기는가?
   - 정답: `CLAUDE.local.md` 도 "`CLAUDE.md` 가 있다" 로 세어져 `AGENTS.md` 가 읽히지 않는다. `CLAUDE.md` 에 `@AGENTS.md` 를 적는다. 또는 Project instructions 값을 `claude-md-and-agents-md` 로 바꾼다.

## 5. 정리

- `CLAUDE.md` 는 세션마다 입력에 들어가는 글이다. 모델이 배우는 것이 아니고, 모든 요청에서 토큰을 쓴다.
- 위쪽 디렉터리의 파일은 시작 때 이어 붙고, 하위 디렉터리의 파일과 경로 범위 규칙은 일치하는 파일을 다룰 때 들어온다.
- 짧게(200줄 아래), 구체적으로, 코드에서 알 수 없는 것만 쓴다. `/init` 초안은 줄을 지워 다듬고 `/doctor prompt-audit` 로 점검한다.
- 가져오기는 정리 수단이고, 토큰을 줄이는 수단은 `paths` 규칙과 스킬이다. 강제가 필요한 규칙은 훅과 권한 규칙이다.
- 자동 메모리는 `MEMORY.md` 의 첫 200줄 또는 25KB 만 시작 때 들어가고 내 기기에만 있다. 팀 규칙은 `CLAUDE.md` 에 둔다.

## 6. 다음 회차

[10회차](/tech-blog/post/0163-ai-practice-context-management/) — 컨텍스트 관리: 넣을 것과 뺄 것. `CLAUDE.md` 도 컨텍스트 예산의 일부다. `/context`, `/compact`, `/clear`, `/rewind` 로 컨텍스트를 보고 줄이는 방법을 다룬다.

## 출처

확인일은 따로 적지 않은 경우 2026-11-14 (원본 34장, 35장 작성 시 확인) 이다.

- [Claude Code, How Claude remembers your project](https://code.claude.com/docs/en/memory.md) (2026-12-19 확인) — 위치 표, 로드 규칙, 가져오기(최대 4단계, 상대 경로 기준), 규칙 폴더와 `paths`, 자동 메모리(200줄 또는 25KB, `autoMemoryEnabled`), `AGENTS.md` 조건과 `/config` 값, `claudeMdExcludes`, `/doctor prompt-audit`, 시스템 프롬프트 뒤 사용자 메시지로 전달된다는 설명의 근거. 이번 확인에서 사용자 `CLAUDE.md` 위치에 `CLAUDE_CONFIG_DIR` 항목이 있고, `CLAUDE_CONFIG_DIR` 지정 시 v2.1.347 이상에서 `~/.claude` 의 지시 파일이 로드되지 않을 수 있다는 안내가 있음을 확인했다
- [Claude Code, Best practices for Claude Code](https://code.claude.com/docs/en/best-practices.md) — "Keep CLAUDE.md short", 비결정적 지시와 결정적 지시, 강조 표현과 훅 안내, `/init` 이후 줄을 지우는 일의 근거
- [Claude Code, Explore the context window](https://code.claude.com/docs/en/context-window.md) — 압축 뒤 `CLAUDE.md` 와 자동 메모리가 다시 로드된다는 근거
- [Claude Code, Commands](https://code.claude.com/docs/en/commands.md) — `/init`, `/memory`, `/context`, `/doctor` 설명의 근거
- [Anthropic Academy, Claude Code 101](https://academy.claude.com/courses/claude-code-101) — 수업 8 학습 목표 문구
- 실습 1, 2 직접 실행 결과 (2026-12-19, macOS, Claude Code 2.1.332, 모델 Haiku 3번 호출) — Memory files 목록과 토큰 수, 가져오기와 경로 범위 규칙의 로드 시점. `/tmp` 아래 폴더에서 프로젝트 `CLAUDE.md` 가 로드되지 않은 관찰은 이 환경에서만 확인했고 원인은 공식 문서에서 찾지 못했다

## 용어 정의

> 본문에 처음 나온 순서대로 정리했다. 정의 안에서 새로 등장한 용어는 끌어들인 항목 바로 아래에 들여 써서 추가했다. 새 용어가 더 나오지 않을 때까지 반복했다.

- **컨텍스트 창**(context window): 모델이 한 번의 요청에서 읽을 수 있는 입력의 범위다. 이 안에 `CLAUDE.md`, 대화, 도구 결과가 모두 들어간다.
  - **토큰**(token): 모델이 글을 처리하는 가장 작은 단위다. 비용과 컨텍스트 창 크기를 토큰 수로 센다.
- **`CLAUDE.md`**: Claude Code 가 세션 시작 때 읽어 모델 입력에 넣는 마크다운 지시 파일이다. 사용자가 쓰고 강제가 아니라 맥락으로 쓰인다.
  - **마크다운**(Markdown): `#` 제목과 `-` 목록 같은 기호로 서식을 표현하는 텍스트 형식이다.
- **자동 메모리**(auto memory): Claude 가 사용자의 교정과 선호를 바탕으로 스스로 적는 노트다. `~/.claude/projects/<project>/memory/` 에 저장된다.
- **worktree**(git worktree): 한 저장소의 여러 브랜치를 서로 다른 폴더에 동시에 꺼내 두는 git 기능이다.
- **비결정적 지시**(non-deterministic instruction): 모델이 읽고 무엇을 할지 스스로 판단하는 지시다. 프롬프트, `CLAUDE.md`, 스킬이 속하며 준수가 보장되지 않는다.
- **결정적 지시**(deterministic instruction): 모델의 판단과 상관없이 Claude Code 가 매번 적용하는 지시다. 훅, 거부 규칙, 관리 정책 설정이 속한다.
  - **훅**(hook): Claude Code 의 정해진 시점에 자동으로 실행되는 사용자 명령이다. [15회차](/tech-blog/post/0168-ai-practice-hooks-deterministic-control/)에서 다룬다.
- **규칙 폴더**(`.claude/rules/`): 주제별 지시 파일을 모아 두는 폴더다. frontmatter 의 `paths` 로 적용 범위를 정하면 일치하는 파일을 다룰 때만 로드된다.
  - **frontmatter**: 마크다운 파일 맨 위 `---` 두 줄 사이에 적는 설정 영역이다. YAML 형식을 쓴다.
  - **YAML**: 들여쓰기와 `키: 값` 형태로 설정을 적는 텍스트 형식이다.
- **`AGENTS.md`**: 여러 AI 코딩 도구가 함께 읽도록 만든 프로젝트 지시 파일이다. Claude Code 는 기본값에서 `CLAUDE.md` 가 없을 때만 읽는다.
- **`MEMORY.md`**: 자동 메모리 폴더의 색인 파일이다. 한 줄에 메모리 하나를 적고, 첫 200줄 또는 25KB 가 세션 시작 때 로드된다.
- **MDM**(Mobile Device Management): 회사가 직원 기기의 설정과 소프트웨어를 원격으로 관리하는 체계다. 관리 정책 `CLAUDE.md` 를 배포하는 데 쓴다.
- **모노레포**(monorepo): 여러 팀의 여러 프로젝트를 한 저장소에 모아 관리하는 방식이다.
