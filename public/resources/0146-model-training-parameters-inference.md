---
title: 모델은 무엇이고, 학습과 추론은 어떻게 다른가
description: >-
  모델을 구조와 파라미터로 나누어 살펴보고, 학습이 파라미터를 바꾸는 과정인 반면 추론은 학습된 값을 읽어 출력을 계산하는 과정이라는 차이를 Java와 Kotlin 예제로 확인한다. LLM의 사전 학습, 미세 조정, RLHF와 무상태 대화가 동작하는 방식도 함께 정리한다.
publishedAt: '2026-11-23'
updatedAt: '2026-12-17'
tags:
  - AI
  - 머신러닝
  - LLM
  - 모델
  - 학습
  - 추론
status: published
reviewedAt: '2026-12-17'
sources:
  - 'https://code.claude.com/docs/en/prompt-caching'
  - 'https://platform.claude.com/docs/en/build-with-claude/working-with-messages'
  - 'https://platform.claude.com/docs/en/about-claude/glossary'
  - 'https://platform.claude.com/docs/en/models/overview'
  - 'https://platform.claude.com/docs/en/build-with-claude/context-windows'
  - 'https://code.claude.com/docs/en/how-claude-code-works'
  - 'https://arxiv.org/abs/2204.05862'
---
# 모델은 무엇이고, 학습과 추론은 어떻게 다른가

> AI 실무 02 / 45, 파트 1. AI와 모델의 기초

## 0. 한눈에 보기

- **모델**(model: 입력을 받아 출력을 계산하는 구조와, 학습으로 정해진 숫자들의 묶음)은 "계산 방법"과 "숫자"로 이루어진다. 학습으로 정해지는 숫자를 **파라미터**(parameter: 학습하는 동안 컴퓨터가 고치는 모델 안의 숫자)라고 부른다.
- **학습**(training: 예측과 정답의 차이가 줄어들도록 파라미터를 고치는 과정)은 파라미터를 바꾼다. **추론**(inference: 학습이 끝난 모델에 새 입력을 넣어 출력을 얻는 과정)은 파라미터를 읽기만 한다.
- LLM은 세 단계를 거쳐 만들어진다. **사전 학습**(pretraining)은 방대한 글로 다음 토큰을 예측하게 한다. **미세 조정**(fine-tuning)은 추가 데이터로 더 다듬는다. **RLHF**(사람 피드백 강화 학습)는 사람이 매긴 순위로 더 나은 답을 내게 한다. 우리가 Claude를 쓰는 순간은 세 단계 학습이 모두 끝난 뒤의 추론이다.
- 모델은 학습한 시점까지의 글만 안다. 학습한 마지막 시점을 **지식 기준 시점**(knowledge cutoff: 모델의 지식이 가장 넓고 믿을 만한 마지막 날짜)이라고 부른다.
- **모델은 요청 사이에 아무것도 기억하지 않는다.** 대화가 이어지는 것처럼 보이는 이유는 프로그램이 요청마다 대화 전체를 다시 보내기 때문이다. Claude Code도 똑같이 동작한다. 모델이 기억하지 않는다는 사실은 9장(세션)과 33장(프롬프트 캐싱)의 전제다.
- 레시피 세 가지로 직접 확인한다.
  1. 작은 모델을 학습시켜 파라미터가 바뀌는 모습과, 추론에서는 파라미터가 그대로인 모습 보기
  2. 대화 전체를 다시 보내는 클라이언트와 새 메시지만 보내는 클라이언트 비교하기
  3. Claude Code가 대화를 이어 가는 방법을 명령 도움말과 저장 파일로 확인하기

## 1. 목표

이 장을 마치면 다음을 할 수 있다.

1. 모델, 파라미터, 학습, 추론이 각각 무엇인지 주문 서비스 예제로 설명할 수 있다.
2. 사전 학습, 미세 조정, RLHF, 추론의 차이를 "파라미터가 바뀌는가"라는 기준으로 구분할 수 있다.
3. 지식 기준 시점이 무엇이고, 실무에서 어떤 문제를 일으키는지 말할 수 있다.
4. 모델이 대화를 기억하지 않고 요청마다 전체 입력을 다시 받는다는 사실을 코드와 공식 문서로 보여 줄 수 있다.

원전 대응: 이 장은 Claude Code 101 학습 목표에 직접 대응하지 않는다. 8~10장에서 원전 학습 목표를 다룬다. 목표는 "Understand how the agentic loop, context window, tools, and permissions work together"(에이전트 루프, 컨텍스트 창, 도구, 권한이 어떻게 함께 동작하는지 이해하기)다. 이 장은 원전 학습 목표의 바탕 지식이다.

## 2. 먼저 알아둘 것

1장에서 AI, 머신러닝, 생성형 AI, LLM의 포함 관계를 보았다. 그리고 머신러닝은 "사람이 규칙을 쓰는 대신 데이터에서 규칙을 찾는다"고 했다. 이 장은 "찾은 규칙이 어디에, 어떤 모양으로 저장되는가"와 "저장된 규칙을 쓸 때 무슨 일이 일어나는가"를 다룬다.

백엔드 개발자에게 익숙한 비유로 시작해 보자. Spring 애플리케이션은 두 시점이 분명히 나뉜다.

| 시점 | Spring 애플리케이션 | 모델 |
|---|---|---|
| 만드는 시점 | 소스 코드를 컴파일하고 빌드해 실행 파일(jar)을 만든다 | 데이터로 학습해 파라미터를 정한다 |
| 쓰는 시점 | 실행 파일이 요청을 받아 응답한다. 요청을 처리하는 동안 jar 안의 코드는 바뀌지 않는다 | 모델이 입력을 받아 출력을 계산한다. 계산하는 동안 파라미터는 바뀌지 않는다 |

비유에는 한계가 있다. 컴파일은 사람이 쓴 규칙을 옮기는 일이고, 학습은 데이터에서 규칙을 찾는 일이다. 다만 "만드는 시점과 쓰는 시점이 나뉘고, 쓰는 시점에는 만들어진 것이 바뀌지 않는다"는 점은 같다.

한 가지 더 비유하면, 잘 만든 REST API 서버는 **무상태**(stateless: 서버가 요청과 요청 사이에 클라이언트의 정보를 기억하지 않아, 요청 하나에 필요한 정보가 모두 담겨 와야 하는 성질)로 설계한다. 로그인 상태도 서버 메모리가 아니라 요청마다 실어 보내는 인증 토큰으로 확인한다. LLM API도 무상태다. 3.6절에서 자세히 본다.

## 3. 핵심 개념

### 3.1 모델은 구조와 파라미터의 묶음이다

모델은 두 부분으로 이루어진다.

- **구조**: 입력을 어떤 순서로 어떻게 계산할지 정한 틀이다. 예를 들어 "입력에 숫자 하나를 곱하고 다른 숫자 하나를 더한다"는 틀이다.
- **파라미터**: 틀 안에 들어가는 숫자들이다. "곱할 숫자"와 "더할 숫자"가 파라미터다.

레시피 1에서 쓸 모델을 예로 들어 보자. 하루 주문 건수로 결제 서버의 평균 응답 시간을 예측하는 모델이다.

```text
응답 시간 = w × 주문 건수 + b
```

`w × 주문 건수 + b` 라는 식이 구조다. `w` 와 `b` 가 파라미터다. 같은 구조라도 `w` 와 `b` 가 다르면 전혀 다른 예측을 낸다. 학습이 끝나기 전에는 `w` 와 `b` 를 모른다. 학습이 과거 기록을 보고 `w` 와 `b` 를 정한다.

LLM도 원리는 같다. 구조는 3장에서 다룰 Transformer라는 신경망이고, 파라미터는 신경망 연결마다 붙은 **가중치**(weight: 어떤 입력이 결과에 얼마나 영향을 주는지 나타내는 파라미터)들이다. 차이는 개수다. 레시피 1의 모델은 파라미터가 2개다. Anthropic 용어집은 LLM을 "AI language models with many parameters"(파라미터가 많은 AI 언어 모델)라고 설명한다. Anthropic은 Claude 모델의 정확한 파라미터 수를 모델 문서에 공개하지 않는다. 그래서 이 장도 숫자를 적지 않는다.

파라미터에 대해 꼭 기억할 점이 있다. **파라미터는 지식을 문장으로 저장하지 않는다.** "Spring Boot는 Java 프레임워크다"라는 문장이 어딘가에 들어 있지 않다. 수많은 숫자가 함께 작용해서 "Spring Boot는 Java 프레임워크다" 문장을 만들 확률이 높아지도록 조정되어 있을 뿐이다. 그래서 모델에서 특정 지식 하나만 지우거나 고치는 일은 데이터베이스 행 하나를 고치는 일처럼 간단하지 않다.

### 3.2 학습: 파라미터를 고치는 과정

학습은 다음 고리를 아주 많이 반복한다.

```mermaid
flowchart LR
    D["학습 데이터에서<br/>사례 꺼내기"] --> P["지금 파라미터로<br/>예측하기"]
    P --> L["예측과 정답의 차이<br/>(손실) 계산하기"]
    L --> U["손실이 줄어드는 쪽으로<br/>파라미터를 조금 고치기"]
    U --> D
```

다이어그램 설명: 학습 데이터에서 사례를 꺼내 지금의 파라미터로 예측한다. 예측과 정답의 차이를 **손실**(loss: 모델의 예측이 정답과 얼마나 다른지 나타내는 값. 작을수록 잘 맞힘)로 계산한다. 손실이 줄어드는 방향으로 파라미터를 조금 옮긴다. 다시 사례를 꺼내 같은 일을 한다. [1장](/tech-blog/post/0144-ai-machine-learning-generative-ai-llm/) 레시피 2에서 본 **경사 하강법**(gradient descent: 손실이 줄어드는 방향으로 파라미터를 조금씩 옮기기를 반복하는 학습 방법)이 가장 대표적인 방법이다.

학습에는 사람이 정하는 설정도 있다. 한 번에 파라미터를 얼마나 옮길지 정하는 **학습률**(learning rate: 경사 하강법에서 파라미터를 한 번에 옮기는 크기), 데이터를 몇 바퀴 볼지 정하는 반복 횟수 같은 값이다. 학습 과정이 정하는 파라미터와 구분해서 **하이퍼파라미터**(hyperparameter: 학습 방식을 정하기 위해 사람이 학습 전에 정하는 설정값)라고 부른다.

| 구분 | 누가 정하나 | 언제 정하나 | 레시피 1의 예 |
|---|---|---|---|
| 파라미터 | 학습 과정 | 학습하는 동안 계속 바뀜 | `w`, `b` |
| 하이퍼파라미터 | 사람 | 학습 전 | 학습률 `0.05`, 반복 횟수 `5000` |
| 입력(프롬프트) | 사용자 | 추론할 때마다 | 주문 건수 `6`, `7`, `8` |

### 3.3 LLM이 만들어지는 세 단계

Claude 같은 LLM은 한 번의 학습으로 만들어지지 않는다. Anthropic 용어집은 세 가지 학습을 설명한다.

```mermaid
flowchart LR
    A["사전 학습<br/>방대한 글로<br/>다음 단어 예측"] --> B["미세 조정<br/>추가 데이터로<br/>더 학습"]
    B --> C["RLHF<br/>사람이 매긴 순위로<br/>선호되는 답을 내게 학습"]
    C --> M["배포된 모델<br/>(예: Claude Opus 5.5)"]
    M --> I["추론<br/>사용자 요청마다<br/>파라미터는 그대로"]
```

다이어그램 설명: 왼쪽 세 단계는 모두 파라미터를 바꾸는 학습이고, 모델을 만드는 회사가 한다. 세 단계를 거친 모델이 배포되면 사용자는 추론만 한다. 사용자가 요청을 보낼 때 파라미터는 바뀌지 않는다.

**사전 학습**(pretraining: 정답 표시가 없는 방대한 글로 언어 모델을 처음 학습시키는 과정). Anthropic 용어집은 사전 학습을 다음처럼 정의한다.

> "the initial process of training language models on a large unlabeled corpus of text"

> 풀이: 정답 표시가 없는 큰 글 모음으로 언어 모델을 처음 학습시키는 과정이다.

Claude의 경우 앞 글을 보고 다음 단어를 예측하도록 학습한다(1장에서 다룸). 같은 항목은 사전 학습만 마친 모델이 "not inherently good at answering questions or following instructions"(원래부터 질문에 답하거나 지시를 따르는 데 능숙하지는 않다)라고 적었다. 다음 단어를 잘 맞히는 일과 사람의 질문에 쓸모 있게 답하는 일은 다른 능력이기 때문이다.

**미세 조정**(fine-tuning: 사전 학습한 모델을 추가 데이터로 더 학습시켜 특정 작업이나 형식에 맞추는 과정). Anthropic 용어집은 미세 조정을 다음처럼 정의한다.

> "further training a pretrained language model using additional data"

> 풀이: 사전 학습한 언어 모델을 추가 데이터로 더 학습시키는 것이다.

미세 조정한 모델은 추가 데이터의 패턴과 특성을 따라 하기 시작한다. 같은 항목은 Claude가 "not a bare language model"(날것의 언어 모델이 아니다)이며 이미 도움이 되는 비서로 미세 조정되었다고 적었다. 또 Claude API는 현재 사용자에게 미세 조정 기능을 제공하지 않는다고 적었다.

**RLHF**(Reinforcement Learning from Human Feedback, 사람 피드백 강화 학습: 사람이 여러 답변에 매긴 순위를 바탕으로 더 선호되는 답을 내도록 모델을 훈련하는 기법). Anthropic 용어집에 따르면 사람의 피드백은 두 개 이상의 예시 글에 순위를 매기는 방식으로 주어진다. 그리고 **강화 학습**(reinforcement learning: 행동의 결과로 받은 보상이 커지는 쪽으로 행동 방식을 고쳐 가는 학습 방법) 과정이 순위가 높은 답과 비슷한 출력을 선호하도록 모델을 이끈다. 용어집은 Claude가 더 도움이 되는 비서가 되도록 RLHF로 훈련되었다고 적었다.

세 단계를 "파라미터가 바뀌는가"로 정리하면 다음과 같다.

| 단계 | 파라미터 변경 | 누가 하나 | 무엇을 배우나 |
|---|---|---|---|
| 사전 학습 | 바뀜 | 모델 제작사 | 방대한 글에서 다음 단어 예측. 언어, 사실, 코드의 패턴 |
| 미세 조정 | 바뀜 | 모델 제작사 (일부 서비스는 사용자도 가능) | 특정 작업, 형식, 도움이 되는 비서의 말투 |
| RLHF | 바뀜 | 모델 제작사 | 사람이 더 선호하는 답 |
| 추론 | **바뀌지 않음** | 사용자 (API 호출, 채팅, Claude Code) | 아무것도 배우지 않음. 입력에 대한 출력만 계산 |

### 3.4 추론: 파라미터를 읽기만 하는 계산

우리가 Claude Code에 "이 테스트가 왜 실패하는지 봐 줘"라고 입력하는 순간은 추론이다. Claude Code가 입력을 API 요청으로 만들어 보내고, 모델이 파라미터를 읽어 출력 토큰을 계산하고, 응답이 돌아온다. 이 과정에서 모델의 파라미터는 한 개도 바뀌지 않는다.

추론에서 흔한 오해가 생긴다. "대화에 사내 문서를 붙여 넣었으니 모델이 붙여 넣은 문서를 배웠다"는 생각이다. 문서를 붙여 넣는 일은 "이번 요청의 입력을 늘리는 일"이다. 파라미터를 바꾸는 학습이 아니다. 다음 요청에 문서가 다시 들어가지 않으면 모델은 문서 내용을 쓸 수 없다.

Anthropic 용어집은 학습과 입력의 차이를 컨텍스트 창 항목에서 설명한다. 컨텍스트 창은 다음과 같다.

> "different from the large corpus of data the language model was trained on, and instead represents a 'working memory' for the model"

> 풀이: 언어 모델이 학습한 방대한 데이터와 다르며, 모델의 '작업 기억'에 해당한다.

학습으로 파라미터에 새겨진 것이 오래가는 지식이라면, 요청에 담아 보낸 입력은 한 요청 동안만 쓰는 작업 기억이다. **컨텍스트 창**(context window: 모델이 응답을 만들 때 참고할 수 있는 입력과 출력 전체의 범위)의 정의와 크기는 5장에서 자세히 다룬다.

| 하고 싶은 일 | 실제로 일어나는 일 | 파라미터 변경 |
|---|---|---|
| 대화에 사내 문서를 붙여 넣기 | 이번 요청의 입력이 늘어남 | 없음 |
| `CLAUDE.md` 에 팀 규칙 적기 | Claude Code가 세션마다 규칙을 입력에 넣어 보냄(34장에서 다룸) | 없음 |
| 모델을 사내 데이터로 다시 학습하기 | 미세 조정 | 있음. 다만 Claude API는 현재 사용자에게 제공하지 않음 |

### 3.5 지식 기준 시점

모델은 학습 데이터에 들어 있던 내용만 안다. 학습 데이터를 모은 마지막 시점 이후의 일은 파라미터에 들어 있지 않다. Anthropic 모델 개요 문서는 모델마다 두 날짜를 적는다.

- **Reliable knowledge cutoff**(믿을 만한 지식 기준 시점): 문서는 "The date through which the model's knowledge is most extensive and reliable"(모델의 지식이 가장 넓고 믿을 만한 마지막 날짜)라고 설명한다.
- **Training data cutoff**(학습 데이터 기준 시점): 문서는 학습에 쓴 데이터의 더 넓은 범위라고 설명한다.

확인일(2026-11-14) 기준 최신 모델 네 개(Claude Fable 5.2, Claude Opus 5.5, Claude Sonnet 5.5, Claude Haiku 5.5)의 두 날짜는 모두 2026년 6월이다.

실무에서 지식 기준 시점은 다음 문제를 일으킨다.

- 기준 시점 뒤에 나온 라이브러리 버전, 새 API, 바뀐 설정 키를 모델이 모른다. 모르면서도 그럴듯한 옛 정보로 답할 수 있다.
- 회사 내부 코드, 사내 위키, 오늘 들어온 장애 로그는 처음부터 학습 데이터에 없다.

해결 방법은 모델을 다시 학습시키는 일이 아니다. 필요한 정보를 입력에 넣어 준다. 공식 문서를 찾아 붙여 넣거나, Claude Code처럼 파일을 읽고 웹을 검색하는 도구를 쓰는 모델에게 직접 찾게 한다. Anthropic 용어집의 RAG 항목도 외부 지식을 실행 시점에 찾아 컨텍스트 창에 넣으면 모델이 학습 데이터 너머의 정보를 쓸 수 있다고 설명한다. 검색해서 넣는 방법은 후속 단계에서 다룬다.

### 3.6 모델은 요청 사이에 아무것도 기억하지 않는다

모델이 대화를 기억하지 않는다면 대화는 어떻게 이어질까. 이어 가는 쪽은 모델이 아니라 클라이언트다. 이 장의 핵심 사실이다. Claude Code 공식 문서 「How Claude Code uses prompt caching」의 "How the cache is organized" 절은 다음처럼 적었다.

> "Each time you send a message in Claude Code, it makes a new API request. The model doesn't remember anything between requests, so Claude Code re-sends the full context: the system prompt, your project context, every prior message and tool result, and your new message."

우리말로 풀면 다음과 같다. "Claude Code에서 메시지를 보낼 때마다 새 API 요청이 만들어진다. 모델은 요청 사이에 아무것도 기억하지 않는다. 그래서 Claude Code는 전체 컨텍스트를 다시 보낸다. 시스템 프롬프트, 프로젝트 컨텍스트, 앞선 모든 메시지와 도구 결과, 그리고 새 메시지다."

Claude API 문서 「Using the Messages API」도 같은 사실을 API 쪽에서 적었다.

> "The Messages API is stateless, which means that you always send the full conversational history to the API."

우리말로 풀면 "Messages API는 무상태이므로, 항상 대화 기록 전체를 API에 보낸다"는 뜻이다.

```mermaid
sequenceDiagram
    participant U as 사용자
    participant C as 클라이언트 (채팅 앱, Claude Code)
    participant M as 모델 (API)
    U->>C: 1번째 메시지
    C->>M: 요청 1 = [1번째 메시지]
    M-->>C: 응답 1
    U->>C: 2번째 메시지
    C->>M: 요청 2 = [1번째 메시지, 응답 1, 2번째 메시지]
    M-->>C: 응답 2
    U->>C: 3번째 메시지
    C->>M: 요청 3 = [1번째, 응답 1, 2번째, 응답 2, 3번째]
    M-->>C: 응답 3
```

다이어그램 설명: 대화 기록을 들고 있는 쪽은 모델이 아니라 클라이언트다. 클라이언트는 요청마다 지금까지의 대화 전체를 담아 보낸다. 모델은 요청 1을 처리한 뒤 아무것도 남기지 않고, 요청 2가 오면 요청 2에 담긴 내용만 본다. 그래서 요청은 대화가 길어질수록 점점 커진다.

모델이 기억하지 않는다는 사실에서 실무 결과 네 가지가 나온다. 각각 뒤 장에서 자세히 다룬다.

1. **대화가 길수록 요청이 커진다.** 매 요청에 앞의 대화가 모두 들어가므로 입력 토큰이 쌓인다. 토큰과 비용은 4, 5장에서 다룬다.
2. **새 세션은 빈 상태에서 시작한다.** Claude Code 문서는 다음처럼 적었다. "Each new session starts with a fresh context window, without the conversation history from previous sessions"(새 세션은 이전 세션의 대화 기록 없이 새 컨텍스트 창으로 시작한다). 세션은 9장에서 다룬다.
3. **세션을 이어 가는 것은 저장된 기록을 다시 보내는 일이다.** 모델이 기억해서가 아니라 Claude Code가 저장해 둔 대화 기록을 다시 읽어 보내기 때문이다. 레시피 3에서 확인한다.
4. **매번 같은 앞부분을 다시 보내니 재사용할 방법이 필요하다.** 요청 대부분이 바로 앞 요청과 같으므로, API는 이미 처리한 앞부분을 다시 계산하지 않는 프롬프트 캐싱을 제공한다. 32장과 33장에서 다룬다.

API 쪽에는 예외처럼 보이는 기능이 하나 있다. Messages API 문서에 따르면 베타 기능인 **message threads**(메시지 스레드: API 서버가 대화를 보관해, 이후 요청에서는 새 메시지만 보내도 되게 하는 베타 기능)를 쓰면 "the API can keep the conversation"(API가 대화를 보관할 수 있다). 스레드를 써도 모델의 파라미터가 대화를 배우지는 않는다. 대화를 보관하는 곳이 클라이언트에서 API 서버로 옮겨 갈 뿐이고, 모델은 여전히 매번 대화 전체를 입력으로 받는다. 같은 문서는 스레드가 마지막 요청 후 5분이 지나면 만료된다고 적었다.

### 3.7 추론 결과는 매번 같지 않을 수 있다

파라미터가 그대로라면 같은 입력에 늘 같은 출력이 나올까. 그렇지 않다. 모델은 다음 토큰 후보마다 확률을 계산하고, 계산한 확률에 따라 토큰을 고른다. 고르는 과정에 무작위성이 들어갈 수 있다.

Anthropic 용어집의 temperature 항목은 다음처럼 적었다.

> "Even with temperature set to 0, the results will not be fully deterministic, and identical inputs might produce different outputs across API calls"

> 풀이: temperature를 0으로 두어도 결과가 완전히 결정적이지 않으며, 같은 입력이 API 호출마다 다른 출력을 낼 수 있다.

그러므로 LLM 출력은 "같은 입력이면 같은 결과"를 전제로 테스트하면 안 된다. 결과가 형식을 지키는지, 사실과 맞는지를 검사하는 방식으로 검증한다. 검증 방법은 22장에서 다룬다.

## 4. 레시피

### 레시피 1. 학습은 파라미터를 바꾸고 추론은 읽기만 한다

**해결할 문제**: 학습과 추론의 차이를 말이 아니라 파라미터 값의 변화로 직접 보고 싶다.

**상황**: `order-api` 의 결제 연동(`PaymentClient`)이 하루 주문 건수가 늘면 느려진다는 이야기가 나왔다. 과거 5일 기록(하루 주문 건수와 그날 결제 서버 평균 응답 시간)으로 응답 시간을 예측하는 모델을 만들어 보자. 구조는 `w × x + b`, 파라미터는 `w` 와 `b` 두 개이다. 학습 데이터는 설명을 위해 정확히 직선 위에 놓이도록 만든 값이다. 실제 데이터는 이만큼 깔끔하지 않다.

Java:

```java
public class TrainThenInfer {

    // 과거 기록: 하루 주문 건수(천 건 단위) x 와 그날 결제 서버 평균 응답 시간(ms) y
    static final double[] X = {1, 2, 3, 4, 5};
    static final double[] Y = {120, 140, 160, 180, 200};

    // 모델 = 구조(y = w * x + b) + 파라미터(w, b)
    static double w = 0, b = 0;

    static double predict(double x) { return w * x + b; }  // 추론: 파라미터를 읽기만 한다

    static void train(int epochs, double lr) {             // 학습: 파라미터를 바꾼다
        for (int e = 1; e <= epochs; e++) {
            double gw = 0, gb = 0, loss = 0;
            for (int i = 0; i < X.length; i++) {
                double err = predict(X[i]) - Y[i];
                gw += 2 * err * X[i]; gb += 2 * err; loss += err * err;
            }
            w -= lr * gw / X.length; b -= lr * gb / X.length;
            if (e == 1 || e == 100 || e == epochs) {
                System.out.printf("[학습] epoch=%d loss=%.3f w=%.3f b=%.3f%n", e, loss / X.length, w, b);
            }
        }
    }

    public static void main(String[] args) {
        System.out.printf("[학습 전] w=%.3f b=%.3f predict(6)=%.1f%n", w, b, predict(6));
        train(5000, 0.05);
        for (int call = 1; call <= 3; call++) {
            double x = 5 + call;   // 6, 7, 8 천 건
            System.out.printf("[추론 %d] predict(%.0f)=%.1f  w=%.3f b=%.3f%n", call, x, predict(x), w, b);
        }
    }
}
```

Kotlin:

```kotlin
// 과거 기록: 하루 주문 건수(천 건 단위) x 와 그날 결제 서버 평균 응답 시간(ms) y
val X = doubleArrayOf(1.0, 2.0, 3.0, 4.0, 5.0)
val Y = doubleArrayOf(120.0, 140.0, 160.0, 180.0, 200.0)

// 모델 = 구조(y = w * x + b) + 파라미터(w, b)
var w = 0.0
var b = 0.0

fun predict(x: Double) = w * x + b                 // 추론: 파라미터를 읽기만 한다

fun train(epochs: Int, lr: Double) {                // 학습: 파라미터를 바꾼다
    for (e in 1..epochs) {
        var gw = 0.0; var gb = 0.0; var loss = 0.0
        for (i in X.indices) {
            val err = predict(X[i]) - Y[i]
            gw += 2 * err * X[i]; gb += 2 * err; loss += err * err
        }
        w -= lr * gw / X.size; b -= lr * gb / X.size
        if (e == 1 || e == 100 || e == epochs) {
            println("[학습] epoch=%d loss=%.3f w=%.3f b=%.3f".format(e, loss / X.size, w, b))
        }
    }
}

fun main() {
    println("[학습 전] w=%.3f b=%.3f predict(6)=%.1f".format(w, b, predict(6.0)))
    train(5000, 0.05)
    for (call in 1..3) {
        val x = 5.0 + call   // 6, 7, 8 천 건
        println("[추론 %d] predict(%.0f)=%.1f  w=%.3f b=%.3f".format(call, x, predict(x), w, b))
    }
}
```

실행 명령:

```bash
java TrainThenInfer.java
kotlinc TrainThenInfer.kt -include-runtime -d train.jar && java -jar train.jar
```

실행 결과 (Java와 Kotlin 출력이 같다):

```text
[학습 전] w=0.000 b=0.000 predict(6)=0.0
[학습] epoch=1 loss=26400.000 w=52.000 b=16.000
[학습] epoch=100 loss=47.899 w=24.417 b=84.052
[학습] epoch=5000 loss=0.000 w=20.000 b=100.000
[추론 1] predict(6)=220.0  w=20.000 b=100.000
[추론 2] predict(7)=240.0  w=20.000 b=100.000
[추론 3] predict(8)=260.0  w=20.000 b=100.000
```

**결과 해석**:

- `[학습 전]` 줄: 파라미터가 모두 0이라 6천 건일 때 응답 시간을 0ms로 예측한다. 구조는 있지만 파라미터가 정해지지 않은 모델은 쓸모가 없다.
- `[학습]` 줄: 첫 반복에서 손실이 26400 이었다. 100번째에는 47.899, 5000번째에는 0.000 으로 줄었다. 그동안 `w` 는 52 → 24.417 → 20, `b` 는 16 → 84.052 → 100 으로 움직였다. 학습은 손실이 줄어드는 쪽으로 파라미터를 고치는 과정이다.
- 학습이 찾은 값 `w=20`, `b=100` 은 "주문이 천 건 늘 때마다 응답이 20ms 늘고, 기본 응답 시간은 100ms"라는 뜻이다. 사람이 `w` 와 `b` 의 값을 알려 주지 않았다.
- `[추론 1]` ~ `[추론 3]` 줄: 입력(6, 7, 8)을 바꿔 세 번 예측했다. 세 번 모두 `w=20.000 b=100.000` 그대로다. 추론은 파라미터를 읽기만 한다. 추론을 몇 번 하든 모델은 아무것도 배우지 않는다.
- 사람이 정한 값은 학습률 `0.05` 와 반복 횟수 `5000` 이다. 하이퍼파라미터다. 학습률을 너무 크게 잡으면 파라미터가 정답을 지나쳐 손실이 오히려 커질 수 있고, 너무 작게 잡으면 5000번으로 부족할 수 있다.

### 레시피 2. 대화 전체를 다시 보내야 대화가 이어진다

**해결할 문제**: "모델은 요청 사이에 아무것도 기억하지 않는다"는 사실이 클라이언트 코드에 어떤 책임을 지우는지 보고 싶다.

**상황**: 고객 상담 화면에 LLM을 붙인다고 해 보자. 고객이 첫 메시지에서 주문 번호를 말하고, 두 번째 메시지에서 "아까 말한 주문 번호가 뭐였죠?"라고 묻는다. 실제 API를 부르면 계정 사용량이 든다. 그래서 진짜 모델처럼 **이번 요청에 들어온 메시지만 볼 수 있는** 가짜 모델 `fakeModel` 을 만들어 실험한다. 클라이언트는 두 가지다.

- 클라이언트 A: 대화 기록을 자기 쪽 목록에 쌓고, 요청마다 목록 전체를 보낸다.
- 클라이언트 B: 새 메시지만 보낸다. 모델이 앞 대화를 기억해 주리라 기대하는 실수다.

Java:

```java
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class StatelessChat {

    record Message(String role, String content) {}

    // 가짜 모델. 진짜 모델처럼 "이번 요청에 들어온 messages" 만 볼 수 있고, 필드나 전역 변수에 아무것도 저장하지 않습니다.
    static String fakeModel(List<Message> messages) {
        String last = messages.get(messages.size() - 1).content();
        if (last.contains("주문 번호가 뭐")) {
            Pattern p = Pattern.compile("주문 번호는 (\\S+)");
            for (Message m : messages) {
                Matcher mt = p.matcher(m.content());
                if (mt.find()) return "주문 번호는 " + mt.group(1) + " 입니다.";
            }
            return "이 요청에는 주문 번호 정보가 없습니다.";
        }
        return "알겠습니다.";
    }

    // 클라이언트 A: 대화 기록을 자기 쪽에 쌓아 두고, 요청마다 전체를 다시 보낸다.
    static void resendFullHistory() {
        List<Message> history = new ArrayList<>();
        for (String userText : List.of("제 주문 번호는 ORD-7 입니다. 취소하고 싶어요.", "아까 말한 제 주문 번호가 뭐였죠?")) {
            history.add(new Message("user", userText));
            String reply = fakeModel(List.copyOf(history));          // 요청 본문 = 지금까지의 전체 대화
            System.out.println("[A] 보낸 메시지 " + history.size() + "개 -> " + reply);
            history.add(new Message("assistant", reply));
        }
    }

    // 클라이언트 B: 새 메시지만 보낸다. 모델이 앞 대화를 기억해 주리라 기대하는 실수.
    static void sendOnlyLatest() {
        for (String userText : List.of("제 주문 번호는 ORD-7 입니다. 취소하고 싶어요.", "아까 말한 제 주문 번호가 뭐였죠?")) {
            String reply = fakeModel(List.of(new Message("user", userText)));
            System.out.println("[B] 보낸 메시지 1개 -> " + reply);
        }
    }

    public static void main(String[] args) {
        resendFullHistory();
        sendOnlyLatest();
    }
}
```

Kotlin:

```kotlin
data class Message(val role: String, val content: String)

// 가짜 모델. 진짜 모델처럼 "이번 요청에 들어온 messages" 만 볼 수 있고, 아무것도 저장하지 않습니다.
fun fakeModel(messages: List<Message>): String {
    val last = messages.last().content
    if ("주문 번호가 뭐" in last) {
        val p = Regex("주문 번호는 (\\S+)")
        messages.forEach { m -> p.find(m.content)?.let { return "주문 번호는 ${it.groupValues[1]} 입니다." } }
        return "이 요청에는 주문 번호 정보가 없습니다."
    }
    return "알겠습니다."
}

val turns = listOf("제 주문 번호는 ORD-7 입니다. 취소하고 싶어요.", "아까 말한 제 주문 번호가 뭐였죠?")

// 클라이언트 A: 대화 기록을 자기 쪽에 쌓아 두고, 요청마다 전체를 다시 보낸다.
fun resendFullHistory() {
    val history = mutableListOf<Message>()
    for (userText in turns) {
        history += Message("user", userText)
        val reply = fakeModel(history.toList())                 // 요청 본문 = 지금까지의 전체 대화
        println("[A] 보낸 메시지 ${history.size}개 -> $reply")
        history += Message("assistant", reply)
    }
}

// 클라이언트 B: 새 메시지만 보낸다. 모델이 앞 대화를 기억해 주리라 기대하는 실수.
fun sendOnlyLatest() {
    for (userText in turns) {
        val reply = fakeModel(listOf(Message("user", userText)))
        println("[B] 보낸 메시지 1개 -> $reply")
    }
}

fun main() {
    resendFullHistory()
    sendOnlyLatest()
}
```

실행 결과 (Java와 Kotlin 출력이 같다):

```text
[A] 보낸 메시지 1개 -> 알겠습니다.
[A] 보낸 메시지 3개 -> 주문 번호는 ORD-7 입니다.
[B] 보낸 메시지 1개 -> 알겠습니다.
[B] 보낸 메시지 1개 -> 이 요청에는 주문 번호 정보가 없습니다.
```

**결과 해석**:

- `[A]` 두 번째 줄: 클라이언트 A는 두 번째 요청에 메시지 3개(첫 질문, 첫 응답, 두 번째 질문)를 담아 보냈다. 가짜 모델은 요청 안에서 "주문 번호는 ORD-7"을 찾아 답했다. 대화가 이어지는 것처럼 보이는 이유는 모델의 기억이 아니라 클라이언트가 다시 보낸 기록이다.
- `[B]` 두 번째 줄: 클라이언트 B는 새 메시지 하나만 보냈다. 가짜 모델은 첫 메시지를 볼 방법이 없어 "이 요청에는 주문 번호 정보가 없다"라고 답했다. 진짜 Messages API도 같은 이유로 앞 대화를 모른다.
- 클라이언트 A의 요청은 대화가 길어질수록 커진다. 두 번째 요청에서 이미 메시지 3개가 되었다. 열 번째 요청이라면 메시지 19개를 보낸다. 입력 토큰이 쌓이는 이유다.

실제 Messages API에서는 클라이언트 A의 방식을 다음처럼 쓴다. 아래 JSON은 Anthropic 공식 문서 「Using the Messages API」의 "Multiple conversational turns" 예시를 그대로 옮긴 요청 본문이다. 실행하지 않았다(계정 사용량을 쓰기 때문이다).

```json
{
  "model": "claude-opus-5-5",
  "max_tokens": 1024,
  "messages": [
    {"role": "user", "content": "Hello, Claude"},
    {"role": "assistant", "content": "Hello!"},
    {"role": "user", "content": "Can you describe LLMs to me?"}
  ]
}
```

같은 문서의 Java SDK 예시는 메시지를 순서대로 쌓아 보낸다. Kotlin에서도 같은 Java SDK를 그대로 부를 수 있으므로 같은 빌더를 Kotlin 문법으로 옮겼다. 두 코드 모두 실행하지 않은 예시다.

Java (공식 문서 예시):

```java
AnthropicClient client = AnthropicOkHttpClient.fromEnv();

MessageCreateParams params = MessageCreateParams.builder()
    .model(Model.CLAUDE_OPUS_5_5)
    .maxTokens(1024L)
    .addUserMessage("Hello, Claude")          // 1번째 사용자 메시지
    .addAssistantMessage("Hello!")            // 1번째 응답도 클라이언트가 다시 넣어 보냄
    .addUserMessage("Can you describe LLMs to me?")
    .build();

Message response = client.messages().create(params);
System.out.println(response);
```

Kotlin (위 Java 예시를 옮긴 것):

```kotlin
val client: AnthropicClient = AnthropicOkHttpClient.fromEnv()

val params = MessageCreateParams.builder()
    .model(Model.CLAUDE_OPUS_5_5)
    .maxTokens(1024L)
    .addUserMessage("Hello, Claude")          // 1번째 사용자 메시지
    .addAssistantMessage("Hello!")            // 1번째 응답도 클라이언트가 다시 넣어 보냄
    .addUserMessage("Can you describe LLMs to me?")
    .build()

val response = client.messages().create(params)
println(response)
```

실행 결과 (예시, 공식 문서 기준 재구성):

```json
{
  "id": "msg_018gCsTGsXkYJVqYPxTgDHBU",
  "type": "message",
  "role": "assistant",
  "content": [
    {"type": "text", "text": "Sure, I'd be happy to provide..."}
  ],
  "model": "claude-opus-5-5",
  "stop_reason": "end_turn",
  "stop_sequence": null,
  "usage": {
    "input_tokens": 30,
    "output_tokens": 309
  }
}
```

**결과 해석**:

- `usage.input_tokens` 의 30 은 세 메시지 전체를 입력으로 센 값이다. 공식 문서의 첫 예시(메시지 1개, "Hello, Claude")는 `input_tokens` 가 12 였다. 앞의 대화를 다시 보냈기 때문에 입력이 늘었다. 숫자는 모델과 시점에 따라 다른 예시 값이다.
- 응답의 `id` 는 응답 메시지 하나를 가리키는 값이다. 문서는 "always send the full conversational history"(항상 대화 기록 전체를 보낸다)라고 적었다. 그래서 기본 Messages API에서는 `id` 만 넘겨 대화를 이어 갈 수 없다(베타 기능인 message threads는 3.6절에서 다룸). 다음 요청을 보낼 때는 응답의 `content` 를 `assistant` 메시지로 목록에 붙이고, 새 `user` 메시지를 덧붙여 전체를 다시 보낸다.

### 레시피 3. Claude Code가 대화를 이어 가는 방법 확인하기

**해결할 문제**: Claude Code에서 어제 대화를 이어 갈 수 있는 이유가 "모델이 기억해서"가 아니라는 사실을 직접 확인하고 싶다.

셸 명령만 쓰므로 언어가 하나다. 네 명령 모두 계정이나 설정을 바꾸지 않는 조회 명령이다. 마지막 명령은 명령을 실행한 저장소에서 쓴 세션 기록 파일의 개수만 센다. 파일 내용은 열지 않는다.

```bash
claude --help | grep -A1 -- '-c, --continue'
claude --help | grep -A2 -- '-r, --resume'
claude --help | grep -A2 -- '--no-session-persistence'
ls -1 ~/.claude/projects/<프로젝트 폴더>/*.jsonl | wc -l
```

실행 결과 (작성 시점 실제 실행. 마지막 줄의 개수는 환경마다 다른 예시 값이다):

```text
  -c, --continue                        Continue the most recent conversation in
                                        the current directory
  -r, --resume [value]                  Resume a conversation by session ID or
                                        name, or open interactive picker with
                                        optional search term
  --no-session-persistence              Disable session persistence - sessions
                                        will not be saved to disk and cannot be
                                        resumed (only works with --print)
620
```

**결과 해석**:

- `-c, --continue` 는 "Continue the most recent conversation in the current directory"(현재 디렉터리의 가장 최근 대화를 이어 감)다. `-r, --resume` 은 세션 ID나 이름으로 대화를 다시 연다. 둘 다 "이어 간다"고 하지만 모델에게 기억을 되살리라고 요청하는 기능이 아니다.
- `--no-session-persistence` 설명이 핵심이다. "sessions will not be saved to disk and cannot be resumed"(세션이 디스크에 저장되지 않아 다시 이어 갈 수 없다). 디스크에 저장된 기록이 없으면 이어 갈 수 없다는 말은, 이어 가기가 저장된 기록에 의존한다는 뜻이다.
- 마지막 줄의 숫자는 명령을 실행한 저장소에서 쌓인 세션 기록 파일(`.jsonl`)의 개수다. Claude Code 문서는 다음처럼 적었다. "Each message, tool use, and result is written to a plaintext JSONL file under `~/.claude/projects/`"(모든 메시지, 도구 사용, 결과가 `~/.claude/projects/` 아래의 평문 JSONL 파일에 기록된다). 세션을 이어 가면 Claude Code가 파일에서 대화를 읽어 다시 요청에 담아 보낸다. 3.6절의 다이어그램에서 "클라이언트"가 하던 일을 Claude Code가 한다.
- 실무 결론: 다음 세션에서도 꼭 알아야 할 규칙은 대화에만 두지 말고 `CLAUDE.md` 같은 파일에 적는다. 파일에 적은 규칙은 Claude Code가 세션마다 입력에 넣어 보낸다(34장에서 다룸).

## 5. 버전 차이 박스

이 장의 개념(학습, 파라미터, 추론, 무상태)은 버전과 상관없이 같다. 다만 추론 요청을 보내는 방식에는 모델과 API 버전에 따라 달라지는 부분이 있다. 공식 문서에 모델이나 버전이 명시된 항목만 적었다.

| 항목 | 이전 | 작성 시점 문서 기준 | 근거 |
|---|---|---|---|
| `temperature`, `top_p`, `top_k` 같은 샘플링 파라미터 | 요청에 넣어 무작위성을 조절 | Claude 4.7 이후 모델과 API 버전 `2026-10-21` 부터는 지원하지 않음. 기본값이 아닌 값을 넣으면 400 오류 | 「Using the Messages API」 첫 안내 |
| 응답 미리 채우기(prefill) | 마지막 `assistant` 메시지에 답의 앞부분을 넣어 형식을 유도 | Claude 4.6 이후 모델에서 지원하지 않음. 구조화된 출력이나 시스템 프롬프트 지시를 대신 씀 | 「Using the Messages API」 "Prefilling Claude's response" 경고 |
| 대화 기록 보관 | 클라이언트가 요청마다 전체 기록을 보냄 | 기본은 같음. 베타 기능 message threads를 쓰면 API가 대화를 보관하고 새 메시지만 보내도 됨 | 「Using the Messages API」 "Multiple conversational turns" |
| 지식 기준 시점 | 모델마다 다름 | 최신 모델 네 개 모두 Reliable knowledge cutoff 와 Training data cutoff 가 2026년 6월 | 「Models overview」 (확인일 2026-11-14) |

샘플링 파라미터를 쓸 수 없는 모델에서도 3.7절의 사실은 그대로다. 같은 입력이 다른 출력을 낼 수 있으므로 출력의 형식과 사실을 검사하는 방식으로 검증한다.

## 6. 실무에서 쓰는 법과 자주 생기는 실수

### 6.1 실무에서 쓰는 법

**모델이 모르는 것을 다룰 때는 바꿀 수 있는 위치를 순서대로 본다.** 이 장의 구분(파라미터와 입력)을 그대로 쓰면 된다.

1. **입력(프롬프트)을 고친다.** 목표, 제약, 원하는 출력 형식을 분명히 쓴다. 13~20장에서 다룬다.
2. **입력에 정보를 더한다.** 모델이 모르는 사내 규칙, 최신 문서, 관련 코드를 요청에 담는다. Claude Code에서는 파일 참조와 `CLAUDE.md` 가 정보를 더하는 일을 한다.
3. **도구를 준다.** 모델이 직접 파일을 읽고, 테스트를 돌리고, 웹을 찾게 한다. 지식 기준 시점 이후의 정보도 도구로 가져올 수 있다.
4. **모델을 바꾼다.** 품질, 속도, 비용이 맞지 않으면 다른 모델을 고른다. 6장에서 다룬다.
5. **파라미터를 바꾸는 일(미세 조정)은 마지막이다.** 많은 데이터와 평가 기준이 필요하고, Claude API는 현재 사용자에게 미세 조정을 제공하지 않는다.

**LLM을 부르는 백엔드 코드는 대화 기록을 직접 관리한다.** Spring 서버가 LLM API를 부른다면 서버 코드가 책임을 진다. 대화 기록을 저장하고 요청마다 다시 담는 일이다. 레시피 2의 클라이언트 A처럼 세션별 기록을 저장소(데이터베이스, 캐시)에 두고 요청마다 꺼내 붙인다. 기록이 길어지면 요청이 커지므로 오래된 부분을 줄이는 전략도 필요하다(29장에서 다룸).

**Claude Code를 쓸 때는 "다음 세션은 오늘을 모른다"고 가정한다.** 세션 안에서 합의한 규칙이나 결정은 세션이 끝나면 새 세션의 입력에 들어가지 않는다. 계속 지켜야 하는 규칙은 `CLAUDE.md` 에 적고, 긴 작업의 진행 상태는 파일로 남긴다.

### 6.2 증상, 원인, 해결

| 증상 | 원인 | 해결 |
|---|---|---|
| "어제 알려 준 팀 규칙을 왜 또 어기지?" | 새 세션은 이전 대화 없이 시작함. 모델은 요청 사이에 기억하지 않음 | 계속 지킬 규칙은 `CLAUDE.md` 에 적는다. 대화만으로 알려 준 규칙은 한 세션의 입력에만 있다. |
| 사내 문서를 한 번 붙여 넣었는데 다음 대화에서 모델이 모름 | 붙여 넣기는 학습이 아니라 한 요청의 입력일 뿐임 | 필요할 때마다 문서를 다시 입력에 넣거나, 파일로 두고 읽게 한다. |
| 직접 만든 챗봇이 앞의 대화를 기억하지 못함 | 클라이언트가 새 메시지만 보냄(레시피 2의 클라이언트 B) | 대화 기록 전체를 `messages` 에 담아 보낸다. |
| 최신 라이브러리 버전을 물었더니 옛 버전으로 자신 있게 답함 | 지식 기준 시점 이후의 정보는 파라미터에 없음 | 공식 문서를 입력에 넣거나 웹 검색 도구를 쓰게 한다. 버전 같은 사실은 직접 확인한다. |
| 같은 프롬프트로 테스트했는데 결과가 매번 조금씩 다름 | 추론의 토큰 선택에 무작위성이 있음. temperature 0 에서도 완전히 결정적이지 않음 | 출력 문장 일치가 아니라 형식, 필수 항목, 사실을 검사하는 테스트로 바꾼다. |
| 대화가 길어질수록 응답이 느려지고 비용이 커짐 | 요청마다 앞의 대화 전체를 다시 보냄 | 작업 단위로 세션을 나누고, 필요 없는 기록은 줄인다. Claude Code의 정리 명령은 31장에서 다룬다. |
| "모델을 우리 데이터로 학습시키면 해결된다"는 제안이 먼저 나옴 | 파라미터 변경과 입력 변경을 구분하지 않음 | 입력, 정보 추가, 도구, 모델 교체를 먼저 검토한다. 미세 조정은 비용과 데이터가 크게 든다. |

## 7. 이해 확인

1. 레시피 1에서 추론을 세 번 했는데 `w` 와 `b` 가 그대로였다. 왜 그런가?
   - 정답: 추론은 파라미터를 읽어 출력을 계산할 뿐 고치지 않기 때문이다. 파라미터를 고치는 일은 학습에서만 일어난다.
2. 학습률 `0.05` 는 파라미터인가?
   - 정답: 아니다. 사람이 학습 전에 정하는 하이퍼파라미터다. 파라미터는 학습 과정이 정하는 `w` 와 `b` 이다.
3. 사전 학습만 마친 언어 모델이 질문에 바로 쓸모 있게 답하지 못하는 이유는 무엇인가?
   - 정답: 사전 학습은 다음 단어를 예측하는 능력을 기를 뿐, 질문에 답하거나 지시를 따르는 능력을 직접 기르지 않기 때문이다. Anthropic 용어집도 사전 학습 모델이 원래부터 질문에 답하거나 지시를 따르는 데 능숙하지 않으며, 미세 조정과 RLHF로 다듬는다고 설명한다.
4. 사용자가 Claude Code 대화에 사내 위키 문서를 붙여 넣었다. 모델의 파라미터는 바뀌는가?
   - 정답: 바뀌지 않는다. 문서는 한 요청의 입력(작업 기억)에 들어갈 뿐이다. 새 세션에서는 문서를 다시 넣어야 한다.
5. 레시피 2에서 클라이언트 B가 주문 번호를 대답받지 못한 이유를 Messages API 문서의 표현으로 설명해 보자.
   - 정답: 문서는 Messages API가 "stateless"(무상태)이므로 항상 대화 기록 전체를 보내야 한다고 적었다. 클라이언트 B는 새 메시지만 보냈으므로 모델은 첫 메시지의 주문 번호를 볼 수 없었다.
6. `claude --continue` 로 어제 대화를 이어 갈 수 있는 이유는 무엇인가?
   - 정답: Claude Code가 대화의 모든 메시지와 도구 결과를 `~/.claude/projects/` 아래 JSONL 파일에 저장해 두었다가, 이어 갈 때 다시 읽어 요청에 담아 보내기 때문이다. 모델이 기억하는 것이 아니다. `--no-session-persistence` 로 저장하지 않으면 이어 갈 수 없다.

## 8. 오늘의 정리

- 모델은 구조와 파라미터의 묶음이다. 파라미터는 지식을 문장이 아니라 숫자의 조합으로 담는다.
- 학습은 손실이 줄어들도록 파라미터를 고치고, 추론은 파라미터를 읽기만 한다. 학습률 같은 하이퍼파라미터는 사람이 정한다.
- LLM은 사전 학습(다음 단어 예측), 미세 조정(추가 데이터), RLHF(사람이 매긴 순위)를 거쳐 만들어진다. 사용자가 쓰는 순간은 추론이고, 추론으로는 아무것도 배우지 않는다.
- 모델은 지식 기준 시점까지의 정보만 안다. 확인일 기준 최신 Claude 모델은 2026년 6월이다. 모르는 정보는 입력이나 도구로 넣어 준다.
- 모델은 요청 사이에 아무것도 기억하지 않는다. 클라이언트가 요청마다 대화 전체를 다시 보낸다. Claude Code도 같고, 세션 이어 가기는 저장된 기록을 다시 보내는 일이다.
- 같은 입력이라도 출력은 달라질 수 있으므로 출력의 형식과 사실을 검사해 검증한다.

## 9. 다음 장

- [3장](/tech-blog/post/0148-transformer-attention-context/) — Transformer와 Attention을 쉽게 이해하기
- 이 장에서는 모델을 "구조와 파라미터"로 보았고, 구조는 자세히 다루지 않았다. 다음 장에서는 LLM의 구조인 Transformer를 다룬다. Attention이 문장 안의 단어 관계를 어떻게 계산하는지, 입력이 길어질수록 무엇이 어려워지는지 설명한다.

## 출처

- [Claude Code, How Claude Code uses prompt caching](https://code.claude.com/docs/en/prompt-caching) — "How the cache is organized" 절의 "The model doesn't remember anything between requests" 문장과 Claude Code가 매 요청에 전체 컨텍스트를 다시 보낸다는 설명의 근거
- [Anthropic, Using the Messages API](https://platform.claude.com/docs/en/build-with-claude/working-with-messages) — Messages API가 무상태이고 대화 기록 전체를 보내야 한다는 문장, 여러 턴 요청 JSON과 Java SDK 예시와 응답 예시(`input_tokens` 12 와 30), message threads 베타와 5분 만료, 샘플링 파라미터와 prefill 지원 범위의 근거
- [Anthropic, Glossary](https://platform.claude.com/docs/en/about-claude/glossary) — 사전 학습, 미세 조정, RLHF, LLM, 컨텍스트 창("working memory"), RAG, temperature("not be fully deterministic") 정의의 근거. Claude API가 현재 미세 조정을 제공하지 않는다는 근거
- [Anthropic, Models overview](https://platform.claude.com/docs/en/models/overview) — 최신 모델 이름, Reliable knowledge cutoff 와 Training data cutoff 의 뜻과 값(확인일 2026-11-14)의 근거
- [Anthropic, Context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows) — 여러 턴 대화에서 이전 턴이 쌓이고 각 턴의 입력이 이전 기록 전체와 현재 메시지로 이루어진다는 설명의 근거
- [Claude Code, How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works) — 세션 기록이 `~/.claude/projects/` 아래 JSONL 파일로 저장된다는 문장, 새 세션이 이전 대화 없이 새 컨텍스트 창으로 시작한다는 문장의 근거
- [Anthropic, RLHF 논문 (arXiv 2204.05862)](https://arxiv.org/abs/2204.05862) — Anthropic 용어집의 RLHF 항목이 더 읽을거리로 가리키는 논문
- `claude --version`, `claude --help` 실제 실행 결과 (2026-11-14, Claude Code 2.1.322) — 기준 버전, `--continue`, `--resume`, `--no-session-persistence` 옵션 설명의 근거

## 용어 정의

> 본문에 처음 나온 순서대로 정리했다. 정의 안에서 새로 등장한 용어는 끌어들인 항목 바로 아래에 들여 써서 추가했다. 새 용어가 더 나오지 않을 때까지 반복했다.

- **모델(model)** — 입력을 받아 출력을 계산하는 구조와, 학습으로 정해진 숫자(파라미터)의 묶음이다. 같은 구조라도 파라미터가 다르면 다른 출력을 낸다.
- **학습(training)** — 예측과 정답의 차이(손실)가 줄어들도록 파라미터를 고치는 과정이다. 학습 데이터와 학습 방법이 필요하다.
  - **학습 데이터(training data)** — 모델이 규칙을 찾는 데 쓰는 과거 사례 모음이다. 학습 데이터에 없는 관계는 모델이 배울 수 없다.
- **파라미터(parameter)** — 학습하는 동안 컴퓨터가 고치는 모델 안의 숫자다. 레시피 1의 `w`, `b` 가 예이다. 추론할 때는 바뀌지 않는다.
- **추론(inference)** — 학습이 끝난 모델에 새 입력을 넣어 출력을 얻는 과정이다. 파라미터를 읽기만 하고 바꾸지 않는다. Claude Code나 API로 모델을 부르는 순간이 추론이다.
- **LLM(Large Language Model, 대규모 언어 모델)** — 파라미터가 아주 많고 방대한 글로 학습해 글을 이해하고 만들어 내는 언어 모델이다. Claude는 LLM을 바탕으로 한다.
- **사전 학습(pretraining)** — 정답 표시가 없는 방대한 글로 언어 모델을 처음 학습시키는 과정이다. Claude는 앞 글을 보고 다음 단어를 예측하도록 사전 학습되었다. 사전 학습만으로는 질문에 답하거나 지시를 따르는 데 능숙하지 않다.
  - **언어 모델(language model)** — 글의 다음에 올 토큰의 확률을 계산하는 모델이다.
  - **토큰(token)** — 모델이 글을 처리하는 가장 작은 단위다. 단어, 단어 조각, 글자 등에 대응한다. 4장에서 자세히 다룬다.
- **미세 조정(fine-tuning)** — 사전 학습한 모델을 추가 데이터로 더 학습시켜 특정 작업이나 형식에 맞추는 과정이다. 모델은 추가 데이터의 패턴을 따라 하게 된다. Claude API는 현재 사용자에게 제공하지 않는다.
- **RLHF(Reinforcement Learning from Human Feedback, 사람 피드백 강화 학습)** — 사람이 두 개 이상의 답변에 매긴 순위를 바탕으로, 순위가 높은 답과 비슷한 출력을 선호하도록 모델을 훈련하는 기법이다. Claude는 더 도움이 되는 비서가 되도록 RLHF로 훈련되었다.
  - **강화 학습(reinforcement learning)** — 행동의 결과로 받은 보상이 커지는 쪽으로 행동 방식을 고쳐 가는 학습 방법이다.
- **지식 기준 시점(knowledge cutoff)** — 모델의 지식이 가장 넓고 믿을 만한 마지막 날짜다. Anthropic 모델 문서는 Reliable knowledge cutoff 와 그보다 넓은 범위인 Training data cutoff 를 함께 적는다. 이 시점 이후의 정보는 파라미터에 없다.
- **Claude Code** — Anthropic이 만든 에이전트형 코딩 도구다. Claude 모델에게 파일 읽기, 수정, 명령 실행 같은 도구를 주고, 대화 기록을 관리해 요청마다 모델에게 보낸다.
- **세션(session)** — Claude Code에서 현재 디렉터리에 묶인 하나의 대화다. 세션마다 독립된 컨텍스트 창을 가진다. 9장에서 자세히 다룬다.
  - **디렉터리(directory)** — 파일을 묶어 담는 폴더다.
- **프롬프트 캐싱(prompt caching)** — 요청의 앞부분이 이전 요청과 같을 때, API가 이미 처리한 앞부분을 다시 계산하지 않고 재사용하는 기능이다. 32장과 33장에서 자세히 다룬다.
- **컨텍스트 창(context window)** — 모델이 응답을 만들 때 참고할 수 있는 입력과 출력 전체의 범위다. Anthropic 문서는 학습 데이터와 다른 모델의 "작업 기억"이라고 설명한다. 5장에서 자세히 다룬다.
- **도구(tool)** — 에이전트가 할 수 있는 행동 하나다. 파일 읽기, 명령 실행, 웹 검색이 예이다.
- **무상태(stateless)** — 서버가 요청과 요청 사이에 클라이언트의 정보를 기억하지 않는 성질이다. 요청 하나에 필요한 정보가 모두 담겨 와야 한다. Messages API는 무상태다.
  - **REST API** — HTTP 요청의 주소와 메서드로 자원을 다루는 방식의 웹 API이다. 서버를 무상태로 설계하는 것이 원칙이다.
  - **HTTP(HyperText Transfer Protocol)** — 웹에서 클라이언트와 서버가 요청과 응답을 주고받는 통신 규약이다.
  - **API(Application Programming Interface)** — 프로그램이 다른 프로그램의 기능을 부를 때 쓰는 약속된 호출 방법이다.
- **Transformer** — 오늘날 LLM이 널리 쓰는 신경망 구조다. 3장에서 자세히 다룬다.
  - **신경망(neural network)** — 간단한 계산 단위를 여러 개 연결하고 층으로 쌓아 입력에서 출력을 계산하는 모델 구조다.
- **가중치(weight)** — 어떤 입력이 결과에 얼마나 영향을 주는지 나타내는 파라미터다. 신경망의 연결마다 하나씩 있다.
- **손실(loss)** — 모델의 예측이 정답과 얼마나 다른지 나타내는 값이다. 작을수록 잘 맞힌다.
- **경사 하강법(gradient descent)** — 손실이 줄어드는 방향으로 파라미터를 조금씩 옮기기를 반복하는 학습 방법이다.
- **학습률(learning rate)** — 경사 하강법에서 파라미터를 한 번에 얼마나 옮길지 정하는 값이다. 너무 크면 정답을 지나치고, 너무 작으면 학습이 느리다.
- **하이퍼파라미터(hyperparameter)** — 학습 방식을 정하기 위해 사람이 학습 전에 정하는 설정값이다. 학습률과 반복 횟수가 예이다. 학습 과정이 정하는 파라미터와 구분한다.
- **`CLAUDE.md`** — Claude Code가 세션을 시작할 때마다 읽어 입력에 넣는 마크다운 지시 파일이다. 세션이 바뀌어도 지켜야 할 규칙을 적는다. 34장에서 자세히 다룬다.
  - **마크다운(Markdown)** — `#`, `-` 같은 간단한 기호로 제목과 목록을 표시하는 텍스트 작성 형식이다.
- **RAG(Retrieval Augmented Generation, 검색 증강 생성)** — 외부 지식에서 필요한 정보를 실행 시점에 찾아 컨텍스트 창에 넣고, 찾은 정보를 바탕으로 답을 만들게 하는 기법이다. 모델이 학습 데이터 너머의 정보를 쓸 수 있게 한다.
- **시스템 프롬프트(system prompt)** — 대화 앞에 놓여 모델의 역할과 행동 방식을 정하는 지시문이다. Claude Code는 매 요청 앞에 자기 시스템 프롬프트를 보낸다.
  - **프롬프트(prompt)** — 모델에게 보내는 입력 글이다. 질문, 지시, 자료가 모두 포함된다.
- **message threads(메시지 스레드)** — API 서버가 대화를 보관해, 이후 요청에서는 새 메시지만 보내도 되게 하는 Messages API의 베타 기능이다. 스레드는 마지막 요청 후 5분이 지나면 만료된다. 모델이 대화를 배우는 기능은 아니다.
  - **베타(beta)** — 정식 출시 전에 먼저 공개해 써 보게 하는 단계다. 동작이 바뀔 수 있다.
- **temperature** — 모델이 다음 토큰을 고를 때의 무작위성을 조절하는 값이다. 낮을수록 가장 그럴듯한 토큰을 고른다. Claude 4.7 이후 모델에서는 요청에 넣을 수 없다.
- **SDK(Software Development Kit)** — 특정 서비스를 코드에서 쉽게 쓰도록 만든 라이브러리 묶음이다. Anthropic Java SDK는 Messages API 요청을 빌더로 만들어 보낸다.
  - **빌더(builder)** — 필요한 값을 메서드로 하나씩 채운 뒤 마지막에 객체를 만드는 코드 작성 방식이다.
- **JSONL(JSON Lines)** — 한 줄에 JSON 객체 하나씩 적는 텍스트 파일 형식이다. Claude Code는 세션의 메시지, 도구 사용, 결과를 JSONL 파일에 기록한다.
  - **JSON(JavaScript Object Notation)** — 이름과 값의 짝으로 데이터를 적는 텍스트 형식이다. API 요청과 응답 본문에 널리 쓴다.
- **prefill(응답 미리 채우기)** — 요청의 마지막 `assistant` 메시지에 답의 앞부분을 넣어 응답 형식을 유도하는 기법이다. Claude 4.6 이후 모델에서는 지원하지 않는다.
- **구조화된 출력(structured outputs)** — 모델의 응답이 정해진 JSON 형식을 지키도록 API가 보장하는 기능이다. prefill 대신 쓰는 방법으로 문서가 안내한다.
