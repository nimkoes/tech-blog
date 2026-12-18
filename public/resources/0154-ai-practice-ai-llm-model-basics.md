---
title: 'AI와 LLM은 무엇이고 모델은 무엇을 하는가'
description: >-
  AI, 머신러닝, LLM 의 관계와 모델이 학습하고 추론하는 방식을 정리한다. 모델이 요청 사이에 아무것도 기억하지 않는다는 사실과 그 사실이 비용에 주는 영향을 직접 실행해 확인한다.
publishedAt: '2026-12-19'
updatedAt: '2026-12-19'
tags:
  - 'AI'
  - '머신러닝'
  - 'LLM'
  - '모델'
  - '학습'
  - '추론'
status: published
reviewedAt: '2026-12-19'
sources:
  - 'https://platform.claude.com/docs/en/about-claude/glossary'
  - 'https://platform.claude.com/docs/en/models/overview'
  - 'https://platform.claude.com/docs/en/build-with-claude/working-with-messages'
  - 'https://code.claude.com/docs/en/prompt-caching'
  - 'https://code.claude.com/docs/en/how-claude-code-works'
  - 'https://code.claude.com/docs/en/glossary'
---
# AI와 LLM은 무엇이고 모델은 무엇을 하는가

> AI 실무 학습 01 / 17, 파트 1. AI가 동작하는 방식

## 0. 한눈에 보기

- AI, 머신러닝, 딥러닝, 생성형 AI, LLM 은 바깥에서 안으로 좁아지는 포함 관계다. Claude 는 LLM 이다.
- 모델은 "계산 구조" 와 "학습으로 정해진 숫자(파라미터)" 의 묶음이다. 학습은 파라미터를 고치고, 추론은 파라미터를 읽기만 한다.
- LLM 은 앞의 글을 보고 다음 토큰 하나를 예측해 붙이기를 반복해서 글을 만든다. 그래서 그럴듯하지만 틀린 글도 만든다.
- **모델은 요청 사이에 아무것도 기억하지 않는다.** 대화가 이어지는 이유는 프로그램이 요청마다 대화 전체를 다시 보내기 때문이다. 대화가 길수록 비용이 커지는 까닭이 여기에 있다.
- Claude 는 모델이고, Claude Code 는 모델에게 파일과 터미널 도구를 주는 바깥 프로그램이다.

## 1. 핵심 개념

### 1.1 AI, 머신러닝, 딥러닝, 생성형 AI, LLM

"AI" 라는 말은 왜 사람마다 다르게 쓸까. 가장 넓은 말이기 때문이다. **AI**(Artificial Intelligence, 인공지능: 사람이 지능을 써서 하던 판단, 예측, 생성을 컴퓨터가 하게 하는 기술 전체)는 if 문으로 만든 추천 기능까지 포함한다. 그래서 대화할 때는 더 좁은 이름을 쓰는 편이 정확하다.

```mermaid
flowchart TB
    subgraph AI["AI<br/>규칙 기반 프로그램도 포함"]
        subgraph ML["머신러닝<br/>데이터에서 규칙을 학습"]
            subgraph DL["딥러닝<br/>층을 깊게 쌓은 신경망"]
                subgraph GEN["생성형 AI<br/>새 콘텐츠를 만듦"]
                    LLM["LLM<br/>글을 이해하고 만듦<br/>예: Claude"]
                    IMG["이미지, 음성 생성 모델"]
                end
                CLS["분류, 인식 모델"]
            end
            TRAD["전통적 머신러닝<br/>예: 사기 확률 예측"]
        end
        RULE["규칙 기반 프로그램<br/>예: if 문 사기 탐지"]
    end
```

다이어그램 설명: 가장 바깥이 AI 이고 안으로 갈수록 좁아진다. 글을 다루는 생성형 AI 가 LLM 이다. 입문용으로 단순화한 그림이며, 실제 제품은 여러 층의 기술을 함께 쓴다.

| 이름 | 한 줄 설명 | 구분하는 질문 |
|---|---|---|
| **머신러닝**(machine learning: 사람이 규칙을 쓰는 대신 데이터에서 규칙을 찾게 하는 방법) | 과거 입력과 정답으로 규칙을 배운다 | 데이터로 학습한 숫자가 있는가 |
| **딥러닝**(deep learning: 층을 깊게 쌓은 신경망으로 학습하는 머신러닝) | **신경망**(neural network: 단순한 계산 단위를 연결해 층으로 쌓은 모델 구조)을 깊게 쌓는다 | 여러 층의 신경망을 쓰는가 |
| **생성형 AI**(generative AI: 글, 코드, 이미지 같은 새 콘텐츠를 만드는 AI) | 정해진 답 중에 고르지 않고 새 결과물을 만든다 | 답의 후보가 미리 정해져 있는가 |
| **LLM**(Large Language Model, 대규모 언어 모델: 아주 많은 글로 학습해 글을 이해하고 만드는 큰 모델) | 글을 다루는 생성형 AI | 글(토큰)을 이어 만드는 모델인가 |

신경망이 실제로 글을 어떻게 다루는지는 [02회차](/tech-blog/post/0155-ai-practice-llm-neural-network-transformer/)에서 그림으로 본다. 이번 회차는 "LLM 은 신경망 구조를 쓰는 딥러닝 모델이다" 까지만 알면 된다.

규칙 기반 프로그램과 머신러닝은 경쟁 관계가 아니다. 백엔드 서비스는 둘을 섞는다. 할인율 계산처럼 규칙이 분명한 일은 코드로 하고, 사람이 규칙을 다 쓰기 어려운 일에만 모델을 부른다.

### 1.2 모델, 파라미터, 학습, 추론

**모델**(model: 입력을 받아 출력을 계산하는 구조와 학습으로 정해진 숫자의 묶음)은 두 부분으로 이루어진다. 예를 들어 "응답 시간 = w × 주문 건수 + b" 라는 식을 생각해 보자. 식의 모양이 구조이고, `w` 와 `b` 가 **파라미터**(parameter: 학습하는 동안 컴퓨터가 고치는 모델 안의 숫자)다.

LLM 도 원리는 같다. 구조는 [02회차](/tech-blog/post/0155-ai-practice-llm-neural-network-transformer/)에서 볼 Transformer 라는 신경망이고, 파라미터는 아주 많은 숫자다. Anthropic 은 Claude 의 파라미터 수를 공개하지 않는다.

```mermaid
flowchart LR
    subgraph T["학습 (모델 제작사)"]
        D["학습 데이터에서<br/>사례 꺼내기"] --> P["지금 파라미터로<br/>예측"]
        P --> L["예측과 정답의 차이<br/>(손실) 계산"]
        L --> U["손실이 줄도록<br/>파라미터 수정"]
        U --> D
    end
    T --> M["완성된 모델"]
    M --> I["추론 (사용자)<br/>입력을 넣어 출력 계산<br/>파라미터는 그대로"]
```

다이어그램 설명: **학습**(training: 예측과 정답의 차이가 줄도록 파라미터를 고치는 과정)은 고리를 아주 많이 반복한다. 학습이 끝난 모델에 새 입력을 넣어 출력을 얻는 일이 **추론**(inference: 학습이 끝난 모델로 새 입력의 출력을 계산하는 과정)이다. 추론은 파라미터를 읽기만 한다.

Spring 개발자에게 익숙한 말로 바꾸면 학습은 빌드이고 추론은 실행이다. jar 가 요청을 처리하는 동안 코드가 바뀌지 않듯, 추론하는 동안 파라미터도 바뀌지 않는다. 다만 빌드는 사람이 쓴 코드를 옮기고, 학습은 데이터에서 규칙을 찾는다는 점이 다르다.

파라미터는 지식을 문장으로 저장하지 않는다. "Spring Boot 는 Java 프레임워크다" 라는 문장이 어딘가에 들어 있지 않다. 수많은 숫자가 함께 작용해 Spring Boot 문장을 만들 확률이 높아지게 맞춰져 있을 뿐이다. 그래서 모델에서 지식 하나만 지우거나 고치기는 DB 행 하나를 고치듯 쉽지 않다.

### 1.3 LLM 이 만들어지는 세 단계

Claude 같은 LLM 은 한 번의 학습으로 만들어지지 않는다. Anthropic 용어집은 세 가지 학습을 설명한다.

| 단계 | 하는 일 | 파라미터 | 누가 |
|---|---|---|---|
| **사전 학습**(pretraining: 정답 표시 없는 방대한 글로 모델을 처음 학습시키는 과정) | 앞 글을 보고 다음 단어를 예측하게 학습 | 바뀜 | 모델 제작사 |
| **미세 조정**(fine-tuning: 사전 학습한 모델을 추가 데이터로 더 학습시키는 과정) | 특정 작업과 형식, 비서다운 말투를 익힘 | 바뀜 | 모델 제작사 |
| **RLHF**(Reinforcement Learning from Human Feedback, 사람 피드백 강화 학습: 사람이 매긴 답변 순위로 더 선호되는 답을 내게 훈련하는 기법) | 사람이 더 좋다고 고른 답에 가까워지게 함 | 바뀜 | 모델 제작사 |
| 추론 | 사용자 요청에 답을 계산 | **바뀌지 않음** | 사용자 |

왜 세 단계가 필요할까. 용어집은 사전 학습만 마친 모델이 원래부터 질문에 답하거나 지시를 따르는 데 능숙하지는 않다고 적었다. 다음 단어를 잘 맞히는 능력과 질문에 쓸모 있게 답하는 능력은 다르기 때문이다. Claude 는 미세 조정과 RLHF 를 거쳐 비서처럼 답하게 다듬어졌다. Claude API 는 현재 사용자에게 미세 조정 기능을 제공하지 않는다.

세 단계 표에서 실무에 중요한 결론이 나온다. 우리가 Claude 를 쓰는 순간은 언제나 추론이다. 대화에 사내 문서를 붙여 넣어도 모델은 문서를 "배우지" 않는다. 이번 요청의 입력이 늘어날 뿐이다.

| 하고 싶은 일 | 실제로 일어나는 일 | 파라미터 변경 |
|---|---|---|
| 대화에 사내 문서를 붙여 넣기 | 이번 요청의 입력이 늘어남 | 없음 |
| `CLAUDE.md` 에 팀 규칙 적기 | Claude Code 가 세션마다 규칙을 입력에 넣어 보냄 ([09회차](/tech-blog/post/0162-ai-practice-claude-md-auto-memory/)) | 없음 |
| 사내 데이터로 모델을 다시 학습하기 | 미세 조정. Claude API 는 현재 제공하지 않음 | 있음 |

### 1.4 다음 토큰 예측

LLM 은 글을 어떻게 만들까. **토큰**(token: 모델이 글을 처리하는 가장 작은 단위. 단어, 단어 조각, 글자 등)을 하나씩 이어 붙인다. Claude 의 바탕 모델은 **자기 회귀 언어 모델**(autoregressive language model: 앞서 만든 출력을 다음 예측의 입력으로 다시 넣어 하나씩 이어 만드는 모델)이다. Anthropic 용어집은 자기 회귀 언어 모델이 앞 글을 보고 다음 단어를 예측하도록 사전 학습된다고 적었다.

```mermaid
flowchart LR
    P["입력: 주문 취소 요청 을"] --> M1["다음 토큰 예측"]
    M1 -->|"접수"| P2["주문 취소 요청 을 접수"]
    P2 --> M2["다음 토큰 예측"]
    M2 -->|"했습니다"| P3["... 접수 했습니다"]
    P3 --> M3["다음 토큰 예측"]
    M3 -->|"끝"| E["출력 완료"]
```

다이어그램 설명: 모델은 매번 지금까지의 글 전체를 입력으로 받아 다음 토큰 하나를 고른다. 고른 토큰을 붙인 글이 다음 입력이 된다. 끝을 뜻하는 토큰이 나오거나 정해진 길이에 닿으면 멈춘다.

"다음 토큰 예측" 은 LLM 을 얕보는 말이 아니다. 다음 토큰을 잘 맞히려면 문법, 사실, 코드 구조, 질문 의도까지 파악해야 한다. 동시에 "그럴듯한 다음 토큰" 을 고르는 방식이라 사실이 아닌 내용도 만들 수 있다. 다시 말해 생성 결과는 늘 검증 대상이다.

같은 입력이면 같은 답이 나올까. 그렇지 않다. 모델은 후보 토큰마다 확률을 계산하고 확률에 따라 고른다. 용어집의 temperature 항목은 temperature 를 0 으로 두어도 결과가 완전히 결정적이지 않다고 적었다. 그래서 LLM 출력은 "같은 결과" 대신 "형식과 사실이 맞는가" 로 검사한다.

### 1.5 지식 기준 시점

모델은 학습 데이터에 있던 내용만 안다. 학습 데이터를 모은 마지막 날짜를 **지식 기준 시점**(knowledge cutoff: 모델의 지식이 가장 넓고 믿을 만한 마지막 날짜)이라고 부른다. Models overview 문서 기준(확인일 2026-11-14) 최신 Claude 모델 네 개는 모두 2026년 6월이다.

지식 기준 시점 뒤에 나온 라이브러리 버전과 회사 내부 코드는 모델이 모른다. 모르면서도 옛 정보로 그럴듯하게 답할 수 있다. 해결 방법은 모델을 다시 학습시키는 일이 아니다. 필요한 정보를 입력에 넣어 준다. 공식 문서를 붙여 넣거나, 파일을 읽고 웹을 검색하는 도구를 모델에게 준다. 필요한 문서 조각을 자동으로 찾아 넣는 방법이 [17회차](/tech-blog/post/0170-ai-practice-rag-local-basics/)의 RAG 다.

### 1.6 모델은 요청 사이에 아무것도 기억하지 않는다

이번 회차에서 가장 중요한 사실이다. Claude Code 문서는 다음처럼 적었다.

> "Each time you send a message in Claude Code, it makes a new API request. The model doesn't remember anything between requests, so Claude Code re-sends the full context: the system prompt, your project context, every prior message and tool result, and your new message."

> 풀이: Claude Code 에서 메시지를 보낼 때마다 새 API 요청이 만들어진다. 모델은 요청 사이에 아무것도 기억하지 않는다. 그래서 Claude Code 는 시스템 프롬프트, 프로젝트 컨텍스트, 앞선 모든 메시지와 도구 결과, 새 메시지를 모두 다시 보낸다.

Claude API 문서도 Messages API 가 **무상태**(stateless: 서버가 요청 사이에 클라이언트 정보를 기억하지 않아, 요청마다 필요한 정보를 모두 담아 보내야 하는 성질)라서 항상 대화 기록 전체를 보낸다고 적었다. 로그인 상태를 서버 메모리 대신 요청마다 실어 보내는 토큰으로 확인하는 REST API 와 같은 방식이다.

```mermaid
sequenceDiagram
    participant U as 사용자
    participant C as 클라이언트 (Claude Code)
    participant M as 모델 (API)
    U->>C: 1번째 메시지
    C->>M: 요청 1 = [1번째]
    M-->>C: 응답 1
    U->>C: 2번째 메시지
    C->>M: 요청 2 = [1번째, 응답 1, 2번째]
    M-->>C: 응답 2
    U->>C: 3번째 메시지
    C->>M: 요청 3 = [1번째, 응답 1, 2번째, 응답 2, 3번째]
    M-->>C: 응답 3
```

다이어그램 설명: 대화 기록을 들고 있는 쪽은 클라이언트다. 클라이언트는 요청마다 지금까지의 대화 전체를 담아 보내므로 요청이 점점 커진다. 모델은 요청 하나를 처리하면 아무것도 남기지 않는다.

모델이 기억하지 않는다는 사실에서 이 과정 뒤쪽의 주제가 대부분 나온다.

| 결과 | 설명 | 다루는 회차 |
|---|---|---|
| 대화가 길수록 비용이 커진다 | 요청마다 앞 대화가 입력 토큰으로 다시 들어간다 | 03 |
| 새 세션은 빈 상태에서 시작한다 | 이전 대화가 입력에 없으면 모델은 모른다 | 05 |
| 필요 없는 대화는 줄이거나 비운다 | `/compact`, `/clear` 로 다시 보낼 양을 줄인다 | 10 |
| 같은 앞부분은 재사용한다 | 매번 같은 앞부분을 다시 계산하지 않게 프롬프트 캐싱을 쓴다 | 11 |

### 1.7 모델, 채팅 서비스, 코딩 에이전트

"Claude 가 내 파일을 고쳤다" 는 문장에서 파일을 실제로 고친 주체는 누구일까. 모델이 아니다. "Claude" 라는 이름은 세 층을 가리킬 수 있다.

| 층 | 무엇인가 | 할 수 있는 일 | 예 |
|---|---|---|---|
| 모델 | 입력 토큰을 받아 출력 토큰을 만드는 LLM | 글을 읽고 글을 만든다. 스스로 파일을 열지 못한다 | Claude Opus 5.5 |
| 채팅 서비스 | 모델 앞에 대화 화면을 붙인 제품 | 대화하며 답을 보여 준다. 적용은 사람이 한다 | 웹과 앱의 Claude |
| 코딩 에이전트 | 모델에게 파일 읽기, 수정, 명령 실행 도구를 주고 반복 작업을 맡기는 프로그램 | 코드를 읽고 고치고 테스트를 돌린 뒤 다음 행동을 고른다 | Claude Code |

Claude Code 용어집은 **에이전트 하네스**(agentic harness: 모델을 쓸모 있는 코딩 에이전트로 만드는 도구, 컨텍스트 관리, 실행 환경의 묶음)를 설명한다. 설명 안에 "Claude Code is the harness; Claude is the model inside it" 라는 문장이 있다. 풀이하면 "Claude Code 는 하네스이고, Claude 는 안에 든 모델이다" 라는 뜻이다.

```mermaid
flowchart LR
    U["사용자"] --> CC["Claude Code (하네스)<br/>도구, 권한, 대화 기록"]
    CC -->|"대화 전체와 도구 결과"| MD["Claude 모델<br/>다음 토큰 예측"]
    MD -->|"답, 또는 도구 사용 요청"| CC
    CC -->|"도구 실행"| FS["파일, 터미널, git"]
    FS -->|"실행 결과"| CC
```

다이어그램 설명: 모델은 "이 파일을 읽겠다" 는 글을 돌려줄 뿐이다. Claude Code 가 실제로 파일을 읽고, 읽은 내용을 다음 요청에 담아 다시 보낸다. 무엇을 할지는 모델이 판단하고, 실행은 Claude Code 가 한다. 반복 구조는 [05회차](/tech-blog/post/0158-ai-practice-claude-code-how-it-works/)에서 자세히 본다.

## 2. 실습

### 실습 1. 대화를 이어 주는 주체가 Claude Code 임을 확인하기

**해결할 문제**: 모델이 기억하지 않는다면, 어제 대화를 이어 갈 때는 무슨 일이 일어날까. 같은 질문을 새 세션과 이어 간 세션에 각각 보내 보자.

다음 명령은 첫 세션에서 주문 번호를 말하고, 새 세션과 첫 세션 이어 가기(`--resume`)에 같은 질문을 보낸다. 비용을 줄이려고 가장 가벼운 Haiku 모델을 쓴다.

```bash
# 1. 첫 세션: 주문 번호를 말하고 세션 ID 를 받아 둔다
R=$(claude -p --model haiku --output-format json "주문 번호 A-1001 을 기억해 줘. 한 문장으로만 답해.")
ID=$(echo "$R" | jq -r .session_id)
echo "$R" | jq -r .result

# 2. 새 세션: 같은 질문
claude -p --model haiku "내가 말한 주문 번호가 뭐야? 모르면 모른다고 한 문장으로 답해."

# 3. 첫 세션 이어 가기: 같은 질문
claude -p --resume "$ID" --model haiku "내가 말한 주문 번호가 뭐야? 한 문장으로 답해."

# 4. 세션 기록 파일에 쌓인 메시지 종류 보기
for f in ~/.claude/projects/<프로젝트 폴더>/*.jsonl; do
  echo "$(basename "$f"): $(jq -r 'select(.type=="user" or .type=="assistant") | .type' "$f" | tr '\n' ' ')"
done
```

**실행 결과** (2026-12-19, macOS, Claude Code 2.1.332. 세션 ID 와 답 문장은 실행마다 다르다)

```text
--- 1: 주문 번호 A-1001을 기억하겠습니다.
--- 2 (새 세션): 모르겠어요. 이 대화에서 주문 번호를 말씀하신 적이 없어서, 번호를 알려주시면 그때부터 기억하고 사용할게요.
--- 3 (--resume 1번 세션): 주문 번호는 A-1001입니다.
183f3151-783e-4f4f-8b5b-e292021c2fd9.jsonl: user assistant assistant
db0c200c-9f0d-495c-9b1b-7c3caf570917.jsonl: user assistant user assistant
```

**결과 해석**

- 2번 새 세션은 주문 번호를 모른다. 같은 모델이지만 요청에 첫 대화가 들어 있지 않기 때문이다.
- 3번은 주문 번호를 안다. 모델이 기억해서가 아니다. Claude Code 는 대화를 `~/.claude/projects/` 아래 JSONL 파일에 저장한다. 저장한 첫 대화를 다시 읽어 요청에 담아 보냈기 때문이다.
- `db0c200c...` 파일에는 첫 세션의 질문과 답, 이어 간 질문과 답이 쌓였다. 이어 갈수록 다시 보낼 기록이 길어진다. [03회차](/tech-blog/post/0156-ai-practice-token-context-window-cost/)에서 이 길이를 토큰으로 세어 본다.
- `-p` 는 대화 화면 없이 한 번 묻고 끝내는 옵션이다. `--continue` 는 "가장 최근 세션" 을 이어 간다. 중간에 다른 세션을 열었다면 `--resume <세션 ID>` 로 정확히 고른다.

## 3. 실무 요령과 자주 하는 실수

문제를 보고 바로 LLM 부터 고르지 않는다. 아래 순서로 가장 단순한 방법을 고른다.

```mermaid
flowchart TD
    A["해야 할 일"] --> B{"규칙이 분명하고<br/>잘 바뀌지 않는가"}
    B -->|"예"| C["일반 코드<br/>예: 할인율 계산"]
    B -->|"아니오"| D{"과거 정답 데이터로<br/>숫자나 분류를 맞히는가"}
    D -->|"예"| E["전통적 머신러닝<br/>예: 사기 확률"]
    D -->|"아니오"| F{"사람이 읽을 글이나<br/>코드를 만드는가"}
    F -->|"예"| G["LLM<br/>예: 로그 요약, PR 설명"]
    G --> H["결과 검증과<br/>사람 승인 단계를 둔다"]
```

다이어그램 설명: 규칙으로 되는 일은 코드가 가장 정확하고 싸다. LLM 은 글 생성과 이해가 필요한 일에 쓰고, 틀렸을 때 피해가 큰 곳에는 검증 단계를 둔다.

| 증상 | 원인 | 해결 |
|---|---|---|
| 회의에서 "AI" 로 서로 다른 것을 이야기한다 | 가장 넓은 말을 썼다 | 규칙 기반, 머신러닝 모델, LLM, 코딩 에이전트처럼 좁은 이름을 쓴다 |
| 할인 금액 계산을 LLM 에 맡겼더니 가끔 틀린다 | 규칙이 분명한 계산에 생성 모델을 썼다 | 정확한 계산은 코드로 한다 |
| LLM 답을 사실로 믿고 고객에게 보냈다 | 생성 결과는 그럴듯한 토큰의 연결이다 | 원문과 대조하는 검증 단계를 둔다 |
| 대화에 문서를 넣었으니 다음 세션에서도 알 거라 생각했다 | 추론은 파라미터를 바꾸지 않는다 | 다시 필요하면 다시 넣는다. 늘 필요한 규칙은 `CLAUDE.md` 에 둔다 ([09회차](/tech-blog/post/0162-ai-practice-claude-md-auto-memory/)) |
| 최신 라이브러리 질문에 옛 API 로 답한다 | 지식 기준 시점 뒤의 정보다 | 공식 문서를 넣어 주거나 검색 도구를 쓰게 한다 |
| "Claude Code 를 업데이트했으니 모델도 바뀌었다" 고 생각했다 | 프로그램과 모델을 같은 것으로 봤다 | `claude --version` 은 프로그램 버전이다. 모델은 `--model` 이나 설정으로 따로 정한다 ([04회차](/tech-blog/post/0157-ai-practice-model-effort-selection/)) |

## 4. 이해 확인

1. if 문 세 개로 만든 사기 탐지 기능은 머신러닝인가?
   - 정답: 아니다. 넓은 뜻의 AI 라고 부를 수는 있다. 하지만 데이터로 학습한 파라미터가 없고 사람이 규칙을 모두 썼다.
2. Claude Code 대화에 사내 위키 문서를 붙여 넣었다. 모델의 파라미터는 바뀌는가?
   - 정답: 바뀌지 않는다. 문서는 이번 요청의 입력이 될 뿐이다. 사용자가 Claude 를 쓰는 순간은 언제나 추론이다.
3. 실습 1에서 2번 새 세션이 주문 번호를 모르고 3번은 안 이유는 무엇인가?
   - 정답: 3번 요청에는 Claude Code 가 저장해 둔 첫 대화가 함께 담겨 갔기 때문이다. 모델은 요청 사이에 아무것도 기억하지 않는다.
4. 대화를 오래 이어 갈수록 요청 비용이 커지는 이유를 한 문장으로 말해 보자.
   - 정답: 클라이언트가 요청마다 앞의 대화 전체를 다시 보내므로 입력 토큰이 계속 쌓이기 때문이다.

## 5. 정리

- AI 는 가장 넓은 말이고 머신러닝, 딥러닝, 생성형 AI, LLM 순서로 좁아진다.
- 모델은 구조와 파라미터의 묶음이다. 학습은 파라미터를 고치고, 사용자가 쓰는 추론은 파라미터를 읽기만 한다.
- LLM 은 다음 토큰 예측을 반복해 글을 만든다. 그래서 그럴듯하지만 틀릴 수 있고, 같은 입력에도 답이 달라질 수 있다.
- 모델은 지식 기준 시점까지만 알고, 요청 사이에 아무것도 기억하지 않는다. 필요한 정보는 매번 입력에 담아 보내야 한다.
- Claude 는 모델이고 Claude Code 는 하네스다. 대화를 저장하고 다시 보내는 일도 Claude Code 가 한다.

## 6. 다음 회차

[02회차](/tech-blog/post/0155-ai-practice-llm-neural-network-transformer/) — LLM 이 글을 만드는 방식: 신경망, 임베딩, Transformer 를 그림으로 이해하기. 이번 회차에서 "구조" 라고만 부른 Transformer 가 무엇을 하는지 본다. 입력이 길어질수록 계산이 무거워지고, 긴 입력의 중간 정보를 놓치기 쉬운 이유도 함께 본다.

## 출처

확인일은 따로 적지 않은 경우 2026-11-14 (원본 1, 2장 작성 시 확인) 이다.

- [Anthropic, Glossary](https://platform.claude.com/docs/en/about-claude/glossary) — LLM, 사전 학습("predict the next word"), 미세 조정, RLHF, 토큰, temperature("not be fully deterministic") 정의의 근거. 사전 학습 모델이 원래부터 지시를 잘 따르지는 않는다는 설명, Claude API 가 현재 미세 조정을 제공하지 않는다는 설명의 근거
- [Anthropic, Models overview](https://platform.claude.com/docs/en/models/overview) — 최신 모델 이름, 지식 기준 시점(Reliable knowledge cutoff) 의 뜻과 값의 근거
- [Anthropic, Using the Messages API](https://platform.claude.com/docs/en/build-with-claude/working-with-messages) — Messages API 가 무상태이고 대화 기록 전체를 보낸다는 문장의 근거
- [Claude Code, How Claude Code uses prompt caching](https://code.claude.com/docs/en/prompt-caching) — "The model doesn't remember anything between requests" 문장과 Claude Code 가 전체 컨텍스트를 다시 보낸다는 설명의 근거
- [Claude Code, How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works) — 세션 기록이 `~/.claude/projects/` 아래 JSONL 파일로 저장된다는 설명의 근거
- [Claude Code, Glossary](https://code.claude.com/docs/en/glossary) — 에이전트 하네스의 정의와 "Claude Code is the harness; Claude is the model inside it" 문장의 근거
- 실습 1 직접 실행 결과 (2026-12-19, macOS, Claude Code 2.1.332, 모델 Haiku) — `-p`, `--output-format json`, `--resume`, 세션 JSONL 파일 동작의 근거. `claude --help` 의 `--continue`, `--resume` 설명도 같은 날 확인했다

## 용어 정의

> 본문에 처음 나온 순서대로 정리했다. 정의 안에서 새로 등장한 용어는 끌어들인 항목 바로 아래에 들여 써서 추가했다. 새 용어가 더 나오지 않을 때까지 반복했다.

- **AI**(Artificial Intelligence, 인공지능): 사람이 지능을 써서 하던 판단, 예측, 생성을 컴퓨터가 하게 하는 기술 전체다. 사람이 규칙을 직접 쓴 프로그램도 포함하는 가장 넓은 말이다.
- **머신러닝**(machine learning): 사람이 규칙을 쓰는 대신 데이터에서 규칙을 찾게 하는 방법이다. 찾은 규칙은 파라미터라는 숫자로 저장된다.
- **딥러닝**(deep learning): 층을 깊게 쌓은 신경망으로 학습하는 머신러닝이다. 쓸모 있는 특징을 데이터에서 스스로 만들어 내지만 데이터와 계산이 많이 필요하다.
  - **신경망**(neural network): 단순한 계산 단위를 연결하고 층으로 쌓아 입력에서 출력을 계산하는 모델 구조다.
  - **특징**(feature): 모델에 넣는 입력 값 하나하나다. 예: 주문 금액, 결제 실패 횟수.
- **생성형 AI**(generative AI): 글, 코드, 이미지, 음성 같은 새 콘텐츠를 만드는 AI 다. 정해진 답 중에 고르는 분류 모델과 다르다.
- **LLM**(Large Language Model, 대규모 언어 모델): 아주 많은 글로 학습해 글을 이해하고 만드는 큰 모델이다. 파라미터가 아주 많다. Claude 가 LLM 이다.
- **모델**(model): 입력을 받아 출력을 계산하는 구조와 학습으로 정해진 숫자의 묶음이다.
- **파라미터**(parameter): 학습하는 동안 컴퓨터가 고치는 모델 안의 숫자다. 지식을 문장이 아니라 숫자의 조합으로 담는다.
- **Transformer**: LLM 이 쓰는 신경망 구조다. 2017년 논문 「Attention Is All You Need」 에서 제안됐다. [02회차](/tech-blog/post/0155-ai-practice-llm-neural-network-transformer/)에서 다룬다.
- **학습**(training): 예측과 정답의 차이가 줄도록 파라미터를 고치는 과정이다.
  - **손실**(loss): 모델의 예측이 정답과 얼마나 다른지 나타내는 값이다. 작을수록 잘 맞힌다.
- **추론**(inference): 학습이 끝난 모델에 새 입력을 넣어 출력을 계산하는 과정이다. 파라미터를 읽기만 한다.
- **사전 학습**(pretraining): 정답 표시가 없는 방대한 글로 언어 모델을 처음 학습시키는 과정이다. Claude 의 경우 앞 글을 보고 다음 단어를 예측하게 학습한다.
- **미세 조정**(fine-tuning): 사전 학습한 모델을 추가 데이터로 더 학습시켜 특정 작업이나 형식에 맞추는 과정이다.
- **RLHF**(Reinforcement Learning from Human Feedback, 사람 피드백 강화 학습): 사람이 여러 답변에 매긴 순위를 바탕으로 더 선호되는 답을 내도록 모델을 훈련하는 기법이다.
  - **강화 학습**(reinforcement learning): 행동의 결과로 받은 보상이 커지는 쪽으로 행동 방식을 고쳐 가는 학습 방법이다.
- **토큰**(token): 모델이 글을 처리하는 가장 작은 단위다. 단어, 단어 조각, 글자, 바이트에 대응할 수 있다. [03회차](/tech-blog/post/0156-ai-practice-token-context-window-cost/)에서 다룬다.
- **자기 회귀 언어 모델**(autoregressive language model): 앞서 만든 출력을 다음 예측의 입력으로 다시 넣어 토큰을 하나씩 이어 만드는 언어 모델이다.
- **temperature**: 다음 토큰을 고를 때 무작위성의 정도를 정하는 설정이다. 0 으로 두어도 결과가 완전히 같지는 않다.
- **지식 기준 시점**(knowledge cutoff): 모델의 지식이 가장 넓고 믿을 만한 마지막 날짜다. 이후의 정보는 입력이나 도구로 넣어 줘야 한다.
- **RAG**(Retrieval-Augmented Generation, 검색 증강 생성): 질문과 관련된 문서 조각을 찾아 프롬프트에 넣고 답을 만들게 하는 방식이다. [17회차](/tech-blog/post/0170-ai-practice-rag-local-basics/)에서 다룬다.
  - **프롬프트**(prompt): 모델에게 보내는 입력 글 전체다. 지시, 자료, 대화 기록이 들어간다.
- **무상태**(stateless): 서버가 요청 사이에 클라이언트 정보를 기억하지 않는 성질이다. 요청마다 필요한 정보를 모두 담아 보내야 한다.
- **API**(Application Programming Interface): 프로그램이 다른 프로그램의 기능을 부르는 정해진 창구다. Claude 모델은 Messages API 로 부른다.
- **시스템 프롬프트**(system prompt): 대화 앞에 두어 모델의 역할과 규칙을 정하는 지시다. Claude Code 는 요청마다 시스템 프롬프트를 함께 보낸다.
- **세션**(session): Claude Code 에서 한 번 시작해 이어지는 대화 단위다. 대화 기록이 JSONL 파일로 저장된다.
  - **JSONL**(JSON Lines): 한 줄에 JSON 객체 하나씩 적는 파일 형식이다.
- **프롬프트 캐싱**(prompt caching): 요청마다 같은 앞부분을 다시 계산하지 않고 저장해 둔 결과를 재사용하는 기능이다. 비용과 시간을 줄인다. [11회차](/tech-blog/post/0164-ai-practice-prompt-caching/)에서 다룬다.
- **코딩 에이전트**(coding agent): 모델에게 파일 읽기, 수정, 명령 실행 도구를 주고 결과를 보며 반복 작업을 맡기는 프로그램이다. 예: Claude Code.
- **에이전트 하네스**(agentic harness): 모델을 쓸모 있는 코딩 에이전트로 만드는 도구, 컨텍스트 관리, 실행 환경의 묶음이다. Claude Code 가 하네스이고 Claude 가 안에 든 모델이다.
  - **컨텍스트**(context): 모델이 한 번의 응답을 만들 때 보는 입력 전체다. [03회차](/tech-blog/post/0156-ai-practice-token-context-window-cost/)와 [10회차](/tech-blog/post/0163-ai-practice-context-management/)에서 다룬다.
