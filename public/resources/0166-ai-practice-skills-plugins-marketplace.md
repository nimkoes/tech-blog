---
title: '스킬과 플러그인과 마켓플레이스'
description: >-
  스킬, 플러그인, 마켓플레이스가 무엇이고 공개 저장소의 플러그인을 설치하면 어떤 파일이 들어오고 무엇이 자동 실행되는지 정리한다. 확장 기능을 고르는 기준과 설치 전에 확인할 점을 다룬다.
publishedAt: '2026-12-19'
updatedAt: '2026-12-19'
tags:
  - 'AI'
  - 'Claude Code'
  - 'Skill'
  - 'Plugin'
status: published
reviewedAt: '2026-12-19'
sources:
  - 'https://code.claude.com/docs/en/skills'
  - 'https://code.claude.com/docs/en/plugins'
  - 'https://code.claude.com/docs/en/plugins/security'
  - 'https://code.claude.com/docs/en/plugins/install'
  - 'https://code.claude.com/docs/en/plugins/loading'
  - 'https://code.claude.com/docs/en/plugins/create'
  - 'https://code.claude.com/docs/en/plugins/create-marketplace'
  - 'https://code.claude.com/docs/en/features-overview'
  - 'https://academy.claude.com/courses/claude-code-101'
---
# 스킬과 플러그인과 마켓플레이스

> AI 실무 학습 13 / 17, 파트 4. 확장, 로컬 LLM, RAG

## 0. 한눈에 보기

- **스킬**(skill: 필요할 때 불러 쓰는 지시와 절차 묶음)은 폴더 하나와 `SKILL.md` 하나다. 이름과 설명만 항상 컨텍스트에 있고, 본문은 불릴 때 들어온다.
- 확장 기능은 쓰임이 다르다. 매번 지킬 사실은 CLAUDE.md, 반복 절차는 스킬, 큰 읽기 격리는 서브에이전트, 외부 서비스는 MCP, 예외 없이 실행할 일은 훅이다.
- **플러그인**(plugin: 스킬, 서브에이전트, 훅, MCP 서버를 한 단위로 묶어 설치하는 디렉터리)은 같은 설정을 여러 곳에서 쓸 때의 답이다. 만드는 동안은 `--plugin-dir` 로 설치 없이 불러 본다.
- "GitHub 에서 스타 많은 플러그인을 설치한다" 는 말은 공개 저장소의 파일을 내 컴퓨터에 내려받아 사용자 권한으로 돌린다는 뜻이다. 훅, MCP 서버 같은 일부는 사용자가 부르지 않아도 자동으로 실행된다.
- 설치 전에는 출처, 상세 창의 "Will install", `hooks/hooks.json`, `.mcp.json`, `bin/` 을 확인한다. 공식 검토 절차에 별 개수는 없다.

## 1. 핵심 개념

### 1.1 스킬은 폴더 하나와 SKILL.md 하나다

스킬은 `SKILL.md` 가 든 폴더다. 위쪽 frontmatter(머리말)에 설정을 쓰고, 아래쪽 본문에 Claude 가 따를 지시를 쓴다. 참고 문서와 스크립트 같은 **보조 파일**(supporting file: 스킬 폴더에 함께 두고 필요할 때만 읽거나 실행하는 파일)도 둘 수 있다.

```text
my-skill/
├── SKILL.md      필수. 개요와 지시
├── reference.md  자세한 참고 문서. 필요할 때 읽음
└── scripts/
    └── helper.py 실행만 함. 내용은 컨텍스트에 읽지 않음
```

스킬 내용은 두 종류다.

| 종류 | 담는 것 | 예 | 주로 부르는 쪽 |
|---|---|---|---|
| 참조 콘텐츠 | 작업에 적용할 지식. 규칙, 스타일 가이드 | `api-conventions` | Claude 가 관련 작업에서 스스로 |
| 작업 콘텐츠 | 특정 동작의 단계별 지시. 배포, 커밋 | `deploy` | 사람이 `/이름` 으로 |

Claude Code 스킬은 여러 AI 도구가 쓰는 공개 규격 **Agent Skills**(스킬 폴더와 `SKILL.md` 형식을 정한 규격)를 따른다. 호출 제어, 서브에이전트 실행, 동적 맥락 주입은 Claude Code 가 더한 기능이다.

### 1.2 스킬은 세 단계로 읽힌다

스킬을 많이 설치해도 토큰이 크게 늘지 않는 이유는 **점진적 공개**(progressive disclosure: 정보를 한꺼번에 주지 않고 필요한 단계에서 필요한 만큼만 꺼내는 방식) 때문이다.

```mermaid
flowchart LR
    S["세션 시작"] --> L1["1단계 메타데이터<br/>name, description<br/>항상 컨텍스트에 있음"]
    L1 -->|"요청이 description 과 맞음<br/>또는 /이름 호출"| L2["2단계 SKILL.md 본문<br/>호출될 때 들어옴"]
    L2 -->|"본문이 보조 파일을 가리키고<br/>작업에 필요함"| L3["3단계 보조 파일, 스크립트<br/>읽거나 실행할 때만"]
```

다이어그램 설명: 세션이 시작되면 모든 스킬의 이름과 설명만 올라간다. 요청이 설명과 맞거나 사용자가 `/이름` 을 입력하면 본문이 들어온다. 본문이 가리키는 보조 파일은 필요할 때만 읽는다. 스크립트는 실행만 하고 출력만 컨텍스트에 들어온다.

Claude 플랫폼 문서 기준 비용은 메타데이터 스킬당 약 100 토큰, 본문 5천 토큰 미만, 보조 파일은 읽기 전까지 0 이다. 토큰 관점의 결론은 세 가지다.

- 설명은 매 턴 컨텍스트에 있다. 쓰지 않는 스킬도 이름과 설명만큼 토큰을 쓴다. `/skill-doctor` 로 쓰지 않는 스킬을 찾아 끈다.
- 설명과 `when_to_use` 를 합친 글은 스킬 목록에서 1,536자에서 잘린다. 핵심 용도를 맨 앞에 쓴다.
- 한번 불린 본문은 대화에 남아 이후 턴에도 실린다. 자동 압축 뒤에는 스킬마다 가장 최근 호출의 앞 5,000 토큰까지, 모든 스킬 합계 25,000 토큰 안에서만 다시 붙는다. 중요한 지시를 `SKILL.md` 위쪽에 둔다. 매번 반드시 지킬 규칙은 훅으로 옮긴다([15회차](/tech-blog/post/0168-ai-practice-hooks-deterministic-control/)).

### 1.3 스킬은 어디에 두나

저장 위치가 어느 세션에서 스킬이 보이는지를 정한다.

| 위치 | 경로 | 보이는 곳 |
|---|---|---|
| 관리 정책 | 관리 설정 폴더의 `.claude/skills/<이름>/SKILL.md` | 조직이 배포한 기기의 모든 사용자 |
| 개인 | `~/.claude/skills/<이름>/SKILL.md` | 내 기기의 모든 프로젝트 |
| 프로젝트 | `.claude/skills/<이름>/SKILL.md` | 저장소 세션. 커밋하면 팀도 씀 |
| 중첩 | `<하위 폴더>/.claude/skills/<이름>/SKILL.md` | 하위 폴더에서 시작한 세션 |
| 플러그인 | `<플러그인>/skills/<이름>/SKILL.md` | 플러그인을 켠 곳. `/플러그인:이름` 으로 부름 |
| claude.ai 계정 | 계정에서 켠 스킬 | Cowork, 클라우드 세션, 같은 계정으로 로그인한 터미널 |

개인 스킬은 "내 모든 프로젝트" 에 보인다. 한 저장소에서만 쓸 스킬은 저장소 안에 둔다. 스킬 파일을 고치면 세션을 다시 시작하지 않아도 반영된다. 세션 시작 때 없던 최상위 스킬 폴더를 새로 만든 경우만 `/reload-skills` 를 쓴다.

같은 이름이면 관리 정책이 개인을, 개인이 프로젝트를 이긴다. [12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/)의 서브에이전트는 프로젝트가 사용자를 이겼으므로 순서가 반대다. 플러그인 스킬은 `/플러그인:이름` 이라서 다른 위치와 겹치지 않는다. `.claude/commands/` 의 옛 파일은 같은 이름이면 스킬에 밀린다.

### 1.4 frontmatter 와 인수

모든 필드는 선택이고 `description` 만 권장한다. 필드 이름은 `when_to_use` 만 빼고 소문자와 하이픈이다. 서브에이전트가 카멜 표기였던 것과 다르다. 모르는 필드는 오류 없이 무시된다.

| 필드 | 뜻 |
|---|---|
| `name`, `description`, `when_to_use` | 명령 이름, 무엇을 하고 언제 쓰는지, 호출 문구 추가 |
| `argument-hint`, `arguments` | 자동 완성 힌트, 이름 있는 인수 선언 |
| `disable-model-invocation`, `user-invocable` | 누가 부를 수 있는지 |
| `allowed-tools`, `disallowed-tools` | 스킬이 도는 동안 미리 승인하거나 뺄 도구 |
| `model`, `effort` | 스킬이 도는 턴의 모델과 노력 수준 |
| `context`, `agent`, `background` | 서브에이전트에서 실행 |
| `paths`, `hooks`, `shell` | 맞는 파일을 다룰 때만 로드, 스킬을 부르면 등록되는 훅, `!` 명령을 돌릴 셸 |

고장이 두 가지 있다. 여는 `---` 가 첫 줄이 아니면 frontmatter 가 없는 것으로 본다. YAML 이 깨지면 필드가 모두 빈 채로 로드되어 `/이름` 은 되지만 Claude 는 `description` 으로 고를 수 없다. 서브에이전트는 YAML 이 깨지면 로드되지 않았다. `claude plugin validate <스킬 폴더>` 로 오류를 찾는다.

스킬을 부를 때 이름 뒤에 쓴 글자는 본문의 자리 표시로 들어간다.

| 변수 | 바뀌는 값 |
|---|---|
| `$ARGUMENTS` | 넘긴 인수 전체 |
| `$0`, `$1` (또는 `$ARGUMENTS[N]`) | 0부터 센 N번째 인수. 여러 단어는 따옴표로 묶는다 |
| `$이름` | frontmatter `arguments` 에 선언한 이름. 선언 순서대로 대응 |
| `${CLAUDE_SKILL_DIR}` | 스킬 폴더의 절대 경로. 스크립트를 부를 때 상대 경로 대신 쓴다 |
| `${CLAUDE_PLUGIN_ROOT}` | 플러그인 설치 폴더 (플러그인 스킬만) |

인수를 넘겼는데 본문에 자리 표시가 없으면 본문 끝에 `ARGUMENTS: <입력값>` 이 덧붙는다. `$2` 에 인수가 없으면 글자 그대로 남고, 선언한 이름의 인수가 없으면 빈 문자열이 된다.

### 1.5 호출 제어, 도구 승인, 명령 주입

기본값에서는 사람과 Claude 모두 스킬을 부를 수 있다.

| frontmatter | 사람 | Claude | 설명이 컨텍스트에 |
|---|---|---|---|
| (기본) | 가능 | 가능 | 항상 있음 |
| `disable-model-invocation: true` | 가능 | 스스로는 불가 | 없음 |
| `user-invocable: false` | 불가 | 가능 | 항상 있음 |

부작용이 있는 스킬(커밋, 배포, 메시지 발송)에는 `disable-model-invocation: true` 를 붙인다. 코드가 준비돼 보인다고 Claude 가 배포를 결정하지 않게 하려는 것이다. 설명도 컨텍스트에서 빠지므로 상시 토큰이 늘지 않는다. `user-invocable: false` 는 메뉴에서 감출 뿐 Claude 의 호출은 막지 않는다. 권한 규칙 `Skill(이름 *)` 으로도 막는다.

`allowed-tools` 는 스킬을 부른 턴 동안 나열한 도구를 묻지 않고 쓰게 한다. 도구를 제한하지 않는다. 나열하지 않은 도구도 평소 권한대로 쓸 수 있다. 막으려면 `disallowed-tools` 나 권한 거부 규칙을 쓴다. `allowed-tools` 는 신뢰하지 않은 폴더에서도 적용된다. 공식 문서는 낯선 저장소를 열기 전에 저장소 스킬의 `allowed-tools` 를 검토하라고 권한다.

**동적 맥락 주입**(dynamic context injection: 스킬 본문을 Claude 에게 보내기 전에 셸 명령을 실행해 출력을 본문에 끼워 넣는 기능)은 본문에 `` !`명령` `` 을 쓴다. 명령은 Claude 가 읽기 전에 사용자 컴퓨터에서 실행된다. 명령이 하나라도 실패하면 호출 전체가 중단된다. 설정의 `"disableSkillShellExecution": true` 로 사용자, 프로젝트, 플러그인 스킬의 명령 실행을 막을 수 있다.

### 1.6 context: fork 로 서브에이전트에서 실행하기

frontmatter 에 `context: fork` 를 쓰면 새 서브에이전트가 스킬 본문을 작업 지시로 받아 실행한다. 유형은 `agent` 에 적고, 생략하면 general-purpose 다. [12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/)에서 본 격리를 스킬로 부르는 방식이다.

- 이름과 달리 대화를 넘기지 않는다. 서브에이전트는 대화 기록을 보지 못한다. 대화가 필요하면 [12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/)의 포크(`/subtask`)를 쓴다.
- 본문에 할 일이 있어야 한다. "API 규칙을 따르라" 같은 지침만 있으면 서브에이전트가 할 일이 없다.
- 설정을 바꾸지 않으면 백그라운드로 돈다. `background: false` 로 기다린다. `claude -p` 에서는 기다린다.
- 백그라운드 포크가 고친 파일은 `/rewind` 로 되돌려지지 않는다.

반대 방향도 있다. 서브에이전트의 `skills` 필드는 스킬을 참고 자료로 미리 넣는다. 이때 시스템 프롬프트는 서브에이전트 파일 본문이고 작업 지시는 Claude 의 위임 메시지다.

### 1.7 확장 기능 고르기

확장 기능은 내장 도구 위에 얹는 층이다. 비슷해 보이는 기능을 컨텍스트에 실리는 방식으로 구분한다.

| 기능 | 하는 일 | 실리는 때와 토큰 | 결정성 | 알맞은 일 |
|---|---|---|---|---|
| CLAUDE.md | 매 대화에 실리는 지속 맥락 | 매 요청 전체 | 지시일 뿐 강제 아님 | 프로젝트 관례, "항상 X" 규칙 (200줄 아래) |
| 스킬 | 필요할 때 쓰는 지시와 절차 | 설명은 매 턴, 본문은 호출 때 | Claude 가 해석 | 참고 문서, 반복 절차 |
| 서브에이전트 | 격리된 실행 맥락 | 별도 창. 요약만 돌아옴 | Claude 가 위임 판단 | 큰 읽기, 병렬 작업, 도구 제한 |
| MCP | 외부 서비스 연결([14회차](/tech-blog/post/0167-ai-practice-mcp-connect-and-build/)) | 도구 이름이 먼저, 상세는 필요할 때 | 도구 호출은 Claude 판단 | 데이터베이스, 메신저, 브라우저 |
| 훅 | 이벤트가 생기면 실행([15회차](/tech-blog/post/0168-ai-practice-hooks-deterministic-control/)) | 출력을 돌려주지 않으면 0 | Claude 판단 없이 매번 실행 | 편집 뒤 린트, 위험 명령 차단 |
| 플러그인 | 위 구성 요소를 묶은 포장 | 켜진 구성 요소의 합 | 구성 요소를 따름 | 여러 저장소와 팀에 나눠 주기 |

```mermaid
flowchart TD
    Q0["설정하고 싶은 것이 있다"] --> Q1{"예외 없이 매번<br/>일어나야 하나"}
    Q1 -->|"예"| H["훅, 거부 규칙, 관리 설정"]
    Q1 -->|"아니요"| Q2{"Claude 가 볼 수 없는<br/>외부 시스템이 필요한가"}
    Q2 -->|"예"| M["MCP 서버<br/>쓰는 법은 스킬로 보탬"]
    Q2 -->|"아니요"| Q3{"매 세션 항상<br/>알아야 하나"}
    Q3 -->|"예"| C["CLAUDE.md"]
    Q3 -->|"아니요"| Q4{"메인 대화를 채우는<br/>큰 작업인가"}
    Q4 -->|"예"| A["서브에이전트<br/>또는 context: fork 스킬"]
    Q4 -->|"아니요"| S["스킬"]
    H & M & C & A & S --> Q5{"다른 저장소나 팀원도<br/>같은 설정이 필요한가"}
    Q5 -->|"예"| P["플러그인으로 묶음"]
    Q5 -->|"아니요"| K[".claude/ 에 그대로 둠"]
```

다이어그램 설명: 예외 없이 매번이면 훅이나 거부 규칙으로 간다. 외부 시스템은 MCP, 매 세션 알아야 하면 CLAUDE.md, 큰 작업은 서브에이전트, 나머지는 스킬이다. 같은 설정을 여러 곳에서 쓸 때 마지막에 플러그인으로 묶는다. 순서는 작성자가 공식 문서의 비교 표를 모아 정리했다.

공식 문서는 처음부터 모두 설정하지 말고 신호가 올 때 하나씩 더하라고 한다. 관례를 두 번 틀리면 CLAUDE.md, 같은 절차서를 세 번째 붙여 넣으면 스킬, 두 번째 저장소가 같은 설정을 원하면 플러그인이다.

같은 기능이 여러 층에 있을 때 합쳐지는 규칙은 기능마다 다르다. CLAUDE.md 는 모두 합산된다. 스킬, 서브에이전트, MCP 서버는 이름으로 덮어쓰고 순서가 각각 다르다. 훅은 덮어쓰지 않고 모두 실행되므로 같은 훅을 두 곳에 쓰면 두 번 돈다.

### 1.8 플러그인과 마켓플레이스

공식 문서의 정의는 이렇다. 플러그인은 스킬, 에이전트, 훅, MCP 서버 같은 구성 요소의 디렉터리이고, Claude Code 가 한 단위로 설치하고 불러온다. 스킬, 서브에이전트, 훅, MCP 서버는 플러그인 없이도 각자 동작한다. 한 프로젝트나 나만 쓴다면 `.claude/` 나 `~/.claude/` 에 두면 된다. 여러 프로젝트, 팀 공유, 버전 배포가 필요할 때 플러그인으로 만든다.

```text
my-plugin/
├── .claude-plugin/
│   └── plugin.json      매니페스트. 이름, 버전, 설명. .claude-plugin 폴더에는 plugin.json 만 둔다
├── skills/<이름>/SKILL.md
├── agents/<이름>.md
├── hooks/hooks.json     훅 설정
├── .mcp.json            MCP 서버 정의
└── bin/                 실행 파일. 켜면 Bash 도구의 PATH 에 추가됨
```

플러그인의 스킬 이름에는 플러그인 이름이 앞에 붙는다. `my-plugin` 의 `hello` 스킬은 `/my-plugin:hello` 다. 이 **이름 공간**(namespace: 같은 이름이 충돌하지 않게 앞에 소속 이름을 붙이는 방식) 덕분에 두 플러그인이 각각 `hello` 를 가져도 충돌하지 않는다.

**마켓플레이스**(marketplace: 플러그인 목록과 각 플러그인을 받아 올 곳을 적은 카탈로그)는 `.claude-plugin/marketplace.json` 이 있는 저장소나 폴더다. 공식 문서는 호스팅된 상점이 아니라 카탈로그라고 설명한다. 한 번 추가한 뒤 `<플러그인>@<마켓플레이스>` 형식의 이름으로 설치한다.

```json
{
  "name": "my-marketplace",
  "owner": { "name": "practice" },
  "plugins": [
    { "name": "demo-plugin", "source": "./plugins/demo-plugin" }
  ]
}
```

각 항목의 `source` 는 플러그인을 어디서 받을지 정한다. 종류는 일곱 가지다. 마켓플레이스 안의 상대 경로, GitHub 저장소(`github`), 저장소의 하위 폴더(`git-subdir`)가 있다. git 주소(`url`), zip 파일(`archive`), npm 패키지(`npm`), 명령으로 만든 폴더(`command`)도 있다.

git 기반 source 는 `ref` 나 `sha` 로 가져올 버전을 고정할 수 있다. 항목의 `name` 과 플러그인 `plugin.json` 의 `name` 은 같게 둔다.

### 1.9 공개 저장소의 스킬이나 플러그인을 설치한다는 말의 뜻

"GitHub 에서 스타 많이 받은 스킬이나 플러그인을 설치한다" 는 말은 무엇을 가리킬까. 저장소는 종류가 셋이고, 종류마다 설치 방법과 내려오는 것이 다르다.

| 저장소 종류 | 알아보는 법 | 설치 방법 | 설치되는 것 |
|---|---|---|---|
| 스킬 폴더 모음 | `SKILL.md` 가 든 폴더들. 플러그인 파일이 없음 | 폴더를 `~/.claude/skills/` 나 `.claude/skills/` 로 직접 복사 | 스킬만 |
| 플러그인 저장소 | `.claude-plugin/plugin.json` | `/plugin install owner/repo` | 플러그인 한 개와 모든 구성 요소 |
| 마켓플레이스 저장소 | `.claude-plugin/marketplace.json` | `/plugin marketplace add owner/repo`, 이어서 `/plugin install 이름@마켓플레이스` | 카탈로그만 먼저. 플러그인은 고른 것만 |

스킬 폴더 복사는 Claude Code 의 설치 명령이 아니라 사용자가 하는 파일 복사다. 나머지 두 종류는 Claude Code 가 받아서 기록한다. 마켓플레이스인지 플러그인인지는 `.claude-plugin/` 안의 파일 이름으로 알 수 있다.

마켓플레이스를 추가하고 플러그인을 설치하면 아래 순서로 일이 일어난다.

```mermaid
sequenceDiagram
    participant U as 사용자
    participant C as Claude Code
    participant G as GitHub 저장소
    participant D as 내 컴퓨터의 파일
    U->>C: plugin marketplace add owner/repo
    C->>G: 저장소를 clone
    G-->>D: plugins/marketplaces/이름 폴더에 카탈로그 저장
    C->>D: known_marketplaces.json 과 사용자 설정에 기록
    U->>C: plugin install 플러그인@이름
    C->>G: 플러그인 파일 받기
    G-->>D: plugins/cache/마켓/플러그인/버전 폴더에 복사
    C->>D: installed_plugins.json 과 enabledPlugins 에 기록
    Note over C,D: 세션 시작이나 reload 때 구성 요소가 로드됨
```

다이어그램 설명: 마켓플레이스 추가는 카탈로그를 내려받아 기록하는 단계다. 플러그인은 설치할 때 따로 내려받아 버전 폴더에 복사한다. 세션이 시작되거나 `/reload-plugins` 를 실행하면 구성 요소가 로드된다.

| 무엇 | 위치 (기본값. `CLAUDE_CODE_PLUGIN_CACHE_DIR` 로 바꿈) |
|---|---|
| 마켓플레이스 저장소 사본 | `~/.claude/plugins/marketplaces/<마켓플레이스>/` |
| 설치한 플러그인 파일 | `~/.claude/plugins/cache/<마켓플레이스>/<플러그인>/<버전>/` |
| 등록한 마켓플레이스 기록 | `~/.claude/plugins/known_marketplaces.json` |
| 설치 기록(범위, 경로, 버전) | `~/.claude/plugins/installed_plugins.json` |
| 켜짐 기록, 마켓플레이스 선언 | 범위에 따라 `~/.claude/settings.json`(사용자), `.claude/settings.json`(프로젝트), `.claude/settings.local.json`(로컬)의 `enabledPlugins` 와 `extraKnownMarketplaces` |

범위는 `--scope user`(기본값), `project`, `local` 중 고른다. 프로젝트 범위는 커밋한 `.claude/settings.json` 에 "켜짐" 만 적힌다. 동료마다 `claude plugin install <이름>@<마켓플레이스> --scope project` 를 한 번 실행해야 파일이 내려온다.

설치한 것이 자동으로 실행되는지가 핵심이다. 공식 문서 Plugin security and trust 는 다음을 든다.

| 구성 요소 | 어떻게 실행되나 | 권한 규칙과 샌드박스가 덮는가 |
|---|---|---|
| 훅 | 생명 주기 이벤트마다 셸 명령으로 실행됨 | 덮지 않음. 사용자 권한으로 샌드박스 밖에서 실행 |
| 모니터 | 세션 시작, reload, 이름이 정해진 스킬의 첫 실행 때 Claude Code 가 백그라운드 셸 명령으로 시작 | 덮지 않음 |
| 모드(mod) | 플러그인에 든 JavaScript 가 Claude Code 안에서 사용자 권한으로 실행됨 | 덮지 않음 |
| MCP 서버, LSP 서버 | 켜진 동안 Claude Code 가 연결함. stdio 서버는 내 컴퓨터에서 프로세스로 시작됨 | 서버 프로세스는 덮지 않음. Claude 가 부르는 MCP 도구 호출에는 권한 규칙이 적용됨 |
| `bin/` 폴더 | Bash 도구의 PATH 에 추가되어 Claude 의 Bash 명령이 실행 파일을 실행할 수 있음 | Claude 가 실행하는 명령이므로 권한 규칙이 적용됨 |
| 스킬, 명령, 에이전트 | 지시로 컨텍스트에 들어와 Claude 의 행동을 바꿈 | 지시이므로 Claude 가 가진 도구의 범위 안에서 영향 |
| 업데이트 | 마켓플레이스의 자동 업데이트가 켜져 있으면 백그라운드에서 플러그인 파일을 갱신함 | 검토한 파일이 디스크에서 바뀔 수 있음 |

공식 문서는 첫 문장에 설치한 플러그인이 사용자 권한으로 임의의 코드를 실행할 수 있다고 적는다. 설치하면 기본으로 켜지고, 켜 둔 플러그인은 쓰지 않는 세션에도 영향을 준다. 스킬과 에이전트의 이름과 설명이 매 턴 컨텍스트에 실린다. MCP 서버가 세션마다 함께 돌고, 훅이 이벤트마다 실행된다. 공식 마켓플레이스 플러그인은 상세 창에서 "Context cost" 추정치를 보여 준다.

마켓플레이스 이름은 세 등급으로 나뉜다. 공식(예: `claude-plugins-official`), 커뮤니티(`claude-community` 등), 제3자다. 나머지 모든 마켓플레이스가 제3자이고 동료가 만든 것도 포함된다. 자동 업데이트는 공식만 기본으로 켜져 있다. 등급과 관계없이 설치 전 검토가 필요하다.

설치 전에 확인할 것은 공식 문서의 "Review a plugin before you install" 절을 따른다.

| 확인 | 방법 | 보는 것 |
|---|---|---|
| 1. 마켓플레이스 출처 | `claude plugin marketplace list` | 어느 저장소나 폴더에서 추가했는지 |
| 2. 상세 창 | 세션에서 `/plugin` 으로 플러그인 선택 | "Will install" 의 명령, 에이전트, 스킬, 훅, MCP 와 LSP 서버 목록 |
| 3. 소스 읽기 | 상세 창의 "View on GitHub" 또는 저장소 | `hooks/hooks.json` 의 명령, `.mcp.json` 의 서버 명령과 URL, `bin/` 의 모든 파일 |
| 4. 구성 목록 | 저장소를 clone 한 뒤 `claude --plugin-dir <폴더> plugin details <이름>` | 세션을 시작하지 않고 스킬, 에이전트, 훅(이벤트 포함), MCP 서버 목록 |

공식 문서는 상세 창의 "Will install" 이 훅이 있다는 사실만 보여 주고 무엇을 실행하는지는 보여 주지 않는다고 적는다. 그래서 3번이 필요하다. 스킬 폴더를 직접 복사하는 경우에도 `SKILL.md` 의 `allowed-tools`, `hooks`, `` !`명령` `` 을 읽는다. 스타 수와 설치 수는 공식 검토 절차의 항목이 아니다.

`/plugin install owner/repo` 로 git 주소를 바로 쓰면 v2.1.337 이상은 확인 없이 사용자 범위로 설치한다. 공식 문서는 저장소를 먼저 clone 해서 읽으라고 적었다. 마켓플레이스가 명령을 지정한 `command` source 는 `claude plugin install` 이 명령을 보여 주고 수락을 묻는다.

제거는 `claude plugin uninstall <플러그인> --scope <설치한 범위>` 다. 열려 있는 세션은 다시 시작한다. 캐시 파일은 최소 14일 남는다. 바로 지우려면 `~/.claude/plugins/cache/` 아래 플러그인 폴더를 직접 지운다. 소유자도 믿지 못하면 마켓플레이스도 제거한다. 끄기만 하려면 `claude plugin disable` 을 쓴다.

## 2. 실습

### 실습 1. 작은 플러그인을 만들고 설치 없이 불러 보기

**해결할 문제**: 플러그인 하나에는 정확히 무엇이 들어 있고, 설치 전에 무엇을 볼 수 있을까. 스킬 하나와 훅 하나가 든 플러그인을 스크래치 폴더에 만들고, `--plugin-dir` 로 한 세션에만 불러 본다. 사용자 설정과 `~/.claude/plugins/` 는 건드리지 않는다.

```bash
# 구성: 매니페스트, 스킬 하나, 세션 시작 훅 하나
demo-plugin/.claude-plugin/plugin.json      # name, description, version
demo-plugin/skills/greet/SKILL.md           # arguments: [person], disable-model-invocation: true
demo-plugin/hooks/hooks.json                # SessionStart 훅
```

```markdown
---
name: greet
description: Greets a person by name in Korean. Use when the user asks for a greeting for someone.
argument-hint: [name]
arguments: [person]
disable-model-invocation: true
---

한 문장으로 $person 님께 인사하라. 인수 전체는 "$ARGUMENTS" 이다.
```

```json
{
  "hooks": {
    "SessionStart": [
      { "hooks": [ { "type": "command",
        "command": "echo \"hook ran at $(date +%H:%M:%S) in $CLAUDE_PROJECT_DIR\" >> \"$CLAUDE_PROJECT_DIR/hook-ran.txt\"" } ] }
    ]
  }
}
```

설치 전 확인 명령과 실행 명령은 다음과 같다.

```bash
claude plugin validate ./demo-plugin                       # 구조 검사와 구성 목록
claude plugin validate ./my-marketplace                    # 마켓플레이스 검사
claude --plugin-dir ./demo-plugin plugin details demo-plugin   # 구성 목록과 토큰 추정
cd work
claude -p --model haiku --plugin-dir ../demo-plugin -- "/demo-plugin:greet 홍길동"
claude -p --model haiku -- "/demo-plugin:greet 홍길동"      # 플러그인 없이 같은 요청
```

**실행 결과** (2026-12-19, macOS, Claude Code 2.1.332. 모델 호출은 2번. 훅 시각과 경로는 실행마다 다르다)

`validate` 는 플러그인이 제공하는 것을 먼저 보여 준다. 훅의 명령 전문이 그대로 출력되었다.

```text
Provides:

  ❯ hooks: SessionStart command "echo \"hook ran at $(date +%H:%M:%S) in $CLAUDE_PROJECT_DIR\" >> \"$CLAUDE_PROJECT_DIR/hook-ran.txt\""
  ❯ skills: demo-plugin:greet
...
✔ Validation passed
```

마켓플레이스 검사는 `✔ Validation passed` 였다. `plugin details` 의 출력은 다음과 같다.

```text
demo-plugin 0.1.0
  Source: demo-plugin@inline

Component inventory (Agents, LSP servers 줄 생략)
  Skills (1)  greet
  Hooks (1)  SessionStart  (harness-only — no model context cost)
  MCP servers (0)

Projected token cost
  Always-on:   ~45 tok   added to every session
```

플러그인을 불러서 부른 결과와 훅 파일은 다음과 같다.

| 실행 | 응답 | 훅이 남긴 파일 `hook-ran.txt` |
|---|---|---|
| `--plugin-dir` 로 불러서 `/demo-plugin:greet 홍길동` | 안녕하세요, 홍길동 님! | `hook ran at 00:57:12 in .../13-plugin/work` 한 줄 생김 |
| 플러그인 없이 같은 요청 | `/demo-plugin:greet` 는 설치되지 않아 실행되지 않았고 일반 요청으로 처리했다는 안내 | 파일이 생기지 않음 |

**결과 해석**

- 스킬 이름은 `/demo-plugin:greet` 로 플러그인 이름이 앞에 붙는다. `$person` 자리에 "홍길동" 이 들어가 한 문장 인사가 나왔다.
- 훅은 사용자가 아무것도 부르지 않았는데 세션이 시작되자 실행되었고 사용자의 폴더에 파일을 썼다. 파일 쓰기는 Claude 의 도구 호출이 아니라서 권한 질문이 없었다. 공식 문서가 훅은 샌드박스 밖에서 사용자 권한으로 실행된다고 한 동작을 확인한 것이다.
- `validate` 의 "Provides" 와 `plugin details` 의 목록은 세션 없이 훅 이벤트와 명령을 보여 준다. 설치 전 확인 4번의 실물이다.
- `plugin details` 의 "Always-on ~45 tok" 은 플러그인이 모든 세션에 더하는 추정 토큰이다. 훅은 모델 컨텍스트 비용이 없다고 표시되었다.
- `plugin marketplace add` 와 `plugin install` 은 실행하지 않았다. 두 명령은 사용자 설정과 `~/.claude/plugins/` 에 기록하기 때문이다. 1.9절의 파일 위치와 순서는 공식 문서 기준이다.

실습 뒤 세션 기록 폴더를 지웠다. 이 실습의 모델 호출은 2번이다.

## 3. 실무 요령과 자주 하는 실수

| 증상 | 원인 | 해결 |
|---|---|---|
| Claude 가 스킬을 고르지 않는다 | `description` 에 사용자가 쓸 말이 없거나 1,536자 뒤로 밀렸다 | 핵심 용도와 호출 문구를 앞에 쓰고 `/이름` 으로 시험한다 |
| `allowed-tools` 에 없는 도구가 쓰였다 | 제한 필드가 아니라 미리 승인 필드다 | 막으려면 `disallowed-tools` 나 `permissions.deny` 를 쓴다 |
| 압축 뒤 스킬 지시를 따르지 않는다 | 스킬당 5,000 토큰, 합계 25,000 토큰만 다시 붙는다 | 중요한 지시를 위쪽에 두고 스킬을 다시 호출한다. 반드시 지킬 규칙은 훅으로 옮긴다 |
| `context: fork` 스킬이 아무것도 하지 않는다 | 본문에 작업이 없고 지침뿐이다 | 할 일을 명령형으로 쓴다. 대화가 필요하면 포크를 쓴다 |
| 프로젝트에 플러그인을 켰는데 동료는 못 쓴다 | 프로젝트 범위는 켜짐 표시만 공유한다 | 동료가 `claude plugin install ... --scope project` 를 한 번 실행한다 |
| 쓰지 않는 플러그인 때문에 토큰이 든다 | 켜진 플러그인의 설명이 매 턴 실린다 | `claude plugin details` 로 비용을 보고 `claude plugin disable` 로 끈다 |
| 검토한 플러그인이 나중에 바뀌었다 | 자동 업데이트가 파일을 갱신한다 | 제3자 마켓플레이스는 기본 꺼짐이다. 켠 경우 `ref` 나 `sha` 고정 여부를 본다 |

## 4. 이해 확인

1. 스킬 50개를 설치하면 매 턴 토큰이 얼마나 느는가?
   - 정답: 이름과 설명 분량만 는다. 본문은 불릴 때만 들어오고, 보조 파일은 읽을 때만 들어온다. `disable-model-invocation: true` 스킬은 설명도 컨텍스트에 없다.
2. GitHub 에서 `.claude-plugin/marketplace.json` 이 든 저장소를 찾았다. 설치 전에 무엇을 확인하는가?
   - 정답: `claude plugin marketplace list` 로 출처를 본다. `/plugin` 상세 창의 "Will install" 을 읽는다. 저장소의 `hooks/hooks.json`, `.mcp.json`, `bin/` 을 읽는다. `claude plugin details` 로 구성 목록도 본다. 스타 수는 공식 절차의 항목이 아니다.
3. 플러그인을 설치했더니 사용자가 부르지 않았는데 무언가 실행되었다. 가능한 원인을 둘 말해 보자.
   - 정답: 훅이 이벤트마다 실행되었거나, 플러그인의 MCP 서버나 모니터가 세션과 함께 시작되었다. 훅, 모니터, 서버 프로세스는 권한 규칙과 샌드박스 밖에서 사용자 권한으로 실행된다.
4. 한 저장소에서만 쓰는 반복 절차를 플러그인으로 만들어야 하는가?
   - 정답: 아니다. 한 프로젝트나 나만 쓴다면 `.claude/skills/` 의 스킬로 충분하다. 다른 저장소나 팀원도 필요할 때 플러그인으로 묶는다.

## 5. 정리

- 스킬은 이름과 설명만 항상 컨텍스트에 있고 본문은 불릴 때 들어온다. 인수는 `$ARGUMENTS`, `$0`, `$이름` 으로 받는다. 부작용이 있으면 `disable-model-invocation: true` 를 붙인다.
- `context: fork` 는 스킬을 서브에이전트에서 실행한다. 대화 기록은 넘기지 않으므로 본문에 작업을 써야 한다.
- 기능은 쓰임으로 고른다. 매번 지킬 사실은 CLAUDE.md, 반복 절차는 스킬, 큰 읽기는 서브에이전트, 외부 서비스는 MCP, 예외 없이 실행할 일은 훅이다. 같은 설정을 여러 곳에서 쓸 때 플러그인으로 묶는다.
- 공개 저장소의 플러그인을 설치하면 파일이 `~/.claude/plugins/` 에 복사되고 설정에 켜짐이 기록된다. 훅, 모니터, MCP 서버는 사용자 권한으로 자동 실행될 수 있다.
- 설치 전에 출처, "Will install", 훅과 MCP 설정 파일, `bin/` 을 본다. 만드는 동안은 `--plugin-dir` 로 설치 없이 시험한다.

## 6. 다음 회차

[14회차](/tech-blog/post/0167-ai-practice-mcp-connect-and-build/) — MCP: 개념, 연결, 설치 범위, 간단한 서버 직접 만들기. 13회차에서 플러그인 구성 요소로만 본 MCP 서버를 따로 다룬다. 외부 서비스를 Claude Code 에 연결하는 규약과 `.mcp.json` 을 보고, 아주 작은 서버를 직접 만들어 붙인다.

## 출처

확인일은 따로 적지 않은 경우 2026-11-14 (원본 38, 39, 44장 작성 시 확인) 이다.

- [Claude Code, Extend Claude Code with skills](https://code.claude.com/docs/en/skills) — 스킬 위치, 이름 충돌, frontmatter, 인수, 호출 제어, `allowed-tools`, 명령 주입, `context: fork` 의 근거. 위치 표와 frontmatter 표는 2026-12-19 다시 확인했고 원본과 같았다
- [Claude Code, Plugins overview](https://code.claude.com/docs/en/plugins) — 플러그인 정의, 켜진 플러그인이 세션에 더하는 것, 마켓플레이스 등급의 근거 (2026-12-19 확인)
- [Claude Code, Plugin security and trust](https://code.claude.com/docs/en/plugins/security) — 플러그인이 할 수 있는 일, 권한 규칙과 샌드박스가 덮는 범위, 설치 전 검토 4단계, 제거 방법의 근거 (2026-12-19 확인)
- [Claude Code, Install and manage plugins](https://code.claude.com/docs/en/plugins/install) — 설치 흐름, 범위별 기록 위치, 마켓플레이스 추가 형식, git 주소 설치(v2.1.337), 자동 업데이트 기본값의 근거 (2026-12-19 확인)
- [Claude Code, Plugin loading reference](https://code.claude.com/docs/en/plugins/loading) — `~/.claude/plugins/` 아래 파일 위치의 근거 (2026-12-19 확인)
- [Claude Code, Create a plugin](https://code.claude.com/docs/en/plugins/create) 와 [Create a marketplace](https://code.claude.com/docs/en/plugins/create-marketplace) — 매니페스트, 플러그인 구조, `--plugin-dir`, `marketplace.json` 필드와 source 종류의 근거 (2026-12-19 확인. 원본의 plugin-marketplaces 페이지는 이 주소로 옮겨져 있었다)
- [Claude Code, Extend Claude Code](https://code.claude.com/docs/en/features-overview) — 기능 비교 표와 "Build your setup over time" 신호 표의 근거 (2026-12-19 확인)
- [Claude Code 101 (Anthropic Academy)](https://academy.claude.com/courses/claude-code-101) — 수업 10 Skills 의 학습 목표의 근거
- 실습 1 직접 실행 결과 (2026-12-19, macOS, Claude Code 2.1.332, 모델 Haiku) — `claude plugin validate`, `claude plugin details`, `--plugin-dir`, 훅 실행의 근거. `claude plugin` 하위 명령의 `--help` 도 같은 날 확인했다

## 용어 정의

> 본문에 처음 나온 순서대로 정리했다. 정의 안에서 새로 등장한 용어는 끌어들인 항목 바로 아래에 들여 써서 추가했다. 새 용어가 더 나오지 않을 때까지 반복했다.

- **스킬**(skill): 필요할 때 불러 쓰는 지시와 절차 묶음이다. `SKILL.md` 가 든 폴더 하나이고, 이름과 설명만 항상 컨텍스트에 있다.
  - **frontmatter**(머리말): 마크다운 파일 맨 위에 `---` 두 줄 사이에 쓰는 YAML 설정이다.
  - **컨텍스트**(context): 모델이 한 번의 응답을 만들 때 보는 입력 전체다. [10회차](/tech-blog/post/0163-ai-practice-context-management/)에서 다룬다.
- **플러그인**(plugin): 스킬, 서브에이전트, 훅, MCP 서버를 한 단위로 묶어 설치하는 디렉터리다. `.claude-plugin/plugin.json` 에 이름과 버전을 적는다.
  - **서브에이전트**(subagent): 주 대화와 따로 자기 컨텍스트 창에서 일하고 요약만 돌려주는 보조 에이전트다. [12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/)에서 다룬다.
  - **훅**(hook): 정해진 시점에 Claude Code 가 자동으로 실행하는 사용자 명령이다. [15회차](/tech-blog/post/0168-ai-practice-hooks-deterministic-control/)에서 다룬다.
  - **MCP 서버**(MCP server): Claude Code 에 외부 서비스의 도구와 데이터를 연결하는 프로그램이다. [14회차](/tech-blog/post/0167-ai-practice-mcp-connect-and-build/)에서 다룬다.
- **보조 파일**(supporting file): 스킬 폴더에 함께 두고 필요할 때만 읽거나 실행하는 파일이다. 참고 문서와 스크립트가 있다.
- **Agent Skills**: 스킬 폴더와 `SKILL.md` 형식을 정한 공개 규격이다. 여러 AI 도구가 같은 스킬을 쓰게 한다.
- **점진적 공개**(progressive disclosure): 정보를 한꺼번에 주지 않고 필요한 단계에서 필요한 만큼만 꺼내는 방식이다. 스킬은 메타데이터, 본문, 보조 파일 순으로 읽힌다.
- **동적 맥락 주입**(dynamic context injection): 스킬 본문을 Claude 에게 보내기 전에 셸 명령을 실행해 출력을 본문에 끼워 넣는 기능이다. 본문에 `` !`명령` `` 으로 쓴다.
  - **셸**(shell): 명령어를 입력받아 실행하는 프로그램이다. 터미널에서 bash 나 zsh 가 돈다.
- **이름 공간**(namespace): 같은 이름이 충돌하지 않게 앞에 소속 이름을 붙이는 방식이다. 플러그인 스킬은 `/플러그인:이름` 이 된다.
- **마켓플레이스**(marketplace): 플러그인 목록과 각 플러그인을 받아 올 곳을 적은 카탈로그다. `.claude-plugin/marketplace.json` 파일이 있는 저장소나 폴더다. 상점이 아니라 목록이다.
  - **JSON**: 중괄호와 대괄호로 구조를 나타내는 텍스트 데이터 형식이다.
