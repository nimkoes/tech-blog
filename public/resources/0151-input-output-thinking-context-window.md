---
title: 입력·출력·생각 토큰은 컨텍스트 창을 어떻게 사용하는가
description: >-
  입력 토큰, 출력 토큰, 생각 토큰이 하나의 컨텍스트 창을 어떻게 나누어 사용하는지 살펴본다. 대화가 길어질 때 입력이 늘어나는 이유, max_tokens와 초과 동작, 생각 블록 보존 규칙을 셸·Java·Kotlin 예제로 확인한다.
publishedAt: '2026-12-15'
updatedAt: '2026-12-17'
tags:
  - AI
  - LLM
  - Token
  - Context Window
  - Thinking
status: published
reviewedAt: '2026-12-17'
sources:
  - 'https://platform.claude.com/docs/en/build-with-claude/context-windows'
  - 'https://platform.claude.com/docs/en/build-with-claude/thinking'
  - 'https://platform.claude.com/docs/en/build-with-claude/token-counting'
  - 'https://platform.claude.com/docs/en/about-claude/models/overview'
  - 'https://platform.claude.com/docs/en/about-claude/pricing'
  - 'https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons'
  - 'https://platform.claude.com/docs/en/build-with-claude/effort'
  - 'https://code.claude.com/docs/en/context-window'
  - 'https://code.claude.com/docs/en/model-config'
---
# 입력·출력·생각 토큰은 컨텍스트 창을 어떻게 사용하는가

> AI 실무 05 / 45, 파트 1. AI와 모델의 기초

## 0. 한눈에 보기

- **컨텍스트 창**(context window, 컨텍스트 윈도우: 모델이 응답 하나를 만들 때 참고할 수 있는 모든 텍스트. 만들어 내는 응답 자신도 포함)은 모델의 "작업 기억"이다. 모델이 학습한 거대한 데이터와는 다른 개념이다.
- 한 번의 요청에서 컨텍스트 창을 차지하는 것은 세 갈래다. 모델에게 보내는 **입력 토큰**(input tokens: 시스템 프롬프트, 대화 기록, 도구 정의, 파일처럼 요청에 담겨 보내는 모든 내용의 토큰), 모델이 만든 **출력 토큰**(output tokens: 모델이 이번 응답으로 생성한 토큰), 그리고 출력의 일부인 **생각 토큰**(thinking tokens: 모델이 답하기 전에 문제를 풀어 보는 데 쓴 토큰. 이 과정의 커리큘럼에서 "추론 토큰"이라 부르는 것)이다.
- 생각 토큰은 화면에 보이지 않아도 출력 토큰으로 과금되고, 출력 상한인 `max_tokens` 안에서 쓰인다.
- 대화가 길어지면 이전 턴이 모두 다음 요청의 입력이 된다. 그래서 컨텍스트 창은 턴마다 차오른다.
- 컨텍스트 창이 크다고 무조건 좋은 것은 아니다. 공식 문서는 토큰이 늘수록 정확도와 기억이 떨어지는 현상을 **컨텍스트 부패**(context rot: 컨텍스트에 든 토큰이 많아질수록 모델의 정확도와 회상 능력이 떨어지는 현상)라고 부른다.
- 이 장은 컨텍스트 창 개념의 정본이다. 9장과 30장은 이 장의 정의를 가리킨다. Claude Code 화면에서 컨텍스트를 들여다보는 법은 30장에서 다룬다.
- 레시피 다섯 가지로 직접 확인한다.
  1. 한 요청의 컨텍스트 예산을 계산해 넘침 여부 판정하기
  2. 턴이 쌓일 때 입력이 늘어나는 모습과 생각 토큰의 차이 계산하기
  3. 토큰 계산 API로 주문 API의 `OrderService` 한 파일이 드는 토큰 추정하기
  4. 응답의 `usage` 필드와 `stop_reason` 읽기
  5. Claude Code 세션에 컨텍스트 창 개념 적용하기

## 1. 목표

이 장을 마치면 다음을 할 수 있다.

1. 입력 토큰, 출력 토큰, 생각 토큰과 컨텍스트 창의 관계를 그림으로 설명할 수 있다.
2. 컨텍스트 창이 "한 번의 요청에 담기는 전체"라는 정의를 Claude Code 세션에 적용할 수 있다.
3. 생각 토큰이 다음 턴에도 컨텍스트에 남는지 모델별 규칙으로 판단할 수 있다.
4. 입력이 창을 넘을 때와 입력과 출력 상한의 합이 창을 넘을 때 API가 각각 어떻게 동작하는지 말할 수 있다.
5. 토큰 계산 API로 요청을 보내기 전에 입력 토큰을 추정할 수 있다.

원전 대응: Claude Code 101 과정 학습 목표 중 "Understand how the agentic loop, context window, tools, and permissions work together"(에이전트 루프, 컨텍스트 창, 도구, 권한이 함께 동작하는 방식 이해)가 있다. 이 장은 그중 컨텍스트 창 부분을 받치는 개념 장이다. Claude Code 쪽 설명은 8장과 9장에서 이어진다.

## 2. 먼저 알아둘 것

4장에서 **토큰**(token: 모델이 텍스트를 처리하는 작은 단위. 단어 하나, 단어 일부, 기호 하나가 될 수 있음)과 **토크나이저**(tokenizer: 텍스트를 토큰으로 나누는 규칙과 도구)를 다뤘다. 이 장에서는 토큰을 "어디에 쓰는가"로 나눠 본다.

Claude 같은 모델은 대화를 기억하는 별도 저장소를 가지고 있지 않는다. 개발자가 **Messages API**(Claude에게 메시지 목록을 보내고 응답을 받는 Anthropic의 기본 API)를 부를 때마다 지금까지의 대화를 통째로 다시 보낸다. 모델은 그 요청 하나에 담긴 내용만 보고 답한다. 그래서 "모델이 무엇을 알고 있는가"라는 질문은 "이번 요청에 무엇이 담겼는가"라는 질문과 같다.

요청 하나는 대략 다음처럼 생겼다. 아래는 구조를 보여 주는 JSON 조각이다.

```json
{
  "model": "claude-opus-5-5",
  "max_tokens": 16000,
  "system": "당신은 주문 API 저장소를 돕는 Spring 개발자입니다.",
  "tools": [ { "name": "read_file", "description": "...", "input_schema": { } } ],
  "messages": [
    { "role": "user", "content": "OrderService 의 취소 흐름을 설명해 주세요." },
    { "role": "assistant", "content": "취소는 Order.cancel() 을 먼저 부르고..." },
    { "role": "user", "content": "부분 취소는 어떻게 다른가요?" }
  ]
}
```

- `system` 은 **시스템 프롬프트**(system prompt: 대화 전체에 적용할 역할과 규칙을 모델에게 알려 주는 지시문)이다.
- `tools` 는 **도구 정의**(tool definition: 모델이 호출할 수 있는 함수의 이름, 설명, 입력 형식을 적은 목록)이다. 에이전트가 도구를 쓰는 방식은 8장에서 다룬다.
- `messages` 는 사용자와 모델이 주고받은 **턴**(turn: 사용자 메시지 하나와 그에 대한 모델 응답 하나로 이루어진 대화의 한 차례)의 목록이다.
- `max_tokens` 는 이번 응답으로 만들 수 있는 출력 토큰의 상한이다.

이 세 덩어리와 응답이 모두 같은 컨텍스트 창 안에 들어간다. 이 장에서 배우는 내용은 이 한 문장을 풀어 쓴 것이다.

## 3. 핵심 개념

### 3.1 컨텍스트 창은 모델의 작업 기억이다

공식 문서 「Context windows」는 컨텍스트 창을 다음과 같이 정의한다. "all the text a language model can reference when generating a response, including the response itself"(언어 모델이 응답을 만들 때 참고할 수 있는 모든 텍스트이며, 응답 자신도 포함한다). 같은 문서는 컨텍스트 창이 모델이 학습한 큰 데이터 묶음과 다르며, 모델의 "working memory"(작업 기억)라고 설명한다.

두 가지를 구분해 두면 헷갈리지 않는다.

| 구분 | 학습 데이터 | 컨텍스트 창 |
|---|---|---|
| 언제 들어가는가 | 모델을 만들 때 한 번 (2장에서 다룬 학습) | 요청을 보낼 때마다 새로 |
| 무엇이 들어가는가 | 인터넷 문서, 책, 코드 등 거대한 자료 | 이번 요청의 시스템 프롬프트, 대화 기록, 도구 정의, 파일, 이번 응답 |
| 바꿀 수 있는가 | 사용자는 바꿀 수 없음 | 사용자가 요청마다 고를 수 있음 |
| 비유 | 오랫동안 쌓은 전공 지식 | 지금 책상 위에 펼쳐 둔 자료 |

표의 책상 비유에서 책상 크기가 컨텍스트 창의 토큰 상한이고, 책상 위 자료가 이번 요청에 담긴 텍스트다. 책상이 넓으면 자료를 많이 펼칠 수 있듯 창이 크면 한 번에 많은 텍스트를 담을 수 있다. 다만 책상과 달리 컨텍스트 창은 요청마다 새로 채운다. 하지만 공식 문서는 컨텍스트가 많다고 저절로 좋아지지 않는다고 적었다. 원문은 "more context isn't automatically better"이다. 토큰 수가 늘면 정확도와 회상이 떨어진다. 문서는 정확도와 회상이 떨어지는 현상을 컨텍스트 부패라고 부른다. 그래서 "얼마나 넓은가"만큼 "무엇을 올려 두는가"가 중요하다. 무엇을 올리고 무엇을 버릴지는 26장부터 시작하는 컨텍스트 파트에서 깊게 다룬다.

### 3.2 무엇이 컨텍스트 창을 차지하는가

무엇이 컨텍스트 창을 차지할까. 공식 문서는 요청 안의 모든 것이 컨텍스트 창에 들어간다고 적고, 항목을 직접 나열한다.

- 시스템 프롬프트
- `messages` 안의 모든 메시지. 도구 실행 결과, 이미지, 문서도 포함한다.
- 도구 정의
- 이번 턴에 Claude가 만드는 출력. 출력에 딸린 생각도 포함한다.

```mermaid
flowchart LR
    subgraph IN["입력 토큰 (요청에 담아 보냄)"]
        S["시스템 프롬프트"]
        T["도구 정의"]
        H["이전 턴들<br/>(사용자 메시지, 모델 응답, 도구 결과)"]
        U["이번 사용자 메시지<br/>(파일, 이미지, 문서 포함)"]
    end
    subgraph OUT["출력 토큰 (이번 응답, max_tokens 이내)"]
        K["생각 블록<br/>(생각 토큰)"]
        X["응답 본문<br/>(텍스트, 도구 호출)"]
    end
    IN --> W["컨텍스트 창<br/>(모델별 상한, 예: 1M 또는 200k 토큰)"]
    OUT --> W
```

다이어그램 설명: 왼쪽 상자는 요청에 담아 보내는 입력이고, 오른쪽 상자는 모델이 이번에 만드는 출력이다. 두 상자의 합이 컨텍스트 창 하나에 들어가야 한다. 출력 상자 안의 생각 블록도 출력이므로 `max_tokens` 상한을 함께 나눠 쓴다.

각 응답은 실제로 쓴 양을 `usage` 필드로 알려 준다. **프롬프트 캐싱**(prompt caching: 요청 앞부분이 이전 요청과 같으면 서버가 저장해 둔 처리 결과를 다시 써서 비용과 시간을 줄이는 기능)을 쓰면 입력 토큰이 `input_tokens`, `cache_read_input_tokens`, `cache_creation_input_tokens` 세 칸으로 나뉘어 보고된다. 공식 문서는 세 칸 모두 컨텍스트 창에 들어간다고 적었다. 캐시는 캐시된 토큰에 내는 가격을 바꿀 뿐 창에서 빠지게 하지 않는다. 캐싱의 원리는 32장에서 다룬다.

### 3.3 입력 토큰: 요청마다 다시 보내는 모든 것

입력 토큰은 요청에 담아 보내는 모든 내용의 토큰이다. 대화형 서비스에서 자주 놓치는 점이 두 가지 있다.

첫째, 이전 대화는 공짜 기억이 아니다. 공식 문서의 컨텍스트 창 설명에 따르면 대화가 진행되면 각 사용자 메시지와 모델 응답이 컨텍스트 창 안에 쌓이고, 이전 턴은 온전히 보존된다. 각 턴의 입력 단계에는 이전 대화 기록 전체와 이번 사용자 메시지가 들어간다. 원문은 "all previous conversation history plus the current user message"이다. 이번 턴의 출력은 다음 턴의 입력이 된다. 열 번째 질문을 보낼 때는 앞선 아홉 번의 질문과 답이 함께 입력으로 들어간다.

둘째, 화면에 보이지 않는 입력도 센다. 도구 정의는 사용자가 쓴 글이 아니지만 요청마다 입력에 들어간다. 에이전트가 파일을 읽으면 그 파일 내용이 도구 결과로 입력에 들어간다. Claude Code가 세션을 시작할 때 무엇을 미리 싣는지는 3.8절에서 본다.

공식 문서는 한 요청에 이미지나 PDF 페이지를 최대 600개(컨텍스트 창이 200k 토큰인 모델은 100개)까지 담을 수 있다고 적었다. 이미지와 큰 문서를 많이 보내면 토큰 한도보다 요청 크기 한도에 먼저 닿을 수 있다는 안내도 함께 있다.

### 3.4 출력 토큰과 max_tokens

출력 토큰은 모델이 이번 응답으로 만든 토큰이다. 텍스트 답변뿐 아니라 도구 호출(어떤 도구를 어떤 인수로 부를지 적은 블록)과 생각 블록도 출력이다.

`max_tokens` 는 출력의 엄격한 상한이다. 공식 문서 「Thinking」은 `max_tokens` 가 현재 턴에서 만드는 생각까지 모두 포함한다고 적었다. 적용 방식은 "strict limit"(엄격한 한도)이다. 생성이 `max_tokens` 한도에 닿으면 응답은 중간에서 멈추고, 응답의 `stop_reason` 이 `max_tokens` 로 표시된다. 공식 문서 「Handling stop reasons」는 이때 `max_tokens` 를 올리거나 응답을 이어서 받으라고 안내한다.

모델마다 `max_tokens` 로 지정할 수 있는 최댓값이 다르다. 2026-11-14 기준 공식 문서의 값은 다음과 같다.

| 모델 | 컨텍스트 창 | 최대 출력 (`max_tokens` 상한) |
|---|---|---|
| Claude Fable 5.2, Claude Opus 5.5, Claude Sonnet 5.5, Claude Haiku 5.5 (현재 최신 네 모델) | 1M 토큰 | 128K 토큰 |
| Claude Opus 4.6 ~ 5, Claude Sonnet 4.6, Claude Sonnet 5 등 공식 문서가 1M으로 표시한 모델 | 1M 토큰 | 128K 토큰 |
| Claude Opus 4.5, Claude Sonnet 4.5, Claude Haiku 4.5 | 200K 토큰 | 64K 토큰 |

공식 문서 「Models overview」는 1M 토큰을 단어 수로 환산한 값을 적었다. 현재 토크나이저 기준으로 대략 영어 55만 5천 단어 또는 유니코드 문자 250만 자다. 200k 토큰은 대략 15만 단어다. 단어 수 환산은 영어 기준 대략값이므로 한국어 문서나 코드에 그대로 쓰지 말고 토큰 계산 API로 직접 센다(레시피 3).

### 3.5 생각 토큰: 보이지 않아도 출력이다

**생각**(thinking: 모델이 최종 답을 내기 전에 자기 말로 문제를 다시 읽고, 방법을 시도하고, 중간 결과를 점검하는 과정)을 켜면 응답에 `thinking` 블록이 `text` 블록보다 먼저 온다. 공식 문서 「Thinking」은 생각이 성능을 높이는 일을 설명한다. 수학, 코딩, 분석, 오래 걸리는 에이전트 작업처럼 중간 작업이 답의 품질을 좌우하는 일이다.

다른 회사 문서에서는 같은 개념을 "reasoning token"(추론 토큰)이라고 부르기도 한다. Claude 공식 문서는 "thinking"이라는 이름을 쓴다. 이 장은 커리큘럼 제목만 "추론 토큰"으로 두고 본문은 공식 문서를 따라 "생각 토큰"이라고 쓴다.

생각 토큰에 관해 공식 문서가 분명히 적은 규칙은 다음과 같다.

1. **과금**: 생각 토큰은 출력 토큰으로 과금된다. 생각 텍스트를 돌려받지 않아도 마찬가지다.
2. **상한**: 생각 토큰은 `max_tokens` 의 일부다. 응답 본문과 같은 상한을 나눠 쓴다. 그래서 공식 문서는 생각과 응답 본문이 모두 들어갈 만큼 `max_tokens` 를 넉넉히 잡으라고 안내한다.
3. **속도 제한**: 생각 토큰도 **속도 제한**(rate limit: 일정 시간 안에 보낼 수 있는 요청 수나 토큰 수의 상한)에 계산된다.
4. **양은 매번 다름**: **적응형 생각**(adaptive thinking: 요청의 난이도에 따라 생각할지, 얼마나 깊게 생각할지를 모델이 스스로 정하는 방식)에서는 Claude가 생각의 양을 동적으로 정하므로 요청마다 생각 토큰 수가 달라진다.
5. **보이는 것은 요약**: 응답에 보이는 생각 텍스트는 원래 사고 과정 그대로가 아니라 요약이다. `display` 설정이 `"summarized"` 면 요약을 돌려준다. `"omitted"` 면 비어 있는 `thinking` 필드를 돌려준다. 2026-11-14 기준 공식 문서는 최신 모델(Claude Opus 5.5, Claude Sonnet 5.5, Claude Haiku 5.5, Claude Fable 5.2 등)의 기본값을 `"omitted"` 로 적었다.
6. **요약이 아니라 원래 양으로 과금**: 공식 문서는 요약된 생각을 받을 때도 원래 만든 전체 생각 토큰으로 과금한다고 적었다. 요약 토큰으로는 과금하지 않는다. 과금된 출력 토큰 수는 응답에서 보이는 토큰 수와 맞지 않는다.

마지막 두 규칙이 실무에서 가장 자주 오해를 낳는다. 응답 화면에는 짧은 답만 보이는데 `usage.output_tokens` 가 훨씬 크게 나오는 이유가 생각 토큰이다.

Claude 5 이후 모델에서는 생각이 기본으로 켜져 있다. 공식 문서는 Claude Opus 5.5 와 Claude Fable 5.2 에서 생각을 끌 수 없다고 적었다. 생각의 양을 조절하는 주된 손잡이는 **노력 수준**(effort: 모델이 응답 전체에 들일 토큰과 작업량을 정하는 설정. 적응형 생각에서는 생각의 빈도와 깊이도 함께 조절)이다. 노력 수준은 6장에서 모델 선택과 함께 다룬다.

### 3.6 생각 토큰은 다음 턴에도 남는가

이번 턴의 생각은 반드시 이번 턴의 컨텍스트 창을 차지한다. 질문은 "다음 턴에 그 생각 블록을 다시 보내면 창을 차지하는가"이다. 공식 문서는 모델에 따라 답이 다르다고 적었다.

| 구분 | 모델 (2026-11-14 공식 문서) | 이전 턴의 생각 블록 |
|---|---|---|
| 모든 턴 유지 | Claude Opus 4.5 이후 Opus 모델, Claude Sonnet 4.6 이후 Sonnet 모델, Claude Haiku 5.5, Claude Fable 5 이후 Fable 모델, Claude Mythos 모델 | 다시 보내면 다른 대화 기록처럼 컨텍스트 창을 차지하고 입력 토큰으로 과금 |
| 마지막 턴만 유지 | 그보다 이전의 Opus와 Sonnet 모델, Claude Haiku 4.5 까지의 모든 Haiku 모델 | 다시 보내도 API가 자동으로 제거. 창을 차지하지 않고 입력 토큰으로 과금하지 않음 |

```mermaid
sequenceDiagram
    participant App as 개발자 코드
    participant API as Claude API
    App->>API: 턴 1 입력 (시스템, 도구, 질문 1)
    API-->>App: 턴 1 출력 (생각 1, 답 1)
    Note over App,API: 생각 1은 출력 토큰으로 한 번 과금
    App->>API: 턴 2 입력 (시스템, 도구, 질문 1, 생각 1, 답 1, 질문 2)
    Note over API: 모든 턴 유지 모델: 생각 1이 입력으로 남아 창을 차지<br/>마지막 턴만 유지 모델: API가 생각 1을 제거
    API-->>App: 턴 2 출력 (생각 2, 답 2)
```

다이어그램 설명: 개발자 코드는 두 경우 모두 생각 블록을 바꾸지 않고 그대로 다시 보낸다. 차이는 API 쪽에서 생긴다. 모든 턴 유지 모델은 이전 생각을 입력으로 남기고, 마지막 턴만 유지 모델은 이전 생각을 자동으로 뺀다. 어느 쪽이든 생각 블록을 직접 지울 필요는 없다.

공식 문서는 생각 블록을 유지하면 도구 사용 중 캐시 적중이 쉬워지고 모델 성능에 나쁜 영향이 없다고 적었다. 대신 긴 대화에서 컨텍스트를 더 많이 쓴다는 교환 관계가 있다. 공식 문서의 실무 안내는 "모든 턴 유지 모델에서는 생각을 평범한 대화 기록처럼 예산에 넣으라"이다. 레시피 2에서 숫자로 차이를 본다.

도구를 쓰는 대화에는 추가 규칙이 하나 있다. 도구 결과를 돌려보낼 때는 그 도구 호출에 딸린 생각 블록을 **서명**(signature: 생각 블록의 원래 내용을 암호화해 담은 필드. API가 생각 블록이 바뀌지 않았는지 검증하는 데 씀)까지 포함해 고치지 않고 함께 보내야 한다. 공식 문서는 API가 암호 서명으로 생각 블록의 진위를 검증한다고 적었다.

### 3.7 창이 넘치면 무슨 일이 생기는가

창이 넘치면 어떻게 될까. 공식 문서 「Context windows」의 "Context window overflow behavior" 절은 두 경우를 나눠 적었다.

| 상황 | API 동작 |
|---|---|
| 입력만으로 컨텍스트 창을 넘음 | 모든 모델에서 400 `invalid_request_error` ("prompt is too long")를 돌려줌 |
| 입력은 창 안이지만 입력과 `max_tokens` 의 합이 창을 넘음 (Claude 4.5 이후 모델) | 요청을 받아들임. 생성 중 창 한계에 닿으면 `stop_reason: "model_context_window_exceeded"` 로 멈춤 |
| 위와 같은 상황 (더 이전 모델) | 검증 오류를 돌려줌. 베타 헤더 `model-context-window-exceeded-2025-08-26` 으로 새 동작을 켤 수 있음 |

정리하면 입력이 창을 넘는 것은 요청 실패이고, 출력이 창 끝에 닿는 것은 잘린 응답이다. 공식 문서 「Handling stop reasons」의 안내가 있다. `model_context_window_exceeded` 를 받으면 응답을 잘린 것으로 다루라는 내용이다. 넘침을 막는 공식 방법은 보내기 전에 토큰 계산 API로 입력을 추정하는 것이다(레시피 1과 3).

창이 차기 전에 대화를 줄이는 방법도 있다. 공식 문서는 오래 이어지는 대화에서 서버 쪽 **압축**(compaction: 대화의 앞부분을 요약으로 바꿔 컨텍스트 창 한계를 넘어 대화를 이어 가게 하는 기능)을 주된 전략으로 소개한다. 오래된 도구 결과나 생각 블록을 지우는 **컨텍스트 편집**(context editing: 대화가 커질 때 오래된 도구 결과나 생각 블록을 자동으로 지워 컨텍스트를 관리하는 기능)도 함께 소개한다. 요약과 상태 파일의 원리는 29장, Claude Code의 `/compact` 명령은 31장에서 다룬다.

### 3.8 같은 정의를 Claude Code 세션에 적용하기

**Claude Code**(Anthropic이 만든 AI 코딩 에이전트. 터미널, IDE, 데스크톱, 웹에서 프로젝트 파일을 읽고 고치고 명령을 실행함)도 결국 Claude API에 요청을 보내는 프로그램이다. 그래서 "컨텍스트 창은 한 번의 요청에 담기는 전체"라는 정의가 그대로 적용된다.

Claude Code 공식 문서 「Explore the context window」는 설명한다. Claude Code의 컨텍스트 창이 세션에 관해 Claude가 아는 모든 것을 담는다는 것이다. 지시, Claude가 읽은 파일, Claude 자신의 응답, 그리고 터미널에는 보이지 않는 내용까지 포함한다. 같은 문서가 적은 흐름을 이 장에서 배운 말로 옮기면 다음과 같다.

| Claude Code 문서의 설명 | 이 장에서 배운 말로 |
|---|---|
| 아무것도 입력하기 전에 `CLAUDE.md`, 자동 메모리, MCP 도구 이름, 스킬 설명이 컨텍스트에 실림 | 첫 요청부터 시스템 프롬프트와 도구 정의 쪽 입력 토큰이 이미 차 있음 |
| 파일을 읽을 때마다 컨텍스트가 늘어남 | 도구 결과가 입력 토큰으로 쌓임 |
| 서브에이전트가 자기 컨텍스트 창에서 조사하고 요약만 돌려줌 | 큰 도구 결과가 내 요청의 입력에 들어오지 않음 (36장) |
| 한계에 가까워지면 자동으로 압축함 | 대화 기록을 요약으로 바꿔 입력 토큰을 줄임 (31장) |

`CLAUDE.md`(프로젝트 규칙과 지시를 적어 두면 Claude Code가 세션마다 읽는 마크다운 파일)는 34장, **MCP**(Model Context Protocol: AI 애플리케이션이 외부 도구와 데이터에 연결하는 표준 규약)는 40장, **스킬**(skill: 특정 작업의 절차와 지시를 묶어 두고 필요할 때 불러 쓰는 확장 기능)은 38장에서 다룬다. 이 장에서는 "이 모든 것이 입력 토큰"이라는 점만 기억하면 충분하다.

Claude Code 문서 「Explore the context window」의 "If you need a larger window" 대목은 Claude Code에서 1M 토큰 컨텍스트 창을 지원하는 모델을 적었다. Fable 모델, Sonnet 5 이후, Haiku 5.5, Opus 4.6 이후, Sonnet 4.6 이다. 「Model configuration」 문서는 모델별 기본 창을 적었다. Fable 모델, Sonnet 5 이후, Haiku 5.5, Opus 4.7 이후는 접미사 없이 기본으로 1M 창을 쓴다. Opus 4.6 과 Sonnet 4.6 은 `[1m]` 이 붙은 모델 이름을 골라야 1M에 닿는다. 1M 창에서도 압축은 같은 방식으로 동작한다.

## 4. 레시피

레시피 1, 2, 5는 작성자가 macOS 터미널에서 직접 실행했다. 레시피 3, 4는 API 키가 필요해 실행하지 않았고, 요청을 만드는 단계까지만 실제로 실행했다.

### 레시피 1. 한 요청의 컨텍스트 예산을 계산해 넘침 여부 판정하기

**해결할 문제**: 주문 API 저장소에서 긴 작업을 하다 보면 대화 기록이 계속 늘어난다. 요청을 보내기 전에 "이 요청이 창에 들어가는가, 응답이 잘릴 위험이 있는가"를 미리 판정하고 싶다.

**방법**: 3.2절의 구성 요소별 토큰과 `max_tokens` 를 더해 모델의 컨텍스트 창과 비교한다. 판정 규칙은 3.7절의 공식 문서 규칙을 그대로 옮겼다. 셸 스크립트이므로 언어가 하나다.

```bash
#!/usr/bin/env bash
# budget.sh — 사용법: ./budget.sh <컨텍스트 창> <max_tokens> <입력 항목 토큰...>
window=$1; max_out=$2; shift 2
input=0
for t in "$@"; do input=$((input + t)); done
echo "입력 합계        : $input"
echo "출력 상한        : $max_out (생각 토큰 포함)"
echo "입력 + 출력 상한 : $((input + max_out)) / $window"
if [ "$input" -gt "$window" ]; then
  echo "판정: 입력만으로 창을 넘음 -> 400 prompt is too long"
elif [ $((input + max_out)) -gt "$window" ]; then
  echo "판정: 요청은 받지만 생성 중 창이 차면 model_context_window_exceeded 로 멈출 수 있음"
else
  echo "판정: 여유 $((window - input - max_out)) 토큰"
fi
```

입력 항목은 순서대로 시스템 프롬프트와 도구 정의 18,000, `CLAUDE.md` 3,000, 대화 기록, 이번에 읽은 파일 40,000 토큰이다. 항목별 숫자는 모두 예시 가정값이다. 실제 값은 레시피 3의 토큰 계산 API로 센다.

```bash
echo '--- 1M 창 모델 ---';                    ./budget.sh 1000000 64000 18000 3000 150000 40000
echo '--- 200k 창 모델 ---';                  ./budget.sh 200000  64000 18000 3000 150000 40000
echo '--- 200k 창 모델, 대화 기록 100k ---';  ./budget.sh 200000  64000 18000 3000 100000 40000
echo '--- 200k 창 모델, 대화 기록 60k ---';   ./budget.sh 200000  64000 18000 3000 60000  40000
```

실행 결과:

```text
--- 1M 창 모델 ---
입력 합계        : 211000
출력 상한        : 64000 (생각 토큰 포함)
입력 + 출력 상한 : 275000 / 1000000
판정: 여유 725000 토큰
--- 200k 창 모델 ---
입력 합계        : 211000
출력 상한        : 64000 (생각 토큰 포함)
입력 + 출력 상한 : 275000 / 200000
판정: 입력만으로 창을 넘음 -> 400 prompt is too long
--- 200k 창 모델, 대화 기록 100k ---
입력 합계        : 161000
출력 상한        : 64000 (생각 토큰 포함)
입력 + 출력 상한 : 225000 / 200000
판정: 요청은 받지만 생성 중 창이 차면 model_context_window_exceeded 로 멈출 수 있음
--- 200k 창 모델, 대화 기록 60k ---
입력 합계        : 121000
출력 상한        : 64000 (생각 토큰 포함)
입력 + 출력 상한 : 185000 / 200000
판정: 여유 15000 토큰
```

**결과 해석**:

- 첫 번째 경우는 같은 요청이 1M 창 모델(예: Claude Opus 5.5)에서는 넉넉하다는 뜻이다.
- 두 번째 경우는 같은 요청을 200k 창 모델(예: Claude Haiku 4.5)에 보내는 때다. 입력만으로 창을 넘어 요청 자체가 실패한다. 이때는 `max_tokens` 를 줄여도 소용이 없고 입력을 줄여야 한다.
- 세 번째 경우는 입력은 창 안에 있지만 출력 상한까지 더하면 넘친다. Claude 4.5 이후 모델은 요청을 받아들이고, 출력이 창 끝에 닿으면 `model_context_window_exceeded` 로 멈춘다. 더 이전 모델은 검증 오류를 돌려준다.
- 네 번째 경우는 여유가 15,000 토큰뿐이다. 다음 턴에 이번 응답이 대화 기록에 더해지면 곧 세 번째 경우가 된다. 컨텍스트 창은 한 번 계산하고 끝나는 값이 아니라 턴마다 다시 계산해야 하는 값이다.

### 레시피 2. 턴이 쌓일 때 입력이 늘어나는 모습과 생각 토큰의 차이 계산하기

**해결할 문제**: 같은 대화라도 모델에 따라 이전 턴의 생각 블록이 남기도 하고 빠지기도 한다(3.6절). 다섯 턴 동안 입력 토큰이 어떻게 달라지는지 숫자로 보고 싶다.

**방법**: 턴마다 사용자 메시지 2,000, 생각 4,000, 응답 본문 1,000 토큰을 쓴다고 가정한다. 시스템 프롬프트와 도구 정의는 20,000 토큰이다. 모두 예시 가정값이다. 셸 스크립트이므로 언어가 하나다.

```bash
#!/usr/bin/env bash
# turns.sh — 턴마다 입력이 어떻게 쌓이는지 계산합니다 (숫자는 예시 가정값)
system=20000   # 시스템 프롬프트와 도구 정의
user=2000      # 턴마다 사용자 메시지
think=4000     # 턴마다 생각 토큰
text=1000      # 턴마다 응답 본문
echo "턴, 입력(생각 유지 모델), 입력(생각 제거 모델)"
keep=0; strip=0
for n in 1 2 3 4 5; do
  in_keep=$((system + keep + user))
  in_strip=$((system + strip + user))
  echo "$n, $in_keep, $in_strip"
  keep=$((keep + user + think + text))    # 이전 생각이 기록에 남음
  strip=$((strip + user + text))          # 이전 생각은 API가 제거
done
echo "턴마다 출력 과금 토큰: $((think + text)) (생각 $think, 본문 $text)"
```

실행 결과:

```text
턴, 입력(생각 유지 모델), 입력(생각 제거 모델)
1, 22000, 22000
2, 29000, 25000
3, 36000, 28000
4, 43000, 31000
5, 50000, 34000
턴마다 출력 과금 토큰: 5000 (생각 4000, 본문 1000)
```

**결과 해석**:

- 두 열 모두 턴마다 입력이 늘어난다. 이전 턴 전체가 다음 요청의 입력이 되기 때문이다(3.3절).
- "생각 유지 모델" 열(예: Claude Opus 5.5, Claude Sonnet 5.5)은 턴마다 7,000씩 늘어난다. 이전 턴의 생각 4,000 토큰이 대화 기록으로 남기 때문이다.
- "생각 제거 모델" 열(예: Claude Haiku 4.5)은 턴마다 3,000씩만 늘어난다. API가 이전 턴의 생각을 자동으로 빼기 때문이다.
- 마지막 줄은 어느 모델이든 생각 4,000 토큰이 같은 턴의 출력 토큰으로 한 번 과금된다는 뜻이다. 화면에 본문 1,000 토큰어치만 보여도 출력 과금은 5,000 토큰이다.
- 생각 유지 모델에서는 다섯 번째 턴 입력 50,000 중 16,000이 이전 생각이다. 긴 에이전트 세션에서는 생각이 컨텍스트를 상당히 차지할 수 있으므로, 공식 문서 안내대로 생각을 평범한 대화 기록처럼 예산에 넣는다.

### 레시피 3. 토큰 계산 API로 OrderService 한 파일이 드는 토큰 추정하기

**해결할 문제**: 주문 API 저장소의 `OrderService` 를 Claude에게 보여 주고 리뷰를 맡기려 한다. `OrderService` 파일 하나가 입력 토큰을 얼마나 쓰는지 보내기 전에 알고 싶다.

**준비한 코드**: 공통 예제의 `com.example.order.OrderService` 이다. Spring 코드이므로 Java와 Kotlin을 나란히 둔다. 두 파일은 같은 기능(주문 생성, 취소, 부분 취소와 환불 요청)을 담았다.

Java (`OrderService.java`):

```java
package com.example.order;

import java.util.List;

// 주문 생성, 주문 취소, 부분 취소, 환불을 조율하는 애플리케이션 서비스
public class OrderService {

    private final OrderRepository orderRepository;
    private final PaymentClient paymentClient;

    public OrderService(OrderRepository orderRepository, PaymentClient paymentClient) {
        this.orderRepository = orderRepository;
        this.paymentClient = paymentClient;
    }

    public Order create(String customerId, List<OrderLine> lines) {
        Order order = Order.place(customerId, lines);
        orderRepository.save(order);
        return order;
    }

    public void cancel(long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("주문이 없습니다: " + orderId));
        order.cancel();                       // 배송 시작 뒤면 Order 가 예외를 던집니다
        paymentClient.refund(orderId, order.totalAmount());
        orderRepository.save(order);
    }

    public void partialCancel(long orderId, int lineNo, int quantity) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("주문이 없습니다: " + orderId));
        long refundAmount = order.partialCancel(lineNo, quantity);
        paymentClient.refund(orderId, refundAmount);
        orderRepository.save(order);
    }
}
```

Kotlin (`OrderService.kt`):

```kotlin
package com.example.order

// 주문 생성, 주문 취소, 부분 취소, 환불을 조율하는 애플리케이션 서비스
class OrderService(
    private val orderRepository: OrderRepository,
    private val paymentClient: PaymentClient,
) {
    fun create(customerId: String, lines: List<OrderLine>): Order =
        Order.place(customerId, lines).also { orderRepository.save(it) }

    fun cancel(orderId: Long) {
        val order = orderRepository.findById(orderId)
            ?: throw IllegalArgumentException("주문이 없습니다: $orderId")
        order.cancel()                        // 배송 시작 뒤면 Order 가 예외를 던집니다
        paymentClient.refund(orderId, order.totalAmount())
        orderRepository.save(order)
    }

    fun partialCancel(orderId: Long, lineNo: Int, quantity: Int) {
        val order = orderRepository.findById(orderId)
            ?: throw IllegalArgumentException("주문이 없습니다: $orderId")
        val refundAmount = order.partialCancel(lineNo, quantity)
        paymentClient.refund(orderId, refundAmount)
        orderRepository.save(order)
    }
}
```

**1단계: 글자 수 먼저 보기 (실제 실행)**. 글자 수는 토큰 수가 아니지만 두 파일의 크기 차이를 가늠하는 데 쓴다.

```bash
wc -l OrderService.java OrderService.kt   # 줄 수
wc -m OrderService.java OrderService.kt   # 문자 수
wc -c OrderService.java OrderService.kt   # 바이트 수
```

실행 결과:

```text
      37 OrderService.java
      26 OrderService.kt
      63 total
    1346 OrderService.java
    1014 OrderService.kt
    2360 total
    1458 OrderService.java
    1126 OrderService.kt
    2584 total
```

결과 해석: Kotlin 파일이 줄 수와 문자 수 모두 약 4분의 3 크기다. 문자 수(1346)와 바이트 수(1458)가 다른 이유는 한글 주석과 문자열이 UTF-8에서 글자당 여러 바이트를 쓰기 때문이다. 하지만 줄 수와 문자 수로 토큰 수를 단정하면 안 된다. 4장에서 다룬 것처럼 토큰 수는 토크나이저가 정한다. 공식 문서는 Claude Opus 4.7 이후 모델의 토크나이저가 같은 텍스트에서 이전 모델보다 대략 30퍼센트 많은 토큰을 만든다고 적었다. 같은 파일도 모델에 따라 토큰 수가 다르다.

**2단계: 토큰 계산 요청 본문 만들기 (실제 실행)**. **토큰 계산 API**(token counting API: 메시지를 실제로 보내기 전에 입력 토큰 수를 알려 주는 엔드포인트 `/v1/messages/count_tokens`)는 Messages API와 같은 구조의 입력을 받는다. `jq` 로 파일 내용을 메시지에 넣은 요청 본문을 만든다.

```bash
jq -n --rawfile src OrderService.java '{
  model: "claude-opus-5-5",
  system: "당신은 Spring 코드 리뷰어입니다.",
  messages: [{role: "user", content: ("다음 코드의 취소 흐름에서 빠진 예외 처리를 찾아 주세요.\n\n" + $src)}]
}' > count-request.json

wc -c count-request.json
jq '{model, system, first_message_head: (.messages[0].content[0:60])}' count-request.json
```

실행 결과:

```text
    1748 count-request.json
{
  "model": "claude-opus-5-5",
  "system": "당신은 Spring 코드 리뷰어입니다.",
  "first_message_head": "다음 코드의 취소 흐름에서 빠진 예외 처리를 찾아 주세요.\n\npackage com.example.order;"
}
```

결과 해석: 요청 본문에 모델 이름, 시스템 프롬프트, 지시와 파일 내용을 합친 사용자 메시지가 들어갔다. 토큰 계산 API에는 시스템 프롬프트와 도구 정의도 함께 넣어야 실제 요청과 같은 수가 나온다. 컨텍스트 창은 파일만이 아니라 요청 전체로 차기 때문이다.

**3단계: 토큰 계산 API 호출 (실행하지 않음, 예시)**. 공식 문서의 cURL 예시 형식을 따랐다. 헤더 `anthropic-version` 값은 2026-11-14 공식 문서 예시에 적힌 값이다.

```bash
curl https://api.anthropic.com/v1/messages/count_tokens \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "content-type: application/json" \
  -H "anthropic-version: 2026-10-21" \
  -d @count-request.json
```

실행 결과 (예시, 공식 문서 기준 재구성). 응답 형식은 공식 문서와 같고 숫자는 예시다.

```json
{ "input_tokens": 612 }
```

같은 요청을 Java 코드로 보내려면 공식 Java SDK를 쓴다. 아래 Java 코드는 공식 문서의 Java 예시에 주문 API 내용을 넣은 것이다. Kotlin에서는 같은 Java SDK를 그대로 호출할 수 있어 Kotlin 판도 함께 둔다. Kotlin 판은 공식 문서에 없는 작성자의 옮김이며 실행하지 않았다.

Java:

```java
import com.anthropic.models.messages.MessageCountTokensParams;
import com.anthropic.models.messages.MessageTokensCount;
// AnthropicClient, AnthropicOkHttpClient, Model 의 import 는 (생략)

import java.nio.file.Files;
import java.nio.file.Path;

public class CountOrderServiceTokens {
    public static void main(String[] args) throws Exception {
        AnthropicClient client = AnthropicOkHttpClient.fromEnv();   // ANTHROPIC_API_KEY 환경 변수를 읽음
        String source = Files.readString(Path.of("OrderService.java"));

        MessageCountTokensParams params = MessageCountTokensParams.builder()
            .model(Model.CLAUDE_OPUS_5_5)
            .system("당신은 Spring 코드 리뷰어입니다.")
            .addUserMessage("다음 코드의 취소 흐름에서 빠진 예외 처리를 찾아 주세요.\n\n" + source)
            .build();

        MessageTokensCount count = client.messages().countTokens(params);
        System.out.println(count);   // 입력 토큰 수가 담긴 객체
    }
}
```

Kotlin:

```kotlin
import com.anthropic.models.messages.MessageCountTokensParams
// AnthropicOkHttpClient, Model 의 import 는 (생략)
import java.nio.file.Files
import java.nio.file.Path

fun main() {
    val client = AnthropicOkHttpClient.fromEnv()   // ANTHROPIC_API_KEY 환경 변수를 읽음
    val source = Files.readString(Path.of("OrderService.kt"))

    val params = MessageCountTokensParams.builder()
        .model(Model.CLAUDE_OPUS_5_5)
        .system("당신은 Spring 코드 리뷰어입니다.")
        .addUserMessage("다음 코드의 취소 흐름에서 빠진 예외 처리를 찾아 주세요.\n\n$source")
        .build()

    val count = client.messages().countTokens(params)
    println(count)   // 입력 토큰 수가 담긴 객체
}
```

**결과 해석**:

- 응답의 `input_tokens` 는 요청 전체의 입력 토큰 수다. 공식 문서는 `input_tokens` 값이 **추정치**(estimate)이며 실제 메시지를 만들 때와 조금 다를 수 있다고 적었다.
- 공식 문서는 Anthropic이 시스템 최적화를 위해 자동으로 더한 토큰이 계산에 들어갈 수 있지만, 더한 토큰은 과금하지 않는다고 적었다.
- 토큰 계산은 무료이지만 사용 등급별 분당 요청 수 제한이 있고, 메시지 생성과는 별도의 제한을 쓴다.
- 모델을 바꾸면 같은 파일도 다시 세야 한다. 공식 문서는 이전 모델에서 잰 토큰 수를 새 모델의 비용이나 컨텍스트 적합 판단에 다시 쓰지 말라고 적었다.
- Java 파일과 Kotlin 파일의 토큰 수 차이는 직접 세어 비교한다. 문자 수가 적다고 토큰 수가 같은 비율로 적다고 단정하지 않는다.

### 레시피 4. 응답의 usage 필드와 stop_reason 읽기

**해결할 문제**: 생각이 켜진 모델로 리뷰를 맡겼더니 답이 문장 중간에서 끊겼다. 응답 JSON에서 원인을 찾고 싶다.

**요청 (실행하지 않음, 예시)**. `max_tokens` 를 일부러 작게 잡은 요청이다. 형식은 공식 문서의 Messages API 예시를 따랐다. 셸과 JSON이므로 언어가 하나다.

```bash
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2026-10-21" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-opus-5-5",
    "max_tokens": 1024,
    "messages": [{"role": "user", "content": "OrderService 의 cancel 과 partialCancel 을 비교 리뷰해 주세요."}]
  }'
```

실행 결과 (예시, 공식 문서 기준 재구성). 필드 이름과 구조는 공식 문서의 응답 예시를 따랐고, 텍스트와 숫자는 예시다. `thinking` 필드가 빈 문자열인 이유는 예시 모델의 `display` 기본값이 `"omitted"` 이기 때문이다.

```json
{
  "type": "message",
  "role": "assistant",
  "content": [
    { "type": "thinking", "thinking": "", "signature": "EuYBCkQYAiJA..." },
    { "type": "text", "text": "두 메서드는 주문을 찾는 부분이 같지만, 환불 금액을 정하는 방식이 다릅니다. cancel 은" }
  ],
  "stop_reason": "max_tokens",
  "usage": {
    "input_tokens": 96,
    "output_tokens": 1024
  }
}
```

**결과 해석**:

- `stop_reason` 이 `max_tokens` 이다. 모델이 스스로 답을 마친 것(`end_turn`)이 아니라 출력 상한에 닿아 멈췄다는 뜻이다.
- `output_tokens` 가 `max_tokens` 와 같은 1024이다. 그런데 화면에 보이는 텍스트는 한 문장 남짓이다. 나머지 대부분은 비어 있게 돌아온 생각 블록이 쓴 토큰이다. 생각 토큰은 보이지 않아도 출력 토큰으로 과금되고 `max_tokens` 를 나눠 쓴다(3.5절).
- 해결은 `max_tokens` 를 생각과 본문이 모두 들어갈 만큼 올리는 것이다. 공식 문서 「Effort」는 Claude Opus 5.5 를 `xhigh` 나 `max` 노력 수준으로 쓸 때 큰 `max_tokens` 를 잡으라고 안내한다. 「Thinking」은 `max_tokens` 가 21,333 보다 크면 SDK가 HTTP 시간 초과를 막기 위해 **스트리밍**(streaming: 응답을 다 만든 뒤 한꺼번에 받지 않고 만들어지는 대로 조금씩 받는 방식)을 요구한다고 적었다.
- 다음 턴에 응답을 대화 기록으로 다시 보낼 때는 생각 블록을 서명째 그대로 보낸다. Claude Opus 5.5 는 이전 턴의 생각을 유지하는 모델이므로 생각 블록이 다음 요청의 입력 토큰에도 들어간다(3.6절).

### 레시피 5. Claude Code 세션에 컨텍스트 창 개념 적용하기

**해결할 문제**: Claude Code로 주문 API 저장소에서 오래 작업하려 한다. 이 장에서 배운 컨텍스트 창 개념이 어떤 설정과 이어지는지 확인하고 싶다.

**1단계: 버전과 압축 관련 옵션 확인 (실제 실행)**. 셸 명령이므로 언어가 하나다.

```bash
claude --version
claude --help | grep -A1 -- '--autocompact'
```

실행 결과:

```text
2.1.322 (Claude Code)
  --autocompact <auto|tokens>           Auto-compact window size (auto, or
                                        100k–1M tokens)
```

결과 해석: 작성 시점 Claude Code 버전은 2.1.322 이다. `--autocompact` 옵션은 자동 압축이 동작하는 창 크기를 정한다. 도움말은 값으로 `auto` 또는 100k 에서 1M 사이의 토큰 수를 받는다고 적었다. 1M 이라는 위쪽 끝이 오늘 배운 최신 모델의 컨텍스트 창 크기와 같다. 자동 압축의 기준값과 바꾸는 방법은 30장과 31장에서 다룬다.

**2단계: 세션 안에서 컨텍스트 들여다보기 (대화형이므로 실행하지 않음)**. Claude Code 공식 문서는 세션 안에서 `/context` 를 실행하면 범주별 컨텍스트 사용량과 최적화 제안을 실시간으로 보여 준다고 적었다. 어떤 `CLAUDE.md` 와 자동 메모리 파일이 실렸는지도 알려 준다. 화면을 읽는 법은 30장의 주제이므로 이 장에서는 명령 이름만 기억한다.

**3단계: 1M 창을 쓰지 않도록 고정하기 (설정 예시, 실행하지 않음)**. 회사 게이트웨이가 200k 토큰을 넘는 요청을 거부하는 환경이 있다. 이때 Claude Code 공식 문서 「Model configuration」은 `CLAUDE_CODE_DISABLE_1M_CONTEXT=1` 로 1M 창을 끄라고 안내한다. 또는 `CLAUDE_CODE_AUTO_COMPACT_WINDOW=200000` 으로 압축 경계를 200k 에 맞추라고 안내한다.

```bash
# 예시: 이 셸에서 시작하는 Claude Code 세션을 200K 창으로 다룸
export CLAUDE_CODE_DISABLE_1M_CONTEXT=1
claude
```

**결과 해석**: 공식 문서에 따르면 `CLAUDE_CODE_DISABLE_1M_CONTEXT=1` 을 설정하면 모델 선택 화면에서 `[1m]` 변형이 사라진다. 기본 1M 모델도 200K 창 모델로 다뤄진다. 자동 압축이 켜져 있으면 200K 경계에서 압축하고, 꺼져 있으면 200K 경계에서 컨텍스트 한계 오류로 멈춘다. 레시피 1의 두 번째 경우(입력이 창을 넘음)를 Claude Code가 압축으로 미리 막는 셈이다.

## 5. 버전 차이 박스

이 장의 차이는 Claude Code 버전보다 **모델 세대**(model generation)에서 생긴다. 아래 표는 2026-11-14 공식 문서에 모델 이름이나 버전이 명시된 항목만 모았다.

| 항목 | 이전 모델 | 이후 모델 | 근거 |
|---|---|---|---|
| 컨텍스트 창 | Claude Opus 4.5, Claude Sonnet 4.5, Claude Haiku 4.5 등: 200K | Claude Opus 4.6 이후, Claude Sonnet 4.6 이후, Claude Haiku 5.5, Fable 모델: 1M (기본값, 베타 헤더 불필요) | Context windows |
| 최대 출력 | 200K 창 모델: 64K (Claude Opus 4.1 등 더 이전 모델은 32K) | 1M 창 모델: 128K | Models overview |
| 입력과 `max_tokens` 의 합이 창을 넘을 때 | Claude 4.5 이전: 검증 오류 | Claude 4.5 이후: 요청을 받고 `model_context_window_exceeded` 로 멈춤 | Context windows |
| 이전 턴 생각 블록 | Claude Haiku 4.5 까지의 Haiku, 더 이전 Opus와 Sonnet: API가 자동 제거 | Claude Opus 4.5 이후 Opus, Claude Sonnet 4.6 이후 Sonnet, Claude Haiku 5.5, Fable 모델: 유지되어 입력으로 계산 | Thinking |
| 생각 설정 | Claude Opus 4.6, Claude Sonnet 4.6 까지: `budget_tokens` 로 생각 상한을 정하는 확장 생각 | Claude 5 이후: 적응형 생각이 기본으로 켜져 있고 `budget_tokens` 방식은 400 오류 | Thinking |
| 생각 표시 기본값 | Claude Opus 4.6, Claude Sonnet 4.6 이전: `"summarized"` | Claude Opus 4.7 이후 등 최신 모델: `"omitted"` | Thinking |
| 토크나이저 | Claude Sonnet 4.6 이전: 이전 토크나이저 | Claude Opus 4.7 이후: 같은 텍스트에서 대략 30퍼센트 많은 토큰 | Token counting, Pricing |
| 긴 컨텍스트 가격 | (없음) | Claude 4.6 이후 1M 창 모델은 전체 창을 표준 단가로 과금. Claude Haiku 5.5 만 100,000 토큰을 넘는 프롬프트에 더 높은 단가 | Pricing |

Claude Code 쪽에서 버전이 명시된 관련 항목은 압축 뒤 스킬 설명을 다시 싣는 동작이 v2.1.304 이상에서 동작한다는 것이다. 압축 뒤에 무엇이 남는지는 31장에서 다룬다.

## 6. 실무에서 쓰는 법과 자주 생기는 실수

### 6.1 실무에서 쓰는 법

**작업 전에 예산표를 적는다.** 레시피 1처럼 항목을 나눠 적는다. 고정 입력(시스템 프롬프트, 도구 정의, 프로젝트 규칙), 작업 입력(읽을 파일, 로그), 대화 기록, 출력 상한이 항목이다. 처음 숫자는 어림값이어도 된다. 실제 응답의 `usage` 값을 보고 고친다.

**생각을 대화 기록처럼 계산한다.** 최신 Claude 모델은 이전 턴의 생각을 유지한다. 긴 리뷰 세션이나 에이전트 작업에서는 생각이 대화 기록과 같은 속도로 컨텍스트를 채운다. 레시피 2의 숫자가 그 차이다.

**`max_tokens` 는 넉넉하게, 노력 수준으로 양을 조절한다.** `max_tokens` 는 넘으면 잘리는 엄격한 한도다. 비용을 줄이고 싶다면 `max_tokens` 를 작게 잡아 답을 자르기보다 노력 수준을 낮추는 쪽이 공식 문서가 권하는 방법이다. 공식 문서 「Thinking」은 두 경우를 구분한다. 비용과 지연을 줄이려면 먼저 노력 수준을 낮춘다. 지출에 엄격한 상한이 필요하면 `max_tokens` 를 쓴다. 노력 수준은 6장에서 다룬다.

**모델을 바꾸면 토큰을 다시 센다.** 토크나이저가 바뀐 모델에서는 같은 프롬프트도 토큰 수가 달라진다. 팀이 쓰는 프롬프트 템플릿과 문서의 토큰 수는 모델 전환 때 토큰 계산 API로 다시 잰다.

**창이 크다고 다 넣지 않는다.** 1M 창은 저장소 전체를 넣으라는 뜻이 아니다. 컨텍스트 부패 때문에 관련 없는 자료는 정확도를 떨어뜨린다. 리뷰라면 변경된 파일, 관련 테스트, 적용할 규칙, 재현 로그부터 넣는다. 고르는 기준은 27장과 28장에서 다룬다.

### 6.2 자주 생기는 실수

| 증상 | 원인 | 해결 |
|---|---|---|
| 화면의 답은 짧은데 출력 비용이 크게 나옴 | 생각 토큰이 출력 토큰으로 과금됨. 요약된 생각도 원래 생각 양으로 과금됨 | `usage.output_tokens` 로 확인하고, 단순한 작업은 노력 수준을 낮춤 |
| 답이 문장 중간에서 끊김 | `stop_reason` 이 `max_tokens`. 생각이 `max_tokens` 를 대부분 씀 | 생각과 본문이 모두 들어가게 `max_tokens` 를 올림. 큰 값이면 스트리밍 사용 |
| "prompt is too long" 400 오류 | 입력만으로 컨텍스트 창을 넘음 | 입력을 줄임. `max_tokens` 를 줄여도 해결되지 않음. 압축이나 요약을 씀 |
| 응답이 `model_context_window_exceeded` 로 멈춤 | 입력과 출력의 합이 창 끝에 닿음 | 응답을 잘린 것으로 다루고, 입력을 줄이거나 이어서 받음 |
| 이전 대화를 다시 보내는 비용을 계산에서 뺌 | 이전 턴이 공짜 기억이라고 생각함 | 매 요청의 입력에 이전 턴 전체가 들어간다고 계산함 |
| 프롬프트 캐싱을 켰으니 창에 여유가 생긴다고 생각함 | 캐시가 토큰을 창에서 빼 준다고 오해함 | 캐시는 가격만 바꾸고, 캐시된 토큰도 창을 차지함 |
| 다른 모델에서 잰 토큰 수로 새 모델 비용을 예상함 | 토크나이저가 모델마다 다름 | 바꿀 모델의 ID로 토큰 계산 API를 다시 호출함 |
| 도구 결과를 돌려보낼 때 생각 블록을 지우거나 고침 | 생각 블록이 필요 없다고 생각함 | 도구 호출에 딸린 생각 블록을 서명째 그대로 돌려보냄 |

## 7. 이해 확인

1. 컨텍스트 창과 학습 데이터는 어떻게 다른가?
   - 정답: 학습 데이터는 모델을 만들 때 한 번 쓴 거대한 자료이고, 컨텍스트 창은 요청을 보낼 때마다 새로 채우는 작업 기억이다. 공식 문서는 컨텍스트 창을 응답 자신을 포함해 모델이 응답을 만들 때 참고할 수 있는 모든 텍스트라고 정의한다.
2. 한 요청에서 컨텍스트 창을 차지하는 항목을 모두 말해 보자.
   - 정답: 시스템 프롬프트, `messages` 안의 모든 메시지(도구 결과, 이미지, 문서 포함), 도구 정의, 그리고 이번 턴의 출력(생각 포함)이다. 프롬프트 캐싱을 써도 캐시된 입력은 창을 차지한다.
3. Claude Opus 5.5 로 응답 본문 1,000 토큰짜리 답을 받았는데 `output_tokens` 가 5,000 이었다. 나머지 4,000은 무엇이고 어떻게 과금되는가?
   - 정답: 생각 토큰이다. 생각 텍스트가 비어 있게 돌아와도(`display` 가 `"omitted"`) 생각 토큰은 출력 토큰으로 과금되고 `max_tokens` 를 나눠 쓴다.
4. 같은 대화를 Claude Sonnet 5.5 와 Claude Haiku 4.5 로 이어 갈 때, 세 번째 턴 입력에서 다른 점은 무엇인가?
   - 정답: Claude Sonnet 5.5 는 이전 턴의 생각 블록을 유지하는 모델이다. 첫째, 둘째 턴의 생각이 입력 토큰으로 들어가고 창을 차지한다. Claude Haiku 4.5 는 API가 이전 턴의 생각을 자동으로 제거하므로 들어가지 않는다.
5. 200K 창 모델에 입력 161,000 토큰, `max_tokens` 64,000 으로 요청했다. Claude 4.5 이후 모델이라면 어떻게 되는가? 입력이 210,000 이라면 어떻게 되는가?
   - 정답: 입력이 창 안에 있으므로 요청은 받아들여진다. 생성 중 창 끝에 닿으면 `stop_reason: "model_context_window_exceeded"` 로 멈춘다. 입력이 210,000 이면 입력만으로 창을 넘으므로 400 `invalid_request_error` ("prompt is too long")가 된다.
6. Claude Code 세션에서 아무 말도 하기 전에 이미 컨텍스트 창에 들어 있는 것은 무엇인가?
   - 정답: Claude Code 공식 문서에 따르면 `CLAUDE.md`, 자동 메모리, MCP 도구 이름, 스킬 설명이 실린다. 모두 첫 요청의 입력 토큰이다.

## 8. 오늘의 정리

- 컨텍스트 창은 모델이 응답 하나를 만들 때 참고하는 모든 텍스트이며, 만들어 내는 응답도 포함한다. 모델의 작업 기억이고 학습 데이터와 다르다.
- 입력 토큰은 시스템 프롬프트, 도구 정의, 이전 턴 전체, 이번 메시지다. 대화가 이어질수록 입력이 쌓인다.
- 출력 토큰은 응답 본문, 도구 호출, 생각을 모두 포함하고 `max_tokens` 가 엄격한 상한이다.
- 생각 토큰(커리큘럼의 "추론 토큰")은 보이지 않아도 출력 토큰으로 과금된다. 최신 모델은 이전 턴의 생각을 유지하므로 다음 턴의 입력도 늘린다.
- 입력이 창을 넘으면 400 오류이고, 출력이 창 끝에 닿으면 `model_context_window_exceeded` 로 잘린다. 보내기 전에 토큰 계산 API로 추정한다.
- 창이 크다고 많이 넣을수록 좋은 것은 아니다. 컨텍스트 부패 때문에 무엇을 넣을지 고르는 일이 중요하다.
- Claude Code 세션도 같은 정의를 따른다. 세션 시작 때 실리는 내용, 읽은 파일, 응답이 모두 컨텍스트 창을 채우고, Claude Code는 한계에 가까워지면 자동으로 압축한다.

## 9. 다음 장

- [6장](/tech-blog/post/0152-ai-model-selection-cost-effort/) — 모델 선택 기준 품질 비용 속도 컨텍스트 도구 사용
- 이 장에서 본 컨텍스트 창 크기, 최대 출력, 생각 토큰의 과금은 모델을 고르는 기준의 일부다. 다음 장에서는 품질, 비용, 속도, 컨텍스트 길이, 도구 사용 능력을 함께 놓고 모델 계열(Opus, Sonnet, Haiku, Fable)을 고르는 법을 다룬다. Claude Code의 `/model`, `/effort` 명령도 본다.

## 출처

- [Context windows (Claude API 공식 문서)](https://platform.claude.com/docs/en/build-with-claude/context-windows) — 컨텍스트 창의 정의와 작업 기억 설명, 컨텍스트 부패, 창을 차지하는 항목 목록, `usage` 의 세 입력 칸, 모델별 1M과 200k 창, 이미지와 PDF 600개 한도, 생각과 도구 사용 시 토큰 흐름, 넘침 동작, 압축과 컨텍스트 편집, 캐시된 토큰도 창을 차지한다는 근거
- [Thinking (Claude API 공식 문서)](https://platform.claude.com/docs/en/build-with-claude/thinking) — 생각 토큰이 출력으로 과금되고 `max_tokens` 에 포함된다는 점, `display` 의 `"summarized"` 와 `"omitted"` 및 모델별 기본값, 요약이 아닌 전체 생각으로 과금, 모델별 생각 설정 표, 이전 턴 생각 블록 유지 규칙, 서명, 최대 출력 표, 21,333 토큰 초과 시 스트리밍 요구의 근거
- [Token counting (Claude API 공식 문서)](https://platform.claude.com/docs/en/build-with-claude/token-counting) — 토큰 계산 엔드포인트, cURL과 Java 예시, 응답 형식, 추정치라는 점, 시스템 추가 토큰 비과금, 무료와 별도 속도 제한, 새 토크나이저의 약 30퍼센트 증가, 이전 턴 생각 블록의 계산 규칙
- [Models overview (Claude API 공식 문서)](https://platform.claude.com/docs/en/about-claude/models/overview) — 최신 모델 이름과 모델 ID, 모델별 컨텍스트 창과 최대 출력, 1M 토큰과 200k 토큰의 단어 수 환산, 생각과 기본 노력 수준 표 (확인일 2026-11-14)
- [Pricing (Claude API 공식 문서)](https://platform.claude.com/docs/en/about-claude/pricing) — 긴 컨텍스트 표준 단가와 Claude Haiku 5.5 의 100,000 토큰 초과 단가, 새 토크나이저 설명
- [Handling stop reasons (Claude API 공식 문서)](https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons) — `stop_reason` 값 목록, `max_tokens` 와 `model_context_window_exceeded` 의 의미와 대응, 응답의 `usage` 예시 구조
- [Effort (Claude API 공식 문서)](https://platform.claude.com/docs/en/build-with-claude/effort) — 높은 노력 수준에서 큰 `max_tokens` 를 잡으라는 안내
- [Explore the context window (Claude Code 공식 문서)](https://code.claude.com/docs/en/context-window) — Claude Code 컨텍스트 창이 담는 내용, 세션 시작 때 실리는 항목, 서브에이전트와 압축, 1M 창 지원 모델("If you need a larger window" 대목), `/context` 명령, 스킬 설명 재주입 v2.1.304 의 근거
- [Model configuration (Claude Code 공식 문서)](https://code.claude.com/docs/en/model-config) — 기본 1M 창 모델과 `[1m]` 변형, `CLAUDE_CODE_DISABLE_1M_CONTEXT`, `CLAUDE_CODE_AUTO_COMPACT_WINDOW` 의 근거
- `claude --version`, `claude --help` 실행 결과 (작성자 환경, 2026-11-14) — Claude Code 2.1.322 와 `--autocompact` 옵션 설명의 근거

## 용어 정의

> 본문에 처음 나온 순서대로 정리했다. 정의 안에서 새로 등장한 용어는 끌어들인 항목 바로 아래에 들여 써서 추가했다. 새 용어가 더 나오지 않을 때까지 반복했다.

- **컨텍스트 창(context window, 컨텍스트 윈도우)** — 모델이 응답 하나를 만들 때 참고할 수 있는 모든 텍스트다. 만들어 내는 응답 자신도 포함한다. 모델의 작업 기억이다. 모델마다 담을 수 있는 토큰 수의 상한이 정해져 있다.
- **입력 토큰(input tokens)** — 시스템 프롬프트, 대화 기록, 도구 정의, 파일처럼 요청에 담아 보내는 모든 내용의 토큰이다. 응답의 `usage.input_tokens` 로 보고되며, 프롬프트 캐싱을 쓰면 캐시 읽기와 캐시 쓰기 칸으로 나뉘어 보고된다.
- **출력 토큰(output tokens)** — 모델이 이번 응답으로 생성한 토큰이다. 응답 본문, 도구 호출, 생각 블록이 모두 포함된다. `max_tokens` 가 상한이다.
- **생각 토큰(thinking tokens)** — 모델이 답하기 전에 문제를 풀어 보는 데 쓴 토큰이다. 이 과정의 커리큘럼에서 "추론 토큰"이라 부르는 것이고, 다른 회사 문서에서는 reasoning token이라고도 부른다. 출력 토큰으로 과금된다.
- **컨텍스트 부패(context rot)** — 컨텍스트에 든 토큰이 많아질수록 모델의 정확도와 회상 능력이 떨어지는 현상이다. Claude API 공식 문서가 쓰는 이름이다. 그래서 컨텍스트에 무엇을 넣을지 고르는 일이 중요하다.
- **에이전트 루프(agentic loop)** — AI 에이전트가 상황을 파악하고, 도구를 써서 행동하고, 결과를 확인하는 흐름이다. 작업이 끝날 때까지 되풀이한다. 8장에서 다룬다.
  - **AI 에이전트(AI agent)** — 목표를 받으면 스스로 단계를 정하고 도구를 호출하며 작업을 진행하는 AI 프로그램이다.
- **권한(permission)** — Claude Code가 파일 수정이나 명령 실행 같은 행동을 하기 전에 허락을 받는 규칙이다. 10장에서 다룬다.
- **토큰(token)** — 모델이 텍스트를 처리하는 작은 단위다. 단어 하나, 단어 일부, 기호 하나가 될 수 있다. 같은 텍스트도 토크나이저에 따라 토큰 수가 다르다.
- **토크나이저(tokenizer)** — 텍스트를 토큰으로 나누는 규칙과 도구다. Claude Opus 4.7 이후 모델은 이전 모델과 다른 토크나이저를 쓴다.
- **Messages API** — Claude에게 메시지 목록을 보내고 응답을 받는 Anthropic의 기본 API이다. 요청마다 지금까지의 대화를 모두 다시 보낸다.
  - **API(Application Programming Interface)** — 프로그램끼리 기능을 주고받기 위해 정해 둔 호출 방법과 형식이다.
- **JSON(JavaScript Object Notation)** — 이름과 값의 쌍을 중괄호와 대괄호로 묶어 데이터를 표현하는 텍스트 형식이다. Claude API의 요청과 응답이 JSON이다.
- **시스템 프롬프트(system prompt)** — 대화 전체에 적용할 역할과 규칙을 모델에게 알려 주는 지시문이다. Messages API에서는 `system` 필드에 넣는다. 요청마다 입력 토큰으로 계산된다.
- **도구 정의(tool definition)** — 모델이 호출할 수 있는 함수의 이름, 설명, 입력 형식을 적은 목록이다. Messages API에서는 `tools` 필드에 넣고, 요청마다 입력 토큰으로 계산된다.
- **턴(turn)** — 사용자 메시지 하나와 그에 대한 모델 응답 하나로 이루어진 대화의 한 차례다. 이번 턴의 출력은 다음 턴의 입력이 된다.
- **max_tokens** — 이번 응답으로 만들 수 있는 출력 토큰의 엄격한 상한이다. 생각 토큰도 포함한다. 닿으면 응답이 멈추고 `stop_reason` 이 `max_tokens` 가 된다.
- **프롬프트 캐싱(prompt caching)** — 요청의 앞부분이 이전 요청과 같으면 서버가 저장해 둔 처리 결과를 다시 쓴다. 비용과 시간을 줄이는 기능이다. 토큰의 가격을 바꿀 뿐 컨텍스트 창에서 빼 주지는 않는다. 32장에서 다룬다.
- **유니코드(Unicode)** — 세계의 문자에 고유 번호를 붙인 국제 표준 문자 집합이다. 한글, 영문, 기호가 모두 들어 있다.
- **생각(thinking)** — 모델이 최종 답을 내기 전에 자기 말로 문제를 다시 읽고, 방법을 시도하고, 중간 결과를 점검하는 과정이다. 응답에서는 `thinking` 블록으로 본문보다 먼저 온다.
- **적응형 생각(adaptive thinking)** — 요청의 난이도에 따라 생각할지, 얼마나 깊게 생각할지를 모델이 스스로 정하는 방식이다. 노력 수준이 생각의 정도를 조절한다. Claude 5 이후 모델의 기본 방식이다.
- **확장 생각(extended thinking)** — 이전 방식이다. `thinking.type` 을 `"enabled"` 로 두고 `budget_tokens` 로 생각 토큰 상한을 직접 정했다. 공식 문서는 Claude Opus 4.6 과 Claude Sonnet 4.6 에서 지원 중단 예정으로, 이후 모델에서는 받지 않는다고 적었다.
- **속도 제한(rate limit)** — 일정 시간 안에 보낼 수 있는 요청 수나 토큰 수의 상한이다. 사용 등급에 따라 다르다.
- **노력 수준(effort)** — 모델이 응답 전체에 들일 토큰과 작업량을 정하는 설정이다. 적응형 생각에서는 생각의 빈도와 깊이도 함께 조절한다. 6장에서 다룬다.
- **서명(signature)** — 생각 블록의 원래 내용을 암호화해 담은 필드다. API는 서명으로 생각 블록이 바뀌지 않았는지 검증한다. 생각 블록을 다시 보낼 때 고치지 않고 그대로 보내야 한다.
- **400 오류(HTTP 400 Bad Request)** — 서버가 요청 형식이나 내용이 잘못되어 처리할 수 없다고 알리는 응답이다. Claude API는 입력이 컨텍스트 창을 넘으면 `invalid_request_error` 종류의 400 오류를 돌려준다.
  - **HTTP 상태 코드(HTTP status code)** — 웹 서버가 요청 처리 결과를 세 자리 숫자로 알려 주는 값이다. 200번대는 성공, 400번대는 요청 쪽 문제, 500번대는 서버 쪽 문제를 뜻한다.
- **베타 헤더(beta header)** — 정식 출시 전 기능을 켜기 위해 API 요청에 붙이는 HTTP 헤더다. Claude API에서는 `anthropic-beta` 헤더에 기능 이름을 적다.
- **압축(compaction)** — 대화의 앞부분을 요약으로 바꿔 컨텍스트 창 한계를 넘어 대화를 이어 가게 하는 기능이다. Claude API의 서버 쪽 압축과 Claude Code의 자동 압축, `/compact` 명령이 있다.
- **컨텍스트 편집(context editing)** — 대화가 커질 때 오래된 도구 결과나 이전 턴의 생각 블록을 자동으로 지우는 기능이다. Claude API가 제공한다.
- **Claude Code** — Anthropic이 만든 AI 코딩 에이전트다. 터미널, IDE, 데스크톱, 웹에서 프로젝트 파일을 읽고 고치고 명령을 실행한다. 내부적으로 Claude API에 요청을 보낸다.
  - **IDE(Integrated Development Environment)** — 코드 편집, 실행, 디버깅을 한 화면에서 하는 개발 도구다. IntelliJ IDEA, VS Code가 예다.
- **CLAUDE.md** — 프로젝트 규칙과 지시를 적어 두면 Claude Code가 세션마다 읽는 마크다운 파일이다. 세션 시작 때부터 입력 토큰을 차지한다. 34장에서 다룬다.
- **자동 메모리(auto memory)** — Claude Code가 작업하면서 배운 내용을 스스로 파일에 적어 두는 기능이다. 다음 세션에 다시 읽는다. 35장에서 다룬다.
- **MCP(Model Context Protocol)** — AI 애플리케이션이 외부 도구와 데이터에 연결하는 표준 규약이다. 연결한 서버의 도구 이름이 세션 시작 때 컨텍스트에 실린다. 40장에서 다룬다.
- **스킬(skill)** — 특정 작업의 절차와 지시를 묶어 두고 필요할 때 불러 쓰는 Claude Code 확장 기능이다. 세션 시작 때는 설명만 실리고 본문은 쓸 때 실린다. 38장에서 다룬다.
- **서브에이전트(subagent)** — 주 대화와 분리된 자기 컨텍스트 창에서 작업하고 결과 요약만 돌려주는 보조 에이전트다. 36장에서 다룬다.
- **Spring** — Java와 Kotlin으로 서버 애플리케이션을 만들 때 쓰는 프레임워크와 관련 프로젝트의 묶음이다. 이 과정의 공통 예제인 주문 API 저장소가 Spring Boot를 쓴다.
  - **프레임워크(framework)** — 애플리케이션의 뼈대와 흐름을 미리 정해 두고 개발자가 정해진 자리에 코드를 채우게 하는 도구다.
  - **Spring Boot** — Spring 애플리케이션을 설정을 적게 하고 바로 실행할 수 있게 해 주는 Spring 프로젝트다.
- **UTF-8** — 유니코드 문자를 1바이트에서 4바이트로 저장하는 문자 인코딩이다. 영문자는 1바이트, 한글은 보통 3바이트를 쓴다.
  - **문자 인코딩(character encoding)** — 문자를 컴퓨터가 저장할 바이트로 바꾸는 규칙이다.
- **토큰 계산 API(token counting API)** — 메시지를 실제로 보내기 전에 입력 토큰 수를 알려 주는 Claude API 엔드포인트(`/v1/messages/count_tokens`)이다. 무료이며 결과는 추정치다.
  - **엔드포인트(endpoint)** — API에서 특정 기능을 맡는 주소 하나다.
- **jq** — 명령줄에서 JSON을 만들고, 고르고, 바꾸는 도구다. 레시피 3에서 파일 내용을 요청 본문에 넣는 데 썼다.
- **cURL** — 명령줄에서 HTTP 요청을 보내는 도구다. 공식 문서의 API 예시가 cURL 명령으로 적혀 있다.
- **SDK(Software Development Kit)** — 특정 서비스를 프로그램에서 쉽게 쓰도록 언어별로 만든 라이브러리 묶음이다. Anthropic은 Java SDK 등을 제공한다.
- **환경 변수(environment variable)** — 운영체제가 프로그램에 넘겨주는 이름과 값의 쌍이다. API 키나 설정 값을 코드 밖에서 정할 때 쓴다.
- **stop_reason** — Messages API 응답이 왜 멈췄는지 알려 주는 필드다. `end_turn`, `max_tokens`, `tool_use`, `model_context_window_exceeded` 등의 값이 있다.
- **스트리밍(streaming)** — 응답을 다 만든 뒤 한꺼번에 받지 않고 만들어지는 대로 조금씩 받는 방식이다. 긴 응답에서 연결 시간 초과를 막는다.
- **게이트웨이(LLM gateway)** — 회사와 모델 제공자 사이에서 요청을 중계하며 인증, 기록, 비용 관리를 맡는 서버다. 제공자보다 작은 컨텍스트 한도를 둘 수 있다.
