---
title: 토큰과 토크나이저는 글을 어떻게 숫자로 바꾸는가
description: >-
  토큰과 토크나이저의 차이를 글자·바이트·단어와 비교하고, BPE가 자주 나오는 문자열을 서브워드로 만드는 과정을 살펴본다. 한국어·영어·Java 코드·JSON의 차이와 Token counting API 사용법을 Java와 Kotlin 예제로 확인한다.
publishedAt: '2026-12-02'
updatedAt: '2026-12-17'
tags:
  - AI
  - LLM
  - Token
  - Tokenizer
  - BPE
status: published
reviewedAt: '2026-12-17'
sources:
  - 'https://platform.claude.com/docs/en/about-claude/glossary'
  - 'https://platform.claude.com/docs/en/build-with-claude/token-counting'
  - 'https://platform.claude.com/docs/en/models/overview'
  - 'https://arxiv.org/abs/1508.07909'
  - 'https://code.claude.com/docs/en/costs'
---
# 토큰과 토크나이저는 글을 어떻게 숫자로 바꾸는가

> AI 실무 04 / 45, 파트 1. AI와 모델의 기초

## 0. 한눈에 보기

- **토큰**(token: 모델이 글을 읽고 쓰는 가장 작은 처리 단위. 단어, 단어 일부, 글자, 바이트가 될 수 있음)은 단어와 같지 않는다. Claude API 용어집은 토큰이 단어, 단어 일부, 글자, 심지어 바이트에 대응할 수 있다고 적었다.
- **토크나이저**(tokenizer: 글을 토큰으로 나누고 각 토큰에 번호를 붙이며, 거꾸로 번호를 글로 되돌리는 도구)는 글과 모델 사이에서 글을 토큰 번호로, 번호를 글로 바꿔 주는 변환 도구다. 모델은 글자가 아니라 토큰 번호를 받는다.
- 많은 토크나이저는 자주 나오는 문자열은 큰 조각 하나로, 드문 문자열은 작은 조각 여러 개로 나눈다. 대표 방법인 **BPE**(Byte Pair Encoding, 바이트 쌍 인코딩: 가장 자주 붙어 나오는 두 조각을 하나로 합치는 일을 반복해 조각 목록을 만드는 방법)를 Java로 직접 돌려 본다.
- 같은 글이라도 모델에 따라 토큰 수가 다르다. Claude API 문서에 따르면 Claude Opus 4.7 이후 모델은 새 토크나이저를 쓴다. 같은 글에서 이전 모델보다 약 30퍼센트 많은 토큰을 낸다.
- 토큰 수는 짐작하지 않고 센다. 공식 방법은 **Token counting API**(토큰 계산 API: 메시지를 실제로 보내기 전에 입력 토큰 수를 알려 주는 Claude API 기능. 무료이며 요청 수 한도가 있음)이다.
- 레시피 다섯 가지로 직접 확인한다.
  1. 영어, 한국어, Java 코드, **JSON**(JavaScript Object Notation: 중괄호, 따옴표, 쌍점으로 키와 값을 적는 데이터 형식)의 글자 수와 바이트 수를 직접 세기
  2. 아주 작은 BPE 토크나이저를 Java와 Kotlin으로 돌려 조각이 생기는 과정 보기
  3. Token counting API 를 `curl` 명령(명령줄에서 HTTP 요청을 보내는 도구)으로 호출하는 요청과 응답 읽기
  4. 같은 내용을 한국어, 영어, 코드, JSON으로 바꿔 토큰 수를 비교하는 측정 스크립트 만들기
  5. Java와 Kotlin 애플리케이션에서 Anthropic SDK로 토큰 세기

## 1. 목표

> 원전 대응: Claude Code 101 의 학습 목표 중 직접 대응하는 항목은 없다. Claude Code 화면에 나오는 토큰 수(30장, 33장)와 비용을 읽기 위한 바탕 개념이다.

이 장을 마치면 다음을 할 수 있다.

1. 글자, 단어, 바이트, 토큰의 차이를 예를 들어 설명할 수 있다.
2. 토크나이저가 글을 토큰 번호로 바꾸고 다시 글로 되돌리는 흐름을 그림으로 설명할 수 있다.
3. BPE가 조각 목록을 만드는 과정을 손으로 따라가고, 처음 보는 단어가 작은 조각으로 나뉘는 이유를 말할 수 있다.
4. 한국어, 영어, 코드, JSON의 토큰 수가 다른 이유를 설명하되, 차이의 크기는 측정값으로만 말할 수 있다.
5. Token counting API 로 토큰 수를 세는 요청을 쓰고 응답을 읽을 수 있다. 주의점(추정값, 무료와 요청 수 한도, 지원하지 않는 입력)도 설명할 수 있다.

## 2. 먼저 알아둘 것

3장에서 모델은 토큰마다 임베딩 벡터를 붙이고, Attention으로 토큰끼리 정보를 섞는다고 배웠다. 임베딩과 Attention 계산의 출발점인 "토큰"이 이 장의 주제다.

컴퓨터는 글자를 숫자로 저장한다. 사람이 보는 글자 하나는 **유니코드**(Unicode: 세계의 거의 모든 글자에 고유 번호를 붙인 국제 표준)의 번호 하나에 대응한다. 유니코드 번호를 파일이나 네트워크로 보낼 때는 **UTF-8**(유니코드 번호를 1바이트에서 4바이트 길이의 바이트 줄로 바꾸는 가장 널리 쓰이는 방식)로 바꾼다. **바이트**(byte: 0에서 255 사이 숫자 하나를 담는 컴퓨터 저장의 기본 단위)로 보면, 영어 알파벳 한 글자는 1바이트이고 한글 한 음절은 3바이트다. 레시피 1에서 직접 센다.

모델은 글자나 바이트를 그대로 받지 않는다. 토크나이저가 글을 토큰으로 나누고, 토큰마다 **토큰 ID**(token ID: 토크나이저의 조각 목록에서 토큰이 몇 번째인지 나타내는 정수)를 붙이다. 모델은 토큰 ID의 줄을 입력으로 받고, 출력도 토큰 ID로 낸다. 토크나이저가 출력 ID를 다시 글로 되돌려 사람에게 보여 준다.

토큰 수가 중요한 이유는 세 가지다.

| 이유 | 설명 | 자세히 다루는 장 |
|---|---|---|
| 한도 | **컨텍스트 창**(context window: 한 번의 요청에서 모델이 참고하는 글 전체. 답도 포함)의 크기는 글자 수가 아니라 토큰 수로 정해진다. | [5장](/tech-blog/post/0151-input-output-thinking-context-window/) |
| 비용 | API 요금은 입력 토큰과 출력 토큰 수로 매긴다. | [5장](/tech-blog/post/0151-input-output-thinking-context-window/), [6장](/tech-blog/post/0152-ai-model-selection-cost-effort/) |
| 품질 | 토큰이 많을수록 정확도와 회수율이 떨어질 수 있다(context rot). | [3장](/tech-blog/post/0148-transformer-attention-context/), 26장 |

## 3. 핵심 개념

### 3.1 토큰이란 무엇인가

Claude API 용어집은 토큰을 다음과 같이 정의한다.

> "Tokens are the smallest individual units of a language model, and can correspond to words, subwords, characters, or even bytes (in the case of Unicode)."

우리말로 풀면 "토큰은 언어 모델의 가장 작은 개별 단위이며, 단어, **서브워드**(subword: 단어보다 작은 조각. 예를 들어 `refund` 를 `re` 와 `fund` 로 나눈 각 조각), 글자, 심지어 (유니코드의 경우) 바이트에 대응할 수 있다"이다.

같은 용어집은 토큰 하나가 몇 글자에 대응하는지가 모델과 언어에 따라 다르다고 적었다. 숫자로 확인되는 내용은 다음과 같다(확인일 2026-11-14).

| 공식 문서의 내용 | 출처 |
|---|---|
| Claude Opus 4.7 이전 모델에서 토큰 하나는 영어 글자 약 3.5자 | Glossary |
| Claude Opus 4.7 이후 모델과 Claude Mythos Preview 는 새 토크나이저를 써서 같은 글에서 약 30퍼센트 많은 토큰을 냄 | Glossary, Token counting |
| 현재 토크나이저에서 100만 토큰은 대략 영어 단어 55만 5천 개, 또는 유니코드 글자 250만 자 | Models overview |
| Claude Opus 4.7 이전 모델에서는 100만 토큰에 영어 단어 약 75만 개가 들어감 | Models overview |

표의 숫자는 모두 영어나 유니코드 글자 전체에 대한 대략값이다. 한국어 한 글자가 몇 토큰인지는 확인한 공식 문서에 나오지 않는다. 그래서 이 장에서는 한국어 토큰 수를 단정하지 않고, 레시피 4에서 직접 재는 방법을 다룬다.

용어집은 정확한 수를 얻는 방법도 적었다. "To get exact counts, use token counting with the model you plan to use"(정확한 수를 얻으려면 사용할 모델로 토큰 계산을 하라)이다. "글자 수를 4로 나누면 토큰 수"처럼 외운 공식은 대략적인 감만 줄 뿐이고, 언어와 모델이 바뀌면 크게 틀릴 수 있다.

### 3.2 토크나이저가 하는 일

토크나이저는 두 방향으로 일한다. 글을 토큰 ID로 바꾸는 쪽을 **인코딩**(encoding: 글을 토큰으로 나누고 토큰 ID의 줄로 바꾸는 일), 토큰 ID를 글로 되돌리는 쪽을 **디코딩**(decoding: 토큰 ID의 줄을 다시 사람이 읽는 글로 바꾸는 일)이라고 부른다.

```mermaid
flowchart LR
    A["입력 글<br/>refund the order"] -->|"인코딩"| B["토큰 조각<br/>(예: re / fund / the / order)"]
    B --> C["토큰 ID 줄<br/>(예: 812, 4410, 279, 2015)"]
    C --> M["모델<br/>(3장의 임베딩과 Attention)"]
    M --> D["출력 토큰 ID 줄"]
    D -->|"디코딩"| E["출력 글"]
```

다이어그램 설명: 입력 글은 토크나이저가 토큰 조각으로 나누고, 조각마다 번호(토큰 ID)를 붙인다. 모델은 번호의 줄만 보고 계산해 출력 번호의 줄을 낸다. 토크나이저가 출력 번호를 글로 되돌린다. 그림의 조각 경계와 번호는 설명을 위한 예시이며, Claude의 실제 값이 아니다.

토크나이저가 아는 조각 전체의 목록을 **어휘**(vocabulary: 토크나이저가 쓸 수 있는 토큰 조각과 각 조각의 ID를 모은 목록)라고 부른다. 어휘는 모델마다 정해져 있고, 학습이 끝난 뒤에는 바뀌지 않는다. 모델의 임베딩 표([3장](/tech-blog/post/0148-transformer-attention-context/))는 어휘의 조각마다 벡터 하나를 가지고 있으므로, 토크나이저와 모델은 한 쌍으로 묶여 있다.

### 3.3 왜 단어 단위도, 글자 단위도 아닌가

글을 나누는 방법을 극단 두 가지로 생각해 보면 서브워드 토큰이 왜 쓰이는지 보인다.

| 나누는 단위 | 좋은 점 | 문제 |
|---|---|---|
| 단어 하나가 토큰 하나 | 토큰 수가 적음 | 어휘가 끝없이 커짐. 처음 보는 단어(신조어, 오타, 고유명사, `CancelReason` 같은 코드 이름)를 나타낼 조각이 없음 |
| 글자 하나가 토큰 하나 | 어휘가 작고, 어떤 글자든 나타낼 수 있음 | 같은 글의 토큰 수가 아주 많아짐. 3장에서 본 n² 관계 때문에 계산과 품질 모두 불리함 |
| 서브워드 (자주 나오는 문자열은 크게, 드문 문자열은 작게) | 두 방식의 중간. 흔한 단어는 토큰 하나, 드문 단어는 조각 몇 개 | 토큰 경계가 사람이 보는 단어 경계와 다름 |

Claude API 용어집도 같은 교환 관계를 적었다. 큰 토큰은 추론과 사전 학습에서 데이터 효율을 높이므로 가능하면 쓰인다. 작은 토큰은 모델이 흔하지 않거나 처음 보는 단어를 다룰 수 있게 해 준다. 같은 문단은 토큰화 방법의 선택이 모델의 성능, 어휘 크기, 어휘에 없는 단어를 다루는 능력에 영향을 준다고 정리한다.

### 3.4 BPE: 자주 붙는 조각을 합치는 방법

서브워드 조각 목록은 어떻게 만들까. 대표 방법이 BPE이다. BPE는 원래 데이터 압축 방법이었다. Sennrich, Haddow, Birch의 논문 「Neural Machine Translation of Rare Words with Subword Units」(arXiv 1508.07909, 2015년 처음 제출)는 드물거나 처음 보는 단어를 "sequences of subword units"(서브워드 단위의 줄)로 나타내자고 제안했다. 조각을 나누는 방법으로는 BPE 압축 알고리즘에 바탕을 둔 분할을 썼다.

BPE로 조각 목록을 만드는 과정(학습 단계)은 다음과 같다.

1. 학습용 글 묶음, 즉 **말뭉치**(corpus: 토크나이저나 모델을 학습시키는 데 쓰는 대량의 글 모음)의 모든 단어를 글자 하나씩으로 쪼갠다. 단어 끝에는 끝 표시를 붙이다.
2. 말뭉치 전체에서 바로 붙어 나오는 두 조각의 쌍을 모두 세고, 가장 많이 나온 쌍을 고른다.
3. 찾은 쌍을 새 조각 하나로 합친다. 예를 들어 `d` 와 `e` 가 가장 자주 붙어 나오면 `de` 라는 조각을 만든다. 합치는 결정을 **병합 규칙**(merge rule: "조각 A와 조각 B가 붙어 있으면 AB 하나로 합친다"는 규칙. BPE 학습에서 순서대로 쌓임)으로 기록한다.
4. 원하는 어휘 크기가 될 때까지 2와 3을 반복한다.

새 글을 토큰으로 나눌 때(인코딩 단계)는 글을 글자 하나씩으로 쪼갠 뒤, 학습 때 기록한 병합 규칙을 기록한 순서대로 적용한다. 자주 나왔던 문자열은 병합 규칙이 많이 적용되어 큰 조각으로 남고, 드문 문자열은 적용될 규칙이 없어 작은 조각으로 남는다. 레시피 2에서 이 과정을 Java로 돌려 본다.

Claude가 정확히 어떤 토큰화 알고리즘과 어휘를 쓰는지는 이 장에서 확인한 공식 문서에 나오지 않는다. 용어집이 토큰이 바이트에 대응할 수도 있다고 적은 정도까지만 확인된다. 이 문서에서 BPE를 다루는 이유는 "자주 나오는 것은 크게, 드문 것은 작게"라는 서브워드 토큰화의 공통 원리를 손으로 익히기 위해서다.

### 3.5 한국어, 영어, 코드, JSON은 왜 토큰 수가 다를 수 있는가

한국어와 영어의 토큰 수는 왜 다를 수 있을까. 3.4절의 원리에서 답을 끌어낼 수 있다. 토크나이저를 만든 말뭉치에서 자주 나온 문자열일수록 큰 조각이 되고, 드물게 나온 문자열일수록 작은 조각 여러 개로 나뉜다. 그래서 같은 뜻의 글이라도 언어와 형식에 따라 토큰 수가 달라질 수 있다.

| 종류 | 토큰 수에 영향을 주는 요소 |
|---|---|
| 영어 문장 | 흔한 영어 단어는 조각 하나가 되기 쉽다. 공식 문서의 대략값(토큰 하나에 영어 약 3.5자, 이전 모델 기준)이 영어를 기준으로 적혀 있다. |
| 한국어 문장 | 한글 한 음절은 UTF-8로 3바이트다. 조사와 어미가 붙어 같은 낱말도 모양이 여러 가지다(`주문을`, `주문이`, `주문한`). 말뭉치에서 덜 흔한 조합은 작은 조각으로 나뉠 수 있다. |
| Java 코드 | `orderService.cancel(orderId, CancelReason.CUSTOMER_REQUEST)` 처럼 **낙타 표기**(camelCase: 띄어쓰기 없이 단어마다 첫 글자를 대문자로 이어 쓰는 이름 짓기 방식) 이름, 점, 괄호, 밑줄이 많다. 사람이 보기에는 단어 2개지만 조각은 여러 개가 된다. |
| JSON | 따옴표, 중괄호, 쌍점, 쉼표가 값마다 반복된다. 같은 키 이름이 배열의 원소마다 반복되면 그만큼 토큰이 늘어난다. |

다만 "한국어는 영어보다 토큰이 몇 배 든다"처럼 숫자로 단정하려면 사용할 모델로 직접 재야 한다. 차이의 크기는 모델(토크나이저)과 글의 내용에 따라 달라지기 때문이다. 이 장이 확인한 공식 문서에 한국어 수치가 없으므로 숫자를 쓰지 않는다. 레시피 4가 측정 방법이다.

### 3.6 모델이 바뀌면 토큰 수도 바뀐다

모델을 바꾸면 같은 글의 토큰 수는 왜 바뀔까. 토크나이저와 모델이 한 쌍이기 때문이다. Claude API 문서 「Token counting」은 다음과 같이 적었다.

> "Claude 4.7 and later models and Claude Mythos Preview use a newer tokenizer. The same input text produces approximately 30 percent more tokens than on earlier models."

우리말로 풀면 "Claude 4.7 이후 모델과 Claude Mythos Preview 는 새 토크나이저를 쓴다. 같은 입력 글이 이전 모델보다 약 30퍼센트 많은 토큰을 만든다"이다. 같은 문서는 정확한 증가 폭이 내용과 작업 형태에 따라 다르므로, 이전 모델에서 잰 수를 다시 쓰지 말고 사용할 모델로 다시 세라고 권한다. Claude Fable 5.2 같은 Fable과 Mythos 계열 모델도 Claude Opus 4.7과 같은 토크나이저를 쓴다. 같은 내용이 Token counting 문서에 적혀 있다.

토큰 수 차이가 실무에서 걸리는 때는 모델을 옮길 때다. "이 프롬프트는 15만 토큰이라 20만 토큰 창에 들어간다"는 계산을 이전 모델에서 했다면, 새 토크나이저를 쓰는 모델에서는 다시 세야 한다. 비용 계산도 마찬가지다.

### 3.7 토큰 수를 세는 공식 방법: Token counting API

Claude API 문서 「Token counting」에서 확인한 사실을 정리한다(확인일 2026-11-14).

| 항목 | 내용 |
|---|---|
| 주소 | `POST https://api.anthropic.com/v1/messages/count_tokens` |
| 받는 입력 | 메시지를 만들 때와 같은 구조. **시스템 프롬프트**(system prompt: 대화 전체에 적용할 역할과 규칙을 사용자 메시지와 따로 주는 입력), 도구 정의, 이미지, PDF 포함 |
| 응답 | 전체 입력 토큰 수 `input_tokens` |
| 정확도 | "The token count is an **estimate**"(토큰 수는 추정값). 실제 메시지를 만들 때의 입력 토큰과 조금 다를 수 있음 |
| 시스템이 더한 토큰 | Anthropic이 시스템 최적화를 위해 자동으로 더한 토큰이 수에 포함될 수 있지만, 더한 토큰은 요금에 매기지 않음 |
| 요금 | 무료. 다만 사용 등급별 분당 요청 수 한도가 있음 (Start 5,000, Build 10,000, Scale 20,000 RPM) |
| 한도의 독립성 | 토큰 계산과 메시지 생성의 요청 수 한도는 서로 따로 계산됨 |
| 지원하지 않는 입력 | 웹 검색, 웹 가져오기, 코드 실행 같은 **서버 도구**(server tool: 사용자 쪽이 아니라 Anthropic 서버에서 실행되는 도구)(advisor 도구 제외), **MCP**(Model Context Protocol: 외부 도구와 데이터를 AI 애플리케이션에 연결하는 표준 규약) 커넥터, `url` 이나 `file` 출처의 이미지와 문서 블록. 이미지와 PDF는 base64로 보내야 셀 수 있음 |
| **프롬프트 캐싱**(prompt caching: 반복되는 입력 앞부분의 처리 결과를 재사용하는 기능) | 쓰지 않음. `cache_control` 을 넣어도 캐싱은 실제 메시지 생성 때만 일어남 |
| 지원 모델 | 모든 활성 모델 |

**RPM**(Requests Per Minute: 1분에 보낼 수 있는 요청 수의 한도)은 API 사용 등급에 따라 다르다. **base64**(바이너리 데이터를 영문자, 숫자, 기호 64가지로만 이루어진 글로 바꾸는 표기 방식)는 이미지 같은 파일을 JSON 안에 넣을 때 쓴다.

"추정값"과 "시스템이 더한 토큰" 두 줄은 측정할 때 중요하다. 짧은 글 두 개의 토큰 수를 비교하면, 내 글과 상관없이 붙는 고정 토큰이 비교를 흐릴 수 있다. 레시피 4에서는 아주 짧은 기준 메시지의 토큰 수를 먼저 재고, 각 결과에서 빼서 비교하는 방법을 쓴다.

### 3.8 Claude Code에서 토큰을 보는 곳

Claude Code는 API 토큰 사용량으로 요금을 매긴다(공식 문서 「Manage costs effectively」). Claude Code 화면에서 토큰 수가 보이는 곳은 다음과 같다. 각 화면을 읽는 법은 표에 적은 장에서 다룬다.

| 보는 곳 | 보여 주는 것 | 다루는 장 |
|---|---|---|
| `/context` 명령 | 지금 컨텍스트 창을 무엇이 얼마나 차지하는지 범주별로 보여 줌 | 30장 |
| `/usage` 명령의 Session 영역 | 현재 세션의 모델별 입력, 출력, 캐시 읽기, 캐시 쓰기 토큰과 추정 비용 | 30장, 33장 |
| 작업 중 스피너 옆 숫자 | 이번 턴이 지금까지 만든 출력 토큰의 대략적인 수 (예: `↓ 5.5k tokens`). 입력과 대화 기록은 포함하지 않음 | 이 장에서 소개만 함 |

세 곳의 숫자는 모두 토크나이저가 센 토큰이다. 같은 작업이라도 모델을 바꾸면 숫자가 달라질 수 있다는 3.6절의 내용이 Claude Code에도 그대로 적용된다.

## 4. 레시피

### 레시피 1. 글자 수, 바이트 수, 단어 수 직접 세기

**해결할 문제**: "글자 수와 토큰 수는 다르다"를 이해하기 전에, 먼저 글자 수와 바이트 수부터 다르다는 사실을 눈으로 확인하고 싶다.

**상황**: 주문 API 저장소 `order-api` 에서 자주 다루는 내용 네 가지를 파일로 만든다. 영어 문장, 같은 뜻의 한국어 문장, 주문 취소를 호출하는 Java 코드 한 줄, 취소 응답 JSON이다. 셸 명령만 쓰므로 언어가 하나다.

```bash
mkdir -p samples
printf 'Cancel the order and refund the payment.' > samples/en.txt
printf '주문을 취소하고 결제 금액을 환불합니다.' > samples/ko.txt
printf 'orderService.cancel(orderId, CancelReason.CUSTOMER_REQUEST);' > samples/java.txt
printf '{"orderId":1001,"status":"CANCELLED","refundAmount":35000}' > samples/json.txt

# wc -m 은 글자 수, wc -c 는 바이트 수, wc -w 는 공백으로 나눈 단어 수입니다.
for f in en ko java json; do
  printf '%-5s 문자=%3s 바이트=%3s 단어=%2s\n' $f \
    "$(wc -m < samples/$f.txt | tr -d ' ')" \
    "$(wc -c < samples/$f.txt | tr -d ' ')" \
    "$(wc -w < samples/$f.txt | tr -d ' ')"
done

# 글자 하나가 몇 바이트인지 16진수로 봅니다.
printf '환' | xxd
printf 'A' | xxd
```

**실행 결과** (작성자가 macOS 셸, UTF-8 로캘에서 실행):

```text
en    문자= 40 바이트= 40 단어= 7
ko    문자= 22 바이트= 56 단어= 6
java  문자= 60 바이트= 60 단어= 2
json  문자= 58 바이트= 58 단어= 1

00000000: ed99 98                                  ...
00000000: 41                                       A
```

**결과 해석**

- `en` 줄은 글자 수와 바이트 수가 40으로 같다. 영어 알파벳, 공백, 마침표는 UTF-8에서 한 글자가 1바이트이기 때문이다.
- `ko` 줄은 글자 22자가 56바이트다. 한글 음절 17자가 3바이트씩 51바이트이고, 공백 4개와 마침표 1개가 1바이트씩 5바이트다. `xxd` 출력의 `ed99 98` 은 "환" 한 글자가 3바이트(`ed`, `99`, `98`)라는 뜻이다. `41` 은 "A"가 1바이트라는 뜻이다.
- `java` 줄은 공백이 하나뿐이라 `wc -w` 가 단어 2개로 센다. 사람이 읽으면 의미 단위가 훨씬 많다. `orderService`, `cancel`, `orderId`, `CancelReason`, `CUSTOMER_REQUEST` 가 그 예다. 단어 수는 코드의 크기를 나타내지 못한다.
- `json` 줄은 공백이 없어 단어 1개로 센다. 따옴표, 중괄호, 쌍점, 쉼표가 58자 중 상당 부분을 차지한다.
- 결론: 글자, 바이트, 단어는 서로 다른 측정 기준이다. 토큰은 여기에 더해 토크나이저의 어휘에 따라 정해지는 네 번째 측정 기준이다. 토큰 수는 레시피 4에서 Token counting API 로 잰다.

### 레시피 2. 아주 작은 BPE 토크나이저 돌려 보기

**해결할 문제**: BPE가 "가장 자주 붙는 두 조각을 합친다"는 규칙만으로 어떻게 서브워드 조각을 만드는지 보고 싶다. 처음 보는 단어가 왜 작은 조각으로 나뉘는지도 직접 확인한다. 작은 BPE를 직접 돌려 보자.

**상황**: 주문 API에서 자주 나오는 영어 단어 다섯 개와 등장 횟수로 아주 작은 말뭉치를 만든다(예시 값). 병합을 6번만 하고, 학습한 규칙으로 말뭉치에 없던 단어 세 개를 쪼개 본다. 실제 토크나이저는 훨씬 큰 말뭉치로 훨씬 많이 병합하며, 아래 코드는 Claude의 토크나이저가 아니다. 같은 내용을 Java와 Kotlin으로 나란히 쓴다.

Java (`ToyBpe.java`):

```java
import java.util.*;

public class ToyBpe {
    public static void main(String[] args) {
        // 학습용 말뭉치: 단어와 등장 횟수 (예시). 실제 토크나이저는 훨씬 큰 말뭉치를 씁니다.
        Map<String, Integer> corpus = new LinkedHashMap<>();
        corpus.put("order", 5);
        corpus.put("orders", 2);
        corpus.put("reorder", 1);
        corpus.put("refund", 3);
        corpus.put("refunds", 1);

        // 1단계: 모든 단어를 글자 하나씩으로 쪼갭니다. 단어 끝은 "_" 로 표시합니다.
        Map<List<String>, Integer> words = new LinkedHashMap<>();
        corpus.forEach((w, c) -> {
            List<String> symbols = new ArrayList<>();
            for (char ch : w.toCharArray()) symbols.add(String.valueOf(ch));
            symbols.add("_");
            words.put(symbols, c);
        });

        List<String[]> merges = new ArrayList<>();   // 배운 병합 규칙을 순서대로 기록합니다.

        // 2단계: 가장 자주 붙어 나오는 두 조각을 하나로 합치는 일을 정해진 횟수만큼 반복합니다.
        for (int step = 1; step <= 6; step++) {
            Map<String, Integer> pairCounts = new HashMap<>();
            words.forEach((symbols, c) -> {
                for (int i = 0; i < symbols.size() - 1; i++)
                    pairCounts.merge(symbols.get(i) + " " + symbols.get(i + 1), c, Integer::sum);
            });
            String best = pairCounts.entrySet().stream()
                    .sorted(Map.Entry.<String, Integer>comparingByValue().reversed()
                            .thenComparing(Map.Entry.comparingByKey()))   // 동점이면 사전순으로 고정
                    .findFirst().get().getKey();
            String[] ab = best.split(" ");
            String merged = ab[0] + ab[1];
            merges.add(ab);

            Map<List<String>, Integer> next = new LinkedHashMap<>();
            words.forEach((symbols, c) -> {
                List<String> out = new ArrayList<>();
                for (int i = 0; i < symbols.size(); i++) {
                    if (i < symbols.size() - 1 && symbols.get(i).equals(ab[0]) && symbols.get(i + 1).equals(ab[1])) {
                        out.add(merged);
                        i++;
                    } else {
                        out.add(symbols.get(i));
                    }
                }
                next.put(out, c);
            });
            words.clear();
            words.putAll(next);
            System.out.printf("병합 %d: '%s' + '%s' -> '%s' (%d회)%n", step, ab[0], ab[1], merged, pairCounts.get(best));
        }

        System.out.println("--- 병합 6번 뒤 단어별 조각 ---");
        words.forEach((symbols, c) -> System.out.println(String.join(" | ", symbols)));

        // 3단계: 말뭉치에 없던 새 단어를 배운 병합 규칙 순서대로 쪼갭니다.
        System.out.println("--- 처음 보는 단어 쪼개기 ---");
        for (String w : List.of("reorders", "refunded", "zorder")) {
            System.out.println(w + " -> " + String.join(" | ", encode(w, merges)));
        }
    }

    static List<String> encode(String word, List<String[]> merges) {
        List<String> symbols = new ArrayList<>();
        for (char ch : word.toCharArray()) symbols.add(String.valueOf(ch));
        symbols.add("_");
        for (String[] ab : merges) {
            List<String> out = new ArrayList<>();
            for (int i = 0; i < symbols.size(); i++) {
                if (i < symbols.size() - 1 && symbols.get(i).equals(ab[0]) && symbols.get(i + 1).equals(ab[1])) {
                    out.add(ab[0] + ab[1]);
                    i++;
                } else {
                    out.add(symbols.get(i));
                }
            }
            symbols = out;
        }
        return symbols;
    }
}
```

Kotlin (`ToyBpe.kt`):

```kotlin
// 두 조각 (a, b) 가 붙어 있는 곳을 모두 a+b 하나로 합칩니다.
fun applyMerge(symbols: List<String>, a: String, b: String): List<String> {
    val out = mutableListOf<String>()
    var i = 0
    while (i < symbols.size) {
        if (i < symbols.size - 1 && symbols[i] == a && symbols[i + 1] == b) {
            out += a + b
            i += 2
        } else {
            out += symbols[i]
            i += 1
        }
    }
    return out
}

// 글자 하나씩 쪼갠 뒤 끝 표시 "_" 를 붙입니다.
fun split(word: String): List<String> = word.map { it.toString() } + "_"

fun main() {
    // 학습용 말뭉치: 단어와 등장 횟수 (예시).
    val corpus = linkedMapOf("order" to 5, "orders" to 2, "reorder" to 1, "refund" to 3, "refunds" to 1)
    var words: Map<List<String>, Int> = corpus.entries.associate { (w, c) -> split(w) to c }
    val merges = mutableListOf<Pair<String, String>>()   // 배운 병합 규칙을 순서대로 기록합니다.

    for (step in 1..6) {
        val pairCounts = mutableMapOf<Pair<String, String>, Int>()
        words.forEach { (symbols, c) ->
            symbols.zipWithNext().forEach { p -> pairCounts[p] = (pairCounts[p] ?: 0) + c }
        }
        // 가장 많이 나온 쌍. 동점이면 "a b" 문자열의 사전순으로 고정합니다.
        val best = pairCounts.entries
            .sortedWith(compareByDescending<Map.Entry<Pair<String, String>, Int>> { it.value }
                .thenBy { "${it.key.first} ${it.key.second}" })
            .first()
        val (a, b) = best.key
        merges += best.key
        words = words.entries.associate { (symbols, c) -> applyMerge(symbols, a, b) to c }
        println("병합 $step: '$a' + '$b' -> '${a + b}' (${best.value}회)")
    }

    println("--- 병합 6번 뒤 단어별 조각 ---")
    words.keys.forEach { println(it.joinToString(" | ")) }

    println("--- 처음 보는 단어 쪼개기 ---")
    for (w in listOf("reorders", "refunded", "zorder")) {
        val pieces = merges.fold(split(w)) { acc, (a, b) -> applyMerge(acc, a, b) }
        println("$w -> ${pieces.joinToString(" | ")}")
    }
}
```

**실행 결과** (Java, 작성자가 `java ToyBpe.java` 로 실행):

```text
병합 1: 'd' + 'e' -> 'de' (8회)
병합 2: 'de' + 'r' -> 'der' (8회)
병합 3: 'o' + 'r' -> 'or' (8회)
병합 4: 'or' + 'der' -> 'order' (8회)
병합 5: 'order' + '_' -> 'order_' (6회)
병합 6: 'r' + 'e' -> 're' (5회)
--- 병합 6번 뒤 단어별 조각 ---
order_
order | s | _
re | order_
re | f | u | n | d | _
re | f | u | n | d | s | _
--- 처음 보는 단어 쪼개기 ---
reorders -> re | order | s | _
refunded -> re | f | u | n | de | d | _
zorder -> z | order_
```

**결과 해석**

- `병합 1` 줄의 `(8회)` 는 `d` 와 `e` 가 붙어 나온 횟수다. `order` 5회, `orders` 2회, `reorder` 1회에 `de` 가 한 번씩 들어 있으므로 5 더하기 2 더하기 1은 8이다. 같은 8회인 쌍이 여럿이라 코드는 사전순으로 하나를 골랐다.
- 병합 4번 만에 `order` 가 조각 하나가 되었다. 말뭉치에서 가장 흔한 단어가 가장 먼저 큰 조각이 된다. 병합 5의 `order_` 는 "단어 끝에 오는 order"라는 조각이다. 끝 표시 덕분에 `order` 가 단어 끝에 올 때와 뒤에 `s` 가 붙을 때를 구분한다.
- `refund` 는 3회밖에 나오지 않아 6번의 병합 안에서 `re` 외에는 합쳐지지 못했다. 그래서 `re | f | u | n | d | _` 처럼 조각 6개로 남았다. 덜 흔한 문자열이 작은 조각으로 남는 모습이다. 병합을 더 많이 하면 `refund` 도 결국 큰 조각이 된다.
- `reorders`, `refunded`, `zorder` 는 말뭉치에 없던 단어다. 그래도 아는 조각과 글자의 조합으로 모두 나타낼 수 있다. 단어 단위 토크나이저라면 나타낼 수 없었을 단어다. 3.3절에서 서브워드가 처음 보는 단어를 다룰 수 있다고 한 이유다.
- `refunded` 는 조각 7개, `zorder` 는 조각 2개다. 글자 수는 비슷해도, 아는 조각을 많이 포함한 단어가 토큰이 적다. 3.5절에서 말한 "흔한 문자열은 크게, 드문 문자열은 작게"가 그대로 보인다.

### 레시피 3. Token counting API 요청과 응답 읽기

**해결할 문제**: 메시지를 실제로 보내기 전에, 공식 방법으로 입력 토큰 수를 알고 싶다.

**준비**: Claude Console에서 발급한 **API 키**(API key: API 를 부르는 사람이 누구인지 확인하는 비밀 문자열)를 **환경 변수**(environment variable: 운영체제가 프로그램에 넘겨주는 이름과 값의 쌍) `ANTHROPIC_API_KEY` 에 넣는다. API 키를 코드나 문서에 직접 쓰지 않는다. 작성 환경에는 API 키가 없어 레시피 3은 실행하지 않았다. 셸 명령이므로 언어가 하나다.

다음은 공식 문서 「Token counting」의 기본 예시 그대로다.

```bash
curl https://api.anthropic.com/v1/messages/count_tokens \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "content-type: application/json" \
  -H "anthropic-version: 2026-10-21" \
  -d '{
    "model": "claude-opus-5-5",
    "system": "You are a scientist",
    "messages": [{
      "role": "user",
      "content": "Hello, Claude"
    }]
  }'
```

**실행 결과 (예시, 공식 문서 기준 재구성)**: 공식 문서가 위 요청의 출력으로 보여 준 값이다.

```json
{ "input_tokens": 14 }
```

**결과 해석**

- 요청 본문은 메시지를 만드는 Messages API 와 같은 모양이다. `model`, `system`, `messages` 를 그대로 쓴다. 그래서 실제로 보낼 요청을 그대로 넣어 세면 된다. 응답 생성에만 쓰는 `max_tokens` 는 `curl` 예시에 없다.
- `anthropic-version` 헤더는 API 버전이다. 값은 작성 시점 공식 문서 예시의 `2026-10-21` 을 그대로 옮겼다. 실제로 쓸 때는 공식 문서의 현재 값을 확인한다.
- 응답은 `input_tokens` 하나다. "You are a scientist"와 "Hello, Claude"는 영어 단어 6개뿐인데 14토큰이다. 시스템 프롬프트와 메시지의 구조를 표시하는 토큰, 시스템 최적화를 위해 더해진 토큰이 포함될 수 있기 때문이다(3.7절). 짧은 글일수록 시스템이 더하는 고정 토큰의 비중이 크다.
- 같은 문서의 다른 예시에서는 날씨 도구 정의 하나를 더하자 `403`, 이미지 하나를 더하자 `1028` 이 나왔다. 도구 정의와 이미지도 입력 토큰을 차지한다는 뜻이다. Claude Code에서 MCP 도구와 이미지가 컨텍스트를 차지하는 이유(27장, 40장)도 같은 사실에서 나온다.
- 토큰 계산 요청은 무료이지만 분당 요청 수 한도가 있다. 요청마다 매번 세기보다, 프롬프트를 설계할 때나 모델을 옮길 때 재는 용도로 쓴다.

### 레시피 4. 같은 내용을 한국어, 영어, 코드, JSON으로 바꿔 토큰 수 비교하기

**해결할 문제**: "한국어는 영어보다 토큰이 많이 드는가", "코드와 JSON은 토큰을 얼마나 쓰는가"를 측정값으로 알고 싶다. 모델을 옮길 때 토큰 수가 얼마나 바뀌는지도 재고 싶다.

**설계**: 레시피 1에서 만든 네 파일을 하나씩 사용자 메시지로 넣어 센다. 3.7절에서 본 것처럼 센 수에는 내 글과 상관없는 고정 토큰이 섞인다. 그래서 마침표 하나(`.`)만 보낸 기준 메시지의 토큰 수를 먼저 재고 각 결과에서 뺀다. 모델은 두 개를 비교한다. 하나는 새 토크나이저를 쓰는 `claude-opus-5-5` 이다. 다른 하나는 Claude Opus 4.7 이전 세대인 `claude-haiku-4-5-20251001` 이다. 두 모델 ID는 공식 문서의 지원 모델 목록에서 확인했다. 셸과 `jq`(JSON을 만들고 읽는 명령줄 도구)를 쓰므로 언어가 하나다.

```bash
#!/bin/bash
# count-samples.sh : samples/*.txt 의 토큰 수를 모델별로 셉니다.
# 준비: export ANTHROPIC_API_KEY=... (키를 파일에 쓰지 않습니다)

count() {   # $1 = 모델 ID, $2 = 사용자 메시지 내용
  jq -n --arg model "$1" --arg text "$2" \
    '{model: $model, messages: [{role: "user", content: $text}]}' |
  curl -s https://api.anthropic.com/v1/messages/count_tokens \
    -H "x-api-key: $ANTHROPIC_API_KEY" \
    -H "content-type: application/json" \
    -H "anthropic-version: 2026-10-21" \
    -d @- | jq -r '.input_tokens'
}

for model in claude-opus-5-5 claude-haiku-4-5-20251001; do
  base=$(count "$model" ".")           # 기준 메시지: 마침표 하나
  echo "== $model (기준 메시지 $base 토큰) =="
  for f in samples/en.txt samples/ko.txt samples/java.txt samples/json.txt; do
    total=$(count "$model" "$(cat "$f")")
    chars=$(wc -m < "$f" | tr -d ' ')
    echo "$(basename "$f" .txt) 문자=$chars 전체=$total 기준을_뺀_값=$((total - base))"
  done
done
```

**실행 결과 (예시, 형식만 보임)**: 작성 환경에 API 키가 없어 실행하지 않았다. 측정값을 지어내지 않으려고 숫자 자리는 `(생략)` 으로 두었다. 직접 실행하면 `(생략)` 자리에 숫자가 나온다.

```text
== claude-opus-5-5 (기준 메시지 (생략) 토큰) ==
en 문자=40 전체=(생략) 기준을_뺀_값=(생략)
ko 문자=22 전체=(생략) 기준을_뺀_값=(생략)
java 문자=60 전체=(생략) 기준을_뺀_값=(생략)
json 문자=58 전체=(생략) 기준을_뺀_값=(생략)
== claude-haiku-4-5-20251001 (기준 메시지 (생략) 토큰) ==
en 문자=40 전체=(생략) 기준을_뺀_값=(생략)
ko 문자=22 전체=(생략) 기준을_뺀_값=(생략)
java 문자=60 전체=(생략) 기준을_뺀_값=(생략)
json 문자=58 전체=(생략) 기준을_뺀_값=(생략)
```

**결과 해석** (직접 실행한 뒤 읽는 법)

- `문자=` 값은 레시피 1의 실제 측정값과 같다. 모델과 상관없는 값이다.
- `기준을_뺀_값` 끼리 비교한다. `en` 과 `ko` 는 같은 뜻의 문장이므로, 두 값의 비율이 "이 모델에서 이 문장의 한국어 대 영어 토큰 비율"이다. 문장 하나의 결과이므로 일반화하지 않는다. 일반적인 경향을 말하려면 실제 업무 문서 여러 개로 같은 측정을 한다.
- 같은 파일의 두 모델 값을 비교하면 토크나이저 변경의 영향이 보인다. 공식 문서는 새 토크나이저가 약 30퍼센트 많은 토큰을 낸다고 적었지만, 정확한 증가 폭은 내용에 따라 다르다고 했다. 내 글에서의 증가 폭은 레시피 4의 측정으로 확인한다.
- `java` 와 `json` 의 값을 글자 수로 나누면, 코드와 JSON이 글자당 토큰을 얼마나 쓰는지 볼 수 있다. 같은 응답 형식을 수천 건 보내는 서비스라면 JSON 키 이름 길이가 비용에 영향을 줄 수 있으므로, 레시피 4의 측정이 설계 판단의 근거가 된다.
- 측정 결과를 팀에 공유할 때는 모델 ID, 측정 날짜, 표본 글을 함께 적는다. 토크나이저가 바뀌면 결과도 바뀌기 때문이다.

### 레시피 5. Java와 Kotlin 애플리케이션에서 토큰 세기

**해결할 문제**: 주문 API 서버에서 사용자 문의를 Claude에게 보내기 전에 입력 토큰 수를 서버 코드로 확인하고 싶다. 정한 토큰 예산을 넘는지 알아야 한다.

**상황**: 공식 Anthropic Java SDK를 쓴다. Java 코드는 공식 문서 「Token counting」의 Java 예시를 바탕으로 했다. Kotlin 코드는 같은 Java SDK를 Kotlin에서 호출하도록 옮겼다. 공식 문서 예시는 import 일부를 `// ...` 로 줄였다. 아래 코드도 패키지 import 는 확인된 두 줄만 적고 나머지는 생략한다. API 키가 없어 실행하지 않았다.

Java:

```java
import com.anthropic.models.messages.MessageCountTokensParams;
import com.anthropic.models.messages.MessageTokensCount;
// ... (클라이언트와 Model 관련 import 는 공식 문서 예시에서도 생략됨)

public class InquiryTokenCheck {
    public static void main(String[] args) {
        // 환경 변수 ANTHROPIC_API_KEY 를 읽어 클라이언트를 만듭니다.
        AnthropicClient client = AnthropicOkHttpClient.fromEnv();

        MessageCountTokensParams params = MessageCountTokensParams.builder()
            .model(Model.CLAUDE_OPUS_5_5)
            .system("주문 API 고객 문의를 분류하는 도우미입니다.")
            .addUserMessage("어제 주문한 상품 중 하나만 취소하고 싶어요. 환불은 언제 되나요?")
            .build();

        MessageTokensCount count = client.messages().countTokens(params);
        System.out.println(count);   // 응답에 input_tokens 값이 들어 있습니다.
    }
}
```

Kotlin:

```kotlin
import com.anthropic.models.messages.MessageCountTokensParams
import com.anthropic.models.messages.MessageTokensCount
// ... (클라이언트와 Model 관련 import 는 공식 문서 예시에서도 생략됨)

fun main() {
    // 환경 변수 ANTHROPIC_API_KEY 를 읽어 클라이언트를 만듭니다.
    val client: AnthropicClient = AnthropicOkHttpClient.fromEnv()

    val params = MessageCountTokensParams.builder()
        .model(Model.CLAUDE_OPUS_5_5)
        .system("주문 API 고객 문의를 분류하는 도우미입니다.")
        .addUserMessage("어제 주문한 상품 중 하나만 취소하고 싶어요. 환불은 언제 되나요?")
        .build()

    val count: MessageTokensCount = client.messages().countTokens(params)
    println(count)   // 응답에 input_tokens 값이 들어 있습니다.
}
```

**실행 결과 (예시, 형식만 보임)**: 실행하지 않았다. 출력 문자열의 정확한 모양은 SDK가 정하므로 확인하지 못했고, 숫자도 측정하지 않았다.

```text
(생략: SDK 가 출력하는 MessageTokensCount 객체 문자열. input_tokens 값을 포함)
```

**결과 해석**

- `MessageCountTokensParams` 는 `model`, `system`, 사용자 메시지를 받는다. 메시지를 만들 때 쓰는 파라미터와 같은 방식이다. 실제로 보낼 요청과 같은 내용을 넣어야 의미 있는 수가 나온다.
- 서버에서 쓸 때는 결과의 입력 토큰 수를 미리 정한 예산(예: 문의 하나에 몇천 토큰)과 비교한다. 예산을 넘으면 첨부를 줄이거나 사용자에게 알린다. 예산을 정하는 방법은 27장에서 다룬다.
- 토큰 계산 요청도 네트워크 왕복이 한 번 더 생기고 분당 요청 수 한도가 있다. 모든 요청 앞에 붙이기보다, 입력 길이가 크게 바뀔 수 있는 곳(첨부 파일, 긴 대화 기록)에만 쓴다.
- 모델을 바꾸면 같은 문의의 토큰 수가 바뀔 수 있다. `Model.CLAUDE_OPUS_5_5` 를 다른 모델로 바꿀 때 예산 비교도 다시 확인한다.

## 5. 버전 차이 박스

이 장의 버전 차이는 Claude Code 버전이 아니라 모델 세대에 따른 **토크나이저 차이**(같은 글을 몇 개의 토큰으로 나누는지의 차이)이다. 모두 작성 시점(확인일 2026-11-14) 공식 문서 기준이다.

| 항목 | Claude Opus 4.7 이전 모델 | Claude Opus 4.7 이후 모델 (Fable, Mythos 계열과 Claude Mythos Preview 포함) |
|---|---|---|
| 토크나이저 | 이전 토크나이저 | 새 토크나이저 |
| 같은 글의 토큰 수 | 기준 | 약 30퍼센트 많음 (정확한 폭은 내용에 따라 다름) |
| 영어 글자 수와의 관계 | 토큰 하나에 영어 약 3.5자 | 확인한 문서에 글자 수 환산값 없음. 100만 토큰이 영어 단어 약 55만 5천 개, 유니코드 글자 약 250만 자 |
| 100만 토큰에 들어가는 영어 단어 | 약 75만 개 | 약 55만 5천 개 |
| 모델을 옮길 때 | 이전에 잰 토큰 수를 새 모델의 비용과 창 계산에 다시 쓰지 말고, 옮길 모델 ID로 다시 셈 | 같음 |

Token counting API 자체도 버전 헤더 `anthropic-version` 을 받는다. 이 장의 예시는 작성 시점 공식 문서 예시의 값(`2026-10-21`)을 옮겼다. 다른 시점에 따라 할 때는 공식 문서의 현재 예시를 확인한다.

## 6. 실무에서 쓰는 법과 자주 생기는 실수

### 6.1 실무에서 쓰는 법

- **크기는 토큰으로 말한다.** 팀에서 "이 문서 길어요" 대신 "이 문서는 `claude-opus-5-5` 기준 약 몇만 토큰"처럼 말한다. 모델과 함께 토큰 수로 말하면 컨텍스트 창과 비용 판단이 정확해진다.
- **모델을 바꿀 때 다시 센다.** 프롬프트 템플릿, 시스템 프롬프트, 도구 정의의 토큰 수를 옮길 모델로 다시 잰다. 컨텍스트 창 여유와 예산도 다시 확인한다.
- **반복되는 형식을 줄인다.** 같은 JSON 키가 수천 번 반복되는 입력이나, 같은 지시가 여러 번 복사된 프롬프트는 토큰을 낭비한다. 측정(레시피 4)으로 효과를 확인한 뒤 줄인다.
- **필요한 조건은 줄이지 않는다.** 토큰을 아끼려고 완료 조건이나 제약을 빼면, 다시 시키는 횟수가 늘어 전체 토큰이 더 많아질 수 있다. 줄일 대상은 반복과 잡음이다.
- **Claude Code에서는 화면의 숫자로 확인한다.** 컨텍스트를 무엇이 차지하는지는 `/context` 명령으로 본다(30장). 세션의 토큰 사용량은 `/usage` 명령으로 본다(30장, 33장).

### 6.2 증상, 원인, 해결

| 증상 | 원인 | 해결 |
|---|---|---|
| 글자 수를 4로 나눠 토큰 예산을 잡았는데 한국어 문서에서 크게 빗나감 | 영어 기준 대략값을 다른 언어와 모델에 그대로 적용함 | 사용할 모델로 Token counting API 를 써서 센다. |
| 이전 모델에서 들어가던 프롬프트가 새 모델에서 예산이나 창을 넘음 | 새 토크나이저가 같은 글에서 더 많은 토큰을 냄 (약 30퍼센트, 내용에 따라 다름) | 옮길 모델 ID로 다시 센다. |
| 짧은 글 두 개의 토큰 수 차이가 생각보다 작게 나옴 | 내 글과 상관없는 고정 토큰(구조 표시, 시스템이 더한 토큰)이 섞임 | 기준 메시지의 토큰 수를 빼고 비교한다(레시피 4). |
| Token counting 요청이 `invalid_request_error` 로 실패함 | 웹 검색 같은 서버 도구, MCP 커넥터, `url` 출처의 이미지나 문서를 넣음 | 이미지와 PDF는 base64로 바꿔 넣는다. 서버 도구와 MCP를 쓰는 요청은 실제 응답의 `usage` 값으로 확인한다. |
| Token counting 결과와 실제 청구 토큰이 조금 다름 | 토큰 계산은 추정값이고, 시스템이 더한 토큰은 수에 들어가도 청구되지 않음 | 정확한 사용량은 실제 응답의 `usage` 값으로 확인한다. |
| Token counting 에 `cache_control` 을 넣었는데 캐시 효과가 반영되지 않음 | 토큰 계산은 캐싱을 쓰지 않음 | 캐싱 효과는 실제 메시지 생성 응답에서 확인한다(32장). |
| `wc -w` 로 코드 크기를 재서 "두 단어짜리 코드"라고 판단함 | 공백이 없는 코드와 JSON은 단어 수가 크기를 나타내지 못함 | 토큰 수로 잰다. |

## 7. 이해 확인

1. Claude API 용어집에 따르면 토큰은 무엇에 대응할 수 있는가?
   - 정답: 단어, 서브워드(단어 일부), 글자, 그리고 유니코드의 경우 바이트에 대응할 수 있다. 토큰 하나가 몇 글자인지는 모델과 언어에 따라 다르다.
2. 레시피 1에서 한국어 문장은 22자인데 56바이트였다. 이유는 무엇인가?
   - 정답: UTF-8에서 한글 음절 하나는 3바이트이기 때문이다. 한글 17자가 51바이트, 공백 4개와 마침표 1개가 5바이트로 합계 56바이트다.
3. 레시피 2에서 `refund` 는 조각 6개로 남았는데 `order` 는 조각 하나가 되었다. 왜 그런가?
   - 정답: BPE는 말뭉치에서 가장 자주 붙어 나오는 쌍부터 합친다. `order` 가 들어 있는 단어는 8번, `refund` 가 들어 있는 단어는 4번 나와서 `order` 쪽 쌍이 먼저 병합되었다. 병합 횟수가 6번으로 적어 `refund` 쪽은 `re` 외에는 합쳐질 차례가 오지 않았다.
4. 서브워드 토큰화가 단어 단위 토큰화보다 나은 점 하나와, 글자 단위 토큰화보다 나은 점 하나를 말해 보자.
   - 정답: 단어 단위와 달리 처음 보는 단어도 아는 조각의 조합으로 나타낼 수 있다. 글자 단위와 달리 흔한 문자열을 큰 조각 하나로 나타내 토큰 수를 줄인다.
5. 팀원이 이전 모델에서 잰 "이 프롬프트는 12만 토큰"이라는 값을 새 모델의 비용 계산에 쓰려고 한다. 무엇을 조언해야 하는가?
   - 정답: Claude Opus 4.7 이후 모델은 새 토크나이저를 써서 같은 글에서 약 30퍼센트 많은 토큰을 낼 수 있다. 정확한 폭은 내용에 따라 다르다. 공식 문서도 이전 모델의 수를 다시 쓰지 말라고 하므로, 새 모델 ID로 다시 세라고 조언한다.
6. Token counting API 에 대해 맞는 것을 모두 고르자. (가) 무료이며 요청 수 한도가 없다. (나) 결과는 추정값이다. (다) 프롬프트 캐싱을 적용해 센다. (라) 메시지를 만들 때와 같은 구조의 입력을 받는다.
   - 정답: (나)와 (라)이다. 무료이지만 사용 등급별 분당 요청 수 한도가 있고, 캐싱은 실제 메시지 생성 때만 일어난다.

## 8. 오늘의 정리

- 토큰은 모델이 글을 처리하는 가장 작은 단위이며, 단어, 서브워드, 글자, 바이트에 대응할 수 있다. 글자, 바이트, 단어, 토큰은 서로 다른 측정 기준이다.
- 토크나이저는 글을 토큰 ID로 바꾸고(인코딩), 토큰 ID를 글로 되돌린다(디코딩). 토크나이저와 모델은 한 쌍이다.
- 서브워드 토큰화는 흔한 문자열을 크게, 드문 문자열을 작게 나눈다. BPE는 가장 자주 붙는 두 조각을 합치는 일을 반복해 조각 목록을 만든다.
- 한국어, 영어, 코드, JSON의 토큰 수는 다를 수 있지만, 차이의 크기는 사용할 모델로 직접 잰 값으로만 말한다.
- Claude Opus 4.7 이후 모델은 새 토크나이저를 써서 같은 글에서 약 30퍼센트 많은 토큰을 낸다. 모델을 옮기면 다시 센다.
- 공식 측정 방법은 Token counting API 이다. 무료이고 분당 요청 수 한도가 있으며, 결과는 추정값이고, 캐싱을 쓰지 않는다.

## 9. 다음 장

- [5장](/tech-blog/post/0151-input-output-thinking-context-window/) — 입력 토큰 출력 토큰 추론 토큰 컨텍스트 윈도우
- 이 장에서는 토큰을 세는 법을 배웠다. 다음 장에서는 센 토큰이 어디에 쓰이는지 다룬다. 즉 입력 토큰과 출력 토큰과 생각(thinking) 토큰이 무엇이 다른지, 컨텍스트 창이라는 한 번의 요청 공간을 어떻게 나눠 쓰는지 본다. 컨텍스트 창 개념의 정본이다.

## 출처

- [Claude API 문서, Glossary](https://platform.claude.com/docs/en/about-claude/glossary) — 토큰이 단어, 서브워드, 글자, 바이트에 대응할 수 있다는 정의, 이전 모델에서 토큰 하나가 영어 약 3.5자라는 값, Claude 4.7 이후 모델의 새 토크나이저가 약 30퍼센트 많은 토큰을 낸다는 문장, 정확한 수는 사용할 모델로 토큰 계산을 하라는 권고, 큰 토큰과 작은 토큰의 교환 관계와 토큰화 방법이 성능과 어휘 크기에 영향을 준다는 설명의 근거
- [Claude API 문서, Token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting) — `count_tokens` 엔드포인트와 `curl` 예시, 예시 응답 14, 403, 1028, 결과가 추정값이라는 문장, 시스템이 더한 토큰은 청구하지 않는다는 문장, 지원하지 않는 입력(서버 도구, MCP 커넥터, `url` 과 `file` 출처), 무료와 사용 등급별 RPM 표, 한도가 메시지 생성과 독립이라는 문장, 캐싱을 쓰지 않는다는 FAQ, Fable과 Mythos 모델이 Claude Opus 4.7의 토크나이저를 공유한다는 설명, 지원 모델 ID 목록, Java SDK 예시의 근거
- [Claude API 문서, Models overview](https://platform.claude.com/docs/en/models/overview) — 현재 토크나이저에서 100만 토큰이 영어 단어 약 55만 5천 개 또는 유니코드 글자 약 250만 자이고, 이전 모델에서는 영어 단어 약 75만 개라는 값의 근거 (확인일 2026-11-14)
- [Sennrich, Haddow, Birch, Neural Machine Translation of Rare Words with Subword Units (arXiv 1508.07909)](https://arxiv.org/abs/1508.07909) — 드물거나 처음 보는 단어를 서브워드 단위의 줄로 나타내자는 제안과 BPE 압축 알고리즘에 바탕을 둔 분할의 근거, 2015-08-31 최초 제출
- [Claude Code 문서, Manage costs effectively](https://code.claude.com/docs/en/costs) — Claude Code가 API 토큰 사용량으로 요금을 매긴다는 문장, `/usage` 의 Session 영역 구성, 스피너 옆 토큰 수가 이번 턴의 출력만 대략 센다는 설명의 근거

## 용어 정의

> 본문에 처음 나온 순서대로 정리했다. 정의 안에서 새로 등장한 용어는 끌어들인 항목 바로 아래에 들여 써서 추가했다. 새 용어가 더 나오지 않을 때까지 반복했다.

- **토큰(token)** — 모델이 글을 읽고 쓰는 가장 작은 처리 단위다. 단어, 서브워드, 글자, 바이트에 대응할 수 있다. 같은 글이라도 모델과 언어에 따라 토큰 수가 다르다.
- **토크나이저(tokenizer)** — 글을 토큰으로 나누고 각 토큰에 번호를 붙이며, 거꾸로 번호를 글로 되돌리는 도구다. 모델마다 정해진 토크나이저가 있다.
- **BPE(Byte Pair Encoding, 바이트 쌍 인코딩)** — 가장 자주 붙어 나오는 두 조각을 하나로 합치는 일을 반복해 조각 목록을 만드는 방법이다. 원래 데이터 압축 방법이었고, Sennrich 외의 2015년 논문이 서브워드 분할에 썼다.
  - **데이터 압축(data compression)** — 같은 정보를 더 적은 저장 공간으로 나타내도록 데이터를 바꾸는 일이다.
- **Token counting API(토큰 계산 API)** — 메시지를 실제로 보내기 전에 입력 토큰 수를 알려 주는 Claude API 기능이다. 무료이지만 분당 요청 수 한도가 있고, 결과는 추정값이다.
  - **API(Application Programming Interface)** — 프로그램이 다른 프로그램의 기능을 정해진 형식의 요청으로 쓰게 해 주는 약속이다. Claude API 는 HTTP 요청으로 Claude 모델을 쓰게 해 준다.
  - **HTTP(HyperText Transfer Protocol)** — 웹에서 요청과 응답을 주고받는 표준 규칙이다.
- **JSON(JavaScript Object Notation)** — 중괄호, 대괄호, 따옴표, 쌍점으로 키와 값을 표현하는 데이터 표기 형식이다. API 요청과 응답에 널리 쓴다.
- **curl** — 명령줄에서 HTTP 요청을 보내고 응답을 받는 도구다. API 를 코드 없이 시험할 때 많이 쓴다.
- **유니코드(Unicode)** — 세계의 거의 모든 글자에 고유 번호를 붙인 국제 표준이다. 한글 음절과 영어 알파벳 모두 고유 번호가 있다.
- **UTF-8** — 유니코드 번호를 1바이트에서 4바이트 길이의 바이트 줄로 바꾸는 방식이다. 영어 알파벳은 1바이트, 한글 음절은 3바이트가 된다. 가장 널리 쓰이는 문자 인코딩이다.
- **바이트(byte)** — 0에서 255 사이 숫자 하나를 담는 컴퓨터 저장의 기본 단위다. 8비트로 이루어진다.
  - **비트(bit)** — 0 또는 1 하나를 나타내는 가장 작은 정보 단위다.
- **토큰 ID(token ID)** — 토크나이저의 어휘에서 토큰이 몇 번째인지 나타내는 정수다. 모델은 글자 대신 토큰 ID의 줄을 입력으로 받는다. 번호 자체는 뜻을 담지 않는다.
- **컨텍스트 창(context window)** — 한 번의 요청에서 모델이 참고하는 글 전체이며 답도 포함한다. 크기는 토큰 수로 정해진다. 5장에서 자세히 다룬다.
- **context rot(컨텍스트 부패)** — 컨텍스트의 토큰 수가 늘어날수록 모델이 컨텍스트 안의 정보를 정확히 찾아 쓰는 능력이 떨어지는 현상이다. 3장과 26장에서 다룬다.
- **서브워드(subword)** — 단어보다 작은 조각이다. 예를 들어 `refund` 를 `re` 와 `fund` 로 나눈 각 조각이다. 흔한 단어는 서브워드 하나, 드문 단어는 서브워드 여러 개로 나타낸다.
- **인코딩(encoding)** — 토크나이저가 글을 토큰으로 나누고 토큰 ID의 줄로 바꾸는 일이다. 같은 말이 문자 인코딩(UTF-8 등)에도 쓰이므로 맥락으로 구분한다.
- **디코딩(decoding)** — 토크나이저가 토큰 ID의 줄을 다시 사람이 읽는 글로 바꾸는 일이다. 모델의 출력을 화면에 보여 줄 때 일어난다.
- **어휘(vocabulary)** — 토크나이저가 쓸 수 있는 토큰 조각과 각 조각의 ID를 모은 목록이다. 모델마다 정해져 있고 학습이 끝나면 바뀌지 않는다. 모델의 임베딩 표가 어휘의 조각마다 벡터를 하나씩 가진다.
  - **임베딩(embedding)** — 토큰 하나를 학습으로 정해진 숫자 벡터로 바꾼 것이다. 3장에서 다룬다.
  - **벡터(vector)** — 숫자 여러 개를 순서대로 늘어놓은 것이다.
- **말뭉치(corpus)** — 토크나이저나 모델을 학습시키는 데 쓰는 대량의 글 모음이다. 말뭉치에서 자주 나온 문자열이 BPE에서 먼저 큰 조각이 된다.
- **병합 규칙(merge rule)** — "조각 A와 조각 B가 붙어 있으면 AB 하나로 합친다"는 규칙이다. BPE 학습에서 순서대로 쌓이고, 인코딩할 때 같은 순서로 적용한다.
- **낙타 표기(camelCase)** — 띄어쓰기 없이 단어마다 첫 글자를 대문자로 이어 쓰는 이름 짓기 방식이다. `orderService`, `CancelReason` 이 예다. Java와 Kotlin의 변수와 클래스 이름에 널리 쓴다.
- **시스템 프롬프트(system prompt)** — 대화 전체에 적용할 역할과 규칙을 사용자 메시지와 따로 모델에 주는 입력이다. Token counting API 요청에서는 `system` 필드로 넣는다.
- **서버 도구(server tool)** — 사용자 쪽 프로그램이 아니라 Anthropic 서버에서 실행되는 도구다. 웹 검색, 웹 가져오기, 코드 실행이 예다. Token counting API 는 advisor 도구를 뺀 서버 도구를 지원하지 않는다.
- **MCP(Model Context Protocol)** — AI 애플리케이션이 외부 도구와 데이터 원천에 연결하는 방식을 표준화한 공개 규약이다. 40장에서 다룬다.
- **프롬프트 캐싱(prompt caching)** — 여러 요청에서 반복되는 입력 앞부분의 처리 결과를 재사용해 비용과 지연을 줄이는 기능이다. 토큰 계산 요청에는 적용되지 않는다. 32장에서 다룬다.
- **RPM(Requests Per Minute)** — 1분에 보낼 수 있는 요청 수의 한도다. Token counting API 는 사용 등급(Start, Build, Scale)에 따라 RPM 한도가 다르다.
- **base64** — 바이너리 데이터를 영문자, 숫자, 기호 64가지로만 이루어진 글로 바꾸는 표기 방식이다. 이미지나 PDF를 JSON 안에 넣을 때 쓴다. 원래 데이터보다 약 3분의 4배 길어진다.
  - **바이너리 데이터(binary data)** — 사람이 읽는 글이 아니라 바이트 그대로의 데이터다. 이미지, PDF, 실행 파일이 예다.
- **API 키(API key)** — API 를 부르는 사람이나 조직이 누구인지 확인하는 비밀 문자열이다. 코드나 문서에 직접 쓰지 않고 환경 변수 같은 곳에 둔다.
- **환경 변수(environment variable)** — 운영체제가 실행하는 프로그램에 넘겨주는 이름과 값의 쌍이다. `export 이름=값` 으로 셸에 설정한다.
- **jq** — JSON을 만들고, 고르고, 바꾸는 명령줄 도구다. 셸 스크립트에서 API 요청 본문을 만들거나 응답 값을 꺼낼 때 쓴다.
- **SDK(Software Development Kit)** — 특정 서비스를 프로그램에서 쉽게 쓰도록 만든 라이브러리 묶음이다. Anthropic Java SDK는 Java와 Kotlin 코드에서 Claude API 를 호출하게 해 준다.
  - **라이브러리(library)** — 다른 프로그램이 가져다 쓸 수 있게 미리 만들어 둔 코드 묶음이다.
- **토크나이저 차이** — 모델 세대마다 다른 토크나이저를 써서 같은 글이 다른 수의 토큰으로 나뉘는 현상이다. Claude Opus 4.7 이후 모델은 이전 모델보다 약 30퍼센트 많은 토큰을 낸다.
