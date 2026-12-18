---
title: '컨텍스트 관리: 넣을 것과 뺄 것'
description: >-
  컨텍스트에 넣을 것과 뺄 것을 정하는 원칙과 /context, /compact, /clear, /rewind, /btw 의 쓰임을 정리한다. 상황별로 어떤 명령을 쓸지 판단하는 흐름을 제시한다.
publishedAt: '2026-12-19'
updatedAt: '2026-12-19'
tags:
  - 'AI'
  - 'Claude Code'
  - 'Context Window'
status: published
reviewedAt: '2026-12-19'
sources:
  - 'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents'
  - 'https://code.claude.com/docs/en/context-window.md'
  - 'https://code.claude.com/docs/en/commands.md'
  - 'https://code.claude.com/docs/en/checkpointing.md'
  - 'https://code.claude.com/docs/en/interactive-mode.md'
  - 'https://code.claude.com/docs/en/model-config.md'
  - 'https://code.claude.com/docs/en/how-claude-code-works.md'
  - 'https://code.claude.com/docs/en/costs.md'
  - 'https://code.claude.com/docs/en/features-overview.md'
  - 'https://code.claude.com/docs/en/memory.md'
  - 'https://code.claude.com/docs/en/skills.md'
  - 'https://code.claude.com/docs/en/mcp.md'
  - 'https://code.claude.com/docs/en/tools-reference.md'
  - 'https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices'
  - 'https://academy.claude.com/courses/claude-code-101'
---
# 컨텍스트 관리: 넣을 것과 뺄 것

> AI 실무 학습 10 / 17, 파트 3. 토큰을 아끼고 정확하게 쓰기

## 0. 한눈에 보기

- **컨텍스트 엔지니어링**(context engineering: 모델이 추론하는 동안 볼 정보 전체를 골라 넣고 유지하는 전략)의 목표는 "원하는 결과가 나올 가능성을 최대로 하는 가장 작은 고신호 토큰 집합" 이다. 많이 넣는 일이 아니라 알맞게 고르는 일이다.
- 컨텍스트는 길수록 좋지 않다. 토큰이 늘면 모델이 정보를 정확히 찾는 힘이 완만하게 떨어진다. 창(window)이 1M 토큰이어도 마찬가지다.
- 정보는 세 칸으로 나눈다. 항상 필요한 것은 `CLAUDE.md`, 가끔 필요한 것은 스킬이나 경로 범위 규칙이나 MCP, 필요 없는 것은 넣지 않는다.
- 원전 학습 목표는 `/compact`, `/clear`, `/context` 로 컨텍스트 창을 관리하는 것이다. `/context` 로 보고, `/compact` 로 같은 작업을 요약해 이어 가고, `/clear` 로 새 작업을 빈 창에서 시작한다.
- `/rewind` 의 요약 항목은 대화 일부만 줄이고, `/btw` 는 기록을 늘리지 않고 곁질문한다. 말로만 준 지시는 요약에서 사라질 수 있으므로 규칙은 `CLAUDE.md` 에, 진행 상황은 파일에 적는다.

## 1. 핵심 개념

### 1.1 컨텍스트 엔지니어링이 푸는 문제

모델은 요청 사이에 아무것도 기억하지 않는다([01회차](/tech-blog/post/0154-ai-practice-ai-llm-model-basics/)). 요청마다 시스템 프롬프트, 지시 파일, 대화 기록, 도구 결과가 통째로 다시 들어간다. 여러 턴을 도는 에이전트 작업에서는 이 묶음이 계속 커진다. 무엇을 넣고 무엇을 뺄지 정하는 일이 컨텍스트 엔지니어링이다.

Anthropic Applied AI 팀은 2025년 9월 글에서 컨텍스트를 다음처럼 정의했다.

> "Context refers to the set of tokens included when sampling from a large-language model"

> 풀이: 컨텍스트는 대규모 언어 모델이 응답을 만들 때 포함되는 토큰의 집합이다.

**프롬프트 엔지니어링**(prompt engineering: 지시문을 쓰고 정리하는 방법)은 지시문을 한 번 쓰는 일이다. 컨텍스트 엔지니어링은 지시, 도구 정의, 예시, 대화 기록, 도구 결과, 외부 데이터, 메모까지 모델에 넘길 때마다 고르는 일이다. 둘은 대립이 아니라 포함 관계다.

넣는 양을 왜 조절해야 할까. 세 가지 이유가 있다.

1. **context rot**(컨텍스트 부패: 컨텍스트가 길어질수록 안의 정보를 정확히 회수하는 능력이 떨어지는 현상)이 있다. 글은 모든 모델에서 나타나지만 떨어지는 정도는 모델마다 다르다고 적었다. 절벽이 아니라 완만한 경사로 나타난다.
2. 모델의 **주의 예산**(attention budget: 긴 컨텍스트를 처리할 때 쓸 수 있는 한정된 집중력)은 토큰이 하나 늘 때마다 조금씩 줄어든다. [02회차](/tech-blog/post/0155-ai-practice-llm-neural-network-transformer/)에서 본 것처럼 모든 토큰이 서로를 참고하기 때문이다.
3. 입력 토큰은 요청마다 비용과 한도를 쓴다([03회차](/tech-blog/post/0156-ai-practice-token-context-window-cost/)).

원칙의 한 문장은 다음이다.

> "good context engineering means finding the smallest possible set of high-signal tokens that maximize the likelihood of some desired outcome"

> 풀이: 좋은 컨텍스트 엔지니어링은 원하는 결과가 나올 가능성을 최대로 하는, 가능한 한 가장 작은 **고신호 토큰**(high-signal token: 지금 작업의 판단에 실제로 쓰이는 정보를 담은 토큰) 집합을 찾는 일이다.

"가장 작은" 은 "가장 짧은" 과 다르다. 같은 글은 "minimal does not necessarily mean short" 라고 덧붙인다. 필요한 정보를 빼서 짧아지면 최소가 아니라 부족이다.

| 넣을 것 (고신호) | 뺄 것 (저신호) |
|---|---|
| 고칠 파일과 고칠 파일을 부르는 코드 | 관련 없는 모듈의 전체 소스 |
| 실패한 테스트 이름과 오류 핵심 줄 | 통과한 테스트 수백 줄의 출력 |
| 팀이 정한 금액 처리 규칙 한 줄 | 규칙이 생긴 회의록 전문 |
| 겹치지 않는 도구 몇 개 | 하는 일이 비슷한 도구 여러 개 |

정보를 언제 넣을지도 결정 사항이다. 추론 전에 미리 넣는 방식은 빠르지만 오래되거나 엉뚱한 정보가 섞인다. **just-in-time**(필요할 때 가져오기: 파일 경로 같은 가벼운 식별자만 들고 있다가 필요할 때 도구로 불러오는 방식)은 최신 정보를 필요한 만큼만 넣는다. 대신 느리고 탐색이 빗나갈 수 있다. Claude Code 는 **혼합 전략**(hybrid strategy: 일부는 미리 넣고 나머지는 필요할 때 가져오는 방식)을 쓴다. 글의 설명은 다음과 같다.

> "`CLAUDE.md` files are naively dropped into context up front, while primitives like glob and grep allow it to navigate its environment and retrieve files just-in-time"

> 풀이: `CLAUDE.md` 는 처음부터 컨텍스트에 넣고, glob 과 grep 같은 기본 도구로 환경을 탐색해 파일을 필요할 때 가져온다.

### 1.2 컨텍스트 예산: 넣을 것과 버릴 것

Claude Code 에 "컨텍스트 예산" 설정은 없다. 예산은 작업 전에 사용자가 세우는 계획이다. 정하지 않으면 `CLAUDE.md` 에는 줄이 더해지고, MCP 서버는 한 번 연결하면 세션마다 따라오고, 대화에는 도구 결과가 쌓인다. 아무도 빼지 않으면 아무것도 빠지지 않는다.

**세 칸으로 나눈다.**

| 칸 | 뜻 | 예 (주문 API 저장소) | 두는 곳 |
|---|---|---|---|
| 항상 필요 | 모든 세션에서 알아야 함 | 빌드 명령, 금액은 `BigDecimal` 규칙 | `CLAUDE.md` |
| 가끔 필요 | 특정 작업이나 경로에서만 필요 | 결제 연동 절차, 마이그레이션 절차 | 스킬, 경로 범위 규칙, MCP, 그때 가리키는 파일 |
| 필요 없음 | 코드에서 알아낼 수 있거나 지난 일 | 디렉터리 전체 목록, 해결된 장애의 전체 로그 | 넣지 않음 |

칸을 고르는 질문은 차례로 던진다.

1. 모든 세션에서 필요한가. 그렇다면 `CLAUDE.md` 에 둔다.
2. Claude 가 같은 실수를 두 번 했는가. 한 번도 틀리지 않은 내용을 미리 쓰면 예산만 쓴다.
3. 여러 단계의 절차이거나 코드베이스 일부에만 쓰이는가. 스킬이나 경로 범위 규칙으로 옮긴다.
4. 코드에서 알아낼 수 있는가. `ls` 한 번으로 보이는 폴더 배치는 뺀다. 폴더의 용도와 함정은 남긴다.
5. 매번 예외 없이 실행되어야 하는가. 지시가 아니라 훅([15회차](/tech-blog/post/0168-ai-practice-hooks-deterministic-control/))으로 만든다.

**기능마다 컨텍스트에 들어오는 시점이 다르다.** 매 요청에 실리는 양이 **고정비**(세션마다 깔리는 비용)다. 작업에 따라 생기는 양이 **변동비**(쓸 때만 드는 비용)다. 고정비 한 줄은 세션의 모든 요청에서 반복되므로 변동비 한 줄보다 신중하게 다룬다.

| 기능 | 언제 로드되는가 | 무엇이 로드되는가 | 비용 |
|---|---|---|---|
| `CLAUDE.md` | 세션 시작 | 파일 전체 내용 | 매 요청 |
| 스킬 | 시작과 사용할 때 | 시작에는 설명, 사용할 때 본문 | 낮음 |
| MCP 서버 | 세션 시작 | 도구 이름. 전체 스키마는 필요할 때 | 쓰기 전까지 낮음 |
| 훅 | 트리거될 때 | 없음 | 0. 출력을 돌려주면 그만큼 |

표에서 실무에 영향이 큰 사실은 네 가지다.

- **`CLAUDE.md` 는 파일당 200줄 아래를 목표로 한다.** 긴 파일은 컨텍스트를 더 쓰고 지시를 따르는 정도를 떨어뜨린다. `@path` 가져오기는 비용을 줄이지 못한다. 가져온 파일도 함께 로드되기 때문이다. 스킬이나 `paths` 규칙 파일로 옮겨야 줄어든다([09회차](/tech-blog/post/0162-ai-practice-claude-md-auto-memory/)).
- **스킬은 두 단계로 로드된다.** 시작 때는 이름과 설명만, 본문은 필요할 때 들어온다. 이 방식을 **점진적 공개**(progressive disclosure: 처음에는 요약만 보이고 필요할 때 세부를 드러내는 방식)라고 부른다. 설명은 1,536자까지, 스킬 목록 전체는 창의 1% 문자 예산 안에서 보인다. `disable-model-invocation: true` 를 쓰면 설명도 실리지 않는다([13회차](/tech-blog/post/0166-ai-practice-skills-plugins-marketplace/)).
- **MCP 도구는 기본으로 지연 로딩된다.** **도구 검색**(tool search: 도구 정의를 미리 싣지 않고 필요할 때 검색해 불러오는 기능)이 켜져 있어 시작 때는 도구 이름과 서버 안내문만 들어간다. `alwaysLoad: true` 를 둔 서버의 도구는 항상 로드되므로 매 턴 필요한 소수에만 쓴다. `gh`, `aws` 같은 CLI 가 있으면 CLI 를 먼저 쓴다. 쓰지 않는 서버는 `/mcp` 에서 끈다([14회차](/tech-blog/post/0167-ai-practice-mcp-connect-and-build/)).
- **훅은 컨텍스트 비용이 0 이다.** 훅이 로그에서 `ERROR` 줄만 걸러 돌려주면 수만 토큰이 수백 토큰으로 준다고 비용 문서가 적었다.

기능은 신호가 보일 때 더한다. 같은 규칙을 두 번 틀리면 `CLAUDE.md` 를 쓴다. 같은 절차를 세 번째 붙여 넣으면 스킬을 쓴다. 다시 볼 일 없는 출력이 대화를 덮으면 서브에이전트를 쓴다.

### 1.3 긴 문서, 대화, 코드에서 필요한 부분 고르기

**긴 문서를 API 로 넣을 때(20k 토큰 이상)** Claude API 문서의 원칙은 세 가지다.

| 원칙 | 내용 | 이유 |
|---|---|---|
| 긴 데이터는 위, 질문은 아래 | 문서를 프롬프트 위쪽에, 질문과 지시를 끝에 둔다 | 질문을 끝에 두면 테스트에서 응답 품질이 최대 30% 좋아질 수 있다고 문서가 적었다 |
| XML 태그로 구분 | 문서마다 `<document>`, `<source>`, `<document_content>` 로 감싼다 | 어디서 어디까지가 어느 문서인지 헷갈리지 않는다 |
| 인용 먼저 | 본 작업 전에 관련 부분을 먼저 인용하게 한다 | 관련 내용에 집중하고 나머지를 무시하게 돕는다 |

**Claude Code 에서는 Claude 가 도구로 읽는 일이 더 많다.** 자료가 들어오는 길은 다섯 가지다.

| 길 | 들어오는 것 | 한도 |
|---|---|---|
| 붙여 넣기 | 붙여 넣은 글 전체 | 컨텍스트 창 |
| `@파일` 참조 | 파일 내용 | Read 한도(기본 25,000 토큰) 안일 때만. 256KB 를 넘는 텍스트 파일은 제외 |
| `@디렉터리` 참조 | 파일 목록 | 내용은 들어오지 않음 |
| Read 도구 | 줄 번호를 붙인 내용 | 한 번에 기본 25,000 토큰. 큰 파일은 `offset` 과 `limit` 로 나눠 읽음 |
| Bash 도구 | 명령 출력 | 정상 결과는 약 30,000자. 넘으면 파일 경로와 앞 2,000자 미리보기 |

`@` 는 "파일 전체가 필요하다" 는 선언이다. 일부만 필요하면 경로와 찾을 단서(오류 메시지, 클래스 이름, 시간대)를 주고 Claude 가 검색하게 하는 편이 예산을 아낀다. 긴 로그를 `cat` 으로 통째로 출력하게 하면 앞부분 미리보기만 보고 판단할 위험이 있다. `wc` 로 크기를 재고, `grep -n` 으로 위치를 찾고, 위치 주변만 읽는 순서가 안전하다.

**고르는 방법은 다섯 가지다.** 첫째, 오류 메시지와 요청 ID 같은 단서를 프롬프트에 쓴다. 넓은 탐색이 줄어든다. 둘째, "찾은 줄 앞뒤 10줄만", "근거 줄 번호와 함께 5줄" 처럼 읽는 범위와 답의 형식을 정한다. 셋째, 많이 읽고 조금 돌려받는 일은 서브에이전트에 맡긴다([12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/)). 읽은 내용은 서브에이전트 창에 머물고 요약만 돌아온다. 돌려줄 형식과 줄 수를 정하지 않으면 긴 보고서가 돌아와 메인 대화가 오히려 길어진다.

넷째, Java 와 Kotlin 저장소에는 **코드 인텔리전스 플러그인**(code intelligence plugin: 언어 서버에 연결해 정의 이동, 참조 찾기, 오류 진단을 Claude 에게 주는 플러그인)을 검토한다. `jdtls-lsp` 와 `kotlin-lsp` 가 있다. 정의로 이동 한 번이 grep 과 후보 파일 여러 개 읽기를 대신한다. 언어 서버 실행 파일은 따로 설치해야 한다. 다섯째, **경로 범위 규칙**(path-scoped rule: 일치하는 파일을 다룰 때만 로드되는 규칙 파일)을 쓴다. `.claude/rules/` 파일 위쪽에 `paths` 필드를 둔다.

**대화 기록도 긴 문서다.** 세션이 길어지면 앞에서 읽은 파일, 지나간 시행착오, 다시 볼 일 없는 도구 결과가 쌓인다. 관련 없는 작업으로 넘어가면 지난 대화가 다음에 필요한 파일의 자리를 빼앗는다. 고르는 방법은 세 가지다. 필요한 결정은 "아까 그 방식" 대신 한두 줄로 다시 적는다. 결정은 파일에 남긴다. 줄이고 비우는 명령을 쓴다(1.6절).

### 1.4 대화 자르기, 요약하기, 외부 파일에 상태 저장하기

대화가 길어졌을 때 쓰는 방법은 네 가지다.

| 방법 | 무엇을 하나 | 잃는 것 | 비용 | 어울리는 상황 |
|---|---|---|---|---|
| 자르기 | 새 세션을 열거나 오래된 차례를 뺌 | 뺀 부분 전부 | 거의 없음 | 관련 없는 일로 넘어갈 때 |
| 요약 | 오래된 차례를 모델이 쓴 요약으로 바꿈 | 요약이 고르지 않은 세부 | 요약 요청 한 번 | 같은 일을 오래 이어 갈 때 |
| 도구 결과 지우기 | 오래된 도구 결과를 자리표시로 바꿈 | 지운 결과의 원문 | 지울 때마다 캐시를 새로 씀 | 파일 읽기와 검색이 많은 에이전트 |
| 외부 파일 저장 | 진행, 할 일, 결정을 파일에 적고 다시 읽음 | 파일에 적지 않은 것 | 파일을 쓰고 읽는 토큰 | 세션을 넘는 긴 작업 |

Anthropic 글은 긴 작업의 기법으로 압축, **구조화된 메모**(structured note-taking: 에이전트가 컨텍스트 밖 파일에 진행 상황을 적어 두고 다시 읽는 방법), 서브에이전트 구조를 든다. Claude Code 에서 자르기는 `/clear`, 요약은 `/compact` 와 `/rewind`, 서브에이전트는 [12회차](/tech-blog/post/0165-ai-practice-subagents-context-isolation/)의 도구가 맡는다. Messages API 에는 서버 쪽 요약과 도구 결과 지우기 기능이 있다(작성 시점 베타). 도구 결과 지우기는 캐시를 깨므로 [11회차](/tech-blog/post/0164-ai-practice-prompt-caching/)에서 다시 본다.

**상태 파일을 쓰는 까닭.** 모델이 잊은 것이 아니라 대화 밖에 기록이 없었던 경우가 많다. 결정이 대화 안에만 있었다면 요약이나 `/clear` 때 사라진다.

프롬프팅 문서의 권고는 다음과 같다. 테스트 결과처럼 구조가 있는 정보는 JSON 으로, 진행 상황은 자유 형식 메모로, 되돌릴 지점은 git 커밋으로 남긴다. 창이 비워졌을 때는 요약 대신 새 창으로 시작해 진행 메모와 git 로그를 먼저 읽게 하는 방법도 있다.

상태 파일은 네 칸으로 설계한다.

| 칸 | 담는 것 | 쓰는 규칙 |
|---|---|---|
| 진행 기록 | 언제 무엇을 했고 결과가 어땠는지 | 덧붙이기만 하고 고치지 않음 |
| 할 일 | 남은 일과 상태 | 상태가 바뀔 때마다 갱신 |
| 결정 기록 | 고른 것, 고르지 않은 것, 각각의 이유 | 결정한 순간 바로 기록 |
| 확인 안 된 것 | 추측으로 진행 중인 전제 | 확인되면 진행 기록으로 옮김 |

점검 질문은 하나다. "처음 보는 사람이 상태 파일만 읽고 다음 일을 시작할 수 있는가." 내일의 나와 새 세션의 Claude 도 처음 보는 사람이다. 상태 파일과 `CLAUDE.md` 는 나눈다. `CLAUDE.md` 는 오래 지킬 규칙이고, 상태 파일은 이번 작업이 끝나면 역할이 끝난다. 진행 상황을 `CLAUDE.md` 에 쓰면 작업이 끝난 뒤에도 매 세션의 컨텍스트를 차지한다. Claude Code 의 **자동 메모리**(auto memory: Claude 가 세션을 넘어 쓸모 있는 내용을 스스로 적어 두고 다음 세션에 읽는 기능)는 Claude 가 고르는 장기 기억이다. 사람이 설계하는 작업 기록인 상태 파일을 대신하지 않는다.

### 1.5 Claude Code 컨텍스트 창 들여다보기: `/context`

원전 학습 목표의 첫 동작이다. 컨텍스트 창에 무엇이 들어 있는지 보지 않고는 줄일 곳을 알 수 없다. 공식 문서는 세션이 시작부터 요약까지 흐르는 과정을 네 단계로 설명한다.

1. **입력하기 전**: 시스템 프롬프트, `CLAUDE.md`, 자동 메모리 색인, MCP 도구 이름, 스킬 설명이 이미 들어 있다.
2. **작업 중**: 파일을 읽을 때마다 내용이 쌓인다. 읽은 파일에 맞는 경로 규칙과 하위 폴더 `CLAUDE.md` 가 함께 들어오고, 편집 뒤에는 훅이 실행된다.
3. **후속 요청**: 서브에이전트가 자기 창에서 큰 조사를 하고 요약만 돌려준다.
4. **마무리**: `/compact` 로 대화를 요약한다. 시작 때 내용 대부분은 다시 로드된다.

문서의 예시 세션은 `/compact` 전에 22,225 토큰을 쓰고 압축 뒤에 10,195 토큰이 남는다. 문서는 예시 값이라고 밝히므로 실제 값은 직접 본다.

| 명령 | 보여 주는 것 | 쓸 때 |
|---|---|---|
| `/context` | 사용량을 색 칸 격자와 범주별 토큰으로 보여 줌. 컨텍스트를 많이 쓰는 도구, 메모리 비대, 용량 경고에 대한 최적화 제안도 보여 줌 | 새 저장소에서 첫 요청 전, 사용률이 의심스러울 때 |
| `/context all` | 전체 화면 모드에서 접힌 항목별 내역을 펼침. 로드된 MCP 도구별 토큰도 봄 | 지시 파일이 정말 들어갔는지, 도구별 비용을 볼 때 |
| `/memory` | `CLAUDE.md` 파일 목록을 열어 고치고, 자동 메모리를 켜고 끔 | `/context` 에서 본 파일을 열어 고칠 때 |

`/context` 는 비용 화면이면서 진단 화면이다. Claude 가 지시를 따르지 않을 때는 내용을 고치기 전에 `Memory files` 목록에 파일이 있는지 본다. 목록에 없는 파일은 Claude 가 볼 수 없다. 스피너 옆의 `↓ 5.5k tokens` 는 컨텍스트 크기가 아니다. 이번 차례가 만든 출력의 대략적인 개수다. 컨텍스트가 얼마나 찼는지는 `/context` 로 본다. 계속 보려면 상태 표시줄의 `context_window.used_percentage` 를 쓴다. 이 값은 `/compact` 직후에는 `null` 일 수 있다.

### 1.6 줄이고 비우는 명령: `/compact`, `/clear`, `/rewind`, `/btw`

**`/compact [instructions]`: 요약하고 같은 작업을 이어 간다.** 명령 문서의 설명은 다음과 같다.

> "Free up context by summarizing the conversation so far"

> 풀이: 지금까지의 대화를 요약해 컨텍스트 공간을 확보한다.

대화 기록이 구조화된 요약으로 바뀌고 같은 세션에서 작업이 이어진다. Claude Code 도 한도에 가까워지면 자동으로 같은 일을 한다. 이 동작이 **자동 압축**(auto-compaction)이다. 요약은 원문이 아니다.

> "The summary keeps your requests and key code snippets, but detailed instructions from early in the conversation may be lost"

> 풀이: 요약은 요청과 핵심 코드 조각을 남기지만, 대화 초반의 세부 지시는 잃을 수 있다.

남길 내용을 사용자가 정하는 방법은 두 가지다.

- **초점 지시**: `/compact focus on the auth bug fix` 처럼 남길 내용을 적는다. 자동 압축이 추측한 중요도 대신 사용자가 고른 내용이 남는다.
- **Compact Instructions 절**: 프로젝트 루트 `CLAUDE.md` 에 압축할 때 지킬 기준을 적는다. 비용 문서의 예는 `# Compact instructions` 제목 아래 테스트 출력과 코드 변경에 집중하라고 적는 것이다. 자동 압축에도 같은 기준이 적용된다.

`/compact` 는 공짜가 아니다. 요약하려고 대화 전체를 읽기 때문에 큰 요청이다. 캐시가 만료된 뒤라면 더 비싸다. 이어 갈 필요가 없다면 비용이 없는 `/clear` 가 낫다.

**압축 뒤에 남는 것과 사라지는 것.** 공식 문서의 "What survives compaction" 표를 줄이면 다음과 같다.

| 구성 요소 | 압축 뒤 |
|---|---|
| 시스템 프롬프트, 출력 스타일 | 그대로 적용 |
| 프로젝트 루트 `CLAUDE.md`, 경로 지정 없는 규칙 | 디스크에서 다시 읽어 주입 |
| 자동 메모리 | 디스크에서 다시 읽어 주입 |
| 스킬 설명 | 현재 스킬 목록으로 다시 만들어 주입 (v2.1.304 이상) |
| `paths:` 규칙, 하위 폴더 `CLAUDE.md` | 대상 파일을 다시 만질 때 다시 로드 |
| 읽거나 고친 파일 | 최근 수정한 최대 5개를 다시 읽고, 5,000 토큰을 넘는 파일은 경로만 돌아온다(`Referenced file`). 최신 문서는 v2.1.345 이상에서 경로 5개만 받아 직접 다시 읽는다고 적었다 |
| 호출된 스킬 본문 | 다시 주입. 스킬당과 전체에 토큰 상한이 있고 오래된 것부터 뺌 |
| 앞서 훅이 추가한 컨텍스트 | 대화와 함께 요약됨. `compact` 용 SessionStart 훅은 압축 뒤 실행됨 |

실무 결론은 세 가지다. 첫째, **대화로만 준 지시는 사라질 수 있다.** 말로 한 금지 사항은 루트 `CLAUDE.md` 로 옮긴다. 둘째, 경로 규칙과 하위 폴더 `CLAUDE.md` 는 대화 기록 안에 들어 있어 요약 속으로 사라진다. 압축 뒤에도 꼭 남아야 하면 `paths` 를 빼거나 루트 `CLAUDE.md` 로 옮긴다. 셋째, 압축 직후에는 "확인된 사실, 남은 할 일, 지켜야 할 규칙을 세 줄로 말해 줘" 로 요약 상태를 확인한다.

**자동 압축이 일어나는 시점.** 시점은 모델과 버전에 따라 다르고, 공식 문서가 바뀌고 있어 확인이 필요하다(2026-12-19 확인).

| 항목 | 내용 |
|---|---|
| 기본 1M 창 모델(Fable 모델, Sonnet 5 이후, Haiku 5.5, Opus 4.7 이후) | 문서 기준 v2.1.334 이상은 기본 `auto` 창이 400K 이고 약 367K 토큰에서 압축한다. 그보다 이전 버전은 1M 창이다 |
| 1M 전체를 쓰고 싶을 때 | `/autocompact 1M`. 약 967K 에서 압축한다 |
| 200K 모델(확장 컨텍스트 없는 Sonnet 4.6, Opus 4.6), `CLAUDE_CODE_DISABLE_1M_CONTEXT=1` | 200K 경계 |
| 창 바꾸기 | `/autocompact 500k`(현재 모델, 사용자 설정에 저장), `autoCompactWindow` 설정(모든 모델), `claude --autocompact 500k`(한 번), `CLAUDE_CODE_AUTO_COMPACT_WINDOW`(스크립트, 접미사 없는 숫자는 토큰 수 그대로) |
| 유휴 압축 | 캐시 1시간 수명, 200K 토큰 이상, 마지막 요청 뒤 약 1시간이면 자리를 비운 사이 요약한다. `idleCompaction: false` 로 끈다 |

창이 작을수록 이후 요청이 작아져 긴 세션의 토큰이 줄어든다. 문서는 400K 기본값의 이유로 이 점을 든다. 압축 직후 같은 파일이나 출력이 창을 다시 채우면 `Autocompact is thrashing` 오류와 함께 자동 압축이 멈춘다. 이 상태를 **thrashing**(압축하자마자 같은 원인으로 다시 차서 진전 없이 되풀이되는 상태)이라 부른다. 복구 순서는 다음과 같다. 큰 파일은 나눠 읽게 한다. `/compact keep only the plan and the diff` 로 큰 출력을 버린다. 큰 읽기는 서브에이전트에 맡긴다. 그래도 안 되면 `/clear` 후 `/context` 로 원인을 가른다.

**`/clear [name]`: 새 작업을 빈 컨텍스트로 시작한다.** 별칭은 `/reset`, `/new` 다. 대화를 지워 버리는 명령이 아니다. 이전 세션은 저장된다. `/resume` 으로 돌아가거나, 같은 프로세스 안이라면 `/rewind` 메뉴 맨 위 항목으로 돌아간다. `/clear 이름` 으로 떠나는 대화에 이름을 붙이면 찾기 쉽다. 비용 문서는 새 출발이 목적이면 `/clear` 는 비용이 들지 않는다고 적었다. 프로젝트 메모리(`CLAUDE.md`, 자동 메모리)는 새 세션이 다시 읽는다. 대화로만 준 정보는 새 대화에 없으므로 새 프롬프트에 직접 다시 준다. 같은 수정을 두 번 요청했는데도 틀리면 세 번째 요청을 쌓지 말고 `/clear` 후 배운 점을 담아 새로 쓴다.

**`/rewind`: 대화 일부만 요약한다.** `/rewind`(별칭 `/checkpoint`, `/undo`) 는 입력창이 비어 있을 때 `Esc` 를 두 번 눌러도 열린다. [05회차](/tech-blog/post/0158-ai-practice-claude-code-how-it-works/)의 체크포인트를 되돌리는 메뉴이고, 요약 항목이 두 개 있다.

| 메뉴 항목 | 하는 일 | 어울리는 상황 |
|---|---|---|
| Summarize from here | 고른 지점부터 끝까지를 요약 하나로 압축 | 처음 지시는 원문 그대로 두고 뒤의 장황한 디버깅만 줄일 때 |
| Summarize up to here | 고른 지점 앞을 요약하고 뒤는 그대로 둠 | 초반 탐색은 끝났고 최근 대화가 중요할 때 |

요약 항목은 디스크의 파일을 바꾸지 않고, 원래 메시지는 세션 기록에 남는다. 요약 자리에는 **Summarized conversation** 표시가 남는다. 화살표로 항목에 커서를 두고 **add context (optional)** 자리에 지시를 쓰면 요약 방향을 정할 수 있다. 숫자 키로 고르면 지시 없이 바로 요약한다. 파일을 되돌리려면 Restore code 항목을 쓴다.

**`/btw [question]`: 기록에 남기지 않는 곁질문.** 명령 문서의 설명은 다음과 같다.

> "Ask a side question about the current session without adding to the conversation"

> 풀이: 대화에 더하지 않고 지금 세션에 대해 곁질문을 한다.


- 지금 대화(사용자 메시지, Claude 답, 이미 모은 도구 결과)만 보고 답한다. 도구를 쓰지 못한다. 새로 찾아야 하면 서브에이전트를 쓴다.
- 질문과 답은 대화 기록에 들어가지 않고 닫을 수 있는 오버레이에 나온다. Claude 가 일하는 중에도 쓸 수 있고 진행 중인 응답을 끊지 않는다.
- 답은 한 번이다. 더 물으려면 `/btw` 를 다시 쓰고, `f` 키로 포크 서브에이전트를 띄우면 도구를 쓰며 이어 갈 수 있다.
- 프롬프트 캐시가 살아 있으면 답을 만드는 비용 정도만 든다.

비슷한 이름의 `/recap` 은 세션을 한 줄로 보여 줄 뿐 컨텍스트를 줄이지 않는다.

### 1.7 언제 어떤 명령을 쓸까

```mermaid
flowchart TD
    S["/context 로 무엇이 차 있는지 본다"] --> A{"다음 일이 지금 대화와<br/>관련 있는가"}
    A -->|"없음"| C["/clear<br/>돌아올 대화면 이름을 붙임"]
    A -->|"있음"| D{"잠깐 확인할<br/>질문인가"}
    D -->|"답이 이미 대화에 있음"| E["/btw 질문"]
    D -->|"새로 찾아야 함"| F["서브에이전트에 맡김"]
    D -->|"아니오, 작업을 이어 감"| G{"어느 구간이<br/>길어졌는가"}
    G -->|"중간 디버깅 구간"| H["/rewind<br/>Summarize from here"]
    G -->|"앞쪽 탐색 구간"| I["/rewind<br/>Summarize up to here"]
    G -->|"대화 전체"| J["/compact focus on ..."]
    C --> K["지킬 규칙은 CLAUDE.md 에<br/>진행 상황은 상태 파일에 있는지 확인"]
    H --> K
    I --> K
    J --> K
```

다이어그램 설명: 먼저 `/context` 로 원인을 본 뒤, 다음 일이 지금 대화와 관련 있는지 묻는다. 관련이 없으면 비용이 없는 `/clear` 가 가장 싸다. 관련이 있으면 질문 하나인지, 작업을 이어 가는지 가르고, 길어진 구간에 맞는 요약 명령을 고른다. 어느 길이든 잃으면 안 되는 규칙과 진행 상황은 먼저 파일로 옮긴다.

## 2. 실습

### 실습 1. `/context` 와 자동 압축 창 읽어 보기

**해결할 문제**: 아무 일도 하지 않은 빈 세션에서 컨텍스트가 이미 얼마나 차 있는지 모른다. 숫자로 보고, 자동 압축 창을 바꾸면 무엇이 달라지는지 확인한다.

**명령** (스크래치 폴더에서 실행한다. `--strict-mcp-config` 는 이 폴더에 MCP 설정이 없으므로 MCP 서버를 하나도 싣지 않는 옵션이다.)

```bash
claude -p "/context" --model haiku --strict-mcp-config
claude -p "/context" --model haiku --strict-mcp-config --autocompact 200k
claude -p "/autocompact" --model haiku
claude -p "/compact" --model haiku
```

**실행 결과** (2026-12-19, macOS, Claude Code 2.1.332, 모델 haiku. 값은 환경마다 다르다. 첫 두 결과의 범주 표를 옮겼다.)

```text
첫 번째: Tokens: 28k / 1m (3%)
| System prompt | 3.7k | 0.4% |
| System tools | 13.1k | 1.3% |
| System tools (deferred) | 23.7k | 2.4% |
| Memory files | 33 | 0.0% |
| Skills | 9.9k | 1.0% |
| Messages | 1.2k | 0.1% |
| Free space | 939k | 93.9% |
| Autocompact buffer | 33k | 3.3% |

두 번째: Tokens: 28k / 200k (14%)
| Free space | 139k | 69.5% |
| Autocompact buffer | 33k | 16.5% |

세 번째: Auto-compact window for Haiku 5.5: 1m tokens (default for this model)
네 번째: Not enough messages to compact.
```

**결과 해석**:

- 아무 질문도 하지 않았는데 28k 토큰이 차 있다. 시스템 프롬프트와 시스템 도구와 스킬 설명이 시작 때 들어가는 고정비다. `Messages` 는 1.2k 뿐이다.
- `deferred` 가 붙은 줄은 이름만 싣고 본문은 필요할 때 불러오는 항목이다. 1.2절의 지연 로딩이 숫자로 보인다.
- `Autocompact buffer` 는 자동 압축을 위해 비워 두는 구간이다. 창을 200k 로 줄이자 총량 기준 비율이 모두 바뀌고 `Free space` 가 139k 로 줄었다.
- 세 번째 결과가 이 버전의 기본 창이 1m 임을 보여 준다. 1.6절 표의 "v2.1.334 이전은 1M" 과 일치한다.
- 네 번째 결과처럼 대화가 짧으면 `/compact` 는 할 일이 없다고 답한다.

실습에서 바꾼 것은 명령 옵션뿐이다. 사용자 설정 파일은 고치지 않았다. 이 환경에서 스크래치 폴더에 둔 `CLAUDE.md` 는 `Memory files` 목록에 나타나지 않았다. 원인은 확인하지 못했다. 지시 파일이 정말 로드됐는지는 실제 작업 폴더의 대화형 세션에서 `/context all` 로 확인한다.

## 3. 실무 요령과 자주 하는 실수

| 증상 | 원인 | 해결 |
|---|---|---|
| 압축 뒤 Claude 가 초반의 금지 사항을 어김 | 대화로만 준 지시는 요약에서 빠질 수 있음 | 매번 지킬 규칙은 루트 `CLAUDE.md` 에 적음. 당장은 `/compact focus on ...` 에 규칙을 넣음 |
| `CLAUDE.md` 를 `@path` 로 쪼갰는데 사용량이 그대로 | 가져온 파일도 함께 로드됨 | 스킬이나 `paths` 규칙 파일로 옮김 |
| 긴 로그를 읽혔더니 "오류 없음" 이라고 답함 | `cat` 출력이 상한을 넘어 앞 2,000자 미리보기만 봄 | `grep -n` 으로 단서 줄을 찾고 줄 번호 주변만 읽게 함 |
| `/clear` 했더니 이전 작업이 사라진 줄 앎 | 이전 세션은 저장됨 | `/resume` 이나 `/rewind` 의 `(previous session)` 항목 |
| `/compact` 가 오래 걸리고 사용량이 큼 | 대화 전체를 읽는 큰 요청. 캐시 만료 뒤면 더 비쌈 | 이어 갈 필요가 없으면 `/clear`. 오래된 세션을 재개하자마자 압축하지 않음 |
| `/btw` 에 파일 내용을 물었는데 모른다고 답함 | `/btw` 는 도구가 없고 대화 안의 내용만 봄 | 서브에이전트나 일반 프롬프트로 읽게 함 |
| `Autocompact is thrashing` 오류 | 큰 파일이나 출력이 압축 직후 다시 창을 채움 | 나눠 읽기, 초점 압축, 서브에이전트, `/clear` 순서 |

**습관으로 정리하면 다음과 같다.**

- 작업 하나에 대화 하나를 기본으로 삼는다. 관련 없는 일로 넘어가면 `/clear` 한다.
- 틀린 뒤에 규칙을 더한다. 두 번 틀린 규칙과 반복되는 리뷰 지적이 `CLAUDE.md` 에 들어갈 후보다.
- 며칠 걸리는 작업은 압축과 `/clear` 에 기대지 않고 상태 파일을 만들고, 작업 단위마다 커밋한다.
- 사용량은 `/usage`(별칭 `/cost`) 로, 컨텍스트는 `/context` 로 본다. 두 명령이 보여 주는 것이 다르다.
- 팀 공용 설정에 한 줄을 더하면 팀원 모두의 모든 요청에 한 줄이 더해진다.

## 4. 이해 확인

1. 컨텍스트 창이 1M 토큰인 모델에서도 컨텍스트를 줄여야 하는 이유는 무엇인가.
   - 정답: 창의 크기는 넣을 수 있는 최대량이고, 품질은 넣은 정보 중 고신호의 비율이다. 토큰이 늘면 정보를 정확히 찾는 힘이 완만하게 떨어지는 context rot 이 있고, 입력은 요청마다 비용을 쓴다. 창이 커져도 사라지지 않는다.
2. 세션 초반에 "결제 모듈은 건드리지 마" 라고 말로만 지시했다. `/compact` 뒤 Claude 가 결제 모듈을 고쳤다. 원인과 해결은 무엇인가.
   - 정답: 대화로만 준 지시는 요약에서 빠질 수 있다. 루트 `CLAUDE.md` 는 압축 뒤 디스크에서 다시 읽히므로 규칙을 옮긴다. 반드시 막아야 한다면 훅으로 만든다.
3. 지금 작업은 이어 가는데 중간의 디버깅 구간만 수천 토큰이다. 초반의 요구사항은 원문으로 지키고 싶다. 어떤 명령을 쓰는가.
   - 정답: `/rewind` 를 열고 디버깅 시작 직전 프롬프트를 골라 Summarize from here 를 쓴다. 고른 지점 앞은 원문 그대로 남고 뒤만 요약된다. 요약 항목은 파일을 바꾸지 않는다.
4. 작업 중 "아까 그 설정 파일 이름이 뭐였지" 가 궁금하다. 대화 기록을 늘리지 않고 확인하려면, 그리고 아직 읽지 않은 파일의 내용이 궁금하면 각각 무엇을 쓰는가.
   - 정답: 이미 대화에 나온 내용은 `/btw` 로 묻는다. 도구를 쓰지 못하므로 아직 읽지 않은 파일은 서브에이전트나 일반 프롬프트로 읽게 한다.

## 5. 정리

- 컨텍스트 엔지니어링은 가장 작은 고신호 토큰 집합을 찾는 일이다. 정보는 항상 필요한 것, 가끔 필요한 것, 필요 없는 것으로 나눈다.
- 고정비(`CLAUDE.md`, 스킬 설명, MCP 도구 이름)는 모든 요청에 실린다. 가끔 필요한 내용은 스킬, 경로 범위 규칙, 서브에이전트, 훅으로 옮긴다.
- `/context` 로 보고, `/compact` 로 같은 작업을 요약해 이어 가고, `/clear` 로 새 작업을 시작한다. `/rewind` 요약은 일부만, `/btw` 는 기록 없이 곁질문한다.
- 압축 뒤에는 루트 `CLAUDE.md` 와 자동 메모리가 다시 읽히고, 대화로만 준 지시와 경로 규칙은 사라질 수 있다.
- 긴 작업의 기억은 대화가 아니라 파일에 둔다. 규칙은 `CLAUDE.md`, 진행과 결정은 상태 파일, 되돌릴 지점은 git 커밋이다.

## 6. 다음 회차

[11회차](/tech-blog/post/0164-ai-practice-prompt-caching/) — 프롬프트 캐싱: 동작 원리와 캐시를 깨는 행동. 반복되는 앞부분을 싸게 다시 쓰는 캐시가 무엇인지 보고, 이번 회차의 `/compact` 와 도구 결과 지우기가 캐시에 주는 영향을 본다.

## 출처

확인일은 따로 적지 않은 경우 2026-11-14 (원본 26장부터 31장 작성 시 확인) 이다.

- [Anthropic Engineering, Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) — 컨텍스트 정의, context rot, 주의 예산, 고신호 토큰, 혼합 전략, 구조화된 메모
- [Claude Code Docs, Explore the context window](https://code.claude.com/docs/en/context-window.md) (2026-12-19 확인) — 세션 타임라인, What survives compaction 표, `/context` 와 `/memory`
- [Claude Code Docs, Commands](https://code.claude.com/docs/en/commands.md) (2026-12-19 확인) — `/context`, `/compact`, `/clear`, `/rewind`, `/btw`, `/autocompact`, `/usage` 항목
- [Claude Code Docs, Checkpointing](https://code.claude.com/docs/en/checkpointing.md) (2026-12-19 확인) — `/rewind` 메뉴 항목, 요약 항목, `(previous session)` 항목
- [Claude Code Docs, Interactive mode](https://code.claude.com/docs/en/interactive-mode.md) (2026-12-19 확인) — `/btw` 특징과 키
- [Claude Code Docs, Model configuration](https://code.claude.com/docs/en/model-config.md) (2026-12-19 확인) — 자동 압축 기본 창, 400K 기본값, 창 설정 방법
- [Claude Code Docs, How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works.md) (2026-12-19 확인) — 요약이 초반 세부 지시를 잃을 수 있다는 경고
- [Claude Code Docs, Manage costs effectively](https://code.claude.com/docs/en/costs.md) (2026-12-19 확인) — `/clear` 와 `/compact` 지침, Compact instructions 예, MCP 줄이기, 훅 걸러 내기
- [Claude Code Docs, Extend Claude Code](https://code.claude.com/docs/en/features-overview.md) — 기능별 컨텍스트 비용 표, 기능을 더할 신호
- [Claude Code Docs, Store instructions and memories](https://code.claude.com/docs/en/memory.md) — 200줄 목표, `@path` 가져오기 비용, 경로 범위 규칙
- [Claude Code Docs, Extend Claude with skills](https://code.claude.com/docs/en/skills.md) — 스킬 설명 상한과 목록 예산
- [Claude Code Docs, Connect Claude Code to tools via MCP](https://code.claude.com/docs/en/mcp.md) — 도구 검색 기본 동작, `alwaysLoad`
- [Claude Code Docs, Tools reference](https://code.claude.com/docs/en/tools-reference.md) — Read 25,000 토큰, 256KB 한도, Bash 출력 한도
- [Claude API Docs, Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) — 긴 컨텍스트 3원칙, 상태 추적
- 직접 실행(2026-12-19): `claude --help` 의 `--autocompact` 옵션, 실습 1의 명령
- [Anthropic Academy, Claude Code 101](https://academy.claude.com/courses/claude-code-101) — 원전 학습 목표 "Manage your context window with /compact, /clear, and /context"

## 용어 정의

> 이 절은 본문에 나온 용어를 처음 나온 순서대로 풀어 쓴 목록이다. 정의 안에 새 용어가 나오면 두 칸 들여 한 번 더 정의한다.

- **컨텍스트 엔지니어링**: 모델이 추론하는 동안 볼 정보 전체를 골라 넣고 유지하는 전략이다. 지시문 쓰기를 포함하지만 도구 정의, 대화 기록, 도구 결과, 메모까지 다룬다.
  - **컨텍스트**: 모델이 응답을 만들 때 포함되는 토큰의 집합이다.
- **프롬프트 엔지니어링**: 모델이 원하는 결과를 내도록 지시문을 쓰고 정리하는 방법이다.
- **context rot**: 컨텍스트가 길어질수록 안의 정보를 정확히 회수하는 능력이 떨어지는 현상이다. 절벽이 아니라 완만한 경사로 나타난다.
- **주의 예산**: 모델이 긴 컨텍스트를 처리할 때 쓸 수 있는 한정된 집중력의 양이다. 토큰이 늘수록 토큰 하나가 받는 몫이 줄어든다.
- **고신호 토큰**: 지금 작업의 판단에 실제로 쓰이는 정보를 담은 토큰이다. 반대는 자리만 차지하는 잡음 토큰이다.
- **just-in-time**: 자료를 미리 모두 싣지 않고 파일 경로 같은 가벼운 식별자만 들고 있다가 필요할 때 도구로 불러오는 방식이다.
- **혼합 전략**: 일부 정보는 속도를 위해 미리 넣고 나머지는 에이전트가 필요할 때 탐색해 가져오는 방식이다. Claude Code 는 `CLAUDE.md` 를 미리 넣고 나머지 파일은 검색한다.
- **고정비**: 세션마다 매 요청에 실리는 컨텍스트 비용이다. `CLAUDE.md`, 스킬 설명, MCP 도구 이름이 예다.
- **변동비**: 작업에 따라 생기는 컨텍스트 비용이다. 파일 읽기, 도구 결과, 스킬 본문이 예다.
- **점진적 공개**: 처음에는 요약만 보여 주고 필요할 때 세부를 더 보여 주는 정보 제공 방식이다.
- **도구 검색**: MCP 도구 정의를 미리 싣지 않고 필요할 때 검색해 불러오는 기능이다. 도구 정의는 이름, 설명, 입력 형식을 적은 명세다.
- **코드 인텔리전스 플러그인**: Claude Code 를 언어 서버에 연결해 정의 이동, 참조 찾기, 오류 진단을 주는 플러그인이다.
  - **언어 서버**: 특정 언어의 코드를 분석해 정의, 참조, 타입 오류를 알려 주는 프로그램이다.
- **경로 범위 규칙**: `.claude/rules/` 아래 규칙 파일 중 `paths` 필드를 둔 파일이다. 일치하는 파일을 다룰 때만 로드된다.
- **구조화된 메모**: 에이전트가 컨텍스트 창 밖의 파일에 진행 상황을 적어 두고 나중에 다시 읽는 방법이다.
- **자동 메모리**: Claude 가 쓸모 있는 내용을 스스로 파일에 적어 두고 다음 세션에 읽는 기능이다.
- **자동 압축**: 사용자가 명령하지 않아도 정해진 크기에 이르면 Claude Code 가 대화를 요약하는 동작이다. `/compact` 와 같은 방식으로 동작한다.
- **thrashing**: 압축하자마자 같은 원인으로 컨텍스트가 다시 차서 압축이 진전 없이 되풀이되는 상태다. Claude Code 는 몇 번 시도한 뒤 자동 압축을 멈추고 오류를 보여 준다.
