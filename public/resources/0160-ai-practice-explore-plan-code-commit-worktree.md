---
title: '일상 작업 흐름: 탐색, 계획, 코딩, 커밋, worktree 병렬 작업'
description: >-
  탐색, 계획, 코딩, 커밋 네 단계로 기능을 만드는 Claude Code 작업 흐름을 정리한다. 검사로 완료를 확인하는 법과 worktree 로 여러 세션을 병렬로 운영하는 법을 실습한다.
publishedAt: '2026-12-19'
updatedAt: '2026-12-19'
tags:
  - 'AI'
  - 'Claude Code'
  - 'Git'
  - 'Worktree'
status: published
reviewedAt: '2026-12-19'
sources:
  - 'https://academy.claude.com/courses/claude-code-101'
  - 'https://code.claude.com/docs/en/best-practices.md'
  - 'https://code.claude.com/docs/en/permission-modes.md'
  - 'https://code.claude.com/docs/en/common-workflows.md'
  - 'https://code.claude.com/docs/en/settings-reference.md'
  - 'https://code.claude.com/docs/en/worktrees.md'
  - 'https://code.claude.com/docs/en/sessions.md'
  - 'https://code.claude.com/docs/en/goal.md'
  - 'https://code.claude.com/docs/en/sub-agents.md'
  - 'https://code.claude.com/docs/en/commands.md'
  - 'https://git-scm.com/docs/git-worktree'
---
# 일상 작업 흐름: 탐색, 계획, 코딩, 커밋, worktree 병렬 작업

> AI 실무 학습 07 / 17, 파트 2. Claude Code 101

## 0. 한눈에 보기

- 원전 학습 목표는 다음이다. "Follow the Explore → Plan → Code → Commit workflow for any feature or task". 어떤 기능이든 **탐색, 계획, 코딩, 커밋** 네 단계로 나눠 진행하는 반복 가능한 리듬을 익힌다.
- 탐색은 코드를 바꾸지 않고 사실만 모으는 단계다. 계획은 사람이 승인하기 전까지 소스를 건드리지 않는 단계다. 계획 모드가 두 단계를 묶어 준다.
- 코딩의 핵심은 통과 또는 실패를 돌려주는 **검사**(check: 테스트, 빌드, 린터처럼 Claude 가 직접 돌려 결과를 읽을 수 있는 명령)를 주는 것이다. Claude 는 일이 끝난 것처럼 보이면 멈추기 때문이다.
- 커밋과 PR 은 요청하면 Claude 가 만든다. 서명 줄은 `attribution` 설정으로 바꾼다. 병합 승인은 사람이 한다.
- 작업 여러 개를 동시에 돌릴 때는 **worktree**(워크트리: 저장소 기록은 공유하고 파일과 브랜치는 따로 가진 작업 폴더)를 하나씩 준다. `claude --worktree <이름>` 한 줄이다.

## 1. 핵심 개념

### 1.1 네 단계 전체 흐름

"주문 API 에 부분 취소를 넣어 줘" 한 줄만 쓰면 Claude 는 곧바로 코드를 고치기 시작한다. 결과가 그럴듯해도 사람이 말하지 않은 조건은 빠진다. 배송이 시작된 줄도 취소할 수 있는지, 쿠폰 할인은 어떻게 나누는지는 저장소에 답이 없다. 어긋남은 코드가 디스크에 쓰이기 전에 찾을수록 고치는 비용이 적다. 그래서 일을 네 단계로 나눈다.

```mermaid
flowchart LR
    E["탐색<br/>사실 모으기, 코드 변경 없음"] --> P["계획<br/>범위, 위험, 검증 명령"]
    P -->|"사람이 승인"| C["코딩과 검증<br/>검사를 돌리며 구현"]
    C --> M["커밋과 PR<br/>증거와 함께 남기기"]
    P -->|"No, keep planning<br/>고칠 점 전달"| P
    C -->|"계획과 다른 사실 발견"| E
```

다이어그램 설명: 탐색에서 모은 사실로 계획을 쓰고, 사람이 승인해야 코딩으로 넘어간다. 코딩 중에 계획과 맞지 않는 사실이 나오면 탐색으로 돌아간다. 한 방향으로 한 번만 흐르는 절차가 아니라 필요할 때 되돌아가는 반복 구조다.

공식 문서에는 네 단계를 한 절로 묶은 페이지가 없다. 단계마다 Best practices, Common workflows, Permission modes 의 여러 절이 근거다.

작업 크기에 따라 단계를 줄이거나 늘린다. 오타와 한 줄 버그는 바로 요청하고 diff 만 본다. 한 클래스 안의 기능은 탐색 요청 한 번과 짧은 계획 확인이면 된다. 여러 클래스, 외부 연동, 데이터 변경이 얽힌 기능과 처음 보는 저장소는 네 단계를 분명히 나눈다.

### 1.2 탐색: Claude 가 찾을 수 있는 것과 없는 것

Claude 는 모든 작업을 코드 읽기부터 시작한다. 파일 구조, 코딩 관례, 테스트 프레임워크는 사람이 설명하는 것보다 빨리 찾는다. 그래서 사람이 할 일은 두 가지다.

| 사람이 할 일 | 방법 |
|---|---|
| 찾을 범위와 질문을 좁힌다 | 넓은 질문("이 코드베이스를 개관해 줘")으로 시작해 실행 흐름 추적("로그인을 화면에서 DB 까지 따라가 줘")으로 좁힌다. 프로젝트의 업무 용어를 쓴다 |
| 저장소에 없는 정보를 알려 준다 | 회의에서 정한 결정, 한 사람 머릿속의 배포 절차, 통합 테스트에 필요한 환경 변수를 적는다 |

무엇을 적을지는 공식 문서의 두 질문으로 정한다.

> "1. Could it find this by reading the code? 2. Would it actually go and look?"

> 풀이: 코드를 읽어서 찾을 수 있는가? 실제로 찾아보러 가겠는가? 둘 다 "예"면 적지 않아도 된다.

탐색 결과는 근거(파일 경로와 줄)가 붙은 사실 목록으로 받는다. 확인하지 못한 항목은 따로 표시하게 한다. 추측이 사실처럼 섞이는 일을 막는다.

"아직 코드를 고치지 마" 라는 부탁은 **비결정적 지시**(non-deterministic instruction: Claude 가 읽고 따를지 스스로 판단하는 지시. 예: 프롬프트, `CLAUDE.md`)다. 대개 따르지만 보장은 없다. 편집을 확실히 막으려면 Claude Code 가 직접 막는 장치인 계획 모드를 쓴다.

### 1.3 계획 모드로 탐색과 계획을 묶기

**계획 모드**(plan mode: Claude 가 파일을 읽고 계획을 쓰지만 승인 전까지 파일 도구로 편집하지 않는 권한 모드)는 공식 문서의 설명은 다음과 같다.

> "Plan mode tells Claude to research and propose changes before starting the work."

> 풀이: 계획 모드는 Claude 에게 작업을 시작하기 전에 조사하고 변경을 제안하라고 지시한다.

| 진입 방법 | 언제 쓰는가 |
|---|---|
| `claude --permission-mode plan` 으로 세션 시작 | 처음부터 탐색과 계획만 할 때 |
| 세션 중 `Shift+Tab` 으로 `plan mode on` 이 될 때까지 순환 | 대화 도중에 바꿀 때 |
| 프롬프트 앞에 `/plan` | 요청 하나만 계획 모드로 보낼 때 |

계획이 나오면 승인 화면이 뜬다.

| 선택지 | 동작 |
|---|---|
| Yes, and use auto mode | 승인하고 자동 모드로 편집 시작. 자동 모드를 쓸 수 없으면 "Yes, auto-accept edits" 로 표시된다 |
| Yes, manually approve edits | 승인하고 편집을 하나씩 확인 |
| No, keep planning | 계획 모드에 머물며 고칠 점을 전달 |

`Ctrl+G` 로 계획을 텍스트 편집기에서 직접 고친다. 승인 화면에서 계획 모드를 나가려면 먼저 `Esc` 를 누른다. 승인 화면의 `Shift+Tab` 은 계획 승인으로 동작하기 때문이다.

알아 둘 점이 두 가지다.

- 공식 문서는 "a shell command that runs during planning can change your files" 라고 적었다. 풀이: 계획 중 셸 명령은 파일을 바꿀 수 있다. 편집 차단은 파일 도구 기준이다. 계획 모드의 Claude 는 읽기 전용 기본 서브에이전트인 **Plan 서브에이전트**에게 조사를 맡긴다.
- v2.1.346 이상에서 `/plan` 이 사이드바로 열리는 세션은 현재 권한 모드를 유지한다. 계획 모드가 아니므로 편집이 막히지 않는다. 계획 모드를 확실히 쓰려면 `--permission-mode plan` 으로 시작한다. 설치본 2.1.332 에는 사이드바가 없다.

새 세션의 시작 권한 모드는 v2.1.283 이상에서 자동 모드다. 계획 승인 뒤 편집과 테스트가 묻지 않고 진행될 수 있다. 항상 계획부터 시작하려면 `.claude/settings.json` 의 `defaultMode` 를 `plan` 으로 둔다. VS Code 확장은 프로젝트 설정을 읽지 않으므로 사용자 설정 `claudeCode.initialPermissionMode` 를 쓴다.

### 1.4 탐색을 서브에이전트에 맡기기

큰 코드베이스를 탐색하면 파일 읽기로 컨텍스트가 찬다. 공식 문서는 탐색을 맡겨 발견한 내용만 돌아오게 하라고 권한다. **서브에이전트**(subagent: 자기 컨텍스트 창에서 일하고 요약만 돌려주는 보조 에이전트)는 [12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/)에서 자세히 다룬다. 넓은 검색은 Claude 가 읽기 전용 **Explore 서브에이전트**로 보낸다.

공식 문서가 꼽는 이득은 병렬 처리, 긴 출력을 주 대화 밖에 두기, 코드가 쓰이는 과정을 보지 않은 검토자다. 비용은 토큰과 시간이다. 서브에이전트마다 따로 요청을 보내고 맥락을 다시 모아야 한다. 별도 설정이 없으면 같은 모델이 같은 일을 하므로 답이 더 똑똑해지지 않는다. "컨텍스트 창을 지키려고 서브에이전트를 써라" 는 옛 조언으로 분류된다. 위임하는 이유는 긴 파일 읽기 기록을 주 대화에 남기지 않고 결론만 받기 위해서다. 주 대화에 쌓인 내용은 이후 모든 요청에 다시 실린다. 파일 몇 개면 직접 읽게 하는 편이 빠르다.

### 1.5 요구가 흐릴 때: 인터뷰로 명세 만들기

무엇을 원하는지 정하지 못했다면 Claude 에게 인터뷰를 받는다.

```text
I want to add rate limiting to the public API but haven't thought it through yet. Interview me until you could write the spec, then write it to SPEC.md.
```

Claude 는 정하지 않은 부분을 객관식으로 묻고, 답이 명세가 될 때까지 계속 묻는다. `SPEC.md` 가 생기면 새 세션에서 구현을 시작한다. 깨끗한 컨텍스트와 글로 적힌 **완료 정의**(definition of done: 작업이 끝났다고 판단할 기준을 미리 적은 것)로 출발하기 위해서다. 인터뷰 중에 버린 선택지가 대화에 남으면 매 요청에 다시 읽힌다.

### 1.6 계획 검토 기준

계획에는 단계마다 돌릴 **검증 명령**(Claude 가 실행해 통과 또는 실패를 읽을 수 있는 명령)을 넣는다. 승인 전에 세 기준으로 읽는다.

| 기준 | 묻는 질문 |
|---|---|
| 범위 | 어떤 파일을 바꾸고 무엇은 바꾸지 않는가? 요청하지 않은 변경이 끼었는가? (예: 전체 취소 경로는 그대로인가?) |
| 위험 | 깨질 기존 동작, 외부 연동, 데이터 변경, 되돌리기 어려운 작업이 있는가? (예: 결제사 환불이 실패하면 주문 상태는?) |
| 검증 방법 | 어떤 명령으로 통과를 확인하는가? 경계 사례 테스트가 있는가? (예: `./gradlew test --tests '*PartialCancel*'`) |

기준에 못 미치면 "No, keep planning" 을 고르고 고칠 점을 적는다. 계획은 코드보다 짧다. 팀 리더라면 PR 보다 먼저 계획을 리뷰하는 편이 되돌리는 비용이 적다.

### 1.7 코딩: 검사를 주면 Claude 가 고리를 스스로 닫는다

공식 문서는 「Give Claude a check to run」 절을 이 문장으로 시작한다.

> "Claude stops when the work looks done."

> 풀이: Claude 는 작업이 끝난 것처럼 보이면 멈춘다.

통과 또는 실패를 알려 주는 검사가 없으면 근거는 "끝난 것처럼 보인다" 뿐이다. 사람이 테스트 역할을 떠맡아 실수가 사람이 발견할 때까지 남는다.

```mermaid
flowchart LR
    A["계획의 한 단계 구현"] --> B["검증 명령 실행"]
    B -->|"통과"| C["다음 단계"]
    B -->|"실패"| D["출력 읽기"]
    D --> E["원인 수정"]
    E --> B
    C -->|"모든 단계 끝"| F["전체 검증"]
    F --> G["증거와 함께 보고"]
```

다이어그램 설명: 검증 명령이 있으면 구현, 실행, 실패 읽기, 수정이 사람 없이 돈다. 검증 명령이 없으면 B 상자가 사라지고 Claude 는 "끝난 것처럼 보이는" 시점에 멈춘다.

작은 단위로 구현하고 단위마다 검사를 돌리면 실패의 원인이 좁혀진다. `CLAUDE.md` 에 넣을 가장 쓸모 있는 한 줄은 저장소의 검사 명령이다. `CLAUDE.md` 는 [09회차](/tech-blog/post/0162-ai-practice-claude-md-auto-memory/)에서 다룬다.

사람이 할 일은 세 가지다. 첫째, 끝의 기준(검증 명령)을 준다. 둘째, 처음 1분을 지켜보고 엇나가면 `Esc` 를 누른다. `Esc` 는 지금까지의 작업을 남긴 채 동작을 멈춘다. 셋째, "통과했다" 대신 **증거**(evidence: 실행한 명령과 그 출력)를 받는다. "끝나면 실행한 검증 명령과 마지막 출력 20줄을 붙여 줘" 정도면 충분하다.

검사를 얼마나 강하게 강제할지는 네 단계가 있다.

| 방식 | 예 | 누가 "끝"을 판단하는가 |
|---|---|---|
| 프롬프트에 적기 | "인증 테스트를 돌리고 통과할 때까지 계속해" | Claude 스스로. 준비 없이 바로 쓴다 |
| `/goal` | `/goal all tests in tests/auth pass and lint is clean` | 매 턴 뒤 별도 모델이 대화 내용을 보고 판정. 지켜보는 세션에는 거의 필요 없고 긴 백그라운드 실행에서 쓸모 있다 |
| `Stop` **훅**(hook: 정해진 시점에 사람이 정한 명령을 항상 실행하는 장치) | `Stop` 이벤트에 검사 스크립트 등록, 실패 시 종료 코드 2 | Claude Code 가 강제. 연속 8번 막으면 턴이 끝난다 |
| 코드를 쓰지 않은 검토자 | `/code-review` | 대화를 본 적 없는 새 서브에이전트가 diff 를 검토 ([08회차](/tech-blog/post/0161-ai-practice-code-review-security-review/)) |

`/goal` 의 평가 모델은 명령을 실행하지 않고 대화에 드러난 내용만 본다. 조건은 "테스트 통과" 처럼 출력으로 보여 줄 수 있는 것으로 쓴다. `Stop` 훅은 [15회차](/tech-blog/post/0168-ai-practice-hooks-deterministic-control/)에서 다룬다.

명세가 있으면 "SPEC.md 대비 diff 를 검토하고, 정확성에 영향을 주는 빈틈만 보고하고 skip style" 처럼 검토를 맡긴다. `skip style` 을 빼지 않는다. 문제를 찾으라는 검토자는 언제나 무언가를 찾는다. 발견을 모두 고치면 쓸모없는 추상화 계층과 일어날 수 없는 경우의 테스트가 늘어난다.

### 1.8 커밋과 PR

"커밋해 줘" 라고 요청하면 Claude 가 메시지를 쓰고 커밋한다. 사람이 커밋 전에 볼 것은 세 가지다.

- **diff**(변경 전후의 차이를 줄 단위로 보여 주는 비교 결과): 계획에 없던 파일이 바뀌지 않았는지 본다.
- 검증 증거: 마지막 전체 검증의 명령과 출력이 대화에 있는지 본다.
- 커밋 메시지: 무엇을 왜 바꿨는지 맞게 적혔는지 본다.

`git add .` 로 한꺼번에 담으면 로컬 설정이나 비밀 정보가 섞일 수 있다. 바뀐 파일 목록을 먼저 보여 주게 하고, 계획에 없는 파일이 있으면 멈추게 한다. 자동 모드에서도 강제 푸시와 `git reset --hard` 는 기본으로 막힌다. 사람이 승인하지 않은 PR 병합과 Claude 자신의 PR 승인도 막힌다. PR 은 Claude 가 만들고 병합 승인은 사람이 한다.

설정하지 않으면 커밋에 `Co-Authored-By` **트레일러**(trailer: 커밋 메시지 맨 끝에 `키: 값` 형태로 붙는 부가 줄)가 붙는다. 서명 줄은 `attribution` 설정으로 정한다.

- `attribution.commit`: 기본은 `Co-Authored-By: <모델 이름> <noreply@anthropic.com>`. 문자열로 바꾸거나 빈 문자열로 숨긴다.
- `attribution.pr`: 기본은 PR 설명의 `Generated with [Claude Code]` 문구. 문자열로 바꾸거나 빈 문자열로 숨긴다.
- `attribution.sessionUrl`: 클라우드나 Remote Control 세션의 커밋과 PR 에 붙는 claude.ai 세션 링크. `false` 로 뺀다.

`attribution` 전체를 `false` 로 두면 세 가지가 모두 빠진다. 다만 `false` 는 v2.1.281 이상에서만 받아들인다. 낮은 버전은 값을 거부하고 설정 파일 전체를 건너뛴다. 예전 키 `includeCoAuthoredBy` 는 v2.0.62 부터 사용 중단이다. `attribution.commit` 이나 `attribution.pr` 을 설정하면 무시된다. `CLAUDE.md` 나 메모리에 적은 서명 줄 지시는 설정값보다 우선한다. 관리형 설정의 문구는 예외다.

PR 은 "create a pr" 로 요청한다. 제출 전에 잠재적 위험을 짚어 달라고 요청한다. `gh pr create` 나 `glab mr create` 로 만든 PR 은 세션과 연결된다. 기존 PR 에서 작업할 때도 연결된다. 리뷰 댓글이 달린 뒤 PR 을 만든 세션으로 돌아갈 때 쓴다.

```bash
claude --from-pr 1234
```

번호를 준 PR 에 연결된 세션만 걸러 보여 주는 선택기가 열린다. `/resume` 선택기 검색창에 PR 주소를 붙여 넣어도 찾는다.

### 1.9 worktree 로 병렬 세션 운영하기

부분 취소 PR 의 리뷰를 기다리는 동안 급한 버그가 들어오면 어떻게 할까. 같은 폴더에서 `claude` 를 두 번 실행하면 **세션**(session: 프로젝트 디렉터리에 묶여 저장되는 대화 한 건)은 둘이지만 파일은 하나다. 한 세션의 수정이 다른 세션의 수정을 덮어쓴다. 반쯤 고친 코드가 다른 세션의 테스트에 섞인다. 폴더는 한 번에 한 **브랜치**(branch: 커밋 기록의 한 갈래에 붙인 이름)만 꺼내므로, 한 세션이 브랜치를 바꾸면 다른 세션의 파일이 통째로 바뀐다.

`git worktree` 는 같은 저장소에 작업 폴더를 여러 개 붙인다. 커밋 기록, 원격 설정, 브랜치 목록은 `.git` 디렉터리 하나를 공유하고, 꺼낸 브랜치와 작업 중 파일은 폴더마다 따로다.

저장소의 `.claude/worktrees/` 아래에 폴더가 하나씩 생기고, 세션 A 와 B 는 서로 다른 폴더에서 파일을 고친다. 수정이 부딪히지 않는다. 네 단계는 worktree 하나 안에서 그대로 돌고, worktree 를 늘리면 네 단계가 동시에 여러 개 돈다.

```bash
claude --worktree feature-auth     # 짧게 -w
claude -w op-858 -n op-858         # worktree 이름과 세션 이름을 함께 붙임
claude --worktree "#1234"          # PR 1234 의 마지막 커밋으로 worktree 를 만듦
```

- 폴더는 저장소 루트의 `.claude/worktrees/<이름>/`, 새 브랜치는 `worktree-<이름>` 이다. 이름을 생략하면 `bright-running-fox` 같은 이름을 지어 준다.
- 저장소에 커밋이 하나 이상 있어야 한다. 처음 여는 폴더는 `claude` 를 한 번 실행해 작업 공간 신뢰를 수락해야 한다. `-p` 는 신뢰 확인을 건너뛴다.
- 같은 이름을 다시 쓰면 이미 있는 worktree 를 연다. `git worktree remove` 로 지운 이름을 다시 쓰면 `worktree-<이름>` 브랜치를 덮어쓴다. 미병합 커밋을 먼저 push 한다.
- `.claude/worktrees/` 를 `.gitignore` 에 넣는다. 넣지 않으면 메인 체크아웃의 `git status` 에 보인다.
- 세션 중에 "work in a worktree" 라고 요청하면 `EnterWorktree` 도구가 만든다.

새 worktree 가 어느 커밋에서 갈라지는지는 `worktree.baseRef` 설정이 정한다. 기본값 `"fresh"` 는 원격의 기본 브랜치(보통 `origin/main`)에서 갈라진다. `"head"` 는 지금 로컬의 **HEAD**(현재 꺼낸 커밋을 가리키는 git 의 표시, push 하지 않은 커밋 포함)에서 갈라진다. 기능 브랜치에서 `claude -w` 를 실행해도 기본값이면 미완성 커밋이 없다. 값에는 브랜치 이름을 넣을 수 없다. 기존 브랜치에서 만들려면 `git worktree add <경로> <브랜치>` 를 쓴다.

worktree 는 새로 꺼낸 폴더다. 무엇이 같이 오고 오지 않는지 구분한다.

| 구분 | 항목 | 설명 |
|---|---|---|
| 공유함 | `.git` 디렉터리, 프로젝트 범위 플러그인 | worktree 의 커밋이 공유 `.git` 에 기록되고, 프로젝트 범위 플러그인도 로드된다 |
| 공유함 | 권한 승인 | "Yes, and don't ask again" 규칙이 메인 체크아웃의 `.claude/settings.local.json` 에 저장되어 모든 worktree 에 적용되고 worktree 를 지워도 남는다 |
| 공유 안 함 | git 무시 파일 | `.env` 가 없다. `.worktreeinclude` 로 복사한다 |
| 공유 안 함 | 의존성과 빌드 결과 | `node_modules`, `build/` 가 없다. 설치와 빌드를 다시 한다 |

의존성은 세 가지로 해결한다. Claude 에게 설치를 시키거나 설치 명령을 `CLAUDE.md` 에 적는다. 큰 폴더는 `worktree.symlinkDirectories` 로 메인 저장소의 폴더에 연결한다.

`.worktreeinclude` 는 프로젝트 루트의 파일이다. 문법은 `.gitignore` 와 같다. 패턴에 맞고 git 이 무시하는 파일만 복사한다. 복사이지 링크가 아니므로 작은 파일만 넣는다. `WorktreeCreate` 훅으로 생성을 대체하면 처리되지 않는다.

worktree 세션이 메인 체크아웃을 건드리면 Claude Code 가 막는다. 막는 대상은 메인 체크아웃 경로를 겨눈 `Edit`, `Write` 와 작업 디렉터리가 메인 체크아웃인 셸 명령이다. `git -C`, `GIT_DIR` 변수, `cd` 뒤 git 실행처럼 git 을 메인 체크아웃으로 돌리는 명령도 막는다. 서브에이전트에도 같은 검사가 적용된다. 검사는 명령의 글자와 작업 디렉터리만 보므로 `cp` 나 셸 리디렉션으로 쓰는 파일은 막지 못한다. 일반 권한 규칙과 **샌드박스**(sandbox: 명령이 접근할 파일과 네트워크를 운영체제 수준에서 제한하는 격리 환경)가 맡는다. 서브에이전트는 **frontmatter**(마크다운 파일 맨 위 `---` 줄 사이의 설정 블록)에 `isolation: worktree` 를 넣어 자기 worktree 에서 돌 수 있다([12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/)).

병렬 세션은 이름을 붙여야 찾는다. 시작할 때 `claude -n <이름>`, 도중에 `/rename <이름>`, 선택기에서 `Ctrl+R` 이다. `claude --resume <이름>` 은 현재 저장소의 모든 worktree 에서 이름으로 찾는다. `/resume` 선택기는 기본으로 현재 worktree 의 세션만 보인다. 선택기에서 `Ctrl+W` 는 저장소의 모든 worktree 세션을, `Ctrl+A` 는 모든 프로젝트 세션을 보여 준다.

세션을 끝낼 때 Claude Code 는 worktree 를 확인한다. 깨끗하고 이름 없는 세션이면 worktree 와 브랜치를 자동으로 지운다. 이름을 붙인 세션이거나 바뀐 파일, 새 커밋이 있으면 남길지 묻는다. 지우면 폴더, 브랜치, 작업이 모두 사라진다. `claude -p --worktree` 실행은 종료 질문이 없어 정리하지 않는다. `git worktree remove <경로>` 로 직접 지우고, 잠겨 있으면 `git worktree unlock <경로>` 를 먼저 한다.

서브에이전트와 백그라운드 세션이 남긴 worktree 는 `cleanupPeriodDays` 보다 오래되고 작업이 없을 때 주기적으로 지워진다. 직접 만든 worktree 는 대상이 아니다. **백그라운드 세션**(background session: 터미널이 붙어 있지 않아도 계속 도는 대화)은 `claude --bg` 로 시작하고 `claude agents` 에서 본다. 큰 기계적 변경은 `/batch` 가 단위마다 worktree 를 주고 PR 을 연다.

병렬 수는 사람이 검토할 수 있는 만큼으로 제한한다. 세션이 다섯 개 돌면 검토할 diff 도 다섯 개다. worktree 는 작업 중 충돌만 막는다. 같은 메서드를 고치는 두 작업은 병합할 때 **병합 충돌**(merge conflict: 두 브랜치가 같은 줄을 다르게 고쳐 git 이 합치지 못하는 상태)이 난다. 하나를 먼저 병합한 뒤 다음을 시작한다.

## 2. 실습

### 실습 1. 계획 모드로 탐색하고, 구현한 변경을 커밋시키기

**해결할 문제**: 계획 모드가 파일을 바꾸지 않는지 확인하고, 설정 없이 커밋했을 때 서명 줄이 어떻게 붙는지 본다.

작은 저장소 `order-api`(`order.py` 의 `total(prices)` 함수와 테스트 하나)를 만들고 계획 모드로 계획만 요청했다. 코딩 단계는 모델 호출을 줄이려고 직접 작성했다.

```bash
claude -p --model haiku --permission-mode plan --max-budget-usd 1 \
  "order.py 에 부분 취소용 함수 refund(prices, index) 를 추가하려 한다. 코드를 읽고 바꿀 파일, 순서, 검증 명령을 계획으로만 5줄 이내로 써 줘."
git status --short
```

**실행 결과** (2026-12-19, macOS, Claude Code 2.1.332, 모델 Haiku. 모델 답변은 실행마다 다르며 일부만 옮김)

```text
**계획 (아직 수정 안 함)**
1. 바꿀 파일은 `order.py`와 `test_order.py` 두 개입니다. ...
2. 먼저 `order.py`에 `refund(prices, index)`를 추가합니다. ...
3. 다음으로 `test_order.py`에 테스트를 추가합니다. ...
4. 검증 명령은 `cd order-api && python -m pytest test_order.py -q`입니다.
**확인 필요:** `refund`가 새 리스트를 돌려줄지, 환불 금액만 돌려줄지 요청에서 분명하지 않습니다. ...
```

`git status --short` 는 `?? __pycache__/` 한 줄만 냈다. 계획 전에 직접 돌린 `pytest` 의 캐시이고 소스 파일은 바뀌지 않았다.

이어서 함수와 테스트를 직접 추가하고 `pytest` 로 `2 passed` 를 확인한 뒤 커밋을 요청했다.

```bash
claude -p --model haiku --permission-mode acceptEdits --max-budget-usd 1 \
  --allowedTools "Bash(git status:*) Bash(git diff:*) Bash(git add:*) Bash(git commit:*) Bash(git log:*)" \
  -- "변경을 확인하고 커밋해 줘. 커밋 메시지는 한국어로 쓴다."
git log -1 --format=%B
```

**실행 결과** (같은 환경. 커밋 메시지는 실행마다 다름)

```text
feat: 주문 환불 함수 refund 추가

지정한 인덱스의 항목을 제외한 가격 목록을 반환하는 refund 함수를 추가하고,
환불 후 합계를 검증하는 테스트를 추가한다.

Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>
```

**결과 해석**

- 계획 모드의 응답은 바꿀 파일, 순서, 검증 명령을 담았고 소스는 바뀌지 않았다. 요청이 흐린 부분(환불 금액을 돌려줄지)을 "확인 필요" 로 드러냈다. 이 지점이 승인 전에 사람이 정할 곳이다.
- 커밋 메시지 맨 끝에 `Co-Authored-By` 트레일러가 붙었다. 이름은 커밋한 모델의 이름이다. 사용자 설정에 `attribution` 이 없는 환경이다.

### 실습 2. worktree 를 만들고 `.worktreeinclude` 로 `.env` 복사하기

**해결할 문제**: git 무시 파일 `.env` 가 새 worktree 에 들어오는지 보고, 직접 만든 폴더와 비교한다.

저장소 루트에 `.gitignore`(`.env`, `.claude/worktrees/`)와 `.worktreeinclude`(`.env`)를 두고 `.env` 는 커밋하지 않았다.

```bash
claude -p --model haiku --worktree demo-a --max-budget-usd 1 --allowedTools "Bash" \
  -- "다음 셸 명령을 실행하고 출력을 그대로 보여 줘: pwd; git branch --show-current; ls -a"
git worktree add -q ../order-api-manual -b feature/manual
ls -a ../order-api-manual
git worktree list
```

**실행 결과** (2026-12-19, macOS, Claude Code 2.1.332, git 2.55.0, 모델 Haiku. 경로는 줄여 씀)

```text
.../order-api/.claude/worktrees/demo-a
worktree-demo-a
.  ..  .env  .git  .gitignore  .worktreeinclude  order.py  test_order.py
--- git worktree add 로 만든 폴더의 ls -a ---
.  ..  .git  .gitignore  .worktreeinclude  order.py  test_order.py
--- git worktree list ---
.../order-api                            9db3599 [main]
.../order-api-manual                     9db3599 [feature/manual]
.../order-api/.claude/worktrees/demo-a   9db3599 [worktree-demo-a] locked
```

**결과 해석**

- 폴더는 `.claude/worktrees/demo-a/` 이고 브랜치는 `worktree-demo-a` 이다. 모두 Claude Code 가 만들었다. 세션은 그 폴더에서 시작했다.
- `.env` 는 Claude Code 가 만든 worktree 에만 들어왔다. 직접 만든 폴더에는 없었다. 공식 문서의 적용 범위는 "every worktree Claude Code creates with git" 이다. 직접 만든 worktree 에는 필요한 파일을 손으로 복사한다.
- `claude -p` 로 만든 worktree 는 `locked` 로 남았다. 종료 질문이 없어 정리되지 않은 것이다. 지울 때는 `git worktree unlock` 을 먼저 한다.
- 처음에는 프롬프트를 `--allowedTools` 값 뒤에 두었더니 프롬프트로 읽히지 않고 오류가 났다. worktree 는 이미 만들어져 있었다. 옵션과 프롬프트 사이에 `--` 를 둔다.

## 3. 실무 요령과 자주 하는 실수

| 증상 | 원인 | 해결 |
|---|---|---|
| "아직 고치지 마" 라고 했는데 파일이 바뀜 | 말로 한 부탁은 비결정적 지시다 | `--permission-mode plan` 으로 시작한다 |
| Claude 가 "다 됐다" 고 했는데 CI 에서 테스트가 깨짐 | 검증 명령이 없어 "끝난 것처럼 보임" 에 기대 멈췄다 | 계획에 단계별 검증 명령을 넣고 "통과할 때까지" 를 완료 조건으로 둔다 |
| `git worktree remove` 가 거부됨 | 실행 중 에이전트나 `-p` 실행의 잠금, 또는 미커밋 파일이 있다 | `git worktree unlock <경로>` 후 지운다. 버려도 되면 `--force`. 브랜치는 `git branch -d` 로 따로 지운다 |

실무 요령은 네 가지다.

- 검사 명령을 `CLAUDE.md` 에 한 줄로 둔다. 매번 프롬프트에 쓰지 않아도 Claude 가 검사를 돌린다.
- 검사 강도는 위험에 맞춘다. 지켜보는 짧은 작업은 프롬프트로 충분하다. 밤새 돌리거나 병렬로 돌리는 작업은 `/goal` 이나 `Stop` 훅을 쓴다.
- 메인 체크아웃은 `git pull` 로 최신만 유지하고 수정은 worktree 에서 한다. 메인 체크아웃의 세션은 격리 검사를 받지 않는다.
- worktree 이름, 세션 이름, 이슈 키를 맞춘다. 하루 끝에 `git worktree list` 로 남은 폴더를 정리한다.

## 4. 이해 확인

1. 탐색 단계에서 "아직 코드를 고치지 마" 라고 쓰는 것과 계획 모드를 켜는 것은 무엇이 다른가?
   - 정답: 프롬프트의 부탁은 Claude 가 따를지 스스로 판단하는 비결정적 지시라 보장이 없다. 계획 모드는 Claude Code 가 승인 전까지 편집을 막는 장치다.
2. 동료가 "컨텍스트 창이 안 넘치게 탐색은 항상 서브에이전트에 맡기자" 고 한다. 공식 문서 기준으로 어떻게 답하는가?
   - 정답: 공식 문서는 옛 조언으로 분류한다. 서브에이전트는 병렬 처리, 긴 출력 격리, 독립 검토에 이득이지만 토큰을 더 쓰고 느릴 수 있다. 넓은 검색이나 긴 출력일 때 골라 쓴다.
3. 기능 브랜치에서 `claude -w hotfix` 를 실행했다. 폴더와 브랜치 이름, 출발 커밋은 무엇이고 기능 브랜치의 미완성 커밋은 들어 있는가?
   - 정답: 폴더는 `.claude/worktrees/hotfix/`, 브랜치는 `worktree-hotfix` 이다. `worktree.baseRef` 기본값 `"fresh"` 이므로 원격 기본 브랜치(보통 `origin/main`)에서 출발한다. 미완성 커밋은 없다. 이어서 작업하려면 `"head"` 로 두거나 `git worktree add` 로 직접 만든다.

4. Claude 가 "다 됐다" 고 했는데 CI 에서 테스트가 깨졌다. 어떤 준비가 빠졌고 무엇을 요구해야 하는가?
   - 정답: 계획에 검증 명령이 없어 Claude 가 "끝난 것처럼 보임" 에 기대 멈춘 것이다. 단계별 검증 명령을 주고, 실행한 명령과 마지막 출력을 증거로 붙이게 한다.

## 5. 정리

- 탐색, 계획, 코딩, 커밋은 어떤 작업에도 쓰는 반복 가능한 리듬이다. 작업이 작으면 단계를 줄이고 위험하면 분명히 나눈다.
- 탐색에서 Claude 는 저장소의 사실을 모으고 사람은 저장소에 없는 정보를 준다. 계획 모드가 승인 전까지 파일 편집을 막는다. 요구가 흐리면 인터뷰로 `SPEC.md` 를 만들고 새 세션에서 시작한다.
- 코딩의 핵심은 검사를 주는 것이다. 증거(명령과 출력)를 받고, 강제가 필요하면 `/goal`, `Stop` 훅, 새 컨텍스트의 검토자로 단계를 올린다.
- 커밋과 PR 은 Claude 가 만들고 병합 승인은 사람이 한다. 서명 줄은 `attribution` 으로 바꾸고, `claude --from-pr <번호>` 로 PR 의 세션을 다시 찾는다.
- 병렬 작업은 worktree 하나에 세션 하나다. `.env` 는 `.worktreeinclude` 로 채우고, 의존성은 설치하거나 연결한다. 정리는 사람이 챙긴다.

## 6. 다음 회차

[08회차](/tech-blog/post/0161-ai-practice-code-review-security-review/) — 코드 리뷰: `/code-review`, 보안 리뷰, 리뷰 자동화. 커밋한 변경을 PR 로 올리기 전에 코드를 쓰지 않은 새 컨텍스트가 검토하게 하는 방법을 본다. 검토 대상 지정, effort 수준, `/security-review`, 팀 단위 자동 리뷰를 다룬다.

## 출처

확인일은 따로 적지 않은 경우 2026-11-14 (원본 21장, 22장, 23장 작성 시 확인) 이다.

- [Anthropic Academy, Claude Code 101](https://academy.claude.com/courses/claude-code-101) — 수업 5 제목과 학습 목표 "Follow the Explore → Plan → Code → Commit workflow for any feature or task"
- [Claude Code 문서, Best practices](https://code.claude.com/docs/en/best-practices.md) (2026-12-19 확인) — 두 질문 시험, 인터뷰와 `SPEC.md`, 검사와 강제 단계와 증거, `skip style`, `Stop` 훅 8회 차단, 서브에이전트 비용, 병렬 세션
- [Claude Code 문서, Choose a permission mode](https://code.claude.com/docs/en/permission-modes.md) (2026-12-19 확인) — 계획 모드, 승인 선택지, v2.1.346 사이드바, `defaultMode`, v2.1.283 기본 시작 모드, 자동 모드의 기본 차단 Git 동작
- [Claude Code 문서, Common workflows](https://code.claude.com/docs/en/common-workflows.md) (2026-12-19 확인) — 코드베이스 질문 방식, PR 요청과 `claude --from-pr` 와 세션 연결 조건
- [Claude Code 문서, Settings reference](https://code.claude.com/docs/en/settings-reference.md) (2026-12-19 확인) — `attribution` 하위 키, `false` 의 v2.1.281 요구, `includeCoAuthoredBy`, `worktree.baseRef`, `worktree.symlinkDirectories`
- [Claude Code 문서, Run parallel sessions with worktrees](https://code.claude.com/docs/en/worktrees.md) (2026-12-19 확인) — `--worktree`, 이름 재사용, `.worktreeinclude`, 공유 목록, 격리 검사, 정리 규칙과 잠금
- [Claude Code 문서, Manage sessions](https://code.claude.com/docs/en/sessions.md), [Keep Claude working toward a goal](https://code.claude.com/docs/en/goal.md), [Create custom subagents](https://code.claude.com/docs/en/sub-agents.md), [Commands](https://code.claude.com/docs/en/commands.md) (2026-12-19 확인) — 선택기 단축키, `/goal` 동작, Explore 서브에이전트, `/plan` 과 `/batch` 설명
- [Git 공식 문서, git-worktree](https://git-scm.com/docs/git-worktree) — `add`, `list`, `remove`, `unlock`
- 실습 1, 2 직접 실행 결과 (2026-12-19, macOS, Claude Code 2.1.332, git 2.55.0, 모델 Haiku) — 계획 모드, 커밋 트레일러, `--worktree`, `.worktreeinclude`, `locked` 표시. `claude --help` 의 `--worktree`, `--from-pr`, `-n` 설명도 같은 날 확인했다

## 용어 정의

> 본문에 처음 나온 순서대로 정리했다. 정의 안에서 새로 등장한 용어는 끌어들인 항목 바로 아래에 들여 써서 추가했다. 새 용어가 더 나오지 않을 때까지 반복했다.

- **탐색, 계획, 코딩, 커밋**(explore, plan, code, commit): 작업을 네 단계로 나눠 진행하는 흐름이다. 사실 모으기, 실행안 쓰고 승인받기, 구현과 검증, 기록 남기기 순서다.
- **검사**(check): 테스트, 빌드, 린터처럼 Claude 가 직접 실행해 통과 또는 실패를 읽을 수 있는 명령이다.
  - **린터**(linter): 코드의 형식과 흔한 실수를 규칙으로 검사하는 도구다.
- **worktree**(워크트리): 저장소의 커밋 기록과 원격 설정은 공유하고 파일과 꺼낸 브랜치는 따로 가진 추가 작업 폴더다. `git worktree add` 로 만든다.
  - **원격 저장소**(remote): 다른 컴퓨터나 서버에 있는, 내 저장소와 기록을 주고받는 저장소다. 보통 이름은 `origin` 이다.
- **비결정적 지시**(non-deterministic instruction): Claude 가 읽고 따를지 스스로 판단하는 지시다. 프롬프트와 `CLAUDE.md` 가 예다. 대개 따르지만 보장은 없다.
- **계획 모드**(plan mode): Claude 가 파일을 읽고 계획을 쓰지만 승인 전까지 파일 도구로 편집하지 않는 권한 모드다.
  - **권한 모드**(permission mode): Claude Code 가 어떤 동작을 묻지 않고 하고 어떤 동작에 승인을 받을지 정하는 실행 모드다. [05회차](/tech-blog/post/0158-ai-practice-claude-code-how-it-works/)에서 다룬다.
- **서브에이전트**(subagent): 자기 컨텍스트 창에서 일하고 결과 요약만 주 대화에 돌려주는 보조 에이전트다. [12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/)에서 다룬다.
  - **컨텍스트 창**(context window): 모델이 한 번에 참고할 수 있는 입력과 출력의 전체 범위다. [03회차](/tech-blog/post/0156-ai-practice-token-context-window-cost/)에서 다룬다.
- **Explore 서브에이전트**: 쓰기와 편집이 막힌 빠른 읽기 전용 탐색용 기본 서브에이전트다.
- **Plan 서브에이전트**: 계획 모드에서 계획 전에 맥락을 모으는 읽기 전용 기본 서브에이전트다.
- **완료 정의**(definition of done): 작업이 끝났다고 판단할 기준을 미리 적은 것이다.
- **검증 명령**: Claude 가 실행해 통과 또는 실패를 읽을 수 있는 명령이다. 계획 단계에서 미리 정한다.
- **증거**(evidence): Claude 가 실행한 명령과 그 출력이다.
- **훅**(hook): Claude Code 작업 흐름의 정해진 시점에 사람이 정한 명령을 항상 실행하는 장치다. [15회차](/tech-blog/post/0168-ai-practice-hooks-deterministic-control/)에서 다룬다.
- **diff**: 변경 전후의 차이를 줄 단위로 보여 주는 비교 결과다.
- **트레일러**(git trailer): 커밋 메시지 맨 끝에 `키: 값` 형태로 붙는 부가 정보 줄이다. 예: `Co-Authored-By`.
- **세션**(session): 프로젝트 디렉터리에 묶여 저장되는 대화 한 건이다.
- **브랜치**(branch): 커밋 기록의 한 갈래에 붙인 이름이다. 같은 저장소 안의 독립된 작업 흐름이다.
- **HEAD**: 지금 꺼내 놓은 커밋을 가리키는 git 의 표시다. 보통 꺼낸 브랜치의 마지막 커밋을 가리킨다.
- **샌드박스**(sandbox): 명령이 접근할 수 있는 파일과 네트워크를 운영체제 수준에서 제한하는 격리 환경이다.
- **frontmatter**(프런트매터): 마크다운 파일 맨 위 `---` 줄 사이에 적는 설정 블록이다.
- **백그라운드 세션**(background session): 터미널이 붙어 있지 않아도 계속 도는 Claude Code 대화다.
- **병합 충돌**(merge conflict): 두 브랜치가 같은 줄을 다르게 고쳐서 git 이 자동으로 합치지 못하는 상태다. 사람이 어느 쪽을 남길지 정한다.
