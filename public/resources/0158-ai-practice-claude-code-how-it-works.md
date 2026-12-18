---
title: 'Claude Code의 동작 방식: 에이전트 루프, 도구, 세션, 권한, 설치'
description: >-
  Claude Code 가 에이전트 루프로 도구를 쓰며 일하는 방식, 세션과 체크포인트, 권한 모드와 권한 규칙, 설치 방법을 정리한다. 같은 작업을 권한 모드별로 실행해 차이를 확인한다.
publishedAt: '2026-12-19'
updatedAt: '2026-12-19'
tags:
  - 'AI'
  - 'Claude Code'
  - 'Agent'
status: published
reviewedAt: '2026-12-19'
sources:
  - 'https://code.claude.com/docs/en/overview.md'
  - 'https://code.claude.com/docs/en/how-claude-code-works.md'
  - 'https://code.claude.com/docs/en/glossary.md'
  - 'https://code.claude.com/docs/en/tools-reference.md'
  - 'https://code.claude.com/docs/en/interactive-mode.md'
  - 'https://code.claude.com/docs/en/sessions.md'
  - 'https://code.claude.com/docs/en/checkpointing.md'
  - 'https://code.claude.com/docs/en/claude-directory.md'
  - 'https://code.claude.com/docs/en/permission-modes.md'
  - 'https://code.claude.com/docs/en/permissions.md'
  - 'https://code.claude.com/docs/en/settings.md'
  - 'https://code.claude.com/docs/en/memory.md'
  - 'https://code.claude.com/docs/en/setup.md'
  - 'https://code.claude.com/docs/en/vs-code.md'
  - 'https://code.claude.com/docs/en/jetbrains.md'
  - 'https://code.claude.com/docs/en/desktop.md'
  - 'https://code.claude.com/docs/en/claude-code-on-the-web.md'
  - 'https://academy.claude.com/courses/claude-code-101'
---
# Claude Code의 동작 방식: 에이전트 루프, 도구, 세션, 권한, 설치

> AI 실무 학습 05 / 17, 파트 2. Claude Code 101

## 0. 한눈에 보기

- Claude Code 는 글로 답하는 채팅형 AI 와 다르다. 도구로 파일을 읽고, 고치고, 명령을 실행하고, 결과를 확인한다. 손이 생긴 만큼 안전장치가 필요하다.
- Claude Code 는 모델이 아니라 하네스다. 모델은 "무엇을 할지" 판단하고, 하네스는 도구 실행, 권한 확인, 컨텍스트 관리를 한다.
- 일하는 방식은 **맥락 수집, 행동, 결과 검증** 의 반복이다. 사용자도 루프 안에 있다. `Esc` 로 멈추고, 메시지를 입력해 방향을 바꾼다.
- 안전장치는 두 축이다. **체크포인트**는 고친 파일을 되돌린다. **권한**은 되돌릴 수 없는 행동을 실행 전에 막는다.
- 설치 방법은 터미널, IDE, 데스크톱, 웹 네 곳이다. 같은 엔진이 돌고, 코드가 실행되는 장소와 설치물이 다르다.

이 회차는 원전 「Claude Code 101」 수업 1~3 의 학습 목표 3개를 모두 다룬다.

| 원전 학습 목표 (원문) | 풀이 | 다루는 절 |
|---|---|---|
| Explain what an AI coding agent is and how Claude Code differs from chat-based AI tools | AI 코딩 에이전트가 무엇이며 채팅형 AI 도구와 어떻게 다른지 설명한다 | 1.1, 1.2 |
| Understand how the agentic loop, context window, tools, and permissions work together | 에이전트 루프, 컨텍스트 창, 도구, 권한이 함께 어떻게 동작하는지 이해한다 | 1.2 ~ 1.10 |
| Install and set up Claude Code in the terminal, VS Code, JetBrains, Claude Desktop, or on the web | 터미널, VS Code, JetBrains, 데스크톱, 웹에 Claude Code 를 설치하고 설정한다 | 1.11 |

## 1. 핵심 개념

### 1.1 채팅형 AI, 인라인 코드 보조, 코딩 에이전트

모델 혼자서는 파일을 열거나 테스트를 돌리지 못한다. 채팅형 AI 로 버그를 고칠 때는 사람이 오류를 붙여 넣고, 답을 복사해 편집기에 붙이고, 빌드하고, 새 오류를 다시 붙여 넣는다. 왕복하며 손을 움직이는 쪽은 사람이다.

**AI 코딩 에이전트**(AI coding agent: 목표를 받으면 도구로 코드를 읽고, 고치고, 실행하고, 결과를 확인하는 일을 스스로 반복하는 프로그램)는 왕복을 대신한다. 공식 문서의 정의는 다음과 같다.

> "Claude Code is an agentic coding tool that reads your codebase, edits files, runs commands, and integrates with your development tools."

> 풀이: Claude Code 는 코드베이스를 읽고, 파일을 고치고, 명령을 실행하고, 개발 도구와 연동하는 에이전트형 코딩 도구다.

| 비교 항목 | 채팅형 AI | 인라인 코드 보조 | 코딩 에이전트 (Claude Code) |
|---|---|---|---|
| 보는 범위 | 사용자가 붙여 넣은 글 | 지금 열린 파일 중심 | 실행한 폴더 아래 프로젝트 전체와 git 상태 |
| 결과물 | 화면의 답변 | 다음 줄 제안 | 바뀐 파일, 실행된 명령, 커밋 |
| 명령 실행과 확인 | 사용자가 직접 | 사용자가 직접 | 에이전트가 도구로 실행하고 테스트로 확인 |
| 사람의 역할 | 옮기고 실행 | 제안 수락 또는 거절 | 목표 제시, 방향 수정, 결과 검토 |
| 안전장치 | 거의 불필요 | 거의 불필요 | 권한과 체크포인트가 필요 |

표의 마지막 줄이 이 회차의 주제다. 직접 행동하면 실수의 범위도 넓어지기 때문이다.

### 1.2 하네스와 에이전트 루프

"Claude 가 파일을 고쳤다" 에서 파일을 실제로 고친 주체는 누구일까. 모델이 아니다. 공식 용어집은 다음처럼 적었다.

> "Claude Code is the harness; Claude is the model inside it."

> 풀이: Claude Code 는 하네스이고, Claude 는 하네스 안의 모델이다.

**하네스**(agentic harness: 모델을 코딩 에이전트로 만드는 도구, 컨텍스트 관리, 실행 환경의 묶음)는 파일 접근, 셸 실행, 권한 확인, 메모리 불러오기, 행동을 이어 붙이는 루프를 맡는다. 모델이 "이 테스트를 실행하겠다" 는 요청을 내면 하네스가 권한을 확인하고 실행한 뒤 결과를 모델에게 돌려준다.

공식 문서는 Claude 가 일을 받으면 세 단계를 거친다고 설명한다.

> "gather context, take action, and verify results"

> 풀이: 맥락을 모으고, 행동하고, 결과를 검증한다.

```mermaid
flowchart LR
    P["사용자 요청"] --> G["맥락 수집<br/>검색, 읽기"]
    G --> A["행동<br/>편집, 실행"]
    A --> V["결과 검증<br/>테스트, 빌드"]
    V -->|"아직 안 됨"| G
    V -->|"완료"| D["결과 보고"]
    U["사용자"] -.->|"언제든 끼어듦"| G
    U -.-> A
    U -.-> V
```

다이어그램 설명: 세 단계는 칼같이 나뉘지 않고 서로 섞인다. 검증에서 실패하면 맥락 수집으로 돌아간다. 사람은 어느 단계에서든 끼어들 수 있다.

루프의 모양은 요청에 따라 달라진다. 코드베이스에 대한 질문은 맥락 수집만으로 끝날 수 있다. 버그 수정은 세 단계를 여러 번 돈다. 리팩터링은 검증 비중이 크다. 단계 수는 사람이 정하지 않고 Claude 가 앞 단계에서 배운 것으로 정한다. 검증 수단(테스트, 빌드, 린트)이 없으면 세 번째 단계가 돌지 못한다.

Claude Code 가 접근하는 대상은 여섯 가지다. 프로젝트(실행한 폴더 아래, 폴더 밖은 허락 필요), 터미널 명령, git 상태, `CLAUDE.md`, 자동 메모리, 확장 기능이다. 확장 기능은 MCP, 스킬, 서브에이전트다. `CLAUDE.md` 와 자동 메모리는 [09회차](/tech-blog/post/0162-ai-practice-claude-md-auto-memory/)에서, 확장 기능은 [12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/)부터 [14회차](/tech-blog/post/0167-ai-practice-mcp-connect-and-build/)에서 다룬다.

`AGENTS.md` 는 `CLAUDE.md` 가 없을 때만 대신 읽는다. 둘 다 있으면 `CLAUDE.md` 만 읽는다. 함께 쓰려면 `CLAUDE.md` 안에 `@AGENTS.md` 를 적는다. ScribbleNote 저장소가 같은 방식이다.

### 1.3 도구

> "Tools are what make Claude Code agentic. Without tools, Claude can only respond with text."

> 풀이: 도구가 Claude Code 를 에이전트로 만든다. 도구가 없으면 Claude 는 글로만 답할 수 있다.

**도구**(tool: 파일 읽기, 편집, 셸 명령 실행처럼 모델이 하네스를 통해 실제로 일으키는 동작 하나)는 다섯 범주로 나뉜다. 도구 이름은 권한 규칙과 훅([15회차](/tech-blog/post/0168-ai-practice-hooks-deterministic-control/))과 서브에이전트([12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/))에 그대로 쓰는 문자열이다.

| 범주 | 할 수 있는 일 | 대표 도구 |
|---|---|---|
| 파일 작업 | 읽기, 편집, 새 파일 만들기 | `Read`, `Edit`, `Write` |
| 검색 | 이름 패턴과 내용 검색 | `Glob`, `Grep` |
| 실행 | 셸 명령, 테스트, git | `Bash`, `PowerShell`, `Monitor` |
| 웹 | 검색, 문서 가져오기 | `WebSearch`, `WebFetch` |
| 코드 인텔리전스 | 타입 오류, 정의와 참조 찾기 | `LSP` (플러그인 필요) |

Manual 모드에서 `Read`, 검색, `LSP` 는 허락이 필요 없고 편집, 실행, 웹은 필요하다.

`Glob` 과 `Grep` 은 macOS, Linux, WSL 에서 기본 도구 목록에 없다. Claude 가 `Bash` 로 `find` 와 `grep` 을 실행한다. 훅이나 규칙에서는 검색이 `Bash` 호출로 보인다.

범주 밖에 조율 도구가 있다. `Agent`(서브에이전트 실행), `AskUserQuestion`(사용자에게 질문), `EnterPlanMode`와 `ExitPlanMode`(계획 모드), `Skill`(스킬 실행)이다. 스킬, MCP, 훅, 서브에이전트는 루프 위에 얹는 확장 층이다.

### 1.4 사용자도 루프 안에 있다

공식 문서는 "You're part of this loop too." 라고 적었다. 끼어드는 방법은 두 가지다.

| 방법 | 동작 | 언제 쓰나 |
|---|---|---|
| `Esc` | 즉시 멈춘다. 실행 중인 도구 호출은 취소된다. 지금까지 한 작업은 남는다 | 잘못된 방향이라 당장 멈출 때 |
| 메시지 입력 후 `Enter` | 멈추지 않고 대기열에 들어간다. 도구 호출이 끝나면 같은 턴 안에서 전달된다 | 방향은 맞고 정보만 더할 때 |

`Esc` 는 되돌리지 않는다. 이미 고친 파일은 그대로 남는다. 되돌리는 방법은 1.7절에서 본다. `Esc` 를 두 번 누르면 입력 창이 비었을 때 되감기 메뉴가 열린다.

공식 문서의 조언은 "Delegate, don't dictate"(지시하지 말고 위임하라)다. 읽을 파일과 실행할 명령을 정하지 않고 증상, 조건, 출발점을 준다. 예는 "카드가 만료된 사용자의 결제 흐름이 깨졌다. 관련 코드는 `src/payments/` 에 있다. 조사해서 고쳐 줘" 와 같다. 요청 쓰기는 [06회차](/tech-blog/post/0159-ai-practice-writing-good-prompts-plan-mode/)에서 다룬다.

### 1.5 세션

**세션**(session: 프로젝트 폴더에 묶여 저장되는 Claude Code 대화 한 건)은 디스크의 JSONL 파일이다. [01회차](/tech-blog/post/0154-ai-practice-ai-llm-model-basics/) 실습에서 본 파일이다.

```text
~/.claude/projects/<project>/<session-id>.jsonl
```

`<project>` 는 작업 폴더 경로에서 영문자와 숫자가 아닌 글자를 모두 `-` 로 바꾼 이름이다. `/Users/kim/work/order-api` 는 `-Users-kim-work-order-api` 가 된다. 기본 보관 기간은 30일(`cleanupPeriodDays`)이다. 파일은 암호화되지 않는다. 읽은 `.env` 의 비밀 값이 그대로 남을 수 있으므로 비밀 값을 프롬프트에 붙여 넣지 않는다. 

**세션은 서로 독립이다.** 새 세션은 빈 컨텍스트 창으로 시작하고 어제 대화를 모른다. 오래 지킬 지시는 `CLAUDE.md` 에 둔다. 어제 대화 자체가 필요하면 이어 연다.

| 하고 싶은 일 | 방법 | 세션 ID |
|---|---|---|
| 가장 최근 세션 이어 열기 | `claude --continue` (`-c`) | 그대로 |
| 목록에서 고르거나 이름으로 열기 | `claude --resume` (`-r`), `/resume` | 그대로 |
| 대화를 복사해 다른 방향 시험 | `/branch`, `--fork-session` | 새 ID |
| 이름 붙이기 | `claude -n <이름>`, `/rename` | 그대로 |

```mermaid
flowchart LR
    A["세션 A<br/>ID aaaa"] -->|"--continue, --resume"| A2["세션 A 계속<br/>같은 ID에 덧붙임"]
    A -->|"/branch, --fork-session"| B["세션 B<br/>새 ID bbbb, 기록 복사"]
```

다이어그램 설명: 이어하기는 같은 파일 뒤에 메시지를 붙인다. 분기는 기록을 새 ID 의 파일로 복사하고 원본을 바꾸지 않는다. 분기는 대화만 복사한다. 작업 폴더의 파일은 공유하므로 파일까지 나누려면 git worktree 를 쓴다([07회차](/tech-blog/post/0160-ai-practice-explore-plan-code-commit-worktree/)).

같은 세션을 터미널 두 곳에서 동시에 이어 열면 메시지가 한 파일에 섞인다. 두 방향을 시험할 때는 분기한다. 이어 연 세션은 대화 기록, 모델, 권한 모드, 체크포인트를 되살린다. `--mcp-config`, `--settings`, `--add-dir` 로 준 값은 다시 넘겨야 한다.

### 1.6 컨텍스트 창

[01회차](/tech-blog/post/0154-ai-practice-ai-llm-model-basics/)에서 모델이 요청 사이에 기억하지 못해 대화 전체를 다시 보낸다고 했다. 다시 보내는 내용이 **컨텍스트 창**(context window: 모델이 한 번의 요청에서 읽을 수 있는 입력의 최대 범위)을 채운다. 세션에서는 대화 기록, 읽은 파일, 명령 출력, `CLAUDE.md`, 자동 메모리, 스킬, 시스템 지시가 든다.

작업할수록 창이 차고, 한계에 가까워지면 Claude Code 가 대화를 요약해 자동으로 **압축**(compaction: 대화 기록을 요약본으로 바꿔 공간을 확보하는 일)한다. 요약은 요청과 핵심 코드를 남기지만 초반의 자세한 지시를 잃을 수 있다. 그래서 오래 지킬 규칙은 대화가 아니라 `CLAUDE.md` 에 둔다. 창을 들여다보고 줄이는 명령은 [10회차](/tech-blog/post/0163-ai-practice-context-management/)에서 다룬다. 창은 새 세션과 함께 비워진다. `/clear` 는 빈 창으로 새 대화를 시작하고 이전 대화를 세션으로 남긴다.

### 1.7 체크포인트와 되감기

**체크포인트**(checkpoint: 프롬프트를 보낼 때마다 Claude Code 가 자동으로 남기는 파일 상태 기록 지점)는 Claude 의 파일 편집 도구가 고치기 직전의 내용을 스냅숏으로 남긴다. 세션당 최근 100개를 보관하고, 기본 약 30일 뒤 지운다. `Esc` 두 번(입력 창이 비었을 때) 또는 `/rewind` 로 되감기 메뉴를 연다.

| 동작 | 코드 | 대화 | 언제 쓰나 |
|---|---|---|---|
| Restore code and conversation | 되돌림 | 되돌림 | 고른 시점부터 통째로 다시 할 때 |
| Restore conversation | 그대로 | 되돌림 | 코드는 좋고 대화 방향만 다시 잡을 때 |
| Restore code | 되돌림 | 그대로 | 분석은 살리고 파일 수정만 취소할 때 |
| Summarize from here, up to here | 그대로 | 요약 | 긴 구간을 압축해 공간을 확보할 때 |

체크포인트가 되돌리지 못하는 것이 있다.

| 되돌리지 못하는 것 | 대응 |
|---|---|
| Bash 명령만으로 바뀐 파일 (`sed -i`, `mv`, 빌드 스크립트) | git 으로 되돌린다 |
| 데이터베이스, API 호출, 배포 같은 원격 시스템 | 권한으로 미리 막는다 |
| 대부분의 서브에이전트 편집, 에디터에서 직접 고친 파일 | git 으로 되돌린다 |

공식 문서의 한계 항목 제목은 "Not a replacement for version control" 이다. 체크포인트는 세션 수준의 빠른 복구용이다. 큰 변경을 맡기기 전에는 커밋한다.

### 1.8 권한 모드

**권한 모드**(permission mode: 세션 전체에 적용되는 기본 승인 수준)는 여섯 가지다. 화면의 이름과 설정 값이 다르다. 모든 행동을 묻는 모드의 화면 이름은 Manual 이고 설정 값은 `default` 다. CLI 는 `manual` 도 별칭으로 받는다. 이름과 선택지는 `claude --help` 의 `--permission-mode` 항목에서 2026-12-19 에 다시 확인했다.

| 모드 | 묻지 않고 실행하는 것 | 알맞은 상황 |
|---|---|---|
| `default` (Manual) | 작업 폴더 안 파일 읽기, 서브에이전트 시작 같은 동작 | 민감한 작업, 처음 보는 코드 |
| `acceptEdits` | 읽기, 파일 편집, 흔한 파일 명령(`mkdir`, `mv`, `cp` 등) | 편집을 나중에 `git diff` 로 검토할 때 |
| `plan` | 읽기. 소스는 고치지 않고 계획만 제안 | 고치기 전에 조사할 때 |
| `auto` | 전부. 단 별도 분류기 모델이 뒤에서 검사 | 긴 작업, 승인 피로를 줄일 때 |
| `dontAsk` | 읽기와 미리 허용한 도구. 나머지는 거부 | 잠근 CI 와 스크립트 |
| `bypassPermissions` | 거의 전부. 검사를 끔 | 격리된 컨테이너와 가상 머신만 |

**분류기**(classifier: 행동이 요청 범위를 넘거나 위험한지 판정하는 별도 모델)는 `auto` 모드에서 사람 대신 행동을 검토한다. 운영 배포, 강제 푸시, 커밋하지 않은 변경을 버리는 명령, 내려받은 코드의 즉시 실행을 기본으로 막는다. 공식 문서는 "does not guarantee safety" 라고 적었다. 안전을 보장하지 않는다는 뜻이다.

**새 세션의 시작 모드**는 다음 순서로 정해진다.

1. `--permission-mode` 옵션
2. 설정 파일의 `permissions.defaultMode`
3. 내장 기본값

Claude Code v2.1.283 이상에서 터미널과 VS Code 의 대화형 세션은 내장 기본값이 `auto` 다. `claude -p` 와 Agent SDK 는 `default` 다. 단 프로젝트 설정 파일의 `"auto"` 와 `"bypassPermissions"` 는 효과가 없다. 저장소 파일이 위험한 모드를 켜지 못하게 하는 장치다.

모드는 `Shift+Tab` 으로 바꾼다. `auto` 에서 누르면 `default`, 다음 `acceptEdits`, 다음 `plan` 순서다. 켜 둔 `bypassPermissions`, `auto` 가 맨 뒤에 붙는다. `dontAsk` 는 순환에 없고 `--permission-mode dontAsk` 로만 켠다. `bypassPermissions` 는 시작할 때만 켠다. ask 규칙에 맞는 도구와 홈 디렉터리 같은 중요 경로를 지우는 `rm` 은 어떤 모드도 자동 승인하지 않는다.

### 1.9 권한 규칙

권한 모드는 기준선이고, **권한 규칙**(permission rule: 특정 도구 사용을 허용, 확인, 거부하도록 `settings.json` 에 적은 항목)은 기준선 위에 얹는 예외다. 키는 `permissions` 아래 `allow`, `ask`, `deny` 이고, 값은 `도구` 또는 `도구(지정자)` 형식이다.

```mermaid
flowchart TB
    T["도구 호출"] --> D{"deny 규칙에<br/>맞는가"}
    D -->|"예"| X["거부"]
    D -->|"아니오"| A{"ask 규칙에<br/>맞는가"}
    A -->|"예"| Q["사용자에게 묻기"]
    A -->|"아니오"| L{"allow 규칙에<br/>맞는가"}
    L -->|"예"| R["실행"]
    L -->|"아니오"| M["권한 모드가 결정"]
```

다이어그램 설명: 평가 순서는 deny, ask, allow 이고 처음 맞는 규칙이 결정한다. 규칙이 구체적인지는 순서를 바꾸지 않는다. 넓은 deny `Bash(aws *)` 는 좁은 allow `Bash(aws s3 ls)` 가 있어도 막는다.

| 규칙 | 효과 |
|---|---|
| `Bash(npm run build)` | 정확히 같은 명령 |
| `Bash(git log *)` | `git log` 로 시작하는 명령. 별표는 하위 명령 뒤에 둔다 |
| `Read(./.env)` | 현재 폴더의 `.env` 읽기 |
| `mcp__notion__*` | `notion` MCP 서버의 모든 도구 |

설정 파일은 범위가 여럿이다. 높은 쪽부터 관리 설정, 명령줄 `--settings`, 프로젝트 로컬, 공유 프로젝트, 사용자 순이다. 파일 이름은 `settings.local.json`, `settings.json`, 사용자 폴더의 `settings.json` 이다. `permissions.allow` 같은 목록은 덮어쓰지 않고 합친다. **deny 는 어느 범위에 있든 이긴다.** 규칙은 `/permissions` 로 보고 고친다.

두 가지를 기억한다. 첫째, 규칙은 모델이 아니라 Claude Code 가 강제한다. `CLAUDE.md` 에 ".env 를 읽지 마" 라고 쓰면 모델이 대체로 따르는 지시다. `Read(./.env)` deny 는 도구 호출 자체를 거부한다. 둘째, Bash 규칙은 보안 경계가 아니다. 명령 글자에만 맞춘다. `Bash(curl *)` 를 막아도 `/usr/bin/curl` 은 막지 못한다. 글자와 상관없이 막으려면 샌드박스나 훅([15회차](/tech-blog/post/0168-ai-practice-hooks-deterministic-control/))을 쓴다.

### 1.10 한 번의 요청에서 네 부분이 함께 동작하는 모습

루프, 컨텍스트 창, 도구, 권한은 따로 노는 부품이 아니다. 요청 하나를 처리하는 한 흐름이다.

```mermaid
flowchart TD
    U["사용자 메시지"] --> CW["컨텍스트 창 조립<br/>시스템 프롬프트, CLAUDE.md,<br/>대화 기록, 도구 결과"]
    CW --> M["모델: 다음 행동 판단"]
    M -->|"도구 호출 요청"| P{"권한 판단<br/>규칙과 모드"}
    P -->|"거부"| M
    P -->|"허용 또는 승인"| CP["파일 편집이면<br/>체크포인트 저장"]
    CP --> T["도구 실행"]
    T -->|"결과를 컨텍스트 창에 추가"| CW
    M -->|"작업 끝"| R["최종 응답"]
```

다이어그램 설명: 모델은 도구 호출을 요청만 한다. 하네스가 권한을 판단하고 실행하며, 결과는 다시 컨텍스트 창에 쌓인다. 거부된 호출은 모델에게 돌아가 다른 방법을 찾게 한다. 창이 쌓이는 만큼 다음 요청이 커진다는 점이 [03회차](/tech-blog/post/0156-ai-practice-token-context-window-cost/)와 [10회차](/tech-blog/post/0163-ai-practice-context-management/)의 출발점이다.

### 1.11 설치: 터미널, IDE, 데스크톱, 웹

Claude Code 를 쓰려면 Pro, Max, Ultra, Team, Enterprise 구독이나 Console 계정이 필요하다. 무료 claude.ai 요금제는 포함하지 않는다. Amazon Bedrock 같은 클라우드 제공자로도 쓴다. 공식 개요 문서는 모든 인터페이스가 같은 엔진에 연결된다고 설명한다. 그래서 `CLAUDE.md`, 설정, MCP 서버가 로컬 인터페이스 사이에서 공유된다.

| 인터페이스 | 설치 | 코드가 도는 곳 | 모드 바꾸기 |
|---|---|---|---|
| 터미널 CLI | 설치 명령 한 줄 (아래) | 내 컴퓨터 | `Shift+Tab` |
| VS Code 확장 | 확장 보기에서 "Claude Code" 설치. VS Code 1.94.0 이상. 전용 CLI 사본을 품음 | 내 컴퓨터 | 입력창 아래 모드 표시 |
| JetBrains 플러그인 | CLI 설치 후 Marketplace 에서 플러그인 설치. CLI 를 품지 않음 | 내 컴퓨터 | `Shift+Tab` |
| 데스크톱 앱 | 앱 설치 후 Code 탭. Node.js 와 CLI 불필요 | 내 컴퓨터 (Cloud, SSH, WSL 선택 가능) | 입력창 아래 선택기 |
| 웹 `claude.ai/code` | 설치 없음. GitHub 연결 필요 | Anthropic 관리 클라우드 가상 머신 | Accept edits, Plan, Auto 선택 |

VS Code 확장만 설치하면 통합 터미널에서 `claude` 가 동작하지 않는다. 확장이 CLI 사본을 PATH 에 넣지 않기 때문이다. 대화 기록은 확장과 CLI 가 공유하므로 `claude --resume` 으로 이어 간다. `claudeCode.initialPermissionMode` 는 `auto` 를 받지 않는다. 확장은 프로젝트의 `defaultMode` 를 읽지 않는다. 외부 터미널은 `/ide` 로 실행 중인 JetBrains IDE 에 붙인다. 데스크톱은 세션 목록이 CLI 와 따로이고 `/desktop` 으로 CLI 세션을 옮긴다. 웹은 로컬 설정이 아니라 저장소만 쓴다.

터미널 설치 명령은 다음과 같다. 공식 문서는 네이티브 설치를 권장한다.

| 방식 | 명령 | 자동 업데이트 |
|---|---|---|
| 네이티브 (macOS, Linux, WSL) | `curl -fsSL https://claude.ai/install.sh \| bash` | 백그라운드 |
| 네이티브 (Windows PowerShell) | `irm https://claude.ai/install.ps1 \| iex` | 백그라운드 |
| 네이티브 (Windows CMD) | `curl -fsSL https://claude.ai/install.cmd -o install.cmd && install.cmd && del install.cmd` | 백그라운드 |
| Homebrew | `brew install --cask claude-code` | 안 함. `brew upgrade` |
| WinGet | `winget install Anthropic.ClaudeCode` | 안 함. `winget upgrade` |
| npm | `npm install -g @anthropic-ai/claude-code@latest` | 실행 시 시도 |

표의 `\|` 는 실제 명령에서 `|` 하나다. 설치 뒤 확인하는 명령은 셋이다.

| 명령 | 하는 일 |
|---|---|
| `claude --version` | 버전 출력. 새 터미널을 열어 실행한다 |
| `claude doctor` | 설치 상태와 설정 오류를 읽기 전용으로 진단 |
| `claude update` | 즉시 업데이트 |

업데이트는 다음 시작부터 적용된다. 릴리스 채널은 `autoUpdatesChannel` 로 `latest`(기본)와 `stable`(약 일주일 늦음) 중에서 고른다. `stable` 로 바꿀 때 버전이 내려가지 않게 하려면 `minimumVersion` 을 지금 버전으로 둔다. Homebrew 는 캐스크 이름으로 채널을 고른다. `claude-code` 는 stable, `claude-code@latest` 는 latest 다. 첫 실행에서 `claude` 를 입력하면 브라우저 로그인이 열린다. 셸에 `ANTHROPIC_API_KEY` 가 남아 있고 사용을 승인했다면 구독보다 먼저 쓰이므로 `/status` 로 인증 방식을 확인한다.

## 2. 실습

### 실습 1. 같은 작업을 두 권한 모드로 실행해 루프와 권한 보기

**해결할 문제**: 에이전트 루프가 어떤 도구를 어떤 순서로 부르는지, 권한 모드가 같은 루프를 어떻게 바꾸는지 눈으로 본다. 스크래치 폴더에 버그가 있는 함수와 테스트를 만든다.

```bash
# cart.py: total() 이 수량을 무시한다
#   def total(prices, quantities):
#       return sum(prices)
# test_cart.py: assert total([1000, 500], [2, 3]) == 3500

# 1. 기본 모드(Manual): 비대화형이라 물어볼 사람이 없다
claude -p --model haiku --permission-mode default \
  --output-format stream-json --verbose \
  "Run python3 -m pytest -q, find why test_cart.py fails, and fix cart.py. Reply in one short sentence."

# 2. acceptEdits 와 좁은 Bash 허용 규칙
claude -p --model haiku --permission-mode acceptEdits \
  --allowedTools "Bash(python3 -m pytest *)" \
  --output-format stream-json --verbose \
  "Run python3 -m pytest -q, find why test_cart.py fails, fix cart.py, and run the test again. Reply in one short sentence."
```

**실행 결과** (2026-12-19, macOS, Claude Code 2.1.332, 모델 Haiku. 도구 호출 순서와 문장은 실행마다 다를 수 있다)

```text
[1. default]
tool_use: Bash | python3 -m pytest -q ...
  error result: This command requires approval
tool_use: Read | cart.py
tool_use: Read | test_cart.py
tool_use: Edit | cart.py
  error result: Claude requested permissions to write to ...
result: turns=6 denials=['Bash', 'Bash', 'Edit']
(cart.py 는 그대로 `return sum(prices)`)

[2. acceptEdits 와 allowedTools]
tool_use: Bash | python3 -m pytest -q ...
tool_use: Edit | cart.py
tool_use: Bash | python3 -m pytest -q ...
result: turns=4 denials=[]
(cart.py 는 `sum(p * q for p, q in zip(prices, quantities))` 로 바뀌었고, 직접 실행한 pytest 는 1 passed)
```

**결과 해석**

- 2번의 도구 호출 순서가 루프다. `Bash`(테스트 실행)는 맥락 수집, `Edit` 는 행동, 다시 `Bash` 는 결과 검증이다.
- 1번에서 Claude 는 같은 루프를 시작했다. 그러나 `Bash` 와 `Edit` 가 권한 판단에서 거부됐다(denials 3건). 파일은 바뀌지 않았고 모델은 거부 사실을 최종 응답에 적었다. 모델이 요청하고 하네스가 허락한다는 구조가 드러난다.
- 2번은 편집을 `acceptEdits` 가, 테스트 실행을 좁은 allow 규칙 `Bash(python3 -m pytest *)` 가 허락했다. `ls` 와 `tail` 같은 읽기 전용 명령은 규칙 없이 통과했다. 규칙을 `Bash(*)` 로 넓히지 않고도 검증 단계가 돌았다.
- `-p` 는 비대화형이라 "Yes" 를 누를 사람이 없다. 그래서 묻는 행동이 거부로 끝난다. CI 에서 `dontAsk` 와 허용 목록을 짝지어 쓰는 이유다.

### 실습 2. 이어하기와 분기의 세션 ID 차이 보기

**해결할 문제**: 이어하기는 같은 세션 ID, 분기는 새 ID 를 쓴다. 실습 1의 2번 세션으로 확인한다.

```bash
claude -p --model haiku --resume $ID --output-format json \
  "Which file did you edit? Answer in one short sentence."
claude -p --model haiku --resume $ID --fork-session --output-format json \
  "Which file did you edit? Answer in one short sentence."
```

**실행 결과** (2026-12-19, macOS, Claude Code 2.1.332. 세션 ID 는 실행마다 다르다)

```text
orig:   49783399-2fde-4fe5-8d0c-905776418d8c
resume: 49783399-2fde-4fe5-8d0c-905776418d8c | I edited `.../cart.py`
fork:   084c6e80-2893-4306-baff-20738c719ec9 | I edited `.../cart.py`
세션 폴더의 jsonl 파일: 05663674..., 084c6e80..., 49783399...
```

**결과 해석**

- 두 번 모두 모델은 "cart.py 를 고쳤다" 고 답했다. 앞 대화를 요청에 담아 보냈기 때문이다.
- resume 은 원래 ID 를 썼고, fork 는 새 ID 와 새 jsonl 파일을 받았다.

## 3. 실무 요령과 자주 하는 실수

| 증상 | 원인 | 해결 |
|---|---|---|
| Claude 가 "고쳤다" 고 했는데 동작하지 않는다 | 검증 수단이 없어 결과를 확인하지 못했다 | 테스트 명령과 기대 결과를 요청이나 `CLAUDE.md` 에 적는다 |
| `Esc` 를 눌렀는데 바뀐 파일이 남아 있다 | `Esc` 는 멈출 뿐 되돌리지 않는다 | `Esc` 두 번이나 `/rewind` 로 체크포인트에 되돌린다 |
| 되감았는데 일부 파일이 그대로다 | Bash 만으로 바꾼 파일은 추적하지 않는다 | `git status` 와 `git restore` 로 되돌린다. 큰 작업 전에는 커밋한다 |
| `Bash(aws s3 ls)` 를 허용했는데 거부된다 | 다른 파일의 deny `Bash(aws *)` 가 먼저 평가된다 | `/permissions` 로 규칙 출처를 찾아 deny 를 좁힌다 |
| 프로젝트 설정의 `"defaultMode": "auto"` 가 무시된다 | 프로젝트 파일에서 `auto` 는 효과가 없다 | `~/.claude/settings.json` 이나 `--permission-mode auto` 를 쓴다 |
| `claude` 를 입력하면 command not found 가 나온다 | 설치 폴더(`~/.local/bin`)가 PATH 에 없다 | PATH 에 추가하고 새 터미널을 연다. `claude doctor` 로 확인한다 |
| 구독이 있는데 인증 오류가 난다 | 셸의 `ANTHROPIC_API_KEY` 가 구독보다 먼저 쓰인다 | `unset ANTHROPIC_API_KEY` 하고 `/status` 로 확인한다 |

모드를 고르는 기준은 작업의 되돌림 비용이다. 처음 보는 코드는 `plan` 으로 조사부터 한다. 결제나 운영 데이터처럼 되돌릴 수 없는 작업은 Manual 과 ask, deny 규칙으로 고정한다. 편집을 나중에 diff 로 검토할 수 있으면 `acceptEdits` 나 `auto` 를 쓴다. `bypassPermissions` 는 격리된 환경에서만 쓴다. 승인이 번거로우면 bypass 대신 `auto` 를 쓴다.

## 4. 이해 확인

1. Claude Code 와 Claude 모델은 어떤 관계인가?
   - 정답: Claude Code 는 하네스이고 Claude 는 안에 든 모델이다. 모델은 판단하고, 하네스는 도구 실행, 권한 확인, 컨텍스트 관리, 루프를 맡는다. 같은 모델도 하네스에 따라 할 수 있는 일이 다르다.
2. 체크포인트가 있는데 권한이 따로 필요한 이유는 무엇인가?
   - 정답: 체크포인트는 파일 편집 도구가 고친 파일만 되돌린다. 데이터베이스, API, 배포, 강제 푸시는 되돌릴 수 없다. 되돌릴 수 없는 행동은 실행 전에 권한으로 막아야 한다.
3. 사용자 설정에 `allow: ["Bash(git *)"]`, 공유 프로젝트 설정에 `deny: ["Bash(git push *)"]` 가 있다. `git push origin main` 은 어떻게 되는가?
   - 정답: 거부된다. 규칙은 범위와 상관없이 deny, ask, allow 순서로 평가하므로 deny 는 다른 범위의 allow 로 풀 수 없다.
4. Claude 가 `sed -i` 로 처음 보는 설정 파일을 바꿨다. `/rewind` 의 Restore code 로 되돌아오는가?
   - 정답: 되돌아오지 않는다. 파일 편집 도구로 한 번도 고치지 않은 파일을 Bash 만으로 바꾸면 추적하지 않는다. git 으로 되돌린다.

## 5. 정리

- Claude Code 는 모델을 감싼 하네스이고 도구로 직접 행동한다. 채팅형 AI 는 글로 답하는 데서 멈춘다.
- 루프는 맥락 수집, 행동, 결과 검증이다. 도구는 다섯 범주이고, 사용자는 `Esc` 와 대기열 메시지로 루프에 끼어든다.
- 세션은 프로젝트 폴더에 묶인 JSONL 파일이고 서로 독립이다. 이어하기는 같은 ID, 분기는 새 ID 다. 컨텍스트 창은 새 세션과 함께 비워진다.
- 체크포인트는 편집 도구가 고친 파일을 되돌린다. Bash, 서브에이전트, 원격 시스템 변경은 git 과 권한의 몫이다.
- 권한 모드 여섯 가지가 기준선이고 규칙이 예외다. 평가는 deny, ask, allow 순이며 deny 가 항상 이긴다. 설치는 네이티브 설치를 권장하고 `claude doctor` 로 점검한다.

## 6. 다음 회차

[06회차](/tech-blog/post/0159-ai-practice-writing-good-prompts-plan-mode/) — 좋은 요청 쓰기: 목표, 제약, 완료 조건, 계획 모드. 이번 회차에서 "위임하라" 고 한 요청을 어떻게 쓰는지 본다. 권한 모드별 요청과 계획 모드 승인 흐름도 연습한다.

## 출처

확인일은 따로 적지 않은 경우 2026-11-14 (원본 7~12장 작성 시 확인) 이다.

- [Claude Code Docs, Overview](https://code.claude.com/docs/en/overview.md) — 공식 정의, 인터페이스 목록, 구독 요건 (2026-12-19 확인)
- [Claude Code Docs, How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works.md) — 루프 세 단계, 도구 다섯 범주, Delegate don't dictate (2026-12-19 확인)
- [Claude Code Docs, Glossary](https://code.claude.com/docs/en/glossary.md) — 하네스 정의 (2026-12-19 확인)
- [Claude Code Docs, Tools reference](https://code.claude.com/docs/en/tools-reference.md) — 도구 이름, `Glob` 과 `Grep` 의 기본 목록 제외 (2026-12-19 확인)
- [Claude Code Docs, Interactive mode](https://code.claude.com/docs/en/interactive-mode.md) — `Esc`, 메시지 대기열 (2026-12-19 확인)
- [Claude Code Docs, Manage sessions](https://code.claude.com/docs/en/sessions.md) — 이어하기, 분기, 복원 범위 (2026-12-19 확인)
- [Claude Code Docs, Checkpointing](https://code.claude.com/docs/en/checkpointing.md) — 최근 100개, 약 30일, 되감기, 추적 한계 (2026-12-19 확인)
- [Claude Code Docs, Explore the .claude directory](https://code.claude.com/docs/en/claude-directory.md) — 세션 저장 위치, 30일, 평문 저장
- [Claude Code Docs, Choose a permission mode](https://code.claude.com/docs/en/permission-modes.md) — 모드 여섯 가지, 시작 모드, `Shift+Tab`, 분류기, VS Code 설정 (2026-12-19 확인)
- [Claude Code Docs, Configure permissions](https://code.claude.com/docs/en/permissions.md) — 규칙 문법, 평가 순서, Bash 규칙의 한계
- [Claude Code Docs, Settings](https://code.claude.com/docs/en/settings.md) — 설정 파일 범위와 우선순위
- [Claude Code Docs, Store instructions and memories](https://code.claude.com/docs/en/memory.md) — `AGENTS.md` 읽는 조건 (2026-12-19 확인)
- [Claude Code Docs, Advanced setup](https://code.claude.com/docs/en/setup.md) — 설치 명령, 업데이트, 릴리스 채널, `claude doctor` (2026-12-19 확인)
- [VS Code](https://code.claude.com/docs/en/vs-code.md), [JetBrains](https://code.claude.com/docs/en/jetbrains.md), [Desktop](https://code.claude.com/docs/en/desktop.md), [웹](https://code.claude.com/docs/en/claude-code-on-the-web.md) 문서 — 인터페이스별 설치 조건 (2026-12-19 확인)
- [Anthropic Academy, Claude Code 101](https://academy.claude.com/courses/claude-code-101) — 수업 제목과 학습 목표(공개 범위)
- 직접 실행 결과 (2026-12-19, macOS, Claude Code 2.1.332, Haiku 호출 4회) — 실습 1과 2. `claude --help` 의 `--permission-mode` 등 옵션도 같은 날 확인했다

## 용어 정의

> 본문에 처음 나온 순서대로 정리했다. 정의 안에서 새로 등장한 용어는 끌어들인 항목 바로 아래에 들여 써서 추가했다. 새 용어가 더 나오지 않을 때까지 반복했다.

- **AI 코딩 에이전트**(AI coding agent): 목표를 받으면 도구로 코드를 읽고, 고치고, 실행하고, 결과를 확인하는 일을 스스로 반복하는 프로그램이다. Claude Code 가 예다.
  - **채팅형 AI**(chat-based AI): 대화 창에서 질문을 받아 글로 답하는 도구다. 사용자가 붙여 넣은 글만 본다.
- **하네스**(agentic harness): 모델을 코딩 에이전트로 만드는 도구, 컨텍스트 관리, 실행 환경의 묶음이다. Claude Code 가 하네스이고 Claude 가 안에 든 모델이다.
- **에이전트 루프**(agentic loop): 맥락 수집, 행동, 결과 검증을 반복하며 일을 끝내는 순환이다. 세 단계는 서로 섞인다.
- **도구**(tool): 파일 읽기, 편집, 셸 명령 실행처럼 모델이 하네스를 통해 실제로 일으키는 동작 하나다.
  - **턴**(turn): 사용자가 메시지를 한 번 보내고 Claude 가 작업을 마쳐 응답할 때까지의 한 차례다.
- **세션**(session): 프로젝트 폴더에 묶여 저장되는 Claude Code 대화 한 건이다. 디스크에 JSONL 파일로 남는다.
  - **JSONL**(JSON Lines): 한 줄에 JSON 객체 하나씩 적는 파일 형식이다.
- **분기**(fork): 지금까지의 대화를 새 세션 ID 로 복사해 원본을 두고 다른 방향을 시험하는 일이다.
- **컨텍스트 창**(context window): 모델이 한 번의 요청에서 읽을 수 있는 입력의 최대 범위다.
- **압축**(compaction): 대화 기록을 요약본으로 바꿔 컨텍스트 공간을 확보하는 일이다. 초반의 자세한 지시가 사라질 수 있다.
- **체크포인트**(checkpoint): 프롬프트를 보낼 때마다 Claude Code 가 자동으로 남기는 파일 상태 기록 지점이다.
- **권한 모드**(permission mode): 세션 전체에 적용되는 기본 승인 수준이다. 여섯 가지다.
  - **분류기**(classifier): `auto` 모드에서 행동이 위험한지 판정하는 별도 모델이다.
- **권한 규칙**(permission rule): 특정 도구 사용을 허용(allow), 확인(ask), 거부(deny)하도록 `settings.json` 에 적은 항목이다.
- **샌드박스**(sandbox): 운영체제 수준에서 명령이 접근할 파일과 네트워크를 제한하는 격리 실행 장치다.
- **네이티브 설치**(native install): Anthropic 이 제공하는 설치 스크립트로 실행 파일을 직접 내려받는 방식이다. 백그라운드에서 스스로 업데이트한다.
- **릴리스 채널**(release channel): 새 버전을 언제 받을지 정하는 배포 경로다. `latest` 는 즉시, `stable` 은 보통 약 일주일 늦게 받는다.
