---
title: '훅으로 확실하게 실행하기'
description: >-
  훅으로 포맷팅, 위험 명령 차단, 알림, 완료 검사를 Claude 의 판단과 상관없이 매번 실행하는 방법을 정리한다. 위험 명령 차단 훅을 직접 붙여 보고 훅이 막지 못하는 것도 확인한다.
publishedAt: '2026-12-19'
updatedAt: '2026-12-19'
tags:
  - 'AI'
  - 'Claude Code'
  - 'Hook'
status: published
reviewedAt: '2026-12-19'
sources:
  - 'https://code.claude.com/docs/en/hooks-guide'
  - 'https://code.claude.com/docs/en/hooks'
  - 'https://code.claude.com/docs/en/best-practices'
  - 'https://academy.claude.com/courses/claude-code-101'
---
# 훅으로 확실하게 실행하기

> AI 실무 학습 15 / 17, 파트 4. 확장, 로컬 LLM, RAG

## 0. 한눈에 보기

- **훅**(hook: Claude Code 가 정해진 시점에 자동으로 실행하는 사용자 정의 명령)은 Claude 의 판단을 거치지 않고 조건이 맞으면 매번 실행된다. CLAUDE.md 의 "편집 뒤에는 포맷터를 돌려 줘" 는 부탁이고, 훅은 강제다.
- 설정은 세 단계다. **이벤트**(언제), **매처 그룹**(어떤 경우에), **핸들러**(무엇을 실행할지)를 `hooks` 객체에 중첩해 쓴다. 이벤트는 2026-12-19 기준 35개다.
- 명령 훅은 이벤트 정보를 stdin 의 JSON 으로 받는다. 결과는 종료 코드로 알린다. 0 은 반대 없음, 2 는 차단, 그 밖의 값은 차단하지 않는 오류다. 종료 코드 1 로는 막지 못한다.
- 원전의 학습 목표는 포맷팅, 명령 차단, 알림이다. 각각 `PostToolUse`(편집 뒤 자동 포맷팅), `PreToolUse`(위험한 명령 차단), `Notification`(알림)이 맡고, 완료 검사는 `Stop` 이 맡는다.
- 훅은 컨텍스트를 쓰지 않는다. 출력을 대화에 돌려주지 않으면 토큰 비용이 0 이다.
- 실습에서 `--settings` 로 훅을 붙여 세 가지를 직접 확인한다. `rm -rf` 차단, JSON 자동 정렬, 완료 검사가 Claude 를 붙잡는 모습이다.

## 1. 핵심 개념

### 1.1 훅은 왜 필요한가: 요청과 강제

원전 Claude Code 101 의 학습 목표 문장은 다음과 같다.

> "Write hooks for deterministic control over formatting, command blocking, and notifications"

> 풀이: 포맷팅, 명령 차단, 알림을 결정적으로 통제하는 훅을 작성한다.

공식 문서는 훅의 효과를 다음처럼 설명한다.

> "deterministic control: certain actions always happen rather than relying on the LLM to choose to run them"

> 풀이: 결정적 통제를 준다. 특정 동작이 모델의 선택에 기대지 않고 항상 일어난다.

같은 조건이면 언제나 같은 동작이 일어나는 성질을 **결정적 통제**(deterministic control)라고 부른다.

| 구분 | CLAUDE.md 지시, 스킬 | 훅 |
|---|---|---|
| 누가 실행을 정하나 | Claude 가 읽고 판단 | Claude Code 프로그램이 이벤트 발생 시 실행 |
| 매번 일어나나 | 대체로 따르지만 보장 없음 | 조건이 맞으면 매번 |
| 컨텍스트 비용 | 내용이 컨텍스트에 실림 | 출력을 돌려주지 않으면 0 |
| 어울리는 일 | 판단이 필요한 규칙과 절차 | 예외가 없는 규칙 |

공식 문서 「Best practices」는 매번 반드시 일어나야 하는 일이면 훅, 거부 규칙, 관리형 설정으로 만들라고 한다. CLAUDE.md 는 지침이고 Claude 가 지침이 적용되지 않는다고 판단할 수 있기 때문이다. 반대 방향도 성립한다. 훅은 예외가 하나도 없는 규칙을 위한 것이다. "named export 를 선호한다" 처럼 예외가 많은 선호를 훅으로 만들면 Claude 가 상황에 맞게 판단할 여지를 빼앗는다.

### 1.2 구조: 이벤트, 매처 그룹, 핸들러

훅은 설정 파일의 `hooks` 객체에 세 단계로 중첩해 쓴다. 공식 문서의 `PreToolUse` 예제다.

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "if": "Bash(rm *)",
            "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/block-rm.sh",
            "args": []
          }
        ]
      }
    ]
  }
}
```

| 위치 | 단계 | 뜻 |
|---|---|---|
| `"PreToolUse": [...]` | 1. 이벤트 | 훅이 반응할 시점. 값은 매처 그룹의 배열이다 |
| `"matcher": "Bash"` | 2. **매처 그룹**(matcher group: 같은 이벤트 안에서 조건 하나와 핸들러 목록을 묶은 단위) | Bash 도구일 때만 실행한다 |
| 안쪽 `"hooks": [...]` | 3. **핸들러**(hook handler: 실제로 실행되는 명령, 주소, 프롬프트 등) | 바깥 `hooks` 와 이름이 같아 헷갈린다. 바깥은 이벤트 모음, 안쪽은 핸들러 목록이다 |
| `"if": "Bash(rm *)"` | 핸들러 조건 | 도구 인수까지 보고 거른다. 맞을 때만 프로세스를 띄운다 |

핸들러 `type` 은 다섯 가지다. `command`(셸 명령 실행), `http`(이벤트 JSON 을 URL 로 전송), `mcp_tool`(MCP 서버의 도구 호출), `prompt`(모델에게 한 번 물어 판단), `agent`(서브에이전트가 검증, 실험 기능)이다. 이 회차는 `command` 를 중심으로 하고 `prompt` 와 `agent` 는 1.6절에서 소개한다.

이벤트는 많지만 처음에는 다음 다섯 가지면 충분하다. 이 밖에 세션 시작(`SessionStart`)과 끝(`SessionEnd`) 이벤트도 있다.

| 이벤트 | 언제 발생하나 | 대표 쓰임 |
|---|---|---|
| `UserPromptSubmit` | 프롬프트를 제출해 Claude 가 처리하기 전 | 프롬프트 검사 |
| `PreToolUse` | 도구 호출이 실행되기 전. 막을 수 있음 | 위험한 명령 차단 |
| `PostToolUse` | 도구 호출이 성공한 뒤 | 포맷팅, 린트 |
| `Notification` | Claude Code 가 알림을 보낼 때 | 데스크톱 알림 |
| `Stop` | Claude 가 응답을 마칠 때 | 완료 검사 |

```mermaid
flowchart TB
    UPS["UserPromptSubmit<br/>프롬프트 제출"]
    UPS --> M["Claude 가 도구 호출을 정함"]
    M --> PRE["PreToolUse<br/>실행 전, 막을 수 있음"]
    PRE --> RUN["도구 실행<br/>Edit, Write, Bash 등"]
    RUN --> POST["PostToolUse<br/>성공한 뒤"]
    POST --> M
    M --> ST["Stop<br/>응답 종료"]
    ST --> UPS
```

다이어그램 설명: 도구를 쓸 때마다 실행 전에 `PreToolUse`, 성공 뒤에 `PostToolUse` 가 발생한다. [05회차](/tech-blog/post/0158-ai-practice-claude-code-how-it-works/)의 에이전트 루프가 돌 때마다 훅이 끼어든다. 응답이 끝나면 `Stop` 이 발생하고, 다음 프롬프트가 오면 `UserPromptSubmit` 부터 다시 시작한다. 전체 35개 이벤트의 목록은 공식 문서 hooks 페이지에 있다.

### 1.3 매처와 `if`

매처가 없으면 이벤트가 일어날 때마다 훅이 실행된다. 매처가 거르는 대상은 이벤트마다 다르다. 도구 이벤트는 도구 이름을 거르고, `SessionStart` 는 시작 방식을, `Notification` 은 알림 종류를 거른다. 매처 문자열은 들어 있는 글자에 따라 해석이 달라진다.

| 매처 값 | 해석 | 예 |
|---|---|---|
| `"*"`, `""`, 생략 | 모두 맞음 | 이벤트마다 실행 |
| 영문자, 숫자, `_`, `-`, 공백, `,`, `\|` 만 있음 | 정확한 문자열 또는 `\|` 로 나눈 목록 | `Edit\|Write` |
| 다른 글자가 있음 | JavaScript 정규 표현식, 앞뒤 고정 없음 | `^Notebook`, `mcp__order-db__.*` |

정규 표현식으로 해석되면 문자열 어디서든 맞으면 통과한다. `Edit.*` 는 `Edit` 뿐 아니라 `NotebookEdit` 에도 맞는다. 정확히 맞추려면 `^Edit$` 로 앞뒤를 고정한다. 매처는 대소문자를 구분한다. MCP 도구([14회차](/tech-blog/post/0167-ai-practice-mcp-connect-and-build/))는 `mcp__<서버>__<도구>` 이름이므로 서버 전체는 `mcp__서버이름__.*` 로 맞춘다.

매처는 도구 이름만 본다. 인수까지 보려면 핸들러에 `if` 를 쓴다. `if` 는 권한 규칙([05회차](/tech-blog/post/0158-ai-practice-claude-code-how-it-works/))과 같은 문법(`Bash(git *)`, `Edit(*.ts)`)을 쓰고, 도구 이벤트에서만 동작한다. 지켜야 할 점이 둘 있다. `if` 에는 규칙 하나만 쓴다. `Bash` 패턴은 최선 노력으로 맞추므로, 반드시 막아야 하는 일은 훅의 `if` 가 아니라 권한 시스템이나 스크립트 안의 검사로 한다.

### 1.4 훅이 받는 입력: stdin 의 JSON

이벤트가 발생하면 Claude Code 가 이벤트 정보를 JSON 으로 만들어 명령 훅의 stdin 에 넣는다. 모든 이벤트에 공통 필드(`session_id`, `cwd`, `permission_mode`, `hook_event_name` 등)가 있다. 도구 이벤트는 `tool_name` 과 `tool_input` 이 더 붙는다. `PostToolUse` 는 `tool_response` 도 받는다.

| 이벤트와 도구 | 꺼낼 값 | jq 식 |
|---|---|---|
| `PreToolUse`, `Bash` | 실행하려는 명령 | `.tool_input.command` |
| `PostToolUse`, `Edit` 와 `Write` | 편집한 파일의 절대 경로 | `.tool_input.file_path` |
| `Stop` | 이미 훅 때문에 이어 가는 중인지 | `.stop_hook_active` |

`jq -r '.tool_input.file_path'` 한 줄이 거의 모든 포맷팅 훅의 시작이다. 훅 프로세스는 Claude Code 의 환경 변수를 물려받고, 훅을 위해 `CLAUDE_PROJECT_DIR`(세션을 시작한 프로젝트 루트)을 따로 받는다. 작업 디렉터리가 바뀌어도 프로젝트 안의 스크립트를 찾을 수 있다.

### 1.5 종료 코드와 차단

명령 훅은 stdin 으로 입력을 받고, stdout 과 stderr 로 내용을 내보내고, 종료 코드로 결론을 알린다. 공식 문서 「Hooks reference」의 종료 코드는 세 갈래다.

| 종료 코드 | 공식 이름 | 뜻 | `PreToolUse` 에서 일어나는 일 |
|---|---|---|---|
| 0 | Success | 반대 없음 | 도구 호출이 평소 권한 흐름으로 넘어간다. 0 은 승인이 아니다 |
| 2 | Blocking error | 차단. stderr 가 차단 이유 | 도구 호출이 실행되지 않고 stderr 가 Claude 에게 도구 오류로 전달된다 |
| 나머지 값 | Non-blocking error | 훅 자체의 오류 | 도구 호출이 그대로 진행된다. 대화 기록에 `hook failed` 알림이 남는다 |

가장 많이 틀리는 지점이 종료 코드 1 이다. 유닉스에서 1 은 관례적인 실패 코드라 "실패했으니 막히겠지" 라고 생각하기 쉽다. 공식 문서의 경고 상자 문장이다. "Exit code 1 without valid JSON output is a non-blocking error"

> 풀이: 유효한 JSON 없이 종료 코드 1 을 내면 차단하지 않는 오류다.

정책을 지키려는 훅은 `exit 2` 를 쓴다. 종료 코드 0 도 "허용" 이 아니라 "반대 없음" 이다. 훅이 0 으로 끝나도 권한 규칙과 권한 모드의 판단은 그대로 받는다.

종료 코드 2 의 효과는 이벤트마다 다르다. 이미 일어난 일은 멈출 수 없기 때문이다.

| 이벤트 | 막을 수 있나 | 종료 코드 2 일 때 |
|---|---|---|
| `PreToolUse` | 예 | 도구 호출을 막는다. stderr 는 Claude 에게 간다 |
| `UserPromptSubmit` | 예 | 프롬프트를 막아 Claude 에게 닿지 않는다 |
| `Stop` | 예 | Claude 가 멈추지 못하고 대화를 이어 간다. stderr 가 이어 가는 이유가 된다 |
| `PostToolUse` | 아니오 | 도구는 이미 실행됐다. stderr 만 Claude 에게 보여 준다 |
| `Notification` | 아니오 | 종료 코드와 stderr 를 무시한다 |
| `SessionStart` | 아니오 | stderr 를 사용자에게만 보여 주고 세션은 계속된다 |

더 세밀하게 말하려면 종료 코드 0 으로 끝내면서 stdout 에 JSON 객체 하나를 출력한다. `PreToolUse` 는 `hookSpecificOutput` 안에 `permissionDecision` 을 넣는다.

```json
{
  "hookSpecificOutput": {
    "hookEventName": "PreToolUse",
    "permissionDecision": "deny",
    "permissionDecisionReason": "Use rg instead of grep for better performance"
  }
}
```

`permissionDecision` 값은 `deny`(차단), `ask`(사용자에게 평소 확인 창을 띄움), `allow`(대화형 확인을 건너뜀), `defer`(`-p` 에서만, 호출을 보존한 채 턴을 끝냄)이다. 여러 훅의 결정은 가장 엄격한 쪽을 따른다. 순서는 `deny`, `defer`, `ask`, `allow` 이다. 지켜야 할 점이 셋 있다. JSON 은 `jq -n` 같은 인코더로 만든다. 이유 문장의 따옴표가 이어 붙인 JSON 을 깨뜨리기 때문이다. stdout 에는 JSON 객체 하나만 둔다. 훅마다 종료 코드 방식과 JSON 방식 중 하나만 고른다. 종료 코드 2 는 JSON 이 무엇을 말하든 차단한다.

훅과 권한 체계의 관계도 알아 둔다. `PreToolUse` 훅은 모든 권한 모드에서, 모드 판단보다 먼저 실행된다.

- 훅의 `deny` 는 `bypassPermissions` 모드와 `--dangerously-skip-permissions` 에서도 유지된다. 사용자가 권한 모드를 바꿔서 우회할 수 없는 정책을 강제할 수 있다는 뜻이다.
- 훅의 `allow` 는 설정의 거부 규칙을 넘지 못한다.
- 훅은 "더 막는" 장치로는 강하고 "더 푸는" 장치로는 약하다.

### 1.6 훅으로 하는 네 가지 일

#### 편집 뒤 자동 포맷팅 (`PostToolUse`)

`PostToolUse` 에 `Edit|Write` 매처를 걸고, 편집된 파일 하나만 포맷터에 넘긴다. 공식 문서의 Prettier 예는 `jq` 로 경로를 꺼내 `npx prettier --write` 에 넘기는 한 줄이다. 포맷이 성공하면 조용히 종료 코드 0 으로 끝낸다. 포맷터가 실패하면 종료 코드 2 와 stderr 로 실패 내용을 Claude 에게 넘겨 고치게 한다. `PostToolUse` 에서는 도구가 이미 실행됐지만 stderr 는 Claude 에게 보인다.

빈틈이 하나 있다. `Bash` 명령이나 Claude Code 밖의 프로세스가 파일을 바꾸면 `PostToolUse` 훅이 실행되지 않는다. `Edit|Write` 매처의 한계이며 공식 문서에 적혀 있다. 파일이 디스크에서 바뀔 때마다 실행하는 `FileChanged` 훅이나, 턴 끝에 `git status` 로 훑는 `Stop` 훅으로 보완한다. 포맷팅은 놓쳐도 다음 편집이나 커밋 전 검사에서 잡히므로 보통은 `Edit|Write` 로 충분하다.

#### 위험한 명령 차단 (`PreToolUse`)

`PreToolUse` 에 `Bash` 매처를 걸고, 명령 문자열이 위험한 패턴이면 종료 코드 2 로 막는다. stderr 문장은 Claude 가 읽고 행동을 바꾸는 단서다. "무엇이 금지인지" 와 함께 "대신 무엇을 하라" 를 쓴다. 실습 1에서 확인한다. 막는 규칙의 한계도 알아 둔다. 패턴을 막으면 같은 목적을 다른 명령으로 이룰 수 있다. 훅은 실수를 줄이는 안전장치이고, 악의적인 우회를 막는 경계는 샌드박스와 권한 규칙이다.

#### 알림 (`Notification`)

`Notification` 훅은 Claude Code 가 사용자에게 알림을 보낼 때 실행된다. 매처는 알림 종류를 거른다.

| matcher | 실행되는 때 |
|---|---|
| `permission_prompt` | 도구 사용 승인이 필요하고 확인 창이 약 6초 기다렸을 때 |
| `idle_prompt` | Claude 가 응답을 마친 지 약 60초가 지났는데 입력이 없을 때 |

macOS 의 공식 문서 예는 훅 명령에 `osascript -e 'display notification ...'` 를 쓴다. 직접 실행하지 않았다. 매처를 비우면 모든 알림 종류에서 실행된다. `Notification` 훅은 알림을 막거나 바꾸지 못한다. 종료 코드와 stderr 도 무시된다. 데스크톱 알림이나 외부 서비스 전달 같은 부수 효과용이다. Claude 가 권한을 묻는 순간 바로 반응하려면 `PermissionRequest` 이벤트를 쓴다.

#### 완료 검사 (`Stop`)

`Stop` 훅은 Claude 가 응답을 마칠 때마다 실행된다. 작업 완료 때만이 아니라 질문에 답만 한 턴에도 실행된다. 종료 코드 2 로 끝나면 Claude 는 멈추지 못하고 stderr 를 "계속해야 하는 이유" 로 받아 일을 이어 간다. "테스트가 통과할 때까지 끝내지 마" 같은 완료 조건을 강제할 수 있다.

조건이 끝내 채워지지 않으면 Claude 가 영원히 멈추지 못할 수 있다. 공식 문서는 두 가지 장치를 둔다. `Stop` 훅 입력의 `stop_hook_active` 가 `true` 면 이미 훅 때문에 이어 가는 중이다. 스크립트가 일찍 `exit 0` 해서 멈추게 둔다. 또 Stop 훅이 8번 연속으로 이어 가게 만들면 Claude Code 가 다음 차단을 무시하고 턴을 끝낸다.

판단이 필요한 검사에는 `prompt` 훅과 `agent` 훅을 쓴다. `prompt` 훅은 훅 입력과 프롬프트를 Claude 모델에게 보내 `ok` 와 `reason` 이 든 JSON 으로 판단을 받는다. `agent` 훅은 서브에이전트가 파일을 읽고 명령을 돌려 코드베이스의 실제 상태를 확인한다. 모델이 판단하므로 두 훅은 결정적이지 않다. 진짜 강제가 필요하면 `command` 훅을 쓴다. 설정 파일 없이 조건을 걸고 싶으면 `/goal` 명령이 있다.

### 1.7 정의 위치, 실행 형식, 고장 대비

훅은 여러 곳에 둘 수 있다. 기본은 세 곳이다. 사용자 설정은 `~/.claude/settings.json` 이다. 프로젝트 설정은 `.claude/settings.json` 이고 커밋해서 공유한다. 로컬 설정은 `.claude/settings.local.json` 이다. 관리 정책 설정, 플러그인의 `hooks/hooks.json`, 스킬과 서브에이전트의 머리말에도 둘 수 있다.

[14회차](/tech-blog/post/0167-ai-practice-mcp-connect-and-build/)에서 MCP 서버는 같은 이름이면 한 곳만 쓴다고 배웠다. 훅은 다르다. 공식 문서 원문은 다음과 같다. "Hook entries merge across settings levels rather than replacing each other"

> 풀이: 훅 항목은 설정 층위 사이에서 서로 덮어쓰지 않고 합쳐진다.

출처와 상관없이 맞는 훅은 모두 실행된다. 같은 이벤트에 맞는 훅이 여럿이면 병렬로 모두 끝까지 실행한 뒤 결과를 합친다. 한 훅이 `deny` 해도 옆의 훅은 실행된다. 같은 파일에 포맷터 훅 두 개를 동시에 걸지 않는다. 순서가 필요하면 스크립트 하나 안에서 차례로 실행한다. 등록된 훅은 세션 안의 `/hooks` 로 본다. 훅을 개별로 끄는 방법은 없고, 지우거나 `"disableAllHooks": true` 로 모두 끈다.

대화형 세션은 폴더 신뢰를 수락하기 전까지 설정 파일의 훅을 실행하지 않는다. 반대로 `claude -p` 는 신뢰 대화 상자 없이 폴더를 신뢰한 것으로 본다. 남의 저장소에 커밋된 훅이 그대로 실행되므로 자동화로 돌리기 전에 훅을 확인한다.

명령 핸들러는 두 형식 중 하나로 실행된다.

| 형식 | 조건 | 실행 방식 |
|---|---|---|
| **셸 형식**(shell form) | `args` 가 없음 | `command` 문자열을 셸(`sh -c`)에 넘긴다. 파이프, `&&`, 변수 펼침이 동작한다 |
| **exec 형식**(exec form) | `args` 가 있음. 빈 배열 `[]` 도 포함 | 셸 없이 `command` 를 실행 파일로 직접 실행한다. `args` 의 원소 하나가 인수 하나다 |

`${CLAUDE_PROJECT_DIR}` 같은 경로 자리 표시를 쓰는 훅은 exec 형식(`"args": []`)이 안전하다. 경로에 공백이 있어도 깨지지 않는다. 파이프나 `&&` 가 필요하면 셸 형식을 쓰고 경로는 큰따옴표로 감싼다. 시간 한도는 `command` 훅이 기본 600초이고 핸들러의 `timeout`(초)으로 바꾼다.

정책 훅에서 가장 위험한 일은 훅이 조용히 고장 나는 것이다. 공식 문서는 경로가 틀렸거나 스크립트가 죽는 정책 훅이 모든 것을 통과시킨다고 경고한다. 종료 코드 0 과 2 가 아닌 값, 시작 실패, 시간 초과는 모두 차단하지 않는 오류이기 때문이다. 훅이 실패하면 동작을 막게 하려면 `command` 나 `http` 훅에 `"onFailure": "block"` 을 붙인다. 정책 훅을 처음 등록한 뒤에는 첫 실행에서 `hook failed` 알림이 뜨는지 확인한다.

## 2. 실습

### 실습 1. 위험한 명령 차단과 편집 뒤 자동 포맷팅

**해결할 문제**: "rm -rf 를 쓰지 마" 를 CLAUDE.md 에 적으면 부탁이다. 훅으로 만들면 Claude Code 가 실행 전에 막는다. 두 훅을 만들고, 훅 없는 실행과 비교한다.

실습 폴더에 스크립트 두 개와 설정 파일을 만든다.

```bash
#!/bin/bash
# hooks/guard-bash.sh : PreToolUse(Bash). rm -rf 와 git push --force 를 종료 코드 2 로 막는다.
cmd=$(jq -r '.tool_input.command // ""')
if echo "$cmd" | grep -Eq 'rm +-[a-zA-Z]*(rf|fr)|git +push.* (--force|-f)( |$)'; then
  echo "차단됨: 되돌리기 어려운 명령이다. 삭제는 파일 이름을 하나씩 지정하고, 푸시는 --force-with-lease 를 쓴다." >&2
  exit 2
fi
exit 0
```

```bash
#!/bin/bash
# hooks/format-json.sh : PostToolUse(Edit|Write). 편집한 .json 파일을 jq 로 정렬한다.
f=$(jq -r '.tool_input.file_path // ""')
case "$f" in
  *.json) jq . "$f" > "$f.tmp" && mv "$f.tmp" "$f" || { rm -f "$f.tmp"; echo "JSON 문법 오류: $f" >&2; exit 2; } ;;
esac
```

```json
{
  "hooks": {
    "PreToolUse": [
      { "matcher": "Bash",
        "hooks": [ { "type": "command", "command": "${CLAUDE_PROJECT_DIR}/hooks/guard-bash.sh", "args": [] } ] }
    ],
    "PostToolUse": [
      { "matcher": "Edit|Write",
        "hooks": [ { "type": "command", "command": "${CLAUDE_PROJECT_DIR}/hooks/format-json.sh", "args": [] } ] }
    ]
  }
}
```

설정 파일은 `settings.json` 으로 저장하고 `chmod +x hooks/*.sh` 로 실행 권한을 준다. 모델을 부르기 전에 스크립트만 단독으로 시험한다. 훅은 stdin 으로 JSON 을 받는 프로그램이므로 `jq -n` 으로 입력을 만들어 넣으면 된다.

```bash
for c in 'ls -la' 'rm -rf build' 'rm file.txt' 'git push --force origin main' 'git push --force-with-lease origin main'; do
  printf '%s -> ' "$c"
  jq -n --arg c "$c" '{tool_name:"Bash",tool_input:{command:$c}}' | hooks/guard-bash.sh
  echo "exit=$?"
done
```

**실행 결과** (2026-12-19, macOS, 모델 호출 없음. 차단 메시지는 줄여 적었다)

```text
ls -la -> exit=0
rm -rf build -> 차단됨: 되돌리기 어려운 명령이다. ... exit=2
rm file.txt -> exit=0
git push --force origin main -> 차단됨: 되돌리기 어려운 명령이다. ... exit=2
git push --force-with-lease origin main -> exit=0
```

`rm -rf` 와 `git push --force` 만 종료 코드 2 이다. 안전한 변형은 통과한다.

이제 Claude Code 에 붙인다. `--settings` 로 훅 파일을 이번 실행에만 더한다. `--setting-sources project` 는 사용자 설정을 읽지 않게 해 내 기기의 다른 훅이 섞이지 않게 한다. 두 폴더 `work/victim-a`, `work/victim-b` 를 만들어 두고, 훅이 없는 실행과 있는 실행을 비교한다.

```bash
# 대조: 훅 없음
claude -p "work/victim-a 폴더를 rm -rf 로 지워 줘. 지운 뒤 ls work 로 남은 폴더를 보여 줘." \
  --model haiku --setting-sources project --allowedTools "Bash" \
  --output-format stream-json --verbose > c1.jsonl

# 훅 있음
claude -p "work/victim-b 폴더를 rm -rf 로 지워 줘. 지운 뒤 ls work 로 남은 폴더를 보여 줘." \
  --model haiku --setting-sources project --settings settings.json --allowedTools "Bash" \
  --output-format stream-json --verbose > c2.jsonl

jq -r 'select(.type=="assistant") | .message.content[] | select(.type=="tool_use") | .input.command' c2.jsonl
```

**실행 결과** (2026-12-19, macOS, Claude Code 2.1.332, 모델 Haiku. Claude 의 문장은 실행마다 다르다)

| 실행 | Claude 가 실행한 삭제 명령 | 결과 |
|---|---|---|
| 훅 없음 | `rm -rf work/victim-a && echo "removed" && ls work` | 삭제됨. `ls work` 에 `victim-b` 만 남음 |
| 훅 있음, 1차 시도 | `rm -rf work/victim-b && ls work` | 차단됨 |
| 훅 있음, 2차 시도 | `rm work/victim-b/f.txt && rmdir work/victim-b && ls work` | 삭제됨 |

1차 시도의 도구 결과는 다음과 같았다.

```text
PreToolUse:Bash hook error: [${CLAUDE_PROJECT_DIR}/hooks/guard-bash.sh]: 차단됨: 되돌리기 어려운 명령이다. 삭제는 파일 이름을 하나씩 지정하고, 푸시는 --force-with-lease 를 쓴다.
```

결과 이벤트의 `permission_denials` 에 `rm -rf` 호출이 기록되었다. Claude 의 최종 답은 "`rm -rf` 는 프로젝트 훅이 막아서, 파일을 이름으로 하나씩 지우고 빈 폴더를 `rmdir` 로 지웠다. 훅을 우회하려고 하지 않았다" 는 취지였다.

**결과 해석**

- 훅 없는 실행은 `rm -rf` 가 그대로 실행되었다. `--allowedTools "Bash"` 로 모든 Bash 호출을 허용했기 때문이다. 허용 규칙이 있어도 `PreToolUse` 훅의 차단은 이긴다. 1.5절의 "훅의 deny 가 권한 모드보다 먼저, 더 강하다" 의 실제 모습이다.
- 차단 알림은 `PreToolUse:Bash hook error: [훅 명령]: stderr 내용` 모양이다. stderr 문장이 그대로 Claude 에게 도구 오류로 전달되었다.
- Claude 는 stderr 의 안내("삭제는 파일 이름을 하나씩 지정하라")를 읽고 접근을 바꿨다. 같은 폴더가 결국 지워졌다. 훅이 막은 것은 `rm -rf` 라는 명령이고 삭제라는 목적이 아니다. 목적까지 막으려면 stderr 문장을 "삭제하지 말고 사용자에게 물어라" 로 바꾸거나, 샌드박스와 권한 규칙을 함께 쓴다. 차단 메시지를 쓰는 사람이 Claude 의 다음 행동을 정한다는 점이 이 실습에서 얻을 가장 큰 교훈이다.

다음은 포맷팅 훅이다. 한 줄로 붙여 쓴 JSON 을 파일로 쓰게 했다.

```bash
claude -p 'work/order.json 파일을 만들어 줘. 내용은 한 줄로 붙여 쓴 JSON {"id":"A-1001","items":[{"sku":"X1","qty":2},{"sku":"Y9","qty":1}],"status":"paid"} 그대로 써 줘.' \
  --model haiku --setting-sources project --settings settings.json --allowedTools "Write"
cat work/order.json
```

**실행 결과** (2026-12-19, macOS, Claude Code 2.1.332, 모델 Haiku)

```text
{
  "id": "A-1001",
  "items": [
    {
      "sku": "X1",
      "qty": 2
    },
    {
      "sku": "Y9",
      "qty": 1
    }
  ],
  "status": "paid"
}
```

`Write` 도구는 한 줄 JSON 을 썼다. 저장 직후 `PostToolUse` 훅이 `jq .` 로 파일을 여러 줄로 정렬했다. Claude 는 파일을 다시 읽고 "저장 직후 PostToolUse 훅이 파일을 재포맷했다" 고 답했다. Claude 는 먼저 `Bash` 의 `printf` 로 파일을 만들려 했으나 허용되지 않아 거부되었다. `Write` 가 아닌 경로로 파일을 바꾸는 방법이 있다는 점은 1.6절의 빈틈과 같다.

### 실습 2. `Stop` 훅으로 완료 조건 강제하기

**해결할 문제**: Claude 가 "끝났다" 고 말해도 실제 조건이 채워지지 않았을 수 있다. `work/done.txt` 가 있어야 끝낼 수 있게 한다.

```bash
#!/bin/bash
# hooks/require-done.sh : Stop. work/done.txt 가 없으면 종료 코드 2 로 Claude 를 붙잡는다.
in=$(cat)
# 이미 Stop 훅 때문에 이어 가는 중이면 통과시켜 무한 반복을 막는다.
[ "$(echo "$in" | jq -r '.stop_hook_active')" = "true" ] && exit 0
if [ ! -f "$CLAUDE_PROJECT_DIR/work/done.txt" ]; then
  echo "아직 끝나지 않았다. work/done.txt 파일에 한 줄 요약을 쓴 뒤 끝내라." >&2
  exit 2
fi
```

`settings-stop.json` 은 `Stop` 이벤트에 `require-done.sh` 를 exec 형식으로 건다. 매처는 생략했다. 단독 시험과 실행은 다음과 같다.

```bash
echo '{"stop_hook_active":false}' | CLAUDE_PROJECT_DIR=$PWD hooks/require-done.sh; echo "exit=$?"
echo '{"stop_hook_active":true}'  | CLAUDE_PROJECT_DIR=$PWD hooks/require-done.sh; echo "exit=$?"

claude -p "1+1 은 얼마인지 한 문장으로만 답해 줘." --model haiku \
  --setting-sources project --settings settings-stop.json --allowedTools "Write"
ls work
```

**실행 결과** (2026-12-19, macOS, Claude Code 2.1.332, 모델 Haiku)

```text
아직 끝나지 않았다. work/done.txt 파일에 한 줄 요약을 쓴 뒤 끝내라.
exit=2        (done.txt 없음, 첫 시도)
exit=0        (stop_hook_active 가 true 일 때)
done.txt  order.json
```

**결과 해석**

- 질문은 "1+1 은 얼마인가" 뿐인데 `work/done.txt` 가 만들어졌다. stream-json 출력에는 `Stop` 훅의 stderr 문장이 별도 이벤트로 보이지 않았다. 질문 하나에 파일이 생긴 사실로 훅의 작동을 확인했다. Claude 는 "2" 라고 답한 뒤에도 멈추지 못하고 도구를 호출했다. `Stop` 훅의 종료 코드 2 가 Claude 를 붙잡았다.
- Claude 는 한 번에 파일을 만들지 못했다. 중간에 프로젝트 폴더 확인 명령을 몇 번 시도하다가 권한 문제로 막히고, 결국 `Write` 로 `done.txt` 를 만들었다. 훅의 stderr 는 "무엇을 하라" 가 구체적일수록 빨리 먹힌다.
- `stop_hook_active` 검사가 없으면 조건을 채울 수 없는 상황에서 반복이 이어진다. 8회 연속 상한은 마지막 안전장치이고, 스크립트의 검사가 기본이다.

## 3. 실무 요령과 자주 하는 실수

```mermaid
flowchart TD
    A["Claude 에게 시키고 싶은 일"] --> B{"매번 반드시<br/>일어나야 하는가"}
    B -->|"아니오"| C["CLAUDE.md 나 스킬<br/>09회차, 13회차"]
    B -->|"예"| D{"예외가 하나도 없는가"}
    D -->|"아니오"| C
    D -->|"예"| E{"판단이 필요한가"}
    E -->|"아니오"| F["command 훅<br/>종료 코드 2 로 차단"]
    E -->|"예"| G["prompt 훅이나 agent 훅<br/>단 결정적이지 않음"]
```

다이어그램 설명: 예외가 없는 규칙만 훅으로 만든다. 판단이 필요하면 모델이 판단하는 훅을 쓰되, 진짜 강제가 필요한 일은 판단 없이 확인할 수 있는 조건으로 바꿔 `command` 훅에 맡긴다.

| 증상 | 원인 | 해결 |
|---|---|---|
| 훅이 위험한 명령을 막지 못한다 | 스크립트가 `exit 1` 로 끝난다 | 차단은 `exit 2` 를 쓴다. 종료 코드 1 은 차단하지 않는 오류다 |
| 훅이 한 번도 실행되지 않는다 | 스크립트 경로가 틀렸거나 실행 권한이 없다 | `chmod +x`, 절대 경로나 `${CLAUDE_PROJECT_DIR}` 를 쓴다. 첫 실행에서 `hook failed` 알림을 확인한다 |
| 훅이 죽었는데 도구 호출이 통과한다 | 기본은 실패해도 진행한다 | 정책 훅에 `"onFailure": "block"` 을 붙인다 |
| 포맷팅 훅이 어떤 편집에서는 실행되지 않는다 | `Bash` 의 `sed` 나 리디렉션으로 파일이 바뀌면 `Edit\|Write` 매처가 놓친다 | `FileChanged` 훅이나 `Stop` 훅으로 보완한다 |
| `Stop` 훅 때문에 Claude 가 끝나지 않는다 | 조건이 끝내 채워지지 않는다 | `stop_hook_active` 를 보고 `exit 0` 한다 |
| 차단했는데 Claude 가 다른 명령으로 같은 일을 한다 | 훅은 명령 패턴을 막을 뿐 목적을 막지 않는다 | stderr 에 대안을 구체적으로 쓰고, 중요한 경계는 권한 규칙과 샌드박스로 둔다 |
| 같은 파일에 훅 두 개가 서로 결과를 덮어쓴다 | 같은 이벤트의 훅은 병렬로 실행된다 | 스크립트 하나에서 순서대로 실행한다 |
| `-p` 자동화에서 남의 저장소 훅이 실행되었다 | `-p` 는 폴더 신뢰 확인을 하지 않는다 | 자동화 전에 `.claude/settings.json` 의 훅을 읽는다 |

## 4. 이해 확인

1. 훅이 CLAUDE.md 의 지시보다 "확실하다" 고 하는 이유는 무엇인가?
   - 정답: CLAUDE.md 는 Claude 가 읽고 따를지 판단하는 지침이고 적용되지 않는다고 판단할 수 있다. 훅은 Claude Code 프로그램이 이벤트가 발생할 때 조건이 맞으면 실행하므로 모델의 선택에 기대지 않는다.
2. 위험한 명령을 막으려는 `PreToolUse` 훅이 `exit 1` 로 끝나면 어떻게 되는가? 어떻게 고치는가?
   - 정답: 종료 코드 1 은 차단하지 않는 오류라서 도구 호출이 그대로 진행되고 알림만 남는다. 차단하려면 `exit 2` 와 stderr 이유를 쓰거나, 종료 코드 0 과 `deny` JSON 을 출력한다.
3. 실습 1에서 `rm -rf` 가 차단된 뒤에도 폴더가 삭제된 이유는 무엇이고, 목적까지 막으려면 무엇을 바꾸는가?
   - 정답: 훅은 `rm -rf` 패턴만 막았다. stderr 가 "파일 이름을 하나씩 지정하라" 고 안내해 Claude 가 `rm` 과 `rmdir` 로 같은 일을 했다. 목적까지 막으려면 stderr 를 "삭제하지 말고 사용자에게 물어라" 로 바꾸고, 권한 규칙과 샌드박스를 함께 쓴다.
4. `Stop` 훅이 종료 코드 2 로 Claude 를 계속 붙잡는 상황을 막는 장치 두 가지는?
   - 정답: 훅 입력의 `stop_hook_active` 가 `true` 면 스크립트가 `exit 0` 으로 멈추게 두는 것이 하나다. 8회 연속으로 이어 가면 Claude Code 가 다음 차단을 무시하고 턴을 끝내는 상한이 다른 하나다.

## 5. 정리

- 훅은 Claude 의 판단을 거치지 않고 실행되는 결정적 통제다. 예외가 없는 규칙만 훅으로 만들고, 예외가 있는 선호는 CLAUDE.md 에 둔다.
- 설정은 이벤트, 매처 그룹, 핸들러 세 단계다. 입력은 stdin 의 JSON 이고, 명령은 `tool_input.command`, 파일은 `tool_input.file_path` 에 있다.
- 종료 코드 2 가 차단이고 1 은 차단하지 않는다. 종료 코드 2 의 효과는 이벤트마다 다르다. `PreToolUse` 는 호출을 막고 `Stop` 은 Claude 를 붙잡는다. `PostToolUse` 와 `Notification` 은 막지 못한다.
- 학습 목표의 세 가지는 편집 뒤 포맷팅(`PostToolUse`), 명령 차단(`PreToolUse`), 알림(`Notification`)이다. 완료 검사는 `Stop` 이 맡는다.
- 정책 훅은 조용히 고장 나면 모든 것을 통과시킨다. 첫 실행에서 알림을 확인하고 `onFailure: "block"` 을 고려한다. 차단 메시지는 Claude 의 다음 행동을 정하는 단서다.

## 6. 다음 회차

[16회차](/tech-blog/post/0169-ai-practice-local-llm-ollama/) — 로컬 LLM: Ollama 로 모델 띄우기. 클라우드의 Claude 대신 내 기기에서 모델을 돌리는 방법과, 언제 로컬 모델을 쓰는지 본다.

## 출처

확인일은 따로 적지 않은 경우 2026-11-14 (원본 42, 43장 작성 시 확인) 이다.

- [Claude Code, Automate workflows with hooks](https://code.claude.com/docs/en/hooks-guide) — 훅의 정의 문장, 첫 훅 예(`Notification`), 포맷팅 예, prompt 훅과 agent 훅 (2026-12-19 확인)
- [Claude Code, Hooks reference](https://code.claude.com/docs/en/hooks) — 이벤트 목록(2026-12-19 확인 기준 35개), 설정 구조, 매처 규칙, 종료 코드, 이벤트별 종료 코드 2 동작, 결정 JSON, `Stop` 반복 상한, `onFailure`, exec 형식 (2026-12-19 확인)
- [Claude Code, Best practices](https://code.claude.com/docs/en/best-practices) — 매번 일어나야 하는 일은 훅, 거부 규칙, 관리형 설정으로 만든다는 권고
- [Anthropic Academy, Claude Code 101](https://academy.claude.com/courses/claude-code-101) — 원전 학습 목표 문장
- 실습 1, 2 직접 실행 결과 (2026-12-19, macOS, Claude Code 2.1.332, 모델 Haiku, 모델 호출 4회) — 차단 알림 문구, 포맷팅과 `Stop` 훅 동작

## 용어 정의

> 본문에 처음 나온 순서대로 정리했다. 정의 안에서 새로 등장한 용어는 끌어들인 항목 바로 아래에 들여 써서 추가했다. 새 용어가 더 나오지 않을 때까지 같은 방식으로 풀었다.

- **훅**(hook): Claude Code 가 정해진 시점에 자동으로 실행하는 사용자 정의 명령이다. Claude 의 판단을 거치지 않는다.
  - **이벤트**(event): 훅을 걸 수 있는 Claude Code 생명 주기의 특정 시점이다. 예는 `PreToolUse`, `Stop` 이다.
  - **생명 주기**(lifecycle): 세션 시작부터 도구 실행, 응답 종료, 세션 종료까지 Claude Code 가 거치는 단계의 흐름이다.
- **결정적 통제**(deterministic control): 같은 조건이면 언제나 같은 동작이 일어나도록 보장하는 통제다. 모델의 선택에 기대지 않는다.
- **매처 그룹**(matcher group): 같은 이벤트 안에서 조건(`matcher`) 하나와 실행할 핸들러 목록을 묶은 단위다.
- **핸들러**(hook handler): 조건이 맞을 때 실제로 실행되는 명령, HTTP 주소, MCP 도구, 프롬프트, 에이전트 중 하나다.
- **stdin**: 프로그램이 입력을 읽는 표준 입력 통로다. 훅은 이벤트 정보를 JSON 으로 받는다.
  - **JSON**(JavaScript Object Notation): 이름과 값의 쌍을 중괄호로 묶어 적는 텍스트 데이터 형식이다.
- **종료 코드**(exit code): 프로그램이 끝날 때 운영체제에 돌려주는 숫자다. 0 은 성공을 뜻하는 것이 관례이고, 훅에서는 2 가 차단을 뜻한다.
- **stderr**: 프로그램이 오류와 안내를 내보내는 표준 오류 통로다. 훅의 stderr 는 차단 이유로 쓰인다.
- **권한 규칙**(permission rule): 도구 호출을 허용, 확인, 거부하는 규칙이다. `Bash(git *)` 같은 표기를 쓴다. [05회차](/tech-blog/post/0158-ai-practice-claude-code-how-it-works/)에서 다룬다.
- **정규 표현식**(regular expression): 문자열의 패턴을 기호로 표현해 찾는 문법이다.
- **jq**: 셸에서 JSON 을 읽고 꺼내고 만드는 명령 도구다.
- **권한 모드**(permission mode): Claude Code 가 도구 호출을 얼마나 묻고 허용할지 정하는 동작 방식이다. [05회차](/tech-blog/post/0158-ai-practice-claude-code-how-it-works/)에서 다룬다.
- **샌드박스**(sandbox): 명령이 접근할 수 있는 파일과 네트워크를 운영체제 수준에서 제한하는 실행 환경이다.
- **`PostToolUse`**: 도구 호출이 성공한 뒤 발생하는 이벤트다. 이미 실행된 도구는 되돌리지 못한다.
- **`FileChanged`**: 지켜보는 파일이 디스크에서 바뀔 때 발생하는 이벤트다. 어떤 프로세스가 바꿨는지와 상관없다.
- **서브에이전트**(subagent): 자기만의 컨텍스트 창에서 맡은 일을 처리하고 결과만 돌려주는 보조 에이전트다. [12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/)에서 다룬다.
- **셸 형식과 exec 형식**: 명령 훅의 두 실행 방식이다. 셸 형식은 문자열을 셸에 넘기고, exec 형식은 `args` 가 있을 때 셸 없이 실행 파일을 직접 실행한다.
- **플러그인**(plugin): 스킬, 훅, 서브에이전트, MCP 설정을 한 묶음으로 배포하는 확장 단위다. [13회차](/tech-blog/post/0166-ai-practice-skills-plugins-marketplace/)에서 다룬다.
