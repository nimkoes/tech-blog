---
title: AI, 머신러닝, 생성형 AI, LLM은 어떻게 다른가
description: >-
  AI, 머신러닝, 딥러닝, 생성형 AI, LLM의 포함 관계를 구분하고, 규칙 기반 프로그램과 학습 모델의 차이, LLM이 다음 토큰을 예측해 글을 만드는 방식, 모델과 코딩 에이전트의 차이를 정리했다.
publishedAt: '2026-11-22'
updatedAt: '2026-12-17'
tags:
  - AI
  - 머신러닝
  - 생성형 AI
  - LLM
status: published
reviewedAt: '2026-12-17'
sources:
  - 'https://platform.claude.com/docs/en/about-claude/glossary'
  - 'https://platform.claude.com/docs/en/models/overview'
  - 'https://code.claude.com/docs/en/overview'
  - 'https://code.claude.com/docs/en/how-claude-code-works'
  - 'https://code.claude.com/docs/en/glossary'
  - 'https://academy.claude.com/courses/claude-code-101'
  - 'https://arxiv.org/abs/1706.03762'
---
# AI, 머신러닝, 생성형 AI, LLM은 어떻게 다른가

> AI 실무 01 / 45, 파트 1. AI와 모델의 기초

## 0. 한눈에 보기

- **AI**(Artificial Intelligence, 인공지능: 사람이 지능을 써서 하던 판단, 예측, 생성 같은 일을 컴퓨터가 하도록 만드는 기술 전체)는 가장 넓은 말이다. 머신러닝, 딥러닝, 생성형 AI, LLM은 모두 AI 안에 들어간다.
- **머신러닝**(machine learning, 기계 학습: 사람이 규칙을 직접 쓰는 대신 데이터에서 규칙을 찾아내게 하는 방법)은 AI를 만드는 여러 방법 중 하나다.
- **생성형 AI**(generative AI: 새 글, 코드, 이미지 같은 콘텐츠를 만들어 내는 AI)는 머신러닝 모델 중 "무언가를 만들어 내는" 쪽이다.
- **LLM**(Large Language Model, 대규모 언어 모델: 아주 많은 글로 학습해 글을 이해하고 만들어 내는 큰 모델)은 글을 다루는 생성형 AI이다. Claude는 LLM이다.
- LLM은 "앞의 글을 보고 다음에 올 **토큰**(token: 모델이 글을 처리하는 가장 작은 단위. 단어, 단어 조각, 글자 등)을 예측하는 일"을 되풀이해서 글을 만든다.
- LLM, 채팅 서비스, 코딩 에이전트는 서로 다른 층이다. Claude는 모델이고, Claude Code는 모델에게 도구를 주고 실행을 맡는 바깥 층이다.
- 레시피 네 가지로 직접 확인한다.
  1. 사람이 쓴 규칙(if 문)으로 주문 사기를 판단하기
  2. 같은 판단을 과거 데이터로 학습한 모델로 하기
  3. 다음 토큰 예측으로 글을 만드는 아주 작은 장난감 모델 돌려 보기
  4. `claude --version` 으로 이 과정의 기준 버전을 기록하고, 모델과 도구의 층을 구분하기

## 1. 목표

이 장을 마치면 다음을 할 수 있다.

1. AI, 머신러닝, 딥러닝, 생성형 AI, LLM의 포함 관계를 그림으로 설명할 수 있다.
2. 규칙 기반 프로그램과 학습 기반 모델의 차이를 Spring 백엔드 예제(주문 사기 탐지)로 구분할 수 있다.
3. 생성형 AI가 "다음 토큰 예측"을 되풀이해서 글을 만든다는 사실을 장난감 코드로 보여 줄 수 있다.
4. LLM, 채팅 서비스, 코딩 에이전트가 각각 어느 층에 있는지 말할 수 있다.

원전 대응: 이 장은 Claude Code 101 학습 목표에 직접 대응하지 않는다. 7장에서 다룰 원전 학습 목표가 있다. "Explain what an AI coding agent is and how Claude Code differs from chat-based AI tools"(AI 코딩 에이전트가 무엇이고 Claude Code가 채팅형 AI 도구와 어떻게 다른지 설명하기)다. 이 장은 원전 학습 목표의 바탕 지식이다.

## 2. 먼저 알아둘 것

백엔드 개발자는 매일 규칙을 코드로 쓴다. "결제 금액이 0원 이하면 거절한다", "배송이 시작되면 취소할 수 없다" 같은 규칙이다. 규칙을 코드로 쓴 프로그램은 입력과 사람이 쓴 규칙을 받아 출력을 낸다.

```text
입력 → [사람이 쓴 규칙] → 출력
```

머신러닝은 방향이 다르다. 사람은 과거 입력과 과거 정답을 모아 준다. 컴퓨터가 입력과 정답 사이의 관계를 찾아 숫자 묶음으로 저장한다. 저장된 숫자 묶음을 **모델**(model: 입력을 받아 출력을 계산하는 구조와, 학습으로 정해진 숫자들의 묶음)이라고 부른다. 새 입력이 오면 모델이 출력을 계산한다.

```text
과거 입력과 과거 정답 → [학습] → 모델
새 입력 → [모델] → 출력
```

두 방식은 경쟁 관계가 아니다. 실제 서비스는 둘을 섞는다. 예를 들어 주문 서버의 Spring 코드가 요청 검증, 권한 확인, 저장을 맡고, 판단이 어려운 지점에서만 모델을 부른다. 학습과 모델의 구체적인 의미는 2장에서 자세히 다룬다.

이 장의 코드는 `order-api`(Spring Boot, 패키지 `com.example.order`)의 업무를 소재로 쓴다. `order-api` 는 이 과정 전체에서 쓰는 가상의 주문 서비스 저장소다. 다만 실행하기 쉽도록 Spring 없이 평범한 Java와 Kotlin 프로그램으로 만들었다.

## 3. 핵심 개념

### 3.1 포함 관계 한 장으로 보기

```mermaid
flowchart TB
    subgraph AI["AI (인공지능)<br/>규칙 기반 시스템도 포함"]
        subgraph ML["머신러닝<br/>데이터에서 규칙을 학습"]
            subgraph DL["딥러닝<br/>여러 층의 신경망으로 학습"]
                subgraph GEN["생성형 AI<br/>새 콘텐츠를 만듦"]
                    LLM["LLM<br/>글을 이해하고 만듦<br/>(예: Claude)"]
                    IMG["이미지 생성 모델<br/>음성 생성 모델 등"]
                end
                CLS["분류, 인식 모델<br/>(예: 사진 속 불량품 찾기)"]
            end
            TRAD["전통적 머신러닝<br/>(예: 사기 확률 예측)"]
        end
        RULE["규칙 기반 프로그램<br/>(예: if 문 사기 탐지)"]
    end
```

다이어그램 설명: 가장 바깥 상자가 AI이다. AI 안에는 사람이 규칙을 직접 쓴 프로그램도 있고, 데이터로 규칙을 배운 머신러닝도 있다. 머신러닝 안에 딥러닝이 있고, 딥러닝 모델 중 새 콘텐츠를 만드는 쪽이 생성형 AI이다. 생성형 AI 중 글을 다루는 모델이 LLM이다. 포함 관계 그림은 입문용으로 단순화했다. 실제로는 딥러닝을 쓰지 않는 생성 기법도 있고, 한 제품 안에서 여러 층의 기술을 함께 쓴다.

바깥 층부터 한 층씩 안으로 들어가며 보자.

### 3.2 AI: 가장 넓은 말

AI는 특정 기술 하나가 아니라 "사람의 판단이 필요해 보이는 일을 컴퓨터가 하게 하는 기술" 전체를 부르는 말이다. 그래서 문맥에 따라 범위가 크게 달라진다. 회사 소개 글에서는 if 문으로 만든 추천 기능도 AI라고 부르고, 연구 문서에서는 학습한 모델만 AI라고 부르기도 한다.

이 과정에서는 AI를 가장 넓은 뜻으로 쓴다. 대신 이야기할 때는 "AI"라는 말 대신 더 좁은 이름(머신러닝 모델, LLM, 코딩 에이전트)을 쓰도록 연습한다. 좁은 이름을 써야 "무엇이 학습되었고, 무엇이 사람이 쓴 규칙인지"가 분명해지기 때문이다.

### 3.3 머신러닝: 데이터에서 규칙을 찾는다

머신러닝은 사람이 규칙을 모두 쓰지 않는다. 사람은 다음 세 가지를 준비한다.

1. **학습 데이터**(training data: 모델이 규칙을 찾는 데 쓰는 과거 사례 모음): 예를 들어 지난 1년 동안의 주문과 "사기였는지 아닌지" 정답.
2. **특징**(feature: 모델에 넣는 입력 값 하나하나. 예를 들어 주문 금액, 결제 실패 횟수): 어떤 값을 모델에게 보여 줄지 사람이 고른다.
3. **목표**: 무엇을 맞히게 할지 정한다. 예를 들어 "주문이 사기일 확률".

다음으로 컴퓨터가 학습 데이터를 반복해서 보면서, 예측과 정답의 차이가 줄어들도록 모델 안의 숫자를 조금씩 고친다. 모델 안의 숫자를 **파라미터**(parameter: 학습하는 동안 컴퓨터가 고치는 모델 안의 숫자)라고 부른다. 레시피 2에서 파라미터 세 개짜리 모델이 학습되는 모습을 직접 본다.

머신러닝이 늘 글을 만드는 것은 아니다. 분류(사기인가 아닌가), 예측(배송이 몇 시간 늦을까), 추천(고객이 살 만한 상품)도 머신러닝이 많이 하는 일이다.

### 3.4 딥러닝: 층을 깊게 쌓은 신경망

**신경망**(neural network: 간단한 계산 단위를 여러 개 연결하고 층으로 쌓아, 입력에서 출력을 계산하는 모델 구조)은 머신러닝 모델 구조 중 하나다. 층을 여러 겹 깊게 쌓은 신경망으로 학습하는 방법을 **딥러닝**(deep learning: 층을 깊게 쌓은 신경망으로 학습하는 머신러닝 방법)이라고 부른다. 층이 깊으면 사람이 특징을 일일이 골라 주지 않아도 모델이 데이터에서 쓸모 있는 특징을 스스로 만들어 낸다. 대신 데이터와 계산이 많이 필요하다.

LLM은 딥러닝 모델이다. LLM이 쓰는 신경망 구조인 Transformer는 3장에서 다룬다.

### 3.5 생성형 AI: 새 콘텐츠를 만든다

생성형 AI는 학습한 데이터의 패턴을 바탕으로 새 콘텐츠를 만든다. 글, 코드, 이미지, 음성이 모두 대상이다. 분류 모델이 "사기다, 아니다"처럼 정해진 답 중 하나를 고른다면, 생성형 AI는 정해지지 않은 새 결과물을 만들어 낸다.

새 결과물을 만든다는 성질 때문에 생성형 AI의 출력은 그럴듯하지만 틀릴 수 있다. Anthropic 용어집은 정직한 AI의 조건을 설명한다. 조건 중에 "not hallucinate or confabulate"(사실이 아닌 내용을 지어내지 않는다)가 있다. 지어내지 않는 것을 목표로 훈련한다는 말은, 거꾸로 생성 모델이 지어낼 수 있다는 뜻이기도 하다. 그래서 생성 결과는 항상 검증 대상이다.

### 3.6 LLM: 글을 다루는 큰 모델

Anthropic 용어집은 LLM을 다음처럼 설명한다.

> "Large language models (LLMs) are AI language models with many parameters that are capable of performing a variety of surprisingly useful tasks."

우리말로 풀면 "LLM은 파라미터가 아주 많은 AI 언어 모델로, 놀랄 만큼 다양한 쓸모 있는 일을 해낸다"는 뜻이다. 같은 항목은 LLM이 방대한 글로 학습해 사람처럼 글을 쓰고, 질문에 답하고, 정보를 요약한다고 설명한다. 그리고 Claude가 LLM을 바탕으로 하며, 미세 조정과 RLHF로 추가 훈련되었다고 적었다. 미세 조정과 RLHF는 2장에서 다룬다.

Anthropic의 모델 개요 문서는 첫 문장에서 Claude를 소개한다. 문장은 "a family of state-of-the-art large language models developed by Anthropic"(Anthropic이 개발한 최신 대규모 언어 모델 제품군)이다. 확인일(2026-11-14) 기준 최신 모델 표에는 다음 모델이 올라 있다. Claude Fable 5.2, Claude Opus 5.5, Claude Sonnet 5.5, Claude Haiku 5.5 이다. 모델을 고르는 기준은 6장에서 다룬다.

LLM이 모든 생성형 AI는 아니다. 이미지를 만드는 모델이나 음성을 만드는 모델은 생성형 AI지만 LLM이 아니다. 다만 최근 LLM은 글과 함께 이미지를 입력으로 받기도 한다. 모델 개요 문서에 따르면 현재 모델은 모두 "text and image input, text output"(글과 이미지 입력, 글 출력)을 지원한다.

### 3.7 LLM은 "다음 토큰 예측"으로 글을 만든다

LLM은 어떻게 글을 만들까. 원리는 놀랄 만큼 단순한 문장으로 말할 수 있다. **앞의 글을 보고 다음에 올 토큰 하나를 예측한다. 예측한 토큰을 붙인 뒤 다시 다음 토큰을 예측한다.** 한 번에 문단 전체를 만들지 않고 토큰 하나씩 이어 붙인다.

Anthropic 용어집의 사전 학습 항목이 다음 토큰 예측이라는 사실을 직접 적었다.

> "autoregressive language models (such as Claude's underlying model) are pretrained to predict the next word, given the previous context of text in the document."

우리말로 풀면 다음과 같다. Claude의 바탕 모델 같은 **자기 회귀 언어 모델**(autoregressive language model: 자기가 앞서 만든 출력을 다음 예측의 입력으로 다시 넣으며 하나씩 이어 만드는 언어 모델)은 문서 안의 앞 글을 보고 다음 단어를 예측하도록 사전 학습된다. 용어집 문장은 "word"(단어)라고 썼지만, 실제 처리 단위는 토큰이다. 용어집의 토큰 항목은 토큰이 단어, 단어 조각, 글자, 바이트에 대응할 수 있다고 설명한다. 토큰과 토크나이저는 4장에서 자세히 다룬다.

```mermaid
flowchart LR
    P["입력: 주문 취소 요청 을"] --> M1["모델: 다음 토큰 예측"]
    M1 -->|"가장 그럴듯한 토큰: 접수"| P2["주문 취소 요청 을 접수"]
    P2 --> M2["모델: 다음 토큰 예측"]
    M2 -->|"했습니다"| P3["주문 취소 요청 을 접수 했습니다"]
    P3 --> M3["모델: 다음 토큰 예측"]
    M3 -->|"마침표, 또는 끝"| E["출력 완료"]
```

다이어그램 설명: 모델은 매번 지금까지의 글 전체를 입력으로 받아 다음 토큰 하나를 고른다. 고른 토큰을 글 끝에 붙이면 새 입력이 된다. 끝을 뜻하는 토큰이 나오거나 정해진 길이에 닿을 때까지 반복한다. 레시피 3에서 다섯 문장으로 학습한 장난감 모델이 같은 방식으로 문장을 만드는 모습을 본다.

"다음 토큰 예측"이라는 설명이 LLM을 얕보는 말은 아니다. 다음 토큰을 잘 맞히려면 문법, 사실, 코드의 구조, 질문의 의도까지 파악해야 한다. 방대한 글로 학습한 LLM이 요약, 번역, 코드 작성까지 해내는 이유는 문법, 사실, 구조, 의도를 파악해야 다음 토큰을 맞힐 수 있기 때문이다. 동시에 "다음에 올 그럴듯한 토큰"을 고르는 방식이므로, 그럴듯하지만 사실이 아닌 내용도 만들어질 수 있다.

### 3.8 모델, 채팅 서비스, 코딩 에이전트는 다른 층이다

"Claude"라는 이름은 정확히 무엇을 가리킬까. 세 가지를 가리킬 수 있다. 모델, Claude 모델을 쓰는 채팅 서비스, Claude 모델을 쓰는 코딩 도구다. 층을 구분하지 않으면 "Claude가 내 파일을 고쳤다"와 "Claude가 답을 썼다"가 같은 일처럼 들린다.

| 층 | 무엇인가 | 할 수 있는 일 | 예 |
|---|---|---|---|
| 모델 | 입력 토큰을 받아 출력 토큰을 만드는 LLM 자체 | 글을 읽고 글을 만듦. 스스로 파일을 열거나 명령을 실행하지 못함 | Claude Opus 5.5 (API ID `claude-opus-5-5`) |
| 채팅 서비스 | 모델 앞에 대화 화면을 붙인 제품 | 사람과 대화하며 답을 보여 줌. 결과를 적용하는 일은 보통 사람이 함 | 웹과 앱의 Claude |
| 코딩 에이전트 | 모델에게 파일 읽기, 수정, 명령 실행 같은 도구를 주고 반복 작업을 맡기는 프로그램 | 코드를 읽고, 고치고, 테스트를 돌리고, 결과를 보고 다음 행동을 고름 | Claude Code |

Claude Code 공식 문서는 Claude Code를 다음처럼 소개한다.

> "an agentic coding tool that reads your codebase, edits files, runs commands, and integrates with your development tools"

> 풀이: 코드베이스를 읽고, 파일을 고치고, 명령을 실행하고, 개발 도구와 연동하는 에이전트형 코딩 도구다.

Claude Code 용어집은 **에이전트 하네스**(agentic harness: 언어 모델을 쓸모 있는 코딩 에이전트로 만들어 주는 도구, 컨텍스트 관리, 실행 환경의 묶음)를 설명한다. 설명에 "Claude Code is the harness; Claude is the model inside it"(Claude Code는 하네스이고, Claude는 안에 든 모델이다)라는 문장이 있다.

```mermaid
flowchart TB
    U["사용자"] --> CC["Claude Code (하네스)<br/>도구: 파일 읽기, 수정, 명령 실행<br/>권한 확인, 대화 기록 관리"]
    CC -->|"요청: 지금까지의 대화와 도구 결과"| MD["Claude 모델 (LLM)<br/>다음 토큰 예측"]
    MD -->|"응답: 글, 또는 도구를 쓰겠다는 요청"| CC
    CC -->|"도구 실행"| FS["저장소 파일, 터미널, git"]
    FS -->|"실행 결과"| CC
```

다이어그램 설명: 모델은 글을 받아 글을 돌려줄 뿐이다. "이 파일을 읽겠다"는 응답이 오면 Claude Code가 실제로 파일을 읽고, 읽은 내용을 다음 요청에 담아 모델에게 다시 보낸다. 파일을 여는 일은 Claude Code가 하고, 무엇을 열지 고르는 판단은 모델이 한다. 도구와 반복의 구조는 8장에서, 채팅형 AI와 코딩 에이전트의 차이는 7장에서 자세히 다룬다.

## 4. 레시피

### 레시피 1. 사람이 쓴 규칙으로 주문 사기 판단하기

**해결할 문제**: 규칙 기반 프로그램이 어떻게 판단하는지, 그리고 규칙의 경계에서 어떤 일이 생기는지 직접 보고 싶다.

**상황**: `order-api` 의 주문 생성 흐름에 사기 의심 주문을 걸러 내는 단계를 넣는다고 생각해 보자. 운영 담당자와 상의해 규칙 세 개를 정했다.

- 최근 10분 동안 결제 실패가 3회 이상이면 차단(`BLOCK`)한다.
- 주문 금액이 100만 원 이상이면 사람이 검토(`REVIEW`)한다.
- 카드 발급 국가와 배송 국가가 다르면 사람이 검토한다.

판단에 쓰는 값만 담은 작은 타입 `OrderSignal` 을 만들었다. 이 과정의 공통 클래스 `Order` 와 헷갈리지 않도록 이름을 따로 지었다.

Java:

```java
import java.util.List;

public class RuleBasedFraudCheck {

    // 주문 한 건의 특징. 금액은 원 단위, 실패 횟수는 최근 10분 동안의 결제 실패 횟수입니다.
    record OrderSignal(String id, long amount, String cardCountry, String shipCountry, int recentFailures) {}

    enum Decision { APPROVE, REVIEW, BLOCK }

    // 사람이 직접 정한 규칙. 기준값(100만 원, 3회)은 사람이 정했습니다.
    static Decision check(OrderSignal o) {
        if (o.recentFailures() >= 3) return Decision.BLOCK;                 // 규칙 1: 결제 실패가 잦으면 차단
        if (o.amount() >= 1_000_000) return Decision.REVIEW;                // 규칙 2: 고액이면 사람이 검토
        if (!o.cardCountry().equals(o.shipCountry())) return Decision.REVIEW; // 규칙 3: 카드 국가와 배송 국가가 다르면 검토
        return Decision.APPROVE;
    }

    public static void main(String[] args) {
        List<OrderSignal> orders = List.of(
                new OrderSignal("A-1001", 35_000, "KR", "KR", 0),
                new OrderSignal("A-1002", 1_200_000, "KR", "KR", 0),
                new OrderSignal("A-1003", 89_000, "US", "KR", 1),
                new OrderSignal("A-1004", 15_000, "KR", "KR", 4),
                new OrderSignal("A-1005", 990_000, "KR", "KR", 2));
        for (OrderSignal o : orders) {
            System.out.println(o.id() + " -> " + check(o));
        }
    }
}
```

Kotlin:

```kotlin
// 주문 한 건의 특징. 금액은 원 단위, 실패 횟수는 최근 10분 동안의 결제 실패 횟수입니다.
data class OrderSignal(val id: String, val amount: Long, val cardCountry: String, val shipCountry: String, val recentFailures: Int)

enum class Decision { APPROVE, REVIEW, BLOCK }

// 사람이 직접 정한 규칙. 기준값(100만 원, 3회)은 사람이 정했습니다.
fun check(o: OrderSignal): Decision = when {
    o.recentFailures >= 3 -> Decision.BLOCK                 // 규칙 1: 결제 실패가 잦으면 차단
    o.amount >= 1_000_000 -> Decision.REVIEW                // 규칙 2: 고액이면 사람이 검토
    o.cardCountry != o.shipCountry -> Decision.REVIEW       // 규칙 3: 카드 국가와 배송 국가가 다르면 검토
    else -> Decision.APPROVE
}

fun main() {
    val orders = listOf(
        OrderSignal("A-1001", 35_000, "KR", "KR", 0),
        OrderSignal("A-1002", 1_200_000, "KR", "KR", 0),
        OrderSignal("A-1003", 89_000, "US", "KR", 1),
        OrderSignal("A-1004", 15_000, "KR", "KR", 4),
        OrderSignal("A-1005", 990_000, "KR", "KR", 2),
    )
    orders.forEach { println("${it.id} -> ${check(it)}") }
}
```

실행 명령(Java 21 은 소스 파일 하나를 바로 실행할 수 있다):

```bash
java RuleBasedFraudCheck.java
kotlinc RuleBasedFraudCheck.kt -include-runtime -d rule.jar && java -jar rule.jar
```

실행 결과 (Java와 Kotlin 출력이 같다):

```text
A-1001 -> APPROVE
A-1002 -> REVIEW
A-1003 -> REVIEW
A-1004 -> BLOCK
A-1005 -> APPROVE
```

**결과 해석**:

- `A-1002` 는 규칙 2(100만 원 이상)에 걸렸다. `A-1003` 은 규칙 3(국가 불일치)에, `A-1004` 는 규칙 1(실패 4회)에 걸렸다. 출력마다 "어느 규칙 때문인지"를 사람이 코드를 보고 정확히 설명할 수 있다. 규칙 기반 프로그램의 가장 큰 장점이다.
- `A-1005` 는 99만 원에 최근 결제 실패가 2회인데도 `APPROVE` 가 나왔다. 금액은 100만 원에 1만 원 모자라고, 실패는 3회에 1회 모자란다. 각 규칙을 따로 보면 아슬아슬하게 통과하지만, 두 신호를 함께 보면 의심스럽다. 사람이 쓴 규칙은 사람이 미리 떠올린 조합만 다룬다.
- `A-1005` 같은 경우를 잡으려면 "금액이 90만 원 이상이고 실패가 2회 이상이면 검토" 같은 규칙을 하나 더 써야 한다. 신호가 늘어날수록 조합이 폭발적으로 늘어나 규칙을 손으로 관리하기 어려워진다. 머신러닝이 필요해지는 지점이다.

### 레시피 2. 같은 판단을 과거 데이터로 학습한 모델로 하기

**해결할 문제**: 규칙을 사람이 쓰지 않고 과거 데이터에서 찾게 하면 무엇이 달라지는지 보고 싶다.

**상황**: 과거 주문 12건과 "사기로 판명되었는지" 정답이 있다. 특징은 두 가지만 쓴다. 주문 금액(100만 원 단위)과 최근 결제 실패 횟수다. 모델은 **로지스틱 회귀**(logistic regression: 특징마다 가중치를 곱해 더한 값을 0과 1 사이의 확률로 바꾸는 가장 단순한 분류 모델 중 하나)를 쓴다. 파라미터는 `w1`(금액의 가중치), `w2`(실패 횟수의 가중치), `b`(기본값) 세 개뿐이다. 학습은 **경사 하강법**(gradient descent: 예측과 정답의 차이가 줄어드는 방향으로 파라미터를 조금씩 옮기기를 반복하는 학습 방법)으로 3,000번 반복한다.

Java:

```java
public class LearnedFraudCheck {

    // 과거 주문 기록(학습 데이터). x1 = 금액(100만 원 단위), x2 = 최근 결제 실패 횟수, y = 1 이면 사기로 판명
    static final double[][] X = {
            {0.03, 0}, {0.12, 0}, {0.50, 1}, {0.08, 0}, {0.30, 0}, {0.05, 1},
            {0.95, 2}, {1.40, 1}, {0.70, 3}, {1.10, 2}, {0.20, 4}, {0.85, 3}};
    static final int[] Y = {0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1};

    static double sigmoid(double z) { return 1.0 / (1.0 + Math.exp(-z)); }

    public static void main(String[] args) {
        double w1 = 0, w2 = 0, b = 0;      // 파라미터. 처음에는 0 이고, 사람이 정하지 않습니다.
        double lr = 0.5;                   // 학습률. 사람이 정하는 설정값입니다.
        for (int epoch = 1; epoch <= 3000; epoch++) {
            double g1 = 0, g2 = 0, gb = 0, loss = 0;
            for (int i = 0; i < X.length; i++) {
                double p = sigmoid(w1 * X[i][0] + w2 * X[i][1] + b);  // 지금 파라미터로 예측
                double err = p - Y[i];                                // 예측과 정답의 차이
                g1 += err * X[i][0]; g2 += err * X[i][1]; gb += err;
                loss += -(Y[i] * Math.log(p) + (1 - Y[i]) * Math.log(1 - p));
            }
            w1 -= lr * g1 / X.length; w2 -= lr * g2 / X.length; b -= lr * gb / X.length; // 차이가 줄어드는 쪽으로 조금 이동
            if (epoch == 1 || epoch == 10 || epoch == 100 || epoch == 3000) {
                System.out.printf("epoch=%4d loss=%.4f w1=%.3f w2=%.3f b=%.3f%n", epoch, loss / X.length, w1, w2, b);
            }
        }
        // 학습이 끝난 모델로 새 주문을 판단(추론). 레시피 1과 같은 주문입니다.
        String[] ids = {"A-1001", "A-1002", "A-1003", "A-1004", "A-1005"};
        double[][] fresh = {{0.035, 0}, {1.2, 0}, {0.089, 1}, {0.015, 4}, {0.99, 2}};
        for (int i = 0; i < ids.length; i++) {
            double p = sigmoid(w1 * fresh[i][0] + w2 * fresh[i][1] + b);
            System.out.printf("%s fraudProbability=%.2f%n", ids[i], p);
        }
    }
}
```

Kotlin:

```kotlin
import kotlin.math.exp
import kotlin.math.ln

// 과거 주문 기록(학습 데이터). x1 = 금액(100만 원 단위), x2 = 최근 결제 실패 횟수, y = 1 이면 사기로 판명
val X = arrayOf(
    doubleArrayOf(0.03, 0.0), doubleArrayOf(0.12, 0.0), doubleArrayOf(0.50, 1.0), doubleArrayOf(0.08, 0.0),
    doubleArrayOf(0.30, 0.0), doubleArrayOf(0.05, 1.0), doubleArrayOf(0.95, 2.0), doubleArrayOf(1.40, 1.0),
    doubleArrayOf(0.70, 3.0), doubleArrayOf(1.10, 2.0), doubleArrayOf(0.20, 4.0), doubleArrayOf(0.85, 3.0),
)
val Y = intArrayOf(0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1)

fun sigmoid(z: Double) = 1.0 / (1.0 + exp(-z))

fun main() {
    var w1 = 0.0; var w2 = 0.0; var b = 0.0   // 파라미터. 처음에는 0 이고, 사람이 정하지 않습니다.
    val lr = 0.5                              // 학습률. 사람이 정하는 설정값입니다.
    for (epoch in 1..3000) {
        var g1 = 0.0; var g2 = 0.0; var gb = 0.0; var loss = 0.0
        for (i in X.indices) {
            val p = sigmoid(w1 * X[i][0] + w2 * X[i][1] + b)  // 지금 파라미터로 예측
            val err = p - Y[i]                                // 예측과 정답의 차이
            g1 += err * X[i][0]; g2 += err * X[i][1]; gb += err
            loss += -(Y[i] * ln(p) + (1 - Y[i]) * ln(1 - p))
        }
        w1 -= lr * g1 / X.size; w2 -= lr * g2 / X.size; b -= lr * gb / X.size // 차이가 줄어드는 쪽으로 조금 이동
        if (epoch in setOf(1, 10, 100, 3000)) {
            println("epoch=%4d loss=%.4f w1=%.3f w2=%.3f b=%.3f".format(epoch, loss / X.size, w1, w2, b))
        }
    }
    // 학습이 끝난 모델로 새 주문을 판단(추론). 레시피 1과 같은 주문입니다.
    val ids = listOf("A-1001", "A-1002", "A-1003", "A-1004", "A-1005")
    val fresh = listOf(doubleArrayOf(0.035, 0.0), doubleArrayOf(1.2, 0.0), doubleArrayOf(0.089, 1.0), doubleArrayOf(0.015, 4.0), doubleArrayOf(0.99, 2.0))
    ids.forEachIndexed { i, id ->
        val p = sigmoid(w1 * fresh[i][0] + w2 * fresh[i][1] + b)
        println("%s fraudProbability=%.2f".format(id, p))
    }
}
```

실행 결과 (Java와 Kotlin 출력이 같다):

```text
epoch=   1 loss=0.6931 w1=0.086 w2=0.271 b=0.000
epoch=  10 loss=0.3963 w1=0.342 w2=0.847 b=-0.633
epoch= 100 loss=0.1201 w1=1.828 w2=1.892 b=-3.241
epoch=3000 loss=0.0086 w1=7.470 w2=3.790 b=-10.307
A-1001 fraudProbability=0.00
A-1002 fraudProbability=0.21
A-1003 fraudProbability=0.00
A-1004 fraudProbability=0.99
A-1005 fraudProbability=0.99
```

**결과 해석**:

- 첫 줄의 `loss=0.6931` 은 파라미터가 모두 0일 때의 **손실**(loss: 모델의 예측이 정답과 얼마나 다른지 나타내는 값. 작을수록 잘 맞힘)이다. 모든 주문에 50% 확률을 주는 상태다. 반복할수록 손실이 0.3963, 0.1201, 0.0086 으로 줄어든다. 학습이란 손실이 줄어들도록 파라미터를 고치는 과정이다.
- 학습이 끝난 파라미터는 `w1=7.470`, `w2=3.790`, `b=-10.307` 이다. 사람이 `w1`, `w2`, `b` 의 값을 정하지 않았다. "금액이 크고 실패가 잦을수록 사기일 가능성이 높다"는 관계를 컴퓨터가 데이터에서 숫자로 찾아냈다.
- `A-1005`(99만 원, 실패 2회)는 사기 확률 0.99 가 나왔다. 레시피 1의 규칙은 놓친 주문이다. 모델은 두 신호를 더해서 보기 때문에 "각각은 아슬아슬하지만 합치면 위험한" 경우를 잡았다.
- 반대로 `A-1003`(국가 불일치)은 0.00 이 나왔다. 레시피 2 모델의 특징에 국가 정보가 없기 때문이다. **모델은 보여 준 특징과 학습 데이터 안의 관계만 안다.** 학습 데이터에 없던 위험은 모델이 알 수 없다.
- `A-1002`(120만 원, 실패 0회)는 0.21 이다. 규칙 기반은 무조건 검토로 보냈지만, 모델은 과거 데이터에서 "고액이어도 실패가 없으면 대체로 정상"이라는 관계를 배웠다. 어느 쪽이 옳은지는 업무가 정할 일이다.

| 비교 | 레시피 1 규칙 기반 | 레시피 2 학습 기반 |
|---|---|---|
| 규칙을 누가 만드나 | 사람이 코드로 씀 | 컴퓨터가 데이터에서 찾음(파라미터) |
| 판단 근거 설명 | 어느 if 문인지 바로 설명됨 | 숫자(가중치)로 남아 설명이 어려움 |
| 새 조합 대응 | 사람이 떠올린 조합만 다룸 | 학습 데이터에 비슷한 사례가 있으면 다룸 |
| 학습 데이터에 없는 위험 | 사람이 규칙을 쓰면 다룸 | 다루지 못함 |
| 바꾸는 방법 | 코드를 고쳐 배포 | 데이터를 모아 다시 학습 |

### 레시피 3. 다음 토큰 예측으로 글을 만드는 장난감 모델

**해결할 문제**: "LLM은 다음 토큰을 예측해서 글을 만든다"는 말이 실제로 어떤 동작인지 직접 보고 싶다.

**상황**: 다섯 문장짜리 학습 데이터로 "앞 토큰 하나를 보고 다음 토큰을 고르는" 아주 작은 모델을 만든다. 토큰은 띄어쓰기로 미리 나눠 두었다. 앞 토큰 하나만 보는 모델을 **바이그램 모델**(bigram model: 바로 앞 토큰 하나만 보고 다음 토큰의 확률을 정하는 가장 단순한 언어 모델)이라고 부른다. 실제 LLM은 앞 토큰 하나가 아니라 앞의 글 전체를 보고, 횟수를 세는 대신 신경망으로 확률을 계산한다. 장난감 모델은 "학습한 확률로 다음 토큰을 골라 하나씩 이어 붙인다"는 핵심 동작만 보여 준다.

Java:

```java
import java.util.*;

public class NextTokenToy {
    public static void main(String[] args) {
        // 아주 작은 "학습 데이터". 실제 LLM은 이보다 훨씬 많은 글을 읽습니다.
        String corpus = """
                주문 취소 요청 을 받았습니다 .
                주문 취소 는 배송 전 에만 가능 합니다 .
                주문 생성 요청 을 접수 했습니다 .
                환불 요청 을 접수 했습니다 .
                주문 취소 요청 은 고객센터 로 문의 하세요 .
                """;
        // 1단계(학습): "앞 토큰 다음에 어떤 토큰이 몇 번 왔는지" 센다. 센 값이 이 장난감 모델의 파라미터다.
        Map<String, Map<String, Integer>> counts = new TreeMap<>();
        for (String line : corpus.strip().split("\n")) {
            String[] t = line.strip().split(" ");
            for (int i = 0; i + 1 < t.length; i++) {
                counts.computeIfAbsent(t[i], k -> new TreeMap<>()).merge(t[i + 1], 1, Integer::sum);
            }
        }
        // "주문" 다음 토큰의 확률 분포를 보여 준다.
        Map<String, Integer> afterOrder = counts.get("주문");
        int total = afterOrder.values().stream().mapToInt(Integer::intValue).sum();
        afterOrder.forEach((tok, c) -> System.out.printf("P(%s | 주문) = %d/%d%n", tok, c, total));

        // 2단계(생성): 가장 확률이 높은 다음 토큰을 하나씩 이어 붙인다.
        StringBuilder out = new StringBuilder("주문");
        String cur = "주문";
        for (int step = 0; step < 8 && counts.containsKey(cur); step++) {
            cur = counts.get(cur).entrySet().stream()
                    .max(Map.Entry.comparingByValue()).get().getKey(); // 같은 횟수면 사전순으로 먼저인 토큰
            out.append(' ').append(cur);
            if (cur.equals(".")) break;
        }
        System.out.println("생성 결과: " + out);
    }
}
```

Kotlin:

```kotlin
fun main() {
    // 아주 작은 "학습 데이터". 실제 LLM은 이보다 훨씬 많은 글을 읽습니다.
    val corpus = """
        주문 취소 요청 을 받았습니다 .
        주문 취소 는 배송 전 에만 가능 합니다 .
        주문 생성 요청 을 접수 했습니다 .
        환불 요청 을 접수 했습니다 .
        주문 취소 요청 은 고객센터 로 문의 하세요 .
    """.trimIndent()
    // 1단계(학습): "앞 토큰 다음에 어떤 토큰이 몇 번 왔는지" 센다. 센 값이 이 장난감 모델의 파라미터다.
    val counts = sortedMapOf<String, java.util.TreeMap<String, Int>>()
    corpus.lines().forEach { line ->
        line.split(" ").zipWithNext().forEach { (a, b) ->
            counts.getOrPut(a) { java.util.TreeMap() }.merge(b, 1, Int::plus)
        }
    }
    // "주문" 다음 토큰의 확률 분포를 보여 준다.
    val afterOrder = counts.getValue("주문")
    val total = afterOrder.values.sum()
    afterOrder.forEach { (tok, c) -> println("P($tok | 주문) = $c/$total") }

    // 2단계(생성): 가장 확률이 높은 다음 토큰을 하나씩 이어 붙인다.
    val out = StringBuilder("주문")
    var cur = "주문"
    for (step in 0 until 8) {
        val next = counts[cur] ?: break
        cur = next.entries.maxBy { it.value }.key   // 같은 횟수면 사전순으로 먼저인 토큰
        out.append(' ').append(cur)
        if (cur == ".") break
    }
    println("생성 결과: $out")
}
```

실행 결과 (Java와 Kotlin 출력이 같다):

```text
P(생성 | 주문) = 1/4
P(취소 | 주문) = 3/4
생성 결과: 주문 취소 요청 을 접수 했습니다 .
```

**결과 해석**:

- 학습 데이터에서 "주문" 다음에는 "취소"가 3번, "생성"이 1번 왔다. 장난감 모델은 "주문" 다음에 "취소"가 올 확률을 3/4 로 배웠다. 센 횟수가 장난감 모델의 파라미터다.
- 생성 단계는 "주문"에서 시작해 매번 가장 확률이 높은 토큰을 하나씩 붙였다. "주문 → 취소 → 요청 → 을 → 접수 → 했다 → ." 순서다. 한 번에 문장을 만든 것이 아니라 토큰 하나씩 이어 붙였다.
- 만들어진 문장 "주문 취소 요청 을 접수 했다 ." 는 학습 데이터에 그대로 있는 문장이 아니다. 학습 데이터에는 "주문 취소 요청 을 받았다 ." 와 "주문 생성 요청 을 접수 했다 ." 가 따로 있다. 모델이 앞 문장의 "주문 취소 요청 을" 과 뒤 문장의 "접수 했다 ." 를 이어 새 문장을 만들었다. 바이그램 모델은 바로 앞 토큰 "을"만 본다. 학습 데이터에서 "을" 다음에는 "접수"가 2번, "받았다"가 1번 왔기 때문에 "접수"가 골라졌다. 생성형 AI가 "새 콘텐츠"를 만든다는 말의 가장 작은 예이다.
- 같은 이유로 생성형 AI는 사실이 아닌 문장도 만들 수 있다. 장난감 모델이 "주문 취소 요청 을 접수 했다 ." 를 만들었지만, 실제로 접수된 요청은 없다. 그럴듯한 토큰을 이었을 뿐이다.

### 레시피 4. 기준 버전 기록하고 모델과 도구의 층 구분하기

**해결할 문제**: 이 과정의 기준이 되는 Claude Code 버전을 기록하고 싶다. 또 Claude Code가 모델과 다른 층이라는 사실을 명령 도움말로 확인하고 싶다.

셸 명령만 쓰므로 언어가 하나다. 두 명령 모두 계정이나 설정을 바꾸지 않는 조회 명령이다.

```bash
claude --version
claude --help | grep -A3 -- '--model <model>'
```

실행 결과 (작성 시점 실제 실행):

```text
2.1.322 (Claude Code)
  --model <model>                       Model for the current session. Provide
                                        an alias for the latest model (e.g.
                                        'fable', 'opus', or 'sonnet') or a
                                        model's full name.
```

**결과 해석**:

- `2.1.322 (Claude Code)` 는 명령을 실행한 컴퓨터에 설치된 Claude Code 프로그램의 버전이다. 모델의 버전이 아니다. 이 과정의 기준 버전으로 기록한다. Claude Code는 자주 업데이트되므로 직접 실행하면 다른 숫자가 나올 수 있다.
- `--model <model>` 옵션 설명은 "Model for the current session"(현재 세션에서 쓸 모델)이라고 적었다. 별칭 `'fable'`, `'opus'`, `'sonnet'` 이나 모델의 전체 이름을 받는다고도 설명한다. 같은 Claude Code 프로그램 안에서 모델을 바꿔 끼울 수 있다는 뜻이다. 즉 Claude Code(하네스)와 Claude(모델)는 다른 층이다.
- 실무에서 "Claude Code가 이상하게 동작한다"는 문제를 볼 때 층을 나눠 생각하면 원인을 빨리 찾는다. 프로그램 버전 문제인지, 고른 모델 문제인지, 모델에게 보낸 입력(컨텍스트) 문제인지 따로 확인할 수 있다.

## 5. 자주 헷갈리는 비교

이 장은 기능의 버전 차이를 다루지 않으므로 버전 차이 박스 대신 자주 헷갈리는 말을 비교한다.

| 헷갈리는 짝 | 차이 | 확인 질문 |
|---|---|---|
| AI와 머신러닝 | AI가 더 넓다. if 문으로 만든 규칙 기반 시스템도 AI라고 부를 수 있지만 머신러닝은 아니다. | "데이터로 학습한 파라미터가 있는가?" |
| 머신러닝과 딥러닝 | 딥러닝은 층을 깊게 쌓은 신경망을 쓰는 머신러닝이다. 레시피 2의 로지스틱 회귀는 머신러닝이지만 딥러닝은 아니다. | "여러 층의 신경망을 쓰는가?" |
| 생성형 AI와 LLM | LLM은 글을 다루는 생성형 AI이다. 이미지 생성 모델은 생성형 AI지만 LLM이 아니다. | "글(토큰)을 이어 만드는 언어 모델인가?" |
| 분류 모델과 생성 모델 | 분류 모델은 정해진 답 중 하나를 고른다. 생성 모델은 정해지지 않은 새 결과물을 만든다. | "답의 후보가 미리 정해져 있는가?" |
| Claude(모델)와 Claude Code(도구) | Claude는 글을 받아 글을 돌려주는 LLM이다. Claude Code는 Claude에게 파일, 터미널, git 도구를 주는 하네스다. | "파일을 실제로 읽고 쓰는 주체는 누구인가?" |
| Claude Code 버전과 모델 이름 | `claude --version` 의 `2.1.322` 는 프로그램 버전이다. 모델 이름은 Claude Opus 5.5 처럼 따로 있다. | "업데이트된 것이 프로그램인가, 모델인가?" |

## 6. 실무에서 쓰는 법과 자주 생기는 실수

### 6.1 실무에서 쓰는 법

문제를 보고 바로 LLM부터 고르지 않는다. 먼저 원하는 출력을 정하고, 아래 순서로 가장 단순한 방법을 고른다.

1. **규칙이 분명하고 바뀌지 않는가?** 회원 등급별 할인율, 배송 전 취소 가능 여부처럼 규칙이 분명하면 일반 코드가 낫다. 정확하고, 빠르고, 설명할 수 있고, 비용이 들지 않는다.
2. **과거 정답 데이터로 숫자나 분류를 맞혀야 하는가?** 정답 데이터가 있는 일에는 전통적인 머신러닝 모델을 검토한다. 사기 확률과 배송 지연 시간이 예다.
3. **사람이 읽을 글이나 코드를 만들어야 하는가?** 장애 로그 요약, PR 설명 초안, 코드 설명에는 LLM을 검토한다.
4. **최신 정보나 사내 정보가 필요한가?** LLM은 학습한 시점 이후의 일과 회사 내부 정보를 모른다(2장에서 다룸). 검색이나 사내 도구를 연결해 입력으로 넣어 준다.
5. **틀렸을 때 피해가 큰가?** 생성 결과를 데이터 변경이나 결제로 바로 잇지 않는다. 검증 단계와 사람 승인을 둔다.

`order-api` 에서는 규칙과 모델을 다음처럼 함께 쓴다. 규칙은 `FraudRule` 이라는 클래스에 둔다. `OrderService` 는 규칙을 먼저 확인하고, 필요할 때만 모델 점수를 참고한다. 아래 코드는 구조를 보여 주는 조각이며 실행 결과는 없다.

Java:

```java
package com.example.order;

import org.springframework.stereotype.Service;

@Service
public class OrderService {
    private final FraudRule fraudRule;          // 사람이 쓴 규칙 (레시피 1)
    private final FraudScoreClient scoreClient; // 학습한 모델의 점수를 돌려주는 클라이언트 (레시피 2)

    public OrderService(FraudRule fraudRule, FraudScoreClient scoreClient) {
        this.fraudRule = fraudRule;
        this.scoreClient = scoreClient;
    }

    public Decision decide(OrderSignal signal) {
        Decision byRule = fraudRule.check(signal);
        if (byRule != Decision.APPROVE) return byRule;            // 분명한 규칙이 먼저입니다
        double p = scoreClient.fraudProbability(signal);          // 규칙이 놓친 조합은 모델이 봅니다
        return p >= 0.9 ? Decision.REVIEW : Decision.APPROVE;     // 모델 점수로 바로 차단하지 않고 사람 검토로 보냅니다
    }
}
```

Kotlin:

```kotlin
package com.example.order

import org.springframework.stereotype.Service

@Service
class OrderService(
    private val fraudRule: FraudRule,           // 사람이 쓴 규칙 (레시피 1)
    private val scoreClient: FraudScoreClient,  // 학습한 모델의 점수를 돌려주는 클라이언트 (레시피 2)
) {
    fun decide(signal: OrderSignal): Decision {
        val byRule = fraudRule.check(signal)
        if (byRule != Decision.APPROVE) return byRule             // 분명한 규칙이 먼저입니다
        val p = scoreClient.fraudProbability(signal)              // 규칙이 놓친 조합은 모델이 봅니다
        return if (p >= 0.9) Decision.REVIEW else Decision.APPROVE // 모델 점수로 바로 차단하지 않고 사람 검토로 보냅니다
    }
}
```

팀 리더로서 AI 도입 논의를 할 때도 같은 구분이 쓸모 있다. "AI로 자동화하자"는 제안이 나오면 "규칙으로 되는 일인가, 학습이 필요한 일인가, 글 생성이 필요한 일인가"를 먼저 묻는다. 대답에 따라 필요한 데이터, 비용, 검증 방법이 전혀 달라진다.

### 6.2 증상, 원인, 해결

| 증상 | 원인 | 해결 |
|---|---|---|
| 회의에서 "AI"라는 말로 서로 다른 것을 이야기함 | 가장 넓은 말을 썼음 | 규칙 기반, 머신러닝 모델, LLM, 코딩 에이전트처럼 좁은 이름으로 바꿔 말한다. |
| 할인 금액 계산을 LLM에 맡겼더니 가끔 틀림 | 규칙이 분명한 계산에 생성 모델을 씀 | 정확한 계산은 일반 코드로 한다. LLM은 글 생성과 이해가 필요한 곳에 쓴다. |
| 학습한 사기 탐지 모델이 해외 카드 사기를 못 잡음 | 특징에 국가 정보가 없었음(레시피 2의 `A-1003`) | 모델은 보여 준 특징만 안다. 필요한 특징을 넣어 다시 학습하거나, 규칙을 함께 쓴다. |
| LLM이 만든 문장을 사실로 믿고 고객에게 보냄 | 생성 결과는 그럴듯한 토큰의 연결일 뿐 사실 보증이 없음 | 생성 결과는 원문과 대조하는 검증 단계를 둔다. |
| "Claude Code를 업데이트했으니 모델도 바뀌었다"고 생각함 | 프로그램과 모델을 같은 것으로 봄 | `claude --version` 은 프로그램 버전이다. 모델은 `--model` 옵션이나 설정으로 따로 정한다. |
| 실제 고객 정보를 넣어 연습함 | 연습 입력과 운영 데이터를 구분하지 않음 | 연습에는 가짜 데이터를 쓴다. 입력은 모델 제공자에게 전송된다는 점을 기억한다. |

## 7. 이해 확인

1. if 문 세 개로 만든 사기 탐지 기능은 AI인가? 머신러닝인가?
   - 정답: 넓은 뜻의 AI라고 부를 수는 있지만 머신러닝은 아니다. 데이터로 학습한 파라미터가 없고 사람이 규칙을 모두 썼기 때문이다.
2. 레시피 2에서 `w1=7.470` 이라는 값은 누가 정했는가?
   - 정답: 사람이 아니라 학습 과정이 정했다. 손실이 줄어드는 방향으로 파라미터를 3,000번 고친 결과다. 사람이 정한 값은 학습률 `0.5` 와 반복 횟수 `3000` 이다.
3. 레시피 2의 모델이 `A-1003`(카드 국가와 배송 국가가 다름)을 위험하다고 판단하지 못한 이유는 무엇인가?
   - 정답: 모델에 국가 정보를 특징으로 넣지 않았기 때문이다. 모델은 보여 준 특징과 학습 데이터 안의 관계만 안다.
4. 생성형 AI와 LLM은 같은 말인가?
   - 정답: 아니다. LLM은 글을 다루는 생성형 AI의 한 종류다. 이미지나 음성을 만드는 생성형 AI는 LLM이 아니다.
5. LLM이 긴 답변을 만들 때 내부에서 반복하는 일을 한 문장으로 말해 보자.
   - 정답: 지금까지의 글을 보고 다음 토큰 하나를 예측해 붙이는 일을 끝날 때까지 반복한다. Anthropic 용어집도 Claude의 바탕 모델이 앞 글을 보고 다음 단어를 예측하도록 사전 학습되었다고 설명한다.
6. "Claude Code가 내 저장소의 파일을 고쳤다"는 문장에서 파일을 실제로 고친 것은 모델인가, Claude Code인가?
   - 정답: Claude Code이다. 모델은 "이 파일을 이렇게 고치겠다"는 응답을 글로 돌려줄 뿐이고, 실제 파일 수정은 하네스인 Claude Code의 도구가 한다. 무엇을 고칠지 판단한 것은 모델이다.

## 8. 오늘의 정리

- AI는 가장 넓은 말이고, 머신러닝, 딥러닝, 생성형 AI, LLM 순서로 좁아진다.
- 규칙 기반 프로그램은 사람이 규칙을 쓰고, 머신러닝은 데이터에서 규칙(파라미터)을 찾는다. 규칙은 설명하기 쉽고, 학습은 사람이 떠올리지 못한 조합을 다룬다.
- 모델은 보여 준 특징과 학습 데이터 안의 관계만 안다.
- LLM은 앞의 글을 보고 다음 토큰을 예측해 붙이기를 반복해서 글을 만든다. 그래서 새 문장을 만들 수 있고, 그럴듯하지만 틀린 문장도 만들 수 있다.
- Claude는 모델이고, Claude Code는 모델에게 도구를 주는 하네스다. `claude --version` 의 숫자는 프로그램 버전이다.
- 이 과정의 기준 버전은 Claude Code `2.1.322` 이다.

## 9. 다음 장

- [2장](/tech-blog/post/0146-model-training-parameters-inference/) — 모델이란 무엇인가 학습 파라미터 추론
- 레시피 2에서 파라미터가 학습으로 바뀌는 모습을 잠깐 보았다. 다음 장에서는 사전 학습, 미세 조정, RLHF, 추론을 구분한다. 모델이 요청 사이에 아무것도 기억하지 않는다는 사실도 다룬다.

## 출처

- [Anthropic, Glossary](https://platform.claude.com/docs/en/about-claude/glossary) — LLM의 정의와 Claude가 미세 조정과 RLHF로 훈련되었다는 설명, 사전 학습 항목의 "predict the next word" 문장, 토큰 항목(단어, 단어 조각, 글자, 바이트), HHH 항목의 "not hallucinate or confabulate" 문장의 근거
- [Anthropic, Models overview](https://platform.claude.com/docs/en/models/overview) — Claude를 대규모 언어 모델 제품군으로 소개하는 문장, 확인일 기준 최신 모델 이름과 API ID, 현재 모델이 글과 이미지 입력과 글 출력을 지원한다는 근거
- [Claude Code, Overview](https://code.claude.com/docs/en/overview) — Claude Code를 에이전트형 코딩 도구로 소개하는 문장의 근거
- [Claude Code, How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works) — 에이전트 루프가 모델과 도구 두 구성 요소로 움직이고, Claude Code가 모델을 둘러싼 층이라는 설명의 근거
- [Claude Code, Glossary](https://code.claude.com/docs/en/glossary) — 에이전트 하네스의 정의와 "Claude Code is the harness; Claude is the model inside it" 문장, 에이전트형 코딩과 채팅형 도우미의 구분의 근거
- [Anthropic Academy, Claude Code 101](https://academy.claude.com/courses/claude-code-101) — 7장으로 이어지는 원전 학습 목표 문장의 근거
- [Vaswani 외, Attention Is All You Need (arXiv 1706.03762)](https://arxiv.org/abs/1706.03762) — 용어 정의의 Transformer 항목(제안 논문과 연도)의 근거
- `claude --version`, `claude --help` 실제 실행 결과 (2026-11-14, Claude Code 2.1.322) — 기준 버전과 `--model` 옵션 설명의 근거

## 용어 정의

> 본문에 처음 나온 순서대로 정리했다. 정의 안에서 새로 등장한 용어는 끌어들인 항목 바로 아래에 들여 써서 추가했다. 새 용어가 더 나오지 않을 때까지 반복했다.

- **AI(Artificial Intelligence, 인공지능)** — 사람이 지능을 써서 하던 판단, 예측, 생성 같은 일을 컴퓨터가 하게 만드는 기술 전체다. 규칙 기반 프로그램부터 학습한 모델까지 넓게 포함한다. 문맥에 따라 범위가 달라지므로 실무에서는 더 좁은 이름을 쓰는 편이 정확하다.
- **머신러닝(machine learning, 기계 학습)** — 사람이 규칙을 직접 쓰는 대신 데이터에서 규칙을 찾아내게 하는 AI 방법이다. 찾아낸 규칙은 모델의 파라미터로 저장된다. 분류, 예측, 추천, 생성에 두루 쓰인다.
- **딥러닝(deep learning)** — 층을 깊게 쌓은 신경망으로 학습하는 머신러닝 방법이다. 사람이 특징을 일일이 고르지 않아도 데이터에서 쓸모 있는 특징을 스스로 만든다. LLM은 딥러닝 모델이다.
- **생성형 AI(generative AI)** — 학습한 데이터의 패턴을 바탕으로 새 글, 코드, 이미지, 음성 같은 콘텐츠를 만들어 내는 AI이다. 정해진 답 중 하나를 고르는 분류 모델과 구분된다. 출력이 그럴듯해도 틀릴 수 있어 검증이 필요하다.
- **LLM(Large Language Model, 대규모 언어 모델)** — 파라미터가 아주 많고 방대한 글로 학습해 글을 이해하고 만들어 내는 언어 모델이다. 다음 토큰 예측을 되풀이해 글을 만든다. Claude는 LLM을 바탕으로 한다.
  - **언어 모델(language model)** — 글의 다음에 올 토큰의 확률을 계산하는 모델이다. 확률이 높은 토큰을 이어 붙이면 글이 만들어진다.
- **모델(model)** — 입력을 받아 출력을 계산하는 구조와, 학습으로 정해진 숫자(파라미터)의 묶음이다. 같은 구조라도 파라미터가 다르면 다른 출력을 낸다. 2장에서 자세히 다룬다.
- **토큰(token)** — 모델이 글을 처리하는 가장 작은 단위다. 단어, 단어 조각, 글자, 바이트에 대응할 수 있다. 4장에서 자세히 다룬다.
  - **바이트(byte)** — 컴퓨터가 데이터를 저장하는 기본 단위로, 8비트로 이루어진다. 글자 하나가 여러 바이트로 저장될 수 있다.
- **채팅 서비스(chat service)** — 모델 앞에 대화 화면을 붙여 사람과 주고받게 한 제품이다. 답을 보여 줄 뿐, 결과를 코드에 적용하는 일은 보통 사람이 한다.
- **코딩 에이전트(coding agent)** — 모델에게 파일 읽기, 수정, 명령 실행 같은 도구를 주고 목표를 이룰 때까지 반복해서 일하게 하는 프로그램이다. 7장에서 자세히 다룬다.
  - **도구(tool)** — 에이전트가 할 수 있는 행동 하나다. 파일 읽기, 코드 수정, 셸 명령 실행이 예이다.
- **Claude Code** — Anthropic이 만든 에이전트형 코딩 도구다. 터미널, IDE, 데스크톱 앱, 웹에서 쓸 수 있다. Claude 모델에게 파일, 터미널, git 도구를 주는 하네스 역할을 한다.
  - **IDE(Integrated Development Environment, 통합 개발 환경)** — 코드 편집, 빌드, 디버깅을 한 화면에서 하게 해 주는 개발 프로그램이다. IntelliJ IDEA와 VS Code가 예이다.
- **신경망(neural network)** — 간단한 계산 단위를 여러 개 연결하고 층으로 쌓아 입력에서 출력을 계산하는 모델 구조다. 연결마다 가중치라는 파라미터가 있다.
  - **가중치(weight)** — 어떤 입력이 결과에 얼마나 영향을 주는지 나타내는 파라미터다. 학습하는 동안 조정된다.
- **학습 데이터(training data)** — 모델이 규칙을 찾는 데 쓰는 과거 사례 모음이다. 분류 모델에서는 입력과 정답의 짝으로 이루어진다. 학습 데이터에 없는 관계는 모델이 배울 수 없다.
- **특징(feature)** — 모델에 넣는 입력 값 하나하나다. 주문 금액, 결제 실패 횟수가 예이다. 어떤 특징을 보여 줄지는 사람이 고른다.
- **파라미터(parameter)** — 학습하는 동안 컴퓨터가 고치는 모델 안의 숫자다. 레시피 2의 `w1`, `w2`, `b` 가 예이다. LLM은 파라미터를 매우 많이 가진다.
- **Transformer** — 2017년 논문 「Attention Is All You Need」에서 제안된 신경망 구조로, 오늘날 LLM이 널리 쓰는 구조다. 3장에서 자세히 다룬다.
- **분류 모델(classification model)** — 입력을 미리 정해진 답 중 하나로 나누는 모델이다. "사기다, 아니다"를 고르는 모델이 예이다. 정해지지 않은 새 결과물을 만드는 생성 모델과 구분된다.
- **미세 조정(fine-tuning)** — 사전 학습한 모델을 추가 데이터로 더 학습시켜 특정 작업이나 형식에 맞추는 과정이다. 2장에서 자세히 다룬다.
- **RLHF(Reinforcement Learning from Human Feedback, 사람 피드백 강화 학습)** — 사람이 여러 답변에 매긴 순위를 바탕으로 훈련하는 기법이다. 모델이 더 선호되는 답을 내도록 만든다. 2장에서 자세히 다룬다.
  - **강화 학습(reinforcement learning)** — 행동의 결과로 받은 보상이 커지는 쪽으로 행동 방식을 고쳐 가는 학습 방법이다.
- **사전 학습(pretraining)** — 정답 표시가 없는 방대한 글로 언어 모델을 처음 학습시키는 과정이다. Claude의 경우 앞 글을 보고 다음 단어를 예측하도록 학습한다. 2장에서 자세히 다룬다.
- **자기 회귀 언어 모델(autoregressive language model)** — 앞서 만든 출력을 다음 예측의 입력으로 다시 넣으며 토큰을 하나씩 이어 만드는 언어 모델이다. Anthropic 용어집은 Claude의 바탕 모델을 자기 회귀 언어 모델의 예로 든다.
- **API(Application Programming Interface)** — 프로그램이 다른 프로그램의 기능을 부를 때 쓰는 약속된 호출 방법이다. Claude API는 프로그램이 HTTP 요청으로 Claude 모델을 부르는 방법이고, API ID는 요청에 적는 모델 이름이다.
  - **HTTP(HyperText Transfer Protocol)** — 웹에서 클라이언트와 서버가 요청과 응답을 주고받는 통신 규약이다.
- **에이전트 하네스(agentic harness)** — 언어 모델을 쓸모 있는 코딩 에이전트로 만들어 주는 도구, 컨텍스트 관리, 실행 환경의 묶음이다. Claude Code가 하네스이고, Claude가 하네스 안에 든 모델이다. 파일 접근, 셸 실행, 권한 확인, 작업 반복을 맡는다.
  - **컨텍스트(context)** — 모델이 응답을 만들 때 한 번에 볼 수 있도록 요청에 담아 보낸 정보 전체다. 5장에서 자세히 다룬다.
  - **셸(shell)** — 사용자가 입력한 명령을 운영체제에 전달해 실행하는 프로그램이다. 터미널에서 명령을 칠 때 셸이 받아 실행한다.
- **git** — 파일의 변경 이력을 기록하고 여러 사람의 작업을 합치는 분산 버전 관리 도구다.
- **PR(Pull Request)** — 내 브랜치의 변경을 기준 브랜치에 합쳐 달라고 요청하고 리뷰를 받는 절차다.
  - **브랜치(branch)** — 저장소 안에서 다른 작업과 섞이지 않게 따로 이어 가는 변경 이력의 갈래다.
- **로지스틱 회귀(logistic regression)** — 특징마다 가중치를 곱해 더한 값을 0과 1 사이의 확률로 바꾸는 단순한 분류 모델이다. 레시피 2에서 사기 확률을 계산하는 데 썼다.
- **경사 하강법(gradient descent)** — 손실이 줄어드는 방향을 계산하고, 파라미터를 같은 방향으로 조금씩 옮기기를 반복하는 학습 방법이다. 한 번에 옮기는 크기를 학습률이 정한다.
  - **학습률(learning rate)** — 경사 하강법에서 파라미터를 한 번에 얼마나 옮길지 정하는 값이다. 사람이 학습 전에 정한다.
- **손실(loss)** — 모델의 예측이 정답과 얼마나 다른지 나타내는 값이다. 작을수록 잘 맞힌다. 학습은 손실을 줄이는 방향으로 파라미터를 고친다.
- **바이그램 모델(bigram model)** — 바로 앞 토큰 하나만 보고 다음 토큰의 확률을 정하는 가장 단순한 언어 모델이다. 레시피 3의 장난감 모델이 바이그램 모델이다.
