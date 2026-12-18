---
title: '서브에이전트로 컨텍스트 격리하기'
description: >-
  서브에이전트가 큰 읽기와 검색을 주 대화 밖에서 처리해 컨텍스트를 격리하는 방식을 정리한다. 기본 서브에이전트와 커스텀 서브에이전트 만드는 법, 같은 작업의 요청 크기 차이를 확인한다.
publishedAt: '2026-12-19'
updatedAt: '2026-12-19'
tags:
  - 'AI'
  - 'Claude Code'
  - 'Subagent'
status: published
reviewedAt: '2026-12-19'
sources:
  - 'https://code.claude.com/docs/en/sub-agents'
  - 'https://code.claude.com/docs/en/best-practices'
  - 'https://code.claude.com/docs/en/features-overview'
  - 'https://academy.claude.com/courses/claude-code-101'
---
# 서브에이전트로 컨텍스트 격리하기

> AI 실무 학습 12 / 17, 파트 3. 토큰을 아끼고 정확하게 쓰기

## 0. 한눈에 보기

- **서브에이전트**(subagent: 주 대화와 따로 자기 컨텍스트 창에서 일하고 결과 요약만 돌려주는 보조 에이전트)는 긴 출력을 주 대화 밖에 둔다. 읽은 파일과 검색 결과가 주 대화에 쌓이지 않는다.
- 서브에이전트는 토큰을 줄이는 장치가 아니다. 서브에이전트도 자기 요청을 보내고, 같은 사용량 한도에 들어간다. 얻는 것은 병렬 처리, 긴 출력 격리, 작성 과정을 보지 않은 검토자, 도구 제한이다.
- 기본으로 Explore(읽기 중심 탐색), Plan(계획 모드 조사), general-purpose(탐색과 수정)가 들어 있다. Claude 가 알아서 고른다.
- 커스텀 서브에이전트는 `.claude/agents/` 나 `~/.claude/agents/` 의 마크다운 파일 하나다. 머리말(frontmatter)에 `name`, `description`, `tools`, `model` 을 쓴다. 본문은 시스템 프롬프트가 된다.
- 비용을 줄이는 방법은 `model: haiku` 지정, 짧은 요약 요청, 읽기 전용 도구 제한이다. 실습에서는 큰 로그를 서브에이전트가 읽게 해서 주 대화의 크기가 달라지는 모습을 직접 쟀다.

## 1. 핵심 개념

### 1.1 서브에이전트는 따로 일하고 요약만 돌려준다

Claude 가 읽은 파일, 실행한 명령의 출력, 검색 결과는 모두 **컨텍스트 창**(context window: 모델이 한 번의 요청에서 볼 수 있는 입력 전체의 크기)에 남는다. [01회차](/tech-blog/post/0154-ai-practice-ai-llm-model-basics/)에서 본 대로 모델은 기억하지 않으므로, 남은 내용은 이후 모든 요청에 다시 실린다. 한 번 보고 버릴 출력도 세션이 끝날 때까지 자리를 차지한다.

서브에이전트는 출력이 쌓이는 현상을 구조로 푼다. 공식 문서는 곁가지 작업이 다시 볼 일 없는 검색 결과, 로그, 파일 내용으로 주 대화를 채울 때 서브에이전트를 쓰라고 적었다.

```mermaid
sequenceDiagram
    participant U as 사용자
    participant M as 주 대화 Claude
    participant S as 서브에이전트
    U->>M: 토큰 갱신 흐름을 조사해 줘
    M->>S: 위임 메시지 (작업 요약)
    Note over S: 자기 컨텍스트 창에서<br/>파일 20개 읽기, grep 10회
    S-->>M: 결과 요약 (짧은 보고)
    Note over M: 주 컨텍스트에는<br/>위임 메시지와 요약만 남음
    M->>U: 요약을 바탕으로 답변
```

다이어그램 설명: 주 대화의 Claude 가 **위임 메시지**(delegation message: 일을 넘길 때 쓰는 작업 설명)를 써서 서브에이전트를 띄운다. 파일 읽기와 검색은 서브에이전트의 컨텍스트에만 남는다. 주 대화로는 짧은 요약만 돌아온다.

Claude 가 서브에이전트를 띄울 때 쓰는 도구는 **Agent 도구**(Agent tool: 서브에이전트를 띄워 일을 맡기는 Claude Code 내장 도구)다. 공식 문서는 서브에이전트가 돕는 일을 다섯 가지로 정리한다.

| 이점 | 뜻 | 토큰과의 관계 |
|---|---|---|
| 맥락 보존 | 탐색과 구현을 주 대화 밖에서 처리 | 주 대화가 안 커져 이후 요청마다 다시 보내는 양이 줄어든다 |
| 제약 강제 | 쓸 수 있는 도구를 제한 | 읽기만 하는 검토자를 만들 수 있다 |
| 설정 재사용 | 사용자 범위 서브에이전트를 여러 프로젝트에서 사용 | 같은 지시를 매번 입력하지 않는다 |
| 행동 특화 | 특정 분야에 맞춘 시스템 프롬프트 | 짧고 정확한 요약을 돌려주게 쓸 수 있다 |
| 비용 조절 | Haiku 같은 빠르고 싼 모델로 일을 보냄 | 단가가 낮은 모델에 맡긴다 |

### 1.2 시작할 때 받는 것과 받지 못하는 것

포크가 아닌 일반 서브에이전트는 빈 컨텍스트에서 시작한다. 주 대화의 기록, 이미 읽은 파일, 이미 호출한 스킬을 보지 못한다.

| 받는 것 | 내용 | 예외 |
|---|---|---|
| 시스템 프롬프트 | 서브에이전트 자신의 프롬프트와 작업 폴더 같은 환경 정보 | Claude Code 기본 시스템 프롬프트는 받지 않는다 |
| 위임 메시지 | Claude 가 일을 넘기며 쓴 작업 설명 | 서브에이전트가 받는 유일한 작업 정보다 |
| CLAUDE.md | 주 대화가 읽는 모든 단계의 CLAUDE.md | Explore 와 Plan 은 건너뛴다. `omitClaudeMd: true` 를 쓰면 관리 정책 파일만 읽는다 |
| git 상태 | 시작할 때 읽은 저장소 스냅샷 | Explore 와 Plan 은 건너뛴다 |
| 미리 넣은 스킬 | 정의의 `skills` 필드에 적은 스킬의 전체 내용 | 기본 서브에이전트는 미리 넣지 않는다 |

받지 못하는 것은 주 대화 기록, 출력 스타일, 주 대화의 자동 메모리다. 서브에이전트가 반드시 알아야 할 사실(예: `vendor/` 폴더는 무시한다)은 위임 메시지에 다시 적는다. Explore 와 Plan 은 CLAUDE.md 를 받지 않으므로 특히 그렇다.

### 1.3 기본 서브에이전트

Claude Code 에는 서브에이전트가 처음부터 들어 있다. 모두 주 대화의 권한 규칙을 물려받는다.

| 이름 | 모델 | 도구 | 쓰이는 때 |
|---|---|---|---|
| Explore | 주 대화의 모델 (Fable 일 때는 연결 방식에 따라 `opus` 별칭의 모델) | Bash 와 MCP 도구는 있고 Edit, Write, NotebookEdit 은 없다 | 바꾸지 않고 코드베이스를 찾거나 이해할 때 |
| Plan | 주 대화에서 물려받음 | Explore 와 같음 | 계획 모드에서 계획을 내기 전 조사할 때 |
| general-purpose | 주 대화의 모델 (모델 결정 순서를 따름) | 서브에이전트가 쓸 수 있는 모든 도구 | 탐색과 수정이 모두 필요하거나, 여러 단계가 서로 의존할 때 |
| claude, statusline-setup, claude-code-guide, web-fetch | claude 는 자체 모델 없음, statusline-setup 은 Sonnet, claude-code-guide 와 web-fetch 는 Haiku | 목적별 | 맞는 에이전트가 없는 일, 상태 표시줄 설정, Claude Code 기능 질문, 웹 페이지 읽기 |

Explore 는 철저함 수준을 요청에 따라 고른다. 특정 대상 찾기는 quick, 균형 잡힌 탐색은 medium, 포괄 분석은 very thorough 다. 사용자나 프로젝트에 `Explore` 라는 이름의 서브에이전트를 직접 만들면 기본 Explore 를 덮어쓴다. `model: haiku` 로 정의하면 탐색을 더 싼 모델로 돌릴 수 있다.

기본 서브에이전트를 막는 방법은 다음과 같다.

| 하고 싶은 일 | 방법 |
|---|---|
| 특정 서브에이전트만 막기 | `permissions.deny` 에 `Agent(Explore)` 추가 |
| 모든 서브에이전트 위임 막기 | `permissions.deny` 에 `Agent` 추가 |
| Explore 와 Plan 만 없애기 | 환경 변수 `CLAUDE_CODE_DISABLE_EXPLORE_PLAN_AGENTS=1` |
| 비대화형 모드와 Agent SDK 에서 기본 서브에이전트 모두 없애기 | 환경 변수 `CLAUDE_AGENT_SDK_DISABLE_BUILTIN_AGENTS=1` |

### 1.4 포그라운드, 백그라운드, 포크

서브에이전트는 두 방식으로 돈다. **포그라운드**(foreground: 끝날 때까지 주 대화를 멈추고 기다리는 실행)와 **백그라운드**(background: 주 대화와 동시에 따로 진행되는 실행)다. 아무것도 설정하지 않으면 Claude 가 주 대화에서 띄운 서브에이전트는 백그라운드로 시작한다. 결과는 끝난 뒤 알림으로 도착한다.

백그라운드 서브에이전트는 MCP 도구를 모두 유지하지만 내장 도구는 정해진 묶음만 남는다. 같은 정의라도 포그라운드와 백그라운드에서 쓸 수 있는 도구가 다를 수 있다. 서브에이전트는 사용자에게 직접 질문하지 못한다. 권한이 필요하면 주 세션에 이름과 함께 승인 요청이 뜬다.

**포크**(fork: 지금까지의 대화 전체를 물려받아 시작하는 서브에이전트)는 일반 서브에이전트와 다르다.

| 비교 | 포크 | 일반 서브에이전트 |
|---|---|---|
| 맥락 | 대화 기록 전체 | Claude 가 넘긴 프롬프트로 시작하는 새 컨텍스트 |
| 시스템 프롬프트와 도구 | 주 대화와 같음 | 서브에이전트 정의 파일에서 옴 |
| 모델 | 주 대화와 같음 | 모델 결정 순서(1.8절)를 따름 |
| **프롬프트 캐시**(prompt cache: 같은 앞부분을 다시 계산하지 않고 재사용해 비용을 줄이는 장치) | 주 대화와 공유 | 따로 만듦 |
| 돌아오는 것 | 최종 결과만 | 최종 결과만 |

포크는 시스템 프롬프트와 도구가 주 대화와 같아서 첫 요청부터 캐시를 재사용한다. 같은 맥락이 필요한 일에는 새 서브에이전트보다 싸다. 캐시 원리는 [11회차](/tech-blog/post/0164-ai-practice-prompt-caching/)에서 다룬다. 포크 모드는 설정을 바꾸지 않으면 켜져 있어서 Claude 가 곁가지 작업을 스스로 포크로 보낸다. 직접 띄우려면 `/subtask` 뒤에 작업을 적는다. `/fork` 는 다르다. 현재 대화를 새 백그라운드 세션으로 복사한다.

한도도 있다. 서브에이전트 아래 서브에이전트는 주 대화 아래 세 단계까지다(`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`). 동시 실행은 한 세션에서 20개까지다(`CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`).

### 1.5 토큰 관점: 무엇을 얻고 무엇을 내는가

공식 문서 Best practices 의 "Know what subagents cost" 절은 장단을 한 표로 보여 준다.

| 얻는 것 | 내는 것 |
|---|---|
| 독립된 일을 동시에 처리해 전체가 빨리 끝남 | 서브에이전트마다 자기 요청을 보내므로 토큰을 더 쓴다 |
| 전체 테스트 실행, 넓은 검색 같은 긴 출력을 주 대화 밖에 둠 | 새 서브에이전트는 이미 아는 맥락을 다시 모아야 해서 더 느릴 수 있다 |
| 코드 작성 과정을 보지 않은 검토자 | 같은 모델이나 더 작은 모델이 같은 일을 하므로 답이 더 똑똑해지지 않는다 |
| 주 세션보다 적은 도구로 일하게 함 | |

같은 문서의 "What you can stop doing" 표는 옛 조언 두 가지를 접으라고 한다. 컨텍스트 창을 지키려고 서브에이전트를 쓰는 일과, 더 좋은 답을 얻으려고 서브에이전트에 맡기는 일이다. 현재 모델은 창이 크고 자동 압축이 있어서 창이 모자라는 일은 드물다. 서브에이전트는 병렬 작업, 시끄러운 출력 격리, 독립 검토에 여전히 좋지만 모두 토큰이 더 든다.

그래서 12회차의 결론은 "주 대화를 작게 유지하는 대가로 토큰을 더 쓸 수 있다" 이다. 비용을 줄이는 방법을 공식 문서는 네 가지로 든다.

| 방법 | 설정 |
|---|---|
| 단순한 일은 싼 모델로 | 서브에이전트 정의에 `model: haiku` |
| 짧은 요약을 돌려 달라고 요청 | 본문에 "표 하나, 로그 줄 인용 금지" 처럼 쓴다 |
| 종류별 사용량 확인 | `/usage` (Pro, Max, Team, Enterprise 등) |
| 검토자에게 읽기 도구만 | `tools: Read, Grep, Glob` |

캐시 수명은 구독에서 약 1시간, API 키나 클라우드 제공자에서 5분이다. 서브에이전트는 따로 바꾸지 않으면 5분이다. 프론트매터의 `experimental.cacheTtl` 로 `5m` 이나 `1h` 를 고를 수 있다.

### 1.6 주 대화와 서브에이전트 중 무엇을 쓸까

```mermaid
flowchart TD
    Q["이 일을 어떻게 처리할까"] --> A{"이미 대화에 있는<br/>내용을 묻는가"}
    A -->|"예"| BTW["/btw 로 질문"]
    A -->|"아니요"| B{"긴 출력, 도구 제한,<br/>독립 검토 중 하나가 필요한가"}
    B -->|"아니요"| MAIN["주 대화에서 처리"]
    B -->|"예"| C{"지금까지 대화 맥락이<br/>많이 필요한가"}
    C -->|"예"| FORK["포크 /subtask"]
    C -->|"아니요"| D{"파일 수정도 하는가"}
    D -->|"아니요, 읽기만"| EXP["Explore"]
    D -->|"예, 여러 단계"| GP["general-purpose 또는<br/>커스텀 서브에이전트"]
```

다이어그램 설명: 대화에 이미 있는 내용은 `/btw` 로 충분하다([10회차](/tech-blog/post/0163-ai-practice-context-management/)). 긴 출력이나 도구 제한이나 독립 검토가 필요 없으면 주 대화가 빠르고 싸다. 필요하다면 맥락이 많이 필요한지, 수정이 필요한지로 갈린다.

주 대화가 맞는 일은 자주 주고받으며 다듬는 일, 여러 단계가 맥락을 많이 공유하는 일, 빠르고 좁은 수정이다. 서브에이전트가 맞는 일은 세 가지다. 주 컨텍스트에 필요 없는 긴 출력이 나오는 일, 도구나 권한을 강제하고 싶은 일, 스스로 완결되어 요약으로 돌려줄 수 있는 일이다.

한 가지 더 있다. 서브에이전트는 사용자가 직접 보지 않은 파일과 웹 페이지를 읽는다. 읽은 내용에 주 대화를 노린 지시문이 섞일 수 있다. Claude Code 는 서브에이전트의 최종 보고를 Claude 가 읽기 전에 검사한다. 보고 안의 지시는 사용자의 권한이 없는 서브에이전트의 말이라고 표시한다.

### 1.7 커스텀 서브에이전트 파일과 위치

기본 서브에이전트로 부족하면 직접 만든다. 같은 지시를 매번 타이핑하면 조건을 빠뜨린다. "코드는 고치지 마" 를 빠뜨리면 서브에이전트가 파일을 만들 수도 있다. 쓰기 도구를 주지 않으면 수정 금지를 지시가 아니라 구조로 지킨다.

서브에이전트 파일은 마크다운 하나다. 위쪽이 **frontmatter**(머리말: 파일 맨 위에 `---` 두 줄 사이에 쓰는 YAML 설정)이고 아래쪽 본문이 시스템 프롬프트다.

```markdown
---
name: code-reviewer
description: Reviews code for quality and best practices
tools: Read, Glob, Grep
model: sonnet
---

You are a code reviewer. When invoked, analyze the code and provide
specific, actionable feedback on quality, security, and best practices.
```

규칙 두 가지를 지킨다. 여는 `---` 는 파일의 첫 줄이어야 한다. 아니면 Claude Code 는 문서 파일로 보고 건너뛴다. 여러 단어 필드는 `maxTurns`, `disallowedTools` 처럼 **카멜 표기**(camelCase: 첫 단어는 소문자, 이어지는 단어의 첫 글자는 대문자로 붙여 쓰는 표기)를 지킨다. 모르는 필드는 오류 없이 무시되므로 `maxturns` 로 쓰면 조용히 적용되지 않는다.

같은 이름이 여러 곳에 있으면 우선순위가 높은 위치를 쓴다.

| 우선순위 | 위치 | 범위 |
|---|---|---|
| 1 | 관리 정책(managed settings) | 조직 전체 |
| 2 | `--agents` CLI 플래그 (JSON) | 현재 세션만 |
| 3 | `.claude/agents/` | 현재 프로젝트. 버전 관리에 넣어 팀이 공유 |
| 4 | `~/.claude/agents/` | 내 모든 프로젝트 |
| 5 | 플러그인의 `agents/` 폴더 | 플러그인을 켠 곳. 이름 앞에 `플러그인:` 이 붙음 |

프로젝트 폴더는 작업 폴더에서 저장소 루트까지 올라가며 모두 읽고, 같은 이름이면 작업 폴더에 가까운 쪽이 이긴다. 두 폴더는 하위 폴더까지 읽는다. 서브에이전트를 구분하는 값은 `name` 뿐이다. [13회차](/tech-blog/post/0166-ai-practice-skills-plugins-marketplace/)에서 볼 스킬은 반대로 개인이 프로젝트를 이긴다. 플러그인에서 온 서브에이전트는 보안상 `hooks`, `mcpServers`, `permissionMode` 필드를 무시한다. 파일이 바뀌면 몇 초 안에 다음 위임부터 반영된다.

### 1.8 frontmatter 필드와 모델 결정 순서

필수는 `name` 과 `description` 뿐이다.

| 묶음 | 필드 | 뜻 | 생략하면 |
|---|---|---|---|
| 정체 | `name` | 고유 식별자. 256자 이하 | 파일을 건너뜀 |
| 정체 | `description` | Claude 가 언제 맡길지 판단하는 설명 | 파일을 건너뜀 |
| 도구 | `tools` | 허용 목록. 쉼표 문자열이나 YAML 목록 | 쓸 수 있는 도구를 모두 물려받음 |
| 도구 | `disallowedTools` | 뺄 도구. `tools` 보다 먼저 적용 | 빼는 도구 없음 |
| 도구 | `mcpServers`, `skills` | 서브에이전트 하나만 쓰는 MCP 서버, 미리 넣을 스킬 | 주 대화의 MCP 도구, 미리 넣는 스킬 없음 |
| 실행 | `model` | `sonnet`, `opus`, `haiku`, `fable`, 전체 모델 ID, `inherit` | 모델 결정 순서를 따름 |
| 실행 | `effort` | `low`, `medium`, `high`, `xhigh`, `max` | 세션 노력 수준 |
| 실행 | `maxTurns` | 멈추기 전까지 최대 턴 수 | 공식 문서에 기본값이 적혀 있지 않음 |
| 실행 | `permissionMode` | `default`, `acceptEdits`, `auto`, `dontAsk`, `bypassPermissions`, `plan` | 주 대화 모드 |
| 실행 | `background`, `isolation` | 항상 백그라운드, 임시 git worktree 에서 실행 | 기본 동작 |
| 맥락 | `memory`, `omitClaudeMd`, `hooks` | 기억 폴더, CLAUDE.md 제외, 서브에이전트 전용 훅([15회차](/tech-blog/post/0168-ai-practice-hooks-deterministic-control/)) | 없음 |
| 기타 | `color`, `initialPrompt`, `autoCompactWindow` | 표시 색, `--agent` 첫 입력, 자동 압축 창 | 기본값 |

몇 가지는 설명이 더 필요하다.

- `tools` 를 생략하면 주 대화의 도구를 물려받지만 두 번 걸러진다. 모든 서브에이전트에서 `AskUserQuestion`, `EnterPlanMode` 같은 도구가 빠진다. 백그라운드 실행이면 내장 도구가 정해진 묶음으로 줄어든다.
- `disallowedTools: Bash(git push *)` 처럼 괄호로 범위를 적어도 Bash 도구 전체가 빠진다. 특정 명령만 막으려면 설정의 `permissions.deny` 를 쓴다.
- `memory` 를 켜면 `Read`, `Write`, `Edit` 도구가 자동으로 켜진다. 읽기 전용으로 만들려던 서브에이전트가 쓰기 도구를 얻는다.
- `skills` 는 스킬을 쓸 수 있게 하는 필드가 아니라 전체 내용을 미리 넣는 필드다.

모델은 아래 순서에서 처음 값이 있는 곳으로 정해진다.

```mermaid
flowchart TD
    A["1. 호출할 때 Claude 가 넘긴<br/>model 매개변수 (별칭만 가능)"] -->|"없으면"| B["2. 정의의 model 필드<br/>(inherit 포함)"]
    B -->|"없으면"| C["3. 환경 변수<br/>CLAUDE_CODE_SUBAGENT_MODEL"]
    C -->|"없으면"| D["4. 주 대화의 모델"]
```

다이어그램 설명: 위에서 아래로 확인하다가 값이 있는 곳에서 멈춘다. 사용자가 "haiku 로 돌려" 라고 요청하면 1번이 정의의 `model` 보다 먼저 적용된다. `CLAUDE_CODE_SUBAGENT_MODEL` 만으로는 Explore 와 Plan 의 모델이 바뀌지 않는다. 모든 서브에이전트를 한 모델로 강제하려면 `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` 을 함께 둔다. 서브에이전트의 컨텍스트 창 크기는 부모가 아니라 서브에이전트 자신의 모델이 정한다.

권한 모드는 주 대화가 먼저 정한다. 주 대화가 `bypassPermissions`, `acceptEdits`, auto 모드이면 서브에이전트도 같은 모드다. `plan` 이면 계획 모드를 유지한다. `permissionMode` 는 주 대화보다 더 조심스럽게 만들 때 쓴다.

### 1.9 부르는 방법

Claude 가 서브에이전트를 고르는 근거는 요청 내용과 `description` 이다. 그러므로 `description` 은 소개글이 아니라 **라우팅 규칙**(routing rule: 여러 후보 중 어디로 보낼지 정하는 기준)으로 쓴다. 무엇을 하는지와 언제 쓰는지를 함께 적고, 서브에이전트 하나만 골라지게 구체적으로 쓴다. Claude 가 먼저 맡기게 하려면 "use proactively" 같은 문구를 넣는다. 모든 설명의 합이 15,000 토큰을 넘으면 시작할 때 경고가 뜬다.

| 방법 | 쓰는 법 | 보장 |
|---|---|---|
| 자연어 | "log-counter 서브에이전트로 세어 줘" | 대개 맡기지만 보장은 아님 |
| `@` 멘션 | `@` 를 치고 목록에서 고름 | 지목한 서브에이전트가 반드시 실행됨 |
| 세션 전체 | `claude --agent <이름>` 또는 설정의 `agent` 키 | 주 대화가 지정한 서브에이전트의 도구 제한과 모델을 가짐 |

끝난 서브에이전트에게 이어서 일을 시키려면 Claude 에게 "아까 하던 일을 이어서 해 줘" 라고 요청한다. Claude 는 `SendMessage` 도구로 서브에이전트를 깨운다. 이어 쓴 서브에이전트는 앞선 도구 호출과 결과를 모두 유지한다. 단 Explore 와 Plan 은 한 번 쓰고 끝나서 이어 쓸 수 없다.

## 2. 실습

### 실습 1. 큰 로그를 서브에이전트가 읽게 하고 주 대화의 크기를 재 보기

**해결할 문제**: 서브에이전트가 긴 읽기를 정말 주 대화 밖에 둘까. 약 60KB 짜리 로그 3개에서 ERROR 코드별 건수를 세게 하고, 주 대화의 마지막 요청 크기를 비교한다.

준비한 것은 스크래치 폴더의 로그 3개(app1 4건, app2 9건, app3 0건의 ERROR)와 서브에이전트 파일 하나다. 모든 `claude -p` 호출은 `--model haiku` 로 돌렸다. `--setting-sources project,local` 로 사용자 설정은 뺐다.

```markdown
---
name: log-counter
description: Counts ERROR lines per error code in log files and returns a short table. Use when a task needs facts from large log files that the main conversation will not read again.
tools: Read, Grep
model: haiku
---

You read the log files you are told to read.
Count the ERROR lines per `code=` value for each file.
Return only a table with columns file, code, count, plus one line naming any file with no ERROR.
Do not paste log lines in the answer.
```

```bash
# A. 주 대화가 직접 읽기 (Agent 도구 금지)
claude -p --model haiku --output-format json --setting-sources project,local \
  --strict-mcp-config --permission-mode dontAsk \
  --allowedTools "Read,Grep" --disallowedTools "Agent" -- \
  "logs/app1.log, logs/app2.log, logs/app3.log 를 Read 도구로 각각 통째로 읽고, 파일별 ERROR 코드별 건수를 표로만 답해라."

# B, C. 서브에이전트에게 맡기기 (같은 명령을 두 번 실행)
claude -p --model haiku --output-format json --setting-sources project,local \
  --strict-mcp-config --permission-mode dontAsk --allowedTools "Read,Grep,Agent" -- \
  "log-counter 서브에이전트에 logs/app1.log, logs/app2.log, logs/app3.log 의 파일별 ERROR 코드별 건수를 맡기고, 받은 표만 답해라. 직접 로그를 읽지 마라."
```

주 대화의 요청 크기는 세션 기록(JSONL)에서 구했다. 마지막 assistant 메시지 `usage` 의 `input_tokens` 와 두 캐시 항목을 더했다. 서브에이전트 기록은 `<세션 ID>/subagents/agent-*.jsonl` 에 따로 저장되어 있었다.

**실행 결과** (2026-12-19, macOS, Claude Code 2.1.332, Haiku. 토큰과 비용은 실행마다 다르다)

| 실행 | 주 대화 첫 요청 | 주 대화 마지막 요청 | 서브에이전트 마지막 요청 | 도구 호출 | 총 비용 |
|---|---|---|---|---|---|
| A. 직접 읽기 | 약 32,400 | 약 132,800 | 없음 | 주 대화 Read 6회 | 약 $0.062 |
| B. 서브에이전트 | 약 35,800 | 약 36,700 | 측정하지 않음 | 주 대화 Agent 1회, 서브에이전트 Grep 4회 | 약 $0.005 |
| C. 서브에이전트 (B 와 같은 명령) | 약 35,800 | 약 37,400 | 약 71,800 | 주 대화 Agent 1회, 서브에이전트 Grep 4회와 Read 3회 | 약 $0.013 |

세 실행 모두 건수가 맞았다. app1 은 PaymentTimeout 4, app2 는 StockShortage 7 과 PaymentTimeout 2, app3 는 0 이다.

**결과 해석**

- 주 대화의 크기가 달라졌다. A 는 로그를 읽는 동안 요청이 약 32,400 에서 약 132,800 토큰으로 커졌다. B 와 C 는 약 35,800 에서 약 37,000 안팎에 머물렀다. 로그 내용은 서브에이전트의 컨텍스트에만 남았다. C 의 서브에이전트 요청은 약 71,800 까지 커졌다.
- 이후 대화가 계속되면 A 의 약 132,800 토큰이 요청마다 다시 실린다. B 와 C 는 그렇지 않다. 격리의 이득은 여기에서 나온다.
- 같은 정의와 같은 명령인데 B 는 Grep 만 쓰고 C 는 Read 도 썼다. 비용이 약 2.7배 달랐다. 서브에이전트 본문에 "통째로 읽지 말고 Grep 으로 센다" 처럼 방법을 적으면 격리와 절약을 함께 얻는다. 모델이 읽는 방법을 고르게 두면 실행마다 달라진다.
- 실행 결과에서는 A 의 총 비용이 가장 컸다. 일곱 턴 동안 커지는 문맥을 반복해서 보냈기 때문이다. 서브에이전트가 항상 싸다는 뜻은 아니다. 1.5절의 표대로 서브에이전트마다 자기 요청을 보내므로 일이 짧으면 더 들 수 있다. 값은 한 번씩 잰 결과다.
- 서브에이전트의 모델은 `<세션 ID>/subagents/agent-*.meta.json` 의 `model` 에 기록되어 있었다. 주 대화도 Haiku 였으므로 `model: haiku` 지정의 효과는 실습 1 로 구분하지 못했다.

모델 호출은 3번이다. 실습 뒤 세션 기록 폴더를 지웠다.

## 3. 실무 요령과 자주 하는 실수

| 증상 | 원인 | 해결 |
|---|---|---|
| 서브에이전트를 썼는데 토큰이 더 나왔다 | 서브에이전트마다 자기 요청을 보내고 맥락을 다시 모은다 | 긴 출력이 나오는 일에만 쓴다. 짧은 수정은 주 대화에서 한다 |
| 서브에이전트가 규칙을 모른다 | 주 대화 기록과 자동 메모리를 받지 못한다 | 필요한 규칙과 사실을 위임 메시지나 본문에 적는다 |
| 서브에이전트가 긴 보고를 돌려줘서 주 대화가 커진다 | 요약 형식을 정하지 않았다 | 본문에 "표 하나, 원문 인용 금지" 처럼 출력 형식을 정한다 |
| `maxturns` 같은 필드가 적용되지 않는다 | 모르는 필드는 오류 없이 무시된다 | 필드 이름을 표와 대조한다. `claude --debug` 로 확인한다 |
| 읽기 전용 검토자가 파일을 고쳤다 | `tools` 를 생략해 쓰기 도구를 물려받았거나 `memory` 를 켰다 | `tools: Read, Grep, Glob` 처럼 허용 목록을 쓴다 |
| 자동 위임이 일어나지 않는다 | `description` 이 모호하다 | 무엇을 하는지와 언제 쓰는지를 함께 적고 `@` 멘션으로 시험한다 |
| 쓸 필요 없는 일에 서브에이전트가 뜬다 | 위임은 Claude 의 판단이다 | `permissions.deny` 에 `Agent(이름)` 을 둔다 |
| 이어 하려는데 Explore 가 이어지지 않는다 | Explore 와 Plan 은 한 번 쓰고 끝난다 | general-purpose 나 커스텀 서브에이전트를 쓴다 |

## 4. 이해 확인

1. 실습 1 의 A 와 B 에서 주 대화 마지막 요청의 크기가 크게 달랐다. 이유를 한 문장으로 말해 보자.
   - 정답: A 는 로그 내용이 주 대화 컨텍스트에 쌓였고, B 는 로그를 서브에이전트가 읽어 주 대화에는 위임 메시지와 요약만 남았기 때문이다.
2. 서브에이전트를 쓰면 토큰 사용량이 항상 줄어드는가?
   - 정답: 아니다. 서브에이전트도 자기 요청을 보내고 같은 사용량 한도에 들어간다. 줄어드는 것은 주 대화의 크기다. 줄이려면 Haiku 지정, 짧은 요약 요청, 읽기 방식 지시를 함께 쓴다.
3. 같은 이름의 서브에이전트가 `~/.claude/agents/` 와 `.claude/agents/` 에 모두 있다. 어느 정의가 쓰이는가?
   - 정답: 프로젝트의 `.claude/agents/` 가 쓰인다. 우선순위는 관리 정책, `--agents`, 프로젝트, 사용자, 플러그인 순이다.
4. 서브에이전트 정의에 `model: haiku` 를 적었는데 사용자가 "opus 로 돌려" 라고 요청했다. 어느 모델이 쓰이는가?
   - 정답: opus 가 쓰인다. 호출할 때 Claude 가 넘기는 `model` 매개변수가 정의의 `model` 필드보다 먼저 적용된다.

## 5. 정리

- 서브에이전트는 자기 컨텍스트 창에서 일하고 요약만 돌려준다. 주 대화가 작게 유지되어 이후 요청마다 다시 보내는 양이 줄어든다.
- 토큰을 줄이는 장치가 아니라 격리, 병렬 처리, 독립 검토, 도구 제한의 이점을 사는 대신 토큰을 더 쓰는 도구다.
- 기본으로 Explore, Plan, general-purpose 가 있다. 포크는 대화 전체를 물려받고 주 대화의 캐시를 공유한다.
- 커스텀 서브에이전트는 `.claude/agents/` 의 마크다운 파일이다. `description` 이 위임을 정하고, `tools` 와 `model` 로 권한과 비용을 조절한다.
- 비용은 `model: haiku`, 짧은 요약 형식, 읽기 도구 제한, 읽는 방법 지시로 줄인다.

## 6. 다음 회차

[13회차](/tech-blog/post/0166-ai-practice-skills-plugins-marketplace/) — 스킬과 플러그인과 마켓플레이스. 반복하는 절차를 스킬로 저장하고, 공개 저장소에서 스킬이나 플러그인을 설치하면 어떤 파일이 들어오고 무엇이 자동으로 실행되는지 본다. 스킬에 `context: fork` 를 쓰면 이번 회차의 서브에이전트에서 스킬이 실행된다.

## 출처

확인일은 따로 적지 않은 경우 2026-11-14 (원본 36, 37장 작성 시 확인) 이다.

- [Claude Code, Create custom subagents](https://code.claude.com/docs/en/sub-agents) — 기본 서브에이전트, 시작할 때 받는 것, 포그라운드와 백그라운드, 포크, 위치와 우선순위, frontmatter 필드, 모델 결정 순서, 권한 모드, 호출 방법의 근거. frontmatter 표, 모델 결정 순서, 위치 표, 기본 서브에이전트(web-fetch 포함, Explore 의 도구가 "Bash 와 MCP 도구 포함, Edit, Write, NotebookEdit 제외" 로 적힌 점), `experimental.cacheTtl` 은 2026-12-19 확인
- [Claude Code, Best practices](https://code.claude.com/docs/en/best-practices) — "Know what subagents cost" 와 "What you can stop doing" 의 근거 (2026-12-19 확인)
- [Claude Code, Extend Claude Code](https://code.claude.com/docs/en/features-overview) — 스킬과 서브에이전트의 비교 근거
- [Claude Code 101 (Anthropic Academy)](https://academy.claude.com/courses/claude-code-101) — 수업 9 Subagents 의 학습 목표 "Build custom subagents to delegate tasks and keep your main context clean" 의 근거
- 실습 1 직접 실행 결과 (2026-12-19, macOS, Claude Code 2.1.332, 모델 Haiku) — `claude -p --output-format json` 의 `usage`, `total_cost_usd`, 세션 기록의 `subagents/` 폴더 구조의 근거

## 용어 정의

> 본문에 처음 나온 순서대로 정리했다. 정의 안에서 새로 등장한 용어는 끌어들인 항목 바로 아래에 들여 써서 추가했다. 새 용어가 더 나오지 않을 때까지 반복했다.

- **서브에이전트**(subagent): 주 대화와 따로 자기 컨텍스트 창에서 일하고 결과 요약만 돌려주는 보조 에이전트다. 자기 시스템 프롬프트, 도구 제한, 모델을 가질 수 있다.
  - **에이전트**(agent): 목표를 받아 도구를 스스로 골라 쓰며 여러 단계를 진행하는 AI 프로그램이다. Claude Code 가 한 예다.
  - **시스템 프롬프트**(system prompt): 대화 앞에 두어 모델의 역할과 규칙을 정하는 지시다.
- **컨텍스트 창**(context window): 모델이 한 번의 요청에서 볼 수 있는 입력 전체의 크기다. 대화 기록, 읽은 파일, 도구 결과가 모두 들어간다. [03회차](/tech-blog/post/0156-ai-practice-token-context-window-cost/)와 [10회차](/tech-blog/post/0163-ai-practice-context-management/)에서 다룬다.
- **위임 메시지**(delegation message): Claude 가 서브에이전트에게 일을 넘길 때 쓰는 작업 설명이다. 일반 서브에이전트가 받는 유일한 작업 정보다.
- **Agent 도구**(Agent tool): 서브에이전트를 띄워 일을 맡기는 Claude Code 내장 도구다.
  - **도구**(tool): 모델이 파일 읽기, 명령 실행 같은 실제 동작을 하려고 부르는 기능이다. [05회차](/tech-blog/post/0158-ai-practice-claude-code-how-it-works/)에서 다룬다.
- **포그라운드**(foreground): 끝날 때까지 주 대화를 멈추고 기다리는 실행 방식이다. 권한 요청이 생기면 바로 사용자에게 전달된다.
- **백그라운드**(background): 주 대화와 동시에 따로 진행되는 실행 방식이다. 결과는 끝난 뒤 알림으로 도착한다.
- **포크**(fork): 지금까지의 대화 전체를 물려받아 시작하는 서브에이전트다. 시스템 프롬프트와 도구가 주 대화와 같아서 프롬프트 캐시를 공유한다.
  - **프롬프트 캐시**(prompt cache): 요청마다 같은 앞부분을 다시 계산하지 않고 저장한 결과를 재사용하는 장치다. 비용과 시간을 줄인다. [11회차](/tech-blog/post/0164-ai-practice-prompt-caching/)에서 다룬다.
- **frontmatter**(머리말): 마크다운 파일 맨 위에 `---` 두 줄 사이에 쓰는 YAML 설정이다. 서브에이전트와 스킬의 이름, 설명, 도구, 모델을 여기에 적는다.
  - **YAML**: 들여쓰기로 구조를 나타내는 설정 파일 형식이다. `이름: 값` 줄로 이루어진다.
- **카멜 표기**(camelCase): 첫 단어는 소문자, 이어지는 단어의 첫 글자는 대문자로 붙여 쓰는 표기다. 예: `maxTurns`.
- **라우팅 규칙**(routing rule): 여러 후보 중 어디로 보낼지 정하는 기준이다. 서브에이전트의 `description` 이 라우팅 규칙 역할을 한다.
