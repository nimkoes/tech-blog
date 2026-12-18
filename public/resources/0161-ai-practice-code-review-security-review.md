---
title: '코드 리뷰: /code-review, 보안 리뷰, 리뷰 전용 세션, 리뷰 자동화'
description: >-
  /code-review 로 변경의 정확성 버그를 찾고 /security-review 로 보안 취약점을 점검하는 법을 정리한다. 리뷰 전용 세션과 팀 리뷰 자동화의 선택지도 비교한다.
publishedAt: '2026-12-19'
updatedAt: '2026-12-19'
tags:
  - 'AI'
  - 'Claude Code'
  - 'Code Review'
status: published
reviewedAt: '2026-12-19'
sources:
  - 'https://academy.claude.com/courses/claude-code-101'
  - 'https://code.claude.com/docs/en/code-review-local.md'
  - 'https://code.claude.com/docs/en/commands.md'
  - 'https://code.claude.com/docs/en/errors.md'
  - 'https://code.claude.com/docs/en/best-practices.md'
  - 'https://code.claude.com/docs/en/ultrareview.md'
  - 'https://code.claude.com/docs/en/code-review.md'
  - 'https://code.claude.com/docs/en/code-review-customize.md'
  - 'https://code.claude.com/docs/en/code-review-costs.md'
  - 'https://code.claude.com/docs/en/github-actions.md'
  - 'https://code.claude.com/docs/en/security-guidance.md'
  - 'https://git-scm.com/docs/git-diff'
---
# 코드 리뷰: /code-review, 보안 리뷰, 리뷰 전용 세션, 리뷰 자동화

> AI 실무 학습 08 / 17, 파트 2. Claude Code 101

## 0. 한눈에 보기

- `/code-review` 는 현재 브랜치의 변경에서 **정확성 버그**(correctness bug: 코드가 의도와 다르게 동작하게 만드는 결함)를 찾아 대화에 보고하는 명령이다. `/review` 는 별칭이다. 결과는 정답 목록이 아니라 확인할 후보 목록이다.
- 명령 형태는 "effort 수준, 옵션, 대상" 순서다. 브랜치 비교에는 점 세 개 범위(`main...feature/x`)를 쓴다. `--fix` 는 적용, `--comment` 는 PR 댓글이다. 마지막에 입력한 effort 수준은 다음 리뷰가 기억한다.
- `/security-review` 는 같은 변경을 보안 취약점 관점으로 본다. `origin/HEAD` 참조가 있어야 실행된다. 정확성 리뷰와 보안 리뷰는 서로 대신하지 않는다.
- 코드를 쓴 대화가 스스로 리뷰하면 작성 추론에 끌려간다. 새 컨텍스트의 검토자(`/code-review`, 두 번째 세션, 도구를 제한한 리뷰어 서브에이전트)에게 맡긴다.
- 팀 선택지는 네 가지다. ultrareview(클라우드 깊은 리뷰), 관리형 Code Review(PR 자동 리뷰), GitHub Actions, 직접 만든 리뷰어다. 모두 승인을 대신하지 않는다.

## 1. 핵심 개념

### 1.1 AI 코드 리뷰는 무엇을 하는가

**코드 리뷰**(code review: 변경된 코드가 요구사항을 만족하고 결함이나 위험을 만들지 않는지 작성자가 아닌 관점에서 살피는 활동)는 테스트와 다른 곳에서 결함을 찾는다. 테스트는 미리 적은 사례만 확인한다. 리뷰는 사례가 빠진 곳, 경계값 처리 누락, 규칙과 어긋나는 설계를 찾는다. 둘은 서로를 대신하지 않는다.

공식 문서의 설명은 다음과 같다.

> "Claude reviews the changes on your branch, looks for correctness bugs, and reports what it found in your conversation."

> 풀이: Claude 가 브랜치의 변경을 검토하고, 정확성 버그를 찾고, 찾은 것을 대화에 보고한다.

AI 리뷰어는 업무 규칙을 모를 수 있고 없는 문제를 지적할 수도 있다. 공식 문서의 경고다.

> "A reviewer that's asked to find problems will always find *something*."

> 풀이: 문제를 찾으라는 리뷰어는 언제나 무언가를 찾는다.

발견을 모두 고치면 쓸모없는 추상화 계층과 일어날 수 없는 경우의 테스트가 늘어난다. 그래서 발견은 사람이 판정한다. 고칠 것, 무시할 것(이유 기록), 보류할 것으로 나눈다.

`/code-review` 는 **번들 스킬**(bundled skill: 지시가 Claude Code 안에 내장되어 디스크에 `SKILL.md` 가 없는 스킬)이다. 고칠 파일이 없고, 프로젝트 규칙은 `CLAUDE.md` 나 `REVIEW.md` 로 준다. 모든 요금제에서 동작하며 내 세션의 사용량이나 API 과금에 잡힌다.

### 1.2 명령 형태

```text
/code-review [low|medium|high|xhigh|max|ultra] [--fix] [--comment] [--include-nits] [--include-pre-existing] [--max-findings n|all|default] [pr#|branch|path]
```

effort 수준 뒤에 옵션이 오고 대상은 맨 뒤에 쓴다. 옵션 뒤에 남은 글자는 모두 대상으로 읽힌다. `ultra` 없이 `/code-review /fix-issue 123` 을 쓰면 `/fix-issue` 스킬은 실행되지 않는다.

| 옵션 | 동작 | 요구 버전 |
|---|---|---|
| `--fix` | 발견을 작업 트리에 적용하게 한다. 편집은 권한 모드를 거친다 | |
| `--comment` | GitHub PR 에 인라인 댓글로, GitLab MR 에는 노트 하나로 게시한다 | GitLab 은 v2.1.257 이상 |
| `--max-findings n\|all\|default` | 보고 개수 한도를 바꾼다. 다음 리뷰가 값을 기억한다 | v2.1.288 이상 |
| `--include-nits`, `--include-pre-existing` | 기본으로 숨기는 사소한 지적과 원래 있던 버그를 보인다 | v2.1.339 이상 |
| `--post` | `ultra` 리뷰의 PR 게시를 미리 선택한다 | v2.1.227 이상 |

### 1.3 대상 지정

| 리뷰하고 싶은 것 | 입력 |
|---|---|
| 현재 브랜치와 커밋하지 않은 변경 | `/code-review` |
| 최근 커밋 15개 | `/code-review HEAD~15..HEAD` |
| 기능 브랜치가 `main` 에서 갈라진 뒤 한 일 | `/code-review main...my-feature` |
| 커밋 하나 | `/code-review abc1234^..abc1234` |
| PR 번호 | `/code-review 1234` |
| 파일이나 디렉터리 | `/code-review src/auth` |

점 두 개와 점 세 개는 다르다. git 문서 기준으로 `A...B` 는 두 브랜치의 가장 가까운 공통 조상 커밋(merge-base)부터 B 까지의 차이다. 곧 "B 브랜치가 한 일"이다. 점 두 개는 두 끝의 차이라서 `main` 에만 생긴 변경까지 섞인다. 실습 1 에서 실제 차이를 본다.

대상을 생략하면 `origin` 기본 브랜치보다 앞선 브랜치 커밋과 추적 파일의 커밋하지 않은 변경을 본다(2026-12-19 문서 기준). 두 경우는 범위가 달라진다.

- Graphite 나 git-town 으로 쌓은 브랜치는 v2.1.347 이상에서 부모 브랜치와 비교한다.
- Claude Opus 5 의 `medium` 이나 `high` 에서는 **업스트림**(upstream: 로컬 브랜치가 따라가는 원격 브랜치)과 비교한다. 이미 push 한 커밋은 건너뛴다.

범위가 상황에 따라 달라지므로 기능 브랜치 전체를 보려면 `main...my-feature` 처럼 대상을 적는다. GitLab MR 은 URL 이나 `!123` 형태로 준다. 숫자나 브랜치 이름은 `origin` 이 `gitlab.com` 일 때만 MR 로 읽는다.

### 1.4 무엇을 읽고 무엇을 고치는가

실행 전에 확인할 네 가지다.

- **편집**: `--fix` 가 없으면 보고만 하라는 지시이고, 있으면 적용하라는 지시가 더해진다. 어느 쪽이든 편집은 권한 모드를 거친다.
- **되돌리기**: 터미널의 백그라운드 리뷰가 `--fix` 로 고친 내용은 세션의 **체크포인트**(checkpoint: 파일을 고치기 전 상태를 저장해 되돌리게 하는 지점) 밖에서 일어난다. `/rewind` 는 대화에서 Claude 가 이미 고친 파일만 되돌린다. 리뷰가 고친 다른 파일은 git 으로 되돌린다. `--fix` 전에 작업 트리를 커밋한다.
- **`CLAUDE.md`**: 리뷰는 `CLAUDE.md` 를 따른다. `-p` 실행도 마찬가지다.
- **`REVIEW.md`**: v2.1.333 이상은 `origin` 기본 브랜치의 루트 `REVIEW.md` 를 읽는다. 기준은 마지막 fetch 다. 원본 장 작성 때(2.1.322)는 읽지 않는다고 적혀 있었다. 설치본 2.1.332 는 읽지 않는 버전이다.

PR 에 `--comment` 로 게시하는 일은 내 계정으로 쓰는 외부 동작이다. 판정하지 않은 후보 목록을 동료의 PR 에 올리면 동료가 **오탐**(false positive: 문제가 아닌데 문제라고 보고한 것)까지 대응한다. 먼저 보고만 받고 타당한 발견만 사람이 골라 남긴다.

### 1.5 백그라운드 실행과 포그라운드 실행

터미널에서 `/code-review` 는 자기 컨텍스트 창을 가진 백그라운드 **서브에이전트**(subagent: 자기 컨텍스트에서 일하고 결과만 돌려주는 보조 에이전트)로 돈다. 리뷰가 diff 와 주변 파일을 잔뜩 읽어도 주 대화에는 발견 사항만 돌아온다. 토큰 면에서 이득이다. 서브에이전트는 [12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/)에서 다룬다.

포그라운드로 돌리는 방법은 세 가지다. `-p` 나 Agent SDK 로 비대화형 실행을 한다(`ultra` 는 예외). 환경 변수 `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS` 를 `1` 로 둔다. 앞선 리뷰가 진행 중일 때 `/code-review` 를 다시 실행한다. 포그라운드 리뷰는 사용자 차례 안에서 파일을 고치므로 `/rewind` 가 평소처럼 되돌린다.

Claude 는 "변경 사항 리뷰해 줘" 같은 평범한 말이나 예약 작업의 프롬프트로도 리뷰를 시작할 수 있다. 사용자만 시작하게 하려면 설정에 `skillOverrides` 의 `code-review` 를 `user-invocable-only` 로 둔다.

### 1.6 effort 수준, 심각도, 기억 규칙

**effort 수준**(effort level: 모델이 한 단계마다 얼마나 깊이 생각할지 정하는 설정)은 리뷰에서 범위와 확신의 균형이 된다. [04회차](/tech-blog/post/0157-ai-practice-model-effort-selection/)에서 일반 규칙을 다룬다.

| 수준 | 리뷰에서의 효과 |
|---|---|
| `low` | 가장 확신하는 발견만 보고한다. 오탐이 적다 |
| `medium` 부터 `max` | 단계가 오를수록 범위를 넓힌다. 후보가 늘고 확신이 낮은 발견도 섞인다 |
| `ultra` | effort 가 아니라 클라우드의 깊은 리뷰(ultrareview)로 넘긴다 |

effort 수준을 입력하지 않으면 마지막에 입력한 수준을 다시 쓴다. 이전 세션에서 입력한 값도 쓴다. 사용하면 `Reusing high effort, the level you typed last time` 같은 안내가 나온다.

| 상황 | 이번 리뷰의 수준 | 기억값 변경 |
|---|---|---|
| `/code-review high` | `high` | 바뀜 |
| 수준 없이 `/code-review` | 마지막에 입력한 `low` 부터 `max` 중 하나 | 안 바뀜 |
| 비대화형 `-p` 에서 수준 입력 | 입력한 수준 | 안 바뀜 |
| `ultra` | 기억값을 쓰지 않는다 | 안 바뀜 |
| 입력한 적 없음 | 세션의 현재 effort | 변경 대상 없음 |

지난주에 큰 리팩터링을 `max` 로 리뷰했다면, 작은 수정에 그냥 `/code-review` 를 입력해도 `max` 로 돈다. 비용과 시간이 커진다. 안내 문구를 확인하는 습관을 들인다. `--max-findings` 값도 같은 방식으로 기억되며 `default` 로 되돌린다.

발견에는 세 가지 심각도가 붙는다. **Important**(합치기 전에 고칠 버그), **Pre-existing**(변경이 건드리지 않은 원래 버그), **Nit**(고칠 가치가 있는 사소한 문제, `CLAUDE.md` 규칙 위반 등)이다. Fable 모델과 Claude Opus 5.5 이상에서 `max` 아래 수준은 Pre-existing 과 Nit 을 기본으로 숨긴다. 보려면 `--include-nits --include-pre-existing` 을 준다. 보안 문제나 `REVIEW.md` 위반은 숨기지 않는다.

### 1.7 이웃 명령과의 구분

| 명령 | 목적 | 정확성 버그 | 파일 수정 |
|---|---|---|---|
| `/code-review` (`/review`) | 변경에서 정확성 버그 찾기 | 찾는다 | 기본은 보고만. `--fix` 면 적용 |
| `/simplify` | 재사용, 단순화, 효율, 추상화 수준 정리. 리뷰 에이전트 네 개가 병렬로 봄 | 찾지 않는다 | 고친 내용을 적용 |
| `/verify` | 앱을 빌드하고 실행해 변경이 실제로 동작하는지 관찰 | 동작 확인 | 확인이 목적 |
| `/security-review` | 보안 취약점 관점의 리뷰 | 보안 관점 | 문서에 수정 옵션 설명 없음 |
| `/eval-builder` | 저장소의 과거 버그로 `/code-review` 를 시험하고 `REVIEW.md` 를 조정. 구독 로그인과 v2.1.346 이상 필요 | | |

원본 장 작성 때 언급한 옛 이름 `/simplify`(v2.1.147 이전에는 버그를 찾아 기본으로 수정까지 했다)는 지금 정리 전용이다. 예전 스크립트는 `/code-review --fix` 로 바꾼다.

### 1.8 `/security-review`: 보안 관점의 리뷰

명령 문서의 설명은 다음과 같다.

> "Analyze the changes on your current branch for security vulnerabilities. Reviews the diff between your branch and origin's default branch, identifying risks like injection, auth issues, and data exposure."

> 풀이: 현재 브랜치의 변경을 보안 취약점 관점으로 분석한다. 내 브랜치와 origin 기본 브랜치 사이의 diff 를 검토하며 인젝션, 인증 문제, 데이터 노출 같은 위험을 찾는다.

| 비교 | `/code-review` | `/security-review` |
|---|---|---|
| 묻는 질문 | 변경이 의도대로 동작하는가? | 변경을 공격자가 악용할 수 있는가? |
| 기본 대상 | 기본 브랜치보다 앞선 커밋과 커밋하지 않은 변경 | 현재 브랜치와 `origin` 기본 브랜치 사이의 diff |
| 대상 바꾸기 | PR 번호, 브랜치, 경로, 커밋 범위 | 명령 문서에 인수 설명 없음 |
| 사전 조건 | 없음 | `origin` 원격과 `origin/HEAD` 참조 |
| 대표 발견 | 경계값 오류, 상태 전이 누락 | 인젝션, 인증과 인가 누락, 민감 정보 노출 |

문서에 설명이 없는 칸은 기능이 없다는 뜻이 아니라 확인하지 못했다는 뜻이다. 두 명령은 서로 대신하지 않는다. 같은 diff 에 차례로 돌린다. 예를 들어 "부분 취소 금액 계산이 틀렸다" 는 정확성 리뷰가, "다른 고객의 주문을 조회할 수 있다" 는 보안 리뷰가 찾는다.

`/security-review` 는 실행 전에 셸 명령으로 diff 를 모은다. 기준은 `origin/HEAD` 다. **`origin/HEAD`**(내 저장소 안에서 "origin 의 기본 브랜치가 무엇인지" 를 기록한 로컬 이름표)가 없으면 리뷰를 시작하기도 전에 멈춘다. 공식 문서는 없는 경우를 세 가지로 적었다.

- 한 브랜치만 받은 클론이나 CI 체크아웃처럼 가져오는 범위가 좁은 경우
- 원격 서버의 HEAD 가 아무도 push 하지 않은 브랜치를 가리키는 경우
- `origin` 원격이 없거나 한 번도 `git fetch` 하지 않은 경우

`git clone` 으로 커밋이 있는 원격을 통째로 받으면 git 이 참조를 만들어 준다. 로컬에서 `git init` 으로 시작한 저장소와 CI 에서 자주 막힌다. 해결은 `git remote set-head origin <기본 브랜치>` 이다. 로컬 추적 참조 `origin/<기본 브랜치>` 가 없으면 `git fetch origin` 을 먼저 한다. 브랜치 이름을 모르면 `git fetch origin` 뒤 `git remote set-head origin --auto` 를 쓴다.

공식 문서는 `/security-review` 가 현재 브랜치의 변경만 본다고 적었다. 원래 있던 코드의 취약점은 특정 파일을 보안 관점으로 리뷰해 달라고 직접 요청하거나 Claude Security 플러그인으로 찾는다. 어느 쪽이든 소스 코드를 읽을 뿐 실행 중인 사이트를 검사하지 않는다. 보안 리뷰 전에는 변경을 커밋해 둔다. `origin/HEAD...` 기준 diff 가 커밋하지 않은 변경을 포함하는지는 문서에 없다.

### 1.9 작성자와 리뷰어를 나누는 이유

코드를 쓴 대화는 코드를 쓴 이유를 안다. 그래서 코드가 실제로 하는 일보다 의도한 일을 읽는다. 사람 팀에서 작성자가 자기 PR 을 승인하지 않는 이유와 같다. Best practices 문서의 설명은 다음과 같다.

> "A fresh reviewer does help, because it hasn't seen your reasoning"

> 풀이: 새 리뷰어는 도움이 된다. 작성 추론을 보지 않았기 때문이다.

같은 문서는 `/code-review` 가 대화를 본 적 없는 새 서브에이전트로 diff 를 검토한다고 적었다.

```mermaid
flowchart TB
    subgraph W["작성 세션 (컨텍스트 A)"]
        W1["요구사항 대화"] --> W2["설계 추론"] --> W3["코드 작성"]
    end
    subgraph R["리뷰 세션 (컨텍스트 B)"]
        R1["diff와 명세만 받음"] --> R2["코드가 실제로 하는 일을 읽음"] --> R3["발견 보고"]
    end
    W3 -->|"diff, 명세 파일 경로"| R1
    R3 -->|"발견 사항"| W4["작성 세션에서 수정"]
    W2 -.->|"전달하지 않음"| R
```

다이어그램 설명: 리뷰 쪽에는 diff 와 명세 파일 경로만 넘기고 설계 추론은 넘기지 않는다. 수정은 맥락을 가진 작성 세션이 맡는다.

리뷰 전용 세션을 만드는 방법은 준비가 적은 순서로 세 가지다.

| 방법 | 만드는 법 | 사람이 할 일 |
|---|---|---|
| `/code-review`, `/security-review` | 명령 한 줄 | 결과를 읽고 수정 지시 |
| 두 번째 세션 | 새 터미널에서 `claude` 를 하나 더 실행 | 발견을 첫 세션에 붙여 넣기 |
| 커스텀 리뷰어 서브에이전트 | `.claude/agents/` 에 마크다운 파일 하나 | "리뷰어에게 맡겨" 라고 요청 |

두 번째 세션은 공식 문서가 "the easiest independent reviewer you can get" 이라고 부른다. 풀이: 얻을 수 있는 가장 쉬운 독립 리뷰어다. 한 세션이 기능을 쓰고, 다른 세션이 쓰는 과정을 보지 않은 채 파일을 리뷰한다. 메시지는 사람이 나른다.

리뷰어 서브에이전트에서 중요한 것은 도구 제한이다. 공식 문서의 설명이다.

> "Give a custom subagent in `.claude/agents/` only `tools: Read, Grep, Glob`. Now it's a reviewer that can't edit anything, and that limit is enforced by Claude Code rather than requested in a prompt."

> 풀이: 커스텀 서브에이전트에 `Read, Grep, Glob` 만 주면 아무것도 고칠 수 없는 리뷰어가 된다. 제한은 프롬프트로 부탁한 것이 아니라 Claude Code 가 강제한다.

프롬프트의 "수정하지 마" 는 부탁이다. Bash 도구가 있으면 셸 명령으로 파일을 고칠 수 있다. 만드는 법은 [12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/)에서 다룬다.

명세가 있으면 명세 대비 검토를 맡긴다. "SPEC.md 대비 diff 를 검토하고 정확성에 영향을 주는 빈틈만 보고하라, skip style" 처럼 쓴다. `skip style` 이 없으면 리뷰어가 취향 지적을 쏟아내 코드가 복잡해진다.

### 1.10 팀 단위 리뷰 선택지

| 선택지 | 시작 | 실행 위치 | 이용 조건 | 비용 |
|---|---|---|---|---|
| `/code-review` | 사용자가 명령 실행 | 내 세션 | 모든 요금제 | 평소 세션 사용량 |
| **ultrareview**(`/code-review ultra`: 클라우드 샌드박스에서 여러 리뷰 에이전트가 변경을 나눠 보고 발견을 독립적으로 재현해 검증하는 깊은 리뷰) | 사용자가 `/code-review ultra` | Anthropic 클라우드 | claude.ai 계정 로그인 | Pro, Max, Ultra 무료 3회(1회성), 이후 사용량 크레딧으로 보통 5~25달러. Team, Enterprise 는 무료 없음 |
| **관리형 Code Review**(조직 소유자가 켜면 GitHub PR 마다 자동 리뷰하고 줄 단위 댓글을 다는 서비스) | PR 활동 또는 `@claude review` 댓글 | Anthropic 인프라 | Team, Enterprise 플랜, GitHub 저장소 | 사용량 크레딧, 리뷰당 고정 가격 없음 |
| GitHub Actions | 파이프라인 이벤트 | 내 CI 러너 | Claude API 키 | API 사용량 |
| 직접 만든 리뷰어 | 사용자나 Claude 가 호출 | Claude Code 실행 위치 | 만든 사람 | 평소 세션 사용량 |

**ultrareview** 는 연구 미리보기이며 기능과 가격이 바뀔 수 있다. 5분에서 15분 걸리고 `/tasks` 로 본다. API 키만으로 로그인한 경우는 쓸 수 없다. Amazon Bedrock, Google Cloud Agent Platform, Microsoft Foundry 사용 조직도 쓸 수 없다. Zero Data Retention, HIPAA 구성, 고객 관리 암호화 키 조직도 쓸 수 없다. 이때는 로컬 리뷰로 대체된다. 스크립트나 CI 에서는 `claude ultrareview` 하위 명령을 쓴다. `claude -p '/code-review ultra'` 는 결과를 기다리지 않고 끝난다.

**관리형 Code Review** 는 네 단계로 돈다. 여러 에이전트가 찾고(Find), 검증 단계가 오탐을 거르고(Verify), 심각도 순으로 정렬하고(Rank), PR 에 올린다(Post). 리뷰 수준은 Quick, Standard(기본), Deep 이다. 저장소 접근은 읽기 전용이고 코드를 실행하지 않는다. 리뷰는 PR 을 승인하거나 막지 않는다. 발견이 없어도 코드에 오류가 없다는 뜻이 아니라고 공식 문서는 적었다. 저장소를 처음 추가하면 `Review runs` 가 "After every push" 로 잡혀 push 마다 비용이 든다. 몇 개 저장소를 "Once after PR creation" 이나 "Manual" 로 시범 운영해 평균 비용을 본다.

**GitHub Actions** 는 `claude-code-action` 이 워크플로 안에서 Claude Code 를 실행한다. `prompt` 입력이 있으면 `@claude` 언급 없이 이벤트마다 도는 자동화 모드다. 공식 리뷰 워크플로 예시다.

```yaml
- uses: anthropics/claude-code-action@v1
  with:
    anthropic_api_key: ${{ secrets.ANTHROPIC_API_KEY }}
    plugin_marketplaces: "https://github.com/anthropics/claude-plugins-official.git"
    plugins: "code-review@claude-plugins-official"
    prompt: "/code-review:code-review --comment ${{ github.repository }}/pull/${{ github.event.pull_request.number }}"
    claude_args: '--allowedTools "mcp__github_inline_comment__create_inline_comment"'
```

`--comment` 가 없으면 아무것도 PR 에 올리지 않고 실행 로그에만 남는다. `claude_args` 줄을 지우면 줄 단위 댓글 도구가 시작되지 않는다. 공개 저장소에서는 포크에서 온 PR 실행에 비밀 값이 주어지지 않는다. PR 에 직접 게시하는 동작은 v2.1.229 부터다. `/install-github-app` 이 설치를 도와 주지만 계정과 저장소 설정을 바꾸는 명령이다.

**리뷰 기준을 어느 파일에 둘지**는 팀 리더가 정한다. 관리형 서비스는 `CLAUDE.md` 와 `REVIEW.md` 를 모두 읽는다. 로컬 `/code-review` 는 `CLAUDE.md` 를 읽고, v2.1.333 이상에서는 루트 `REVIEW.md` 도 읽는다.

| 기준의 성격 | 두는 곳 |
|---|---|
| 코드를 쓸 때도 리뷰할 때도 지킬 규칙 (예: 금액은 `Money` 타입으로만 다룸) | `CLAUDE.md` |
| 리뷰에만 쓰는 규칙 (예: Nit 은 다섯 개까지, 생성 코드는 건너뜀) | `REVIEW.md` |
| 반드시 막아야 하는 규칙 (예: `main` 직접 push 금지) | 훅, CI, 브랜치 보호. 리뷰는 막지 않는다 |

`REVIEW.md` 의 구조는 Important 의 뜻 다시 정하기, Nit 상한, 건너뛸 것, 항상 확인할 것이다. 관리형 서비스는 `REVIEW.md` 를 PR 의 변경이 아니라 기준 브랜치나 기본 브랜치에서 읽는다. PR 작성자가 자기 PR 에서 리뷰를 느슨하게 만들 수 없게 하려는 설계다. 기본 브랜치를 보호하고 `REVIEW.md` 변경을 먼저 합친다.

보안 도구는 층으로 쌓는다. security-guidance 플러그인은 파일을 고칠 때, 턴이 끝날 때, 커밋하거나 push 할 때 별도 Claude 호출로 검사한다. 어느 층도 쓰기나 커밋을 막지는 않는다. 강제로 막으려면 훅이나 CI 검사를 함께 쓴다. **심층 방어**(defense in depth: 한 가지 방어가 뚫려도 다음 방어가 막도록 여러 겹으로 쌓는 보안 설계 원칙)의 층에 `/security-review`, 관리형 Code Review, 기존 정적 분석을 함께 둔다.

## 2. 실습

### 실습 1. 점 두 개와 점 세 개, `origin/HEAD` 오류와 복구

**해결할 문제**: 점 두 개와 세 개의 차이를 보고, `origin/HEAD` 가 없을 때 보안 리뷰가 멈추는 모습을 본다.

임시 저장소 `shop` 에서 `main` 과 `feature/lookup` 을 갈라 두었다. 갈라진 뒤 `main` 에는 README 수정 커밋이 하나 생겼다. `origin` 은 같은 폴더의 bare 저장소이고 `git push -u origin main` 만 했다.

```bash
git diff --stat main..feature/lookup
git diff --stat main...feature/lookup
git rev-parse --verify origin/HEAD
claude -p --model haiku "/security-review"
git remote set-head origin main
git diff --stat origin/HEAD...
```

**실행 결과** (2026-12-19, macOS, Claude Code 2.1.332, git 2.55.0. git 메시지는 한국어 로케일)

```text
--- main..feature/lookup
 README.md |  2 +-
 orders.py | 11 +++++++++++
--- main...feature/lookup
 orders.py | 11 +++++++++++
--- git rev-parse --verify origin/HEAD
fatal: Needed a single revision
--- /security-review (origin/HEAD 없음)
Shell command failed for pattern "!`git log --no-decorate origin/HEAD...`": [stderr]
fatal: 애매한 인자 'origin/HEAD...': 알 수 없는 리비전 또는 작업 폴더에 없는 경로.
--- git remote set-head origin main 뒤
 orders.py | 11 +++++++++++
```

**결과 해석**

- 점 두 개 결과에는 내가 고치지 않은 `README.md` 가 섞였다. 점 세 개는 `feature/lookup` 이 한 일만 보였다.
- `origin/HEAD` 는 `git push -u origin main` 만으로는 생기지 않았다. 리뷰는 모델 호출 전에 셸 명령 실패로 멈췄고 약 8초 걸렸다. 오류가 인용한 명령은 `git log --no-decorate origin/HEAD...` 였다. 문서의 예시는 `git diff --name-only` 이고, 문서도 `git log` 를 인용할 수 있다고 적었다.
- `git remote set-head origin main` 한 줄로 참조가 생겼다. 같은 diff 에 `orders.py` 한 파일만 나왔다.

### 실습 2. 같은 변경에 `/security-review` 와 `/code-review` 를 돌리기

**해결할 문제**: 질문이 다른 두 리뷰가 같은 diff 에서 무엇을 다르게 보고하는지 본다.

`feature/lookup` 에는 문자열로 이어 붙인 SQL 의 `find_order` 가 있다. 금액 범위를 검사하지 않는 `partial_cancel` 도 있다.

```bash
claude -p --model haiku --max-budget-usd 2 "/security-review"
claude -p --model haiku --max-budget-usd 3 "/code-review low main...feature/lookup"
```

**실행 결과** (같은 환경, 모델 Haiku, 답변은 실행마다 다르며 일부만 옮김)

```text
# /security-review
## Vuln 1: SQL Injection: `orders.py:15`
* Severity: High    * Confidence: 0.85    * Category: `sql_injection`
* Description: `find_order` builds its SQL with an f-string ... same file already uses a `?` placeholder in `partial_cancel` ...
## Reviewed, not reported (confidence below threshold)
* `partial_cancel`: no owner or status check, and negative amounts are accepted ...
## Not checked
* No callers, HTTP handlers, or tests were in the diff ...

# /code-review low main...feature/lookup
orders.py:13 — important — `find_order` builds SQL with an f-string ...
orders.py:19 — important — `partial_cancel` calls `row[0]` without checking for None ...
orders.py:21 — important — `partial_cancel` never checks `cancel_amount <= row[0]` or the status ...
orders.py:22 — nit — `partial_cancel` runs the UPDATE without `conn.commit()` ...
```

**결과 해석**

- 보안 리뷰는 SQL 인젝션 하나를 High 로 보고했다. 금액 검사 누락은 호출부를 diff 에서 볼 수 없다는 이유로 "보고하지 않음" 으로 분류하고 이유를 적었다. 호출부가 없는 diff 에서는 확신이 낮아진다.
- 정확성 리뷰는 같은 인젝션에 더해 `None` 처리, 금액 범위, 커밋 누락을 짚었다. 두 리뷰의 관점이 달랐다.
- 줄 번호가 실제와 어긋났다. `find_order` 의 SQL 은 15번 줄인데 `/code-review` 는 13번으로 보고했다. 보안 리뷰는 15번으로 맞았다. 발견은 후보이므로 파일을 열어 확인한다.
- 설치본 2.1.332 에서 `main...feature/lookup` 대상을 적었으므로 범위 혼동은 없었다.

## 3. 실무 요령과 자주 하는 실수

| 증상 | 원인 | 해결 |
|---|---|---|
| 리뷰가 내가 고치지 않은 파일을 지적함 | 점 두 개 범위를 주어 `main` 의 새 커밋이 섞임 | `main...<브랜치>` 로 적고 `git diff --stat` 으로 범위를 먼저 확인한다 |
| 기능 브랜치의 앞쪽 커밋을 안 봄 | 대상 생략 시 범위가 상황에 따라 다르다 (push 한 커밋 제외 등) | 대상을 `main...<브랜치>` 로 적는다 |
| 작은 수정인데 리뷰가 오래 걸리고 사용량이 많음 | 지난번에 입력한 `max` 를 기억해서 다시 씀 | 수준을 직접 입력하고 `Reusing ... effort` 안내를 확인한다 |
| `--fix` 가 마음에 안 들어 `/rewind` 했는데 일부 파일이 그대로 | 백그라운드 리뷰의 편집은 체크포인트 밖에서 일어남 | git 으로 되돌린다. `--fix` 전에 커밋한다 |
| 리뷰가 팀 규칙과 다른 제안을 반복함 | 리뷰가 따르는 `CLAUDE.md` 나 `REVIEW.md` 에 규칙이 없음 | 규칙을 적는다. 로컬 리뷰가 `REVIEW.md` 를 읽으려면 v2.1.333 이상 |
| `/security-review` 가 `ambiguous argument 'origin/HEAD...'` 로 멈춤 | `origin/HEAD` 참조가 없음 | `git remote set-head origin <기본 브랜치>` |
| 같은 대화에서 "리뷰해 줘" 라고 했더니 문제없다고만 함 | 작성 추론을 가진 컨텍스트가 스스로 채점함 | 새 컨텍스트로 리뷰한다 |
| 리뷰어에게 "수정하지 마" 라고 썼는데 파일이 바뀜 | 프롬프트 지시는 강제가 아니다. 리뷰어에 편집 도구나 Bash 가 있다 | `tools: Read, Grep, Glob` 으로 제한한다 |
| `/code-review ultra` 가 로컬 리뷰만 돌림 | API 키 로그인, 클라우드 제공자, ZDR, HIPAA, CMEK 중 하나 | claude.ai 로 로그인하거나 로컬 `/code-review` 를 쓴다 |

실무 요령은 세 가지다.

- 기능 브랜치는 항상 `/code-review main...<브랜치>` 로 적는다. 수준은 변경의 위험도로 고른다.
- 무시한 발견은 이유를 PR 설명에 적는다. 이유가 없으면 사람 리뷰어가 같은 지적을 반복한다.
- `--comment` 는 판정을 마친 뒤에 쓴다. 팀에 도입할 때는 도구 이름보다 기준을 먼저 정한다. 무엇이 Important 인지, 무엇을 보지 않을지, 최종 판단은 누가 하는지, 무엇을 훅과 CI 로 강제할지다.

## 4. 이해 확인

1. 동료의 커밋이 `main` 에 새로 들어온 상태에서 기능 브랜치를 리뷰한다. `main..feature/x` 와 `main...feature/x` 중 어느 쪽이 알맞은가?
   - 정답: 점 세 개다. `A...B` 는 merge-base 에서 B 까지의 차이라서 기능 브랜치가 한 일만 본다. 점 두 개는 `main` 에만 있는 변경까지 섞인다.
2. 터미널에서 `/code-review --fix` 가 `PaymentClient.java` 를 고쳤다. 대화에서 이 파일을 고친 적은 없다. `/rewind` 로 되돌릴 수 있는가?
   - 정답: 되돌릴 수 없다. 백그라운드 리뷰의 편집은 체크포인트 밖에서 일어나 `/rewind` 는 대화에서 고친 적 있는 파일만 되돌린다. git 으로 되돌린다. 그래서 `--fix` 전에 커밋한다. 포그라운드로 돌린 리뷰는 `/rewind` 가 되돌린다.
3. CI 에서 `/security-review` 가 `ambiguous argument 'origin/HEAD...'` 오류를 냈다. 원인과 해결은 무엇인가?
   - 정답: CI 체크아웃은 보통 한 브랜치만 좁게 받아 `origin/HEAD` 참조가 없다. `/security-review` 는 이 참조로 diff 를 모으므로 시작 전에 멈춘다. 기본 브랜치를 받아 온 뒤 `git remote set-head origin <기본 브랜치>` 를 실행한다.
4. 리뷰어 서브에이전트에 "코드는 수정하지 않는다" 라고 적었는데 `tools` 에 Bash 가 있다. 안전한가? 규칙 하나를 `REVIEW.md` 에만 적으면 어떤 문제가 있는가?
   - 정답: 안전하지 않다. 프롬프트의 금지는 부탁이고 Bash 로 파일을 고칠 수 있다. `tools` 를 `Read, Grep, Glob` 으로 줄이면 Claude Code 가 강제한다. 규칙을 `REVIEW.md` 에만 적으면 작성 세션은 읽지 않으므로 코드를 쓸 때부터 어긴다. 작성과 리뷰 모두에 필요한 규칙은 `CLAUDE.md` 에 둔다.

## 5. 정리

- `/code-review` 는 변경의 정확성 버그를 찾는 번들 스킬이다. 순서는 effort 수준, 옵션, 대상이다. 브랜치 비교는 점 세 개를 쓴다.
- `--fix` 전에 커밋하고, `--comment` 는 판정 뒤에 쓴다. 마지막에 입력한 effort 와 `--max-findings` 값을 다음 리뷰가 기억한다.
- `/security-review` 는 `origin/HEAD` 기준 diff 를 보안 관점으로 본다. 참조가 없으면 `git remote set-head` 로 만든다. 정확성 리뷰와 함께 돌린다.
- 작성자와 리뷰어의 컨텍스트를 나눈다. 리뷰어의 편집 금지는 도구 목록으로 강제하고, 명세 대비 검토에는 `skip style` 을 넣는다.
- 팀에서는 ultrareview, 관리형 Code Review, GitHub Actions 를 비용과 조건으로 고른다. 리뷰는 승인을 대신하지 않고, 반드시 막을 것은 훅, CI, 브랜치 보호가 맡는다.

## 6. 다음 회차

[09회차](/tech-blog/post/0162-ai-practice-claude-md-auto-memory/) — CLAUDE.md 와 자동 메모리. 리뷰가 팀 규칙을 따르게 하는 `CLAUDE.md` 를 어떻게 쓰고, Claude 가 스스로 남기는 자동 메모리는 무엇이 다른지 본다.

## 출처

확인일은 따로 적지 않은 경우 2026-11-14 (원본 24장, 25장 작성 시 확인) 이다.

- [Anthropic Academy, Claude Code 101](https://academy.claude.com/courses/claude-code-101) — 수업 7 제목 「Code review」
- [Claude Code 문서, Review locally with /code-review](https://code.claude.com/docs/en/code-review-local.md) (2026-12-19 확인) — 명령 형태, 대상과 생략 시 범위, 옵션과 요구 버전, 심각도, effort 기억 규칙, 백그라운드와 포그라운드, `REVIEW.md` v2.1.333, `/rewind` 한계
- [Claude Code 문서, Commands](https://code.claude.com/docs/en/commands.md) (2026-12-19 확인) — `/code-review`, `/simplify`, `/verify`, `/security-review`, `/eval-builder` 설명
- [Claude Code 문서, Errors](https://code.claude.com/docs/en/errors.md) (2026-12-19 확인) — `origin/HEAD` 가 없는 세 경우와 `git remote set-head` 해결
- [Claude Code 문서, Best practices](https://code.claude.com/docs/en/best-practices.md) (2026-12-19 확인) — 새 컨텍스트 리뷰, 두 번째 세션, `tools: Read, Grep, Glob`, `skip style`
- [Claude Code 문서, Find bugs with ultrareview](https://code.claude.com/docs/en/ultrareview.md) (2026-12-19 확인) — 요구 조건, 무료 3회와 5~25달러, `claude ultrareview`
- [Claude Code 문서, Code Review](https://code.claude.com/docs/en/code-review.md), [Customize Code Review](https://code.claude.com/docs/en/code-review-customize.md), [Code Review costs and usage](https://code.claude.com/docs/en/code-review-costs.md) (2026-12-19 확인) — 관리형 서비스의 조건, 네 단계, 리뷰 수준, `REVIEW.md`, `Review runs`
- [Claude Code 문서, Claude Code GitHub Actions](https://code.claude.com/docs/en/github-actions.md) (2026-12-19 확인) — 자동화 모드, 리뷰 워크플로 예시, v2.1.229
- [Claude Code 문서, Catch security issues as Claude writes code](https://code.claude.com/docs/en/security-guidance.md) (2026-12-19 확인) — 별도 호출, 쓰기를 막지 않는다는 점, 보안 도구의 층
- [Git 공식 문서, git-diff](https://git-scm.com/docs/git-diff) — `git diff A...B` 는 `git diff $(git merge-base A B) B` 와 같다
- 실습 1, 2 직접 실행 결과 (2026-12-19, macOS, Claude Code 2.1.332, git 2.55.0, 모델 Haiku). `claude ultrareview --help` 도 같은 날 확인했다

## 용어 정의

> 본문에 처음 나온 순서대로 정리했다. 정의 안에서 새로 등장한 용어는 끌어들인 항목 바로 아래에 들여 써서 추가했다. 새 용어가 더 나오지 않을 때까지 반복했다.

- **정확성 버그**(correctness bug): 코드가 의도와 다르게 동작하게 만드는 결함이다. 경계값 오류, 상태 전이 누락이 예다.
- **코드 리뷰**(code review): 변경된 코드가 요구사항을 만족하고 결함이나 위험을 만들지 않는지 작성자가 아닌 관점에서 살피는 활동이다.
- **번들 스킬**(bundled skill): 지시가 Claude Code 안에 내장되어 디스크에 `SKILL.md` 파일이 없는 스킬이다.
  - **스킬**(skill): 특정 작업을 하는 방법을 담은 지시 파일 묶음이다. 필요할 때 Claude 가 불러 쓴다. [13회차](/tech-blog/post/0166-ai-practice-skills-plugins-marketplace/)에서 다룬다.
- **업스트림**(upstream): 로컬 브랜치가 따라가도록 연결된 원격 브랜치다.
- **체크포인트**(checkpoint): Claude 가 파일을 고치기 전 상태를 자동으로 저장해 두어 되돌릴 수 있게 한 지점이다. [05회차](/tech-blog/post/0158-ai-practice-claude-code-how-it-works/)에서 다룬다.
- **오탐**(false positive): 실제로는 문제가 아닌데 문제라고 보고한 것이다.
- **서브에이전트**(subagent): 자기 컨텍스트에서 일하고 결과만 돌려주는 보조 에이전트다. [12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/)에서 다룬다.
- **effort 수준**(effort level): 모델이 한 단계마다 얼마나 깊이 생각할지 정하는 설정이다. `low` 부터 `max` 까지 있다. [04회차](/tech-blog/post/0157-ai-practice-model-effort-selection/)에서 다룬다.
- **`origin/HEAD`**: 내 저장소 안에서 origin 의 기본 브랜치가 무엇인지 기록한 로컬 이름표다.
- **ultrareview**: 클라우드 샌드박스에서 여러 리뷰 에이전트가 변경을 나눠 보고 발견을 독립적으로 재현해 검증하는 깊은 리뷰다. 명령은 `/code-review ultra` 이다.
- **관리형 Code Review**: 조직 소유자가 켜면 GitHub PR 마다 자동으로 리뷰하고 줄 단위 댓글을 다는 서비스다. Team 과 Enterprise 플랜에서 쓴다.
- **심층 방어**(defense in depth): 한 가지 방어가 뚫려도 다음 방어가 막도록 여러 겹으로 쌓는 보안 설계 원칙이다.
