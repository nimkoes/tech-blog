---
title: 입력·출력·생각 토큰은 컨텍스트 창을 어떻게 사용하는가
description: >-
  입력 토큰, 출력 토큰, 생각 토큰이 하나의 컨텍스트 창을 어떻게 나누어 사용하는지 살펴본다. 대화가 길어질 때 입력이 늘어나는 이유, max_tokens와 초과 동작, 생각 블록 보존 규칙을 셸·Java·Kotlin 예제로 확인한다.
publishedAt: '2026-12-15'
updatedAt: '2026-12-15'
tags:
  - AI
  - LLM
  - Token
  - Context Window
  - Thinking
status: published
reviewedAt: '2026-12-15'
sources:
  - 'https://platform.claude.com/docs/en/build-with-claude/context-windows'
  - 'https://platform.claude.com/docs/en/build-with-claude/thinking'
  - 'https://platform.claude.com/docs/en/build-with-claude/token-counting'
  - 'https://platform.claude.com/docs/en/models/overview'
  - 'https://platform.claude.com/docs/en/about-claude/pricing'
  - 'https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons'
  - 'https://platform.claude.com/docs/en/build-with-claude/effort'
  - 'https://code.claude.com/docs/en/context-window'
  - 'https://code.claude.com/docs/en/model-config'
---
# 개요

앞선 글에서는 사람이 입력한 글이 토크나이저를 거쳐 토큰 ID로 바뀌고, 모델이 이 토큰을 처리한다는 점을 살펴봤다.

이번에는 토큰을 어디에 사용하는지 구분한다. 한 번의 요청에는 시스템 프롬프트와 대화 기록 같은 입력이 있고, 모델이 만드는 답과 생각 같은 출력이 있다. 이 모든 토큰은 하나의 컨텍스트 창을 함께 사용한다.

핵심은 다음과 같다.

- 입력 토큰은 시스템 프롬프트, 도구 정의, 이전 대화, 파일과 이번 사용자 메시지를 포함한다.
- 출력 토큰은 답변 본문뿐 아니라 도구 호출과 생각 토큰도 포함한다.
- 생각 토큰은 화면에 보이지 않아도 출력 토큰으로 계산되고 `max_tokens`를 사용한다.
- 이번 응답은 다음 요청에서 다시 입력이 된다. 대화가 길어질수록 입력 토큰도 늘어난다.
- 입력이 컨텍스트 창을 넘는 경우와 출력 도중 창이 가득 차는 경우는 서로 다른 오류로 처리된다.
- 큰 컨텍스트 창이 항상 더 좋은 답을 보장하지는 않는다. 필요한 정보만 고르는 일이 중요하다.

이 글에서는 개념만 설명하지 않고 다음 다섯 가지를 직접 확인한다.

1. 한 요청의 컨텍스트 예산 계산
2. 대화가 쌓일 때 생각 토큰 보존 방식에 따른 차이
3. `OrderService` 파일의 입력 토큰 계산
4. API 응답의 `usage`와 `stop_reason` 해석
5. Claude Code 세션에 같은 원리 적용

# 컨텍스트 창은 모델의 작업 기억이다

컨텍스트 창은 모델이 응답 하나를 만들 때 참고할 수 있는 모든 텍스트다. 모델이 만드는 응답도 같은 창에 포함된다.

이것은 모델을 학습할 때 사용한 데이터와 다르다.

| 구분 | 학습 데이터 | 컨텍스트 창 |
|---|---|---|
| 들어가는 시점 | 모델을 학습할 때 | 요청을 보낼 때마다 |
| 들어가는 내용 | 책, 웹 문서, 코드 등 대규모 자료 | 시스템 프롬프트, 대화 기록, 도구 정의, 파일, 이번 응답 |
| 사용자의 제어 | 직접 바꿀 수 없다 | 요청마다 넣거나 뺄 수 있다 |
| 비유 | 오랫동안 쌓은 지식 | 지금 책상 위에 펼쳐 둔 자료 |

모델은 API 대화를 별도 저장소에 기억하지 않는다. 개발자 프로그램이 요청할 때마다 필요한 대화 기록을 다시 보낸다. 모델이 현재 알고 있는 내용은 이번 요청에 담긴 내용이다.

책상이 넓으면 더 많은 자료를 펼칠 수 있다. 그러나 자료가 많다고 답이 자동으로 좋아지지는 않는다. 관련 없는 정보가 늘어나면 필요한 내용을 찾고 정확히 사용하는 능력이 떨어질 수 있다. Claude 공식 문서는 이를 컨텍스트 부패라고 부른다.

# 한 요청에 들어가는 내용

Messages API 요청은 대략 다음 구조를 가진다.

```json
{
  "model": "claude-opus-5-5",
  "max_tokens": 16000,
  "system": "당신은 주문 API 저장소를 돕는 Spring 개발자입니다.",
  "tools": [
    {
      "name": "read_file",
      "description": "파일을 읽습니다.",
      "input_schema": {}
    }
  ],
  "messages": [
    {
      "role": "user",
      "content": "OrderService의 취소 흐름을 설명해 주세요."
    },
    {
      "role": "assistant",
      "content": "취소는 Order.cancel()을 먼저 호출하고..."
    },
    {
      "role": "user",
      "content": "부분 취소는 어떻게 다른가요?"
    }
  ]
}
```

`system`에는 대화 전체에 적용할 역할과 규칙이 들어간다. `tools`에는 모델이 호출할 수 있는 도구의 이름, 설명, 입력 형식이 들어간다. `messages`에는 사용자와 모델이 주고받은 대화가 들어간다.

이 요청과 모델의 응답은 다음처럼 하나의 컨텍스트 창을 사용한다.

```text
컨텍스트 창
├─ 입력 토큰
│  ├─ 시스템 프롬프트
│  ├─ 도구 정의
│  ├─ 이전 사용자 메시지와 모델 응답
│  ├─ 이전 도구 호출과 실행 결과
│  └─ 이번 사용자 메시지, 파일, 이미지, 문서
└─ 출력 토큰
   ├─ 생각 블록
   ├─ 답변 본문
   └─ 도구 호출
```

프롬프트 캐싱을 사용하면 입력 사용량이 `input_tokens`, `cache_read_input_tokens`, `cache_creation_input_tokens`처럼 나뉘어 보고될 수 있다. 캐시는 반복 입력의 처리 비용과 시간을 줄인다. 캐시에 들어간 토큰도 컨텍스트 창은 그대로 차지한다.

# 입력 토큰은 요청마다 다시 들어간다

입력 토큰은 모델에게 보내는 모든 내용의 토큰이다.

대화형 서비스에서 가장 놓치기 쉬운 부분은 이전 대화다. 이전 대화는 모델 안에 무료 기억으로 남아 있지 않다. 다음 질문에 앞선 문맥이 필요하다면 개발자 프로그램이 이전 메시지와 응답을 다시 보내야 한다.

```text
1번째 요청 입력
└─ 질문 1

2번째 요청 입력
├─ 질문 1
├─ 답변 1
└─ 질문 2

3번째 요청 입력
├─ 질문 1
├─ 답변 1
├─ 질문 2
├─ 답변 2
└─ 질문 3
```

이번 턴의 출력은 다음 턴의 입력이 된다. 따라서 질문 길이가 같아도 대화가 이어질수록 입력 토큰과 비용이 늘어난다.

화면에 보이지 않는 정보도 입력에 포함된다.

- 시스템 프롬프트와 서비스 운영 규칙
- 도구 이름, 설명, JSON 입력 스키마
- 파일 읽기와 명령 실행 결과
- 이미지와 PDF
- 이전 응답의 생각 블록을 보존하는 모델에서는 그 생각 블록

이미지나 PDF는 토큰 한도뿐 아니라 요청 크기와 페이지 수 제한에도 영향을 받는다. 공식 문서 기준으로 한 요청에는 이미지나 PDF 페이지를 최대 600개까지 넣을 수 있고, 200K 컨텍스트 모델은 최대 100개까지 넣을 수 있다. 많은 파일을 넣으면 토큰보다 요청 크기 제한에 먼저 닿을 수 있다.

# 출력 토큰과 최대 출력 한도

출력 토큰은 모델이 이번 응답에서 생성한 모든 토큰이다.

- 사용자에게 보여 줄 답변 본문
- 도구 이름과 인수를 담은 도구 호출
- 답을 만들기 전에 사용한 생각

`max_tokens`는 이번 응답이 사용할 수 있는 출력 토큰의 엄격한 상한이다. 답변 본문만의 제한이 아니다. 생각 토큰과 도구 호출도 같은 한도를 나누어 사용한다.

생성 도중 이 한도에 도달하면 응답이 중간에서 멈춘다. API 응답의 `stop_reason`은 `max_tokens`가 된다.

2026년 12월 15일에 확인한 공식 문서의 주요 모델 한도는 다음과 같다.

| 모델 | 컨텍스트 창 | 최대 출력 |
|---|---:|---:|
| Claude Fable 5.2 | 1M 토큰 | 128K 토큰 |
| Claude Opus 5.5 | 1M 토큰 | 128K 토큰 |
| Claude Sonnet 5.5 | 1M 토큰 | 128K 토큰 |
| Claude Haiku 5.5 | 1M 토큰 | 128K 토큰 |
| Claude Opus 4.5, Sonnet 4.5, Haiku 4.5 | 200K 토큰 | 64K 토큰 |

모델 목록과 한도는 바뀔 수 있다. 실제 구현에서는 모델 이름을 하드코딩한 오래된 표보다 Models API와 현재 공식 문서를 우선해서 확인해야 한다.

1M 토큰은 현재 토크나이저 기준으로 영어 단어 약 55만 5천 개 또는 유니코드 문자 약 250만 자에 해당한다. 200K 토큰은 영어 단어 약 15만 개에 해당한다. 모두 대략값이므로 한국어 문서나 코드는 Token counting API로 직접 세는 편이 정확하다.

# 생각 토큰도 출력 토큰이다

생각은 모델이 최종 답을 만들기 전에 문제를 다시 읽고, 해결 방법을 시도하고, 중간 결과를 점검하는 과정이다. 다른 서비스에서는 reasoning token이라는 용어를 사용하기도 하지만 Claude 공식 문서는 thinking이라는 이름을 사용한다.

생각 토큰에는 다음 규칙이 적용된다.

1. 생각 토큰은 출력 토큰으로 과금된다.
2. 생각 토큰은 `max_tokens`에 포함된다.
3. 생각 토큰도 토큰 속도 제한에 계산된다.
4. 적응형 생각에서는 모델이 요청 난이도에 따라 생각할지와 양을 정하므로 요청마다 사용량이 다르다.
5. 응답에서 보이는 생각은 원래 사고 과정 전체가 아니라 요약이다.
6. 생각을 화면에 표시하지 않아도 실제 생성한 전체 생각 토큰을 기준으로 계산한다.

Claude 5 이후 모델에서는 생각이 기본으로 켜져 있다. `display: "summarized"`를 사용하면 요약된 생각을 받을 수 있고, `display: "omitted"`를 사용하면 빈 `thinking` 필드와 서명만 받는다.

```json
{
  "type": "thinking",
  "thinking": "",
  "signature": "EosnCkYICxIMMb3LzNrMu..."
}
```

`thinking`이 비어 있어도 생각을 하지 않았다는 뜻은 아니다. 암호화된 전체 생각이 `signature`에 담겨 있고, 해당 토큰은 출력 사용량에 포함된다.

간단한 요청에서는 적응형 생각이 생각 단계를 생략할 수 있다. 이 경우에는 생각 블록 자체가 만들어지지 않을 수 있다.

생각의 양은 노력 수준으로 조절한다. 단순한 작업의 비용과 지연 시간을 줄이고 싶다면 `max_tokens`를 너무 작게 잡아 응답을 자르기보다 노력 수준을 낮추는 편이 낫다. `max_tokens`는 지출의 엄격한 상한이 필요한 경우에 사용한다.

# 이전 턴의 생각은 모델마다 다르게 처리된다

현재 턴의 생각은 항상 현재 출력 토큰과 컨텍스트 창을 차지한다. 이전 턴의 생각이 다음 요청에도 남는지는 모델에 따라 다르다.

| 처리 방식 | 모델 | 이전 생각 블록 |
|---|---|---|
| 모든 턴 유지 | Claude Opus 4.5 이후 Opus, Claude Sonnet 4.6 이후 Sonnet, Claude Haiku 5.5, Claude Fable 5 계열, Claude Mythos 계열 | 대화 기록처럼 컨텍스트 창을 차지하고 입력 토큰으로 계산된다. |
| 마지막 턴 중심으로 보존 | 이전 Opus·Sonnet과 Claude Haiku 4.5까지 | API가 오래된 생각 블록을 제거하므로 이후 입력 토큰에 포함되지 않는다. |

```text
첫 번째 턴
앱 → 질문 1
모델 → 생각 1 + 답변 1

두 번째 턴
앱 → 질문 1 + 생각 1 + 답변 1 + 질문 2

모든 턴 유지 모델
└─ 생각 1이 입력으로 남는다.

이전 생각 제거 모델
└─ API가 생각 1을 입력에서 제거한다.
```

애플리케이션은 모델별로 생각 블록을 직접 골라서 지울 필요가 없다. 공식 문서는 모델이 반환한 생각 블록을 그대로 다시 보내도록 안내한다. API가 모델에 필요한 블록을 보존하거나 제거한다.

도구를 사용하는 대화에서는 생각 블록을 특히 주의해야 한다. 도구 호출과 함께 받은 생각 블록은 `signature`를 포함해 순서와 내용을 바꾸지 않고 도구 결과와 함께 다시 보내야 한다. 수정된 생각 블록은 400 오류가 발생할 수 있다.

# 컨텍스트 창을 넘으면 어떻게 되는가

컨텍스트 초과는 입력이 이미 창보다 큰 경우와, 출력 생성 중 창이 가득 차는 경우로 나뉜다.

| 상황 | 동작 |
|---|---|
| 입력만으로 컨텍스트 창을 넘는다. | 모든 모델에서 400 `invalid_request_error`와 `prompt is too long` 오류가 발생한다. |
| 입력은 창 안이지만 입력과 `max_tokens` 합이 창보다 크다. | Claude 4.5 이후 모델은 요청을 받는다. 생성 중 창 끝에 닿으면 `model_context_window_exceeded`로 멈춘다. |
| 위 상황에서 더 이전 모델을 사용한다. | 기본적으로 검증 오류가 발생한다. 베타 헤더로 새 동작을 선택할 수 있다. |

입력이 창을 넘으면 `max_tokens`를 줄여도 해결되지 않는다. 이미 모델에 보내는 내용만으로 창이 가득 찼기 때문이다. 대화 기록, 파일, 도구 결과를 줄이거나 요약해야 한다.

출력 도중 창 끝에 닿아 `model_context_window_exceeded`가 발생하면 응답을 정상 완료가 아닌 잘린 응답으로 처리해야 한다. 필요한 경우 입력을 줄인 뒤 다시 요청하거나 이어서 생성한다.

긴 대화를 관리하는 방법은 다음과 같다.

- 오래된 대화를 요약으로 바꾸는 압축
- 오래된 도구 결과나 생각 블록을 정리하는 컨텍스트 편집
- 작업에 필요한 파일과 로그만 선택
- 하위 작업을 별도 에이전트에 맡기고 결과 요약만 받기

# 실습 1: 컨텍스트 예산 계산하기

다음 셸 스크립트는 시스템 프롬프트, 도구 정의, 프로젝트 규칙, 대화 기록, 읽은 파일의 토큰을 더하고 출력 상한까지 컨텍스트 창에 들어가는지 판정한다.

```bash
#!/usr/bin/env bash
#budget.sh 사용법: ./budget.sh <컨텍스트 창> <max_tokens> <입력 항목 토큰...>

window=$1
max_out=$2
shift 2

input=0
for tokens in "$@"; do
  input=$((input + tokens))
done

echo "입력 합계        : $input"
echo "출력 상한        : $max_out (생각 토큰 포함)"
echo "입력 + 출력 상한 : $((input + max_out)) / $window"

if [ "$input" -gt "$window" ]; then
  echo "판정: 입력만으로 창을 넘음 -> 400 prompt is too long"
elif [ $((input + max_out)) -gt "$window" ]; then
  echo "판정: 요청은 받지만 생성 중 창이 차면 model_context_window_exceeded로 멈출 수 있음"
else
  echo "판정: 여유 $((window - input - max_out)) 토큰"
fi
```

입력 항목을 다음과 같이 가정한다.

- 시스템 프롬프트와 도구 정의: 18,000토큰
- `CLAUDE.md`: 3,000토큰
- 대화 기록: 경우에 따라 150,000토큰, 100,000토큰, 60,000토큰
- 읽은 파일: 40,000토큰
- 출력 상한: 64,000토큰

이 숫자는 동작을 확인하기 위한 예시다. 실제 값은 Token counting API로 센다.

```bash
echo '--- 1M 창 모델 ---'
./budget.sh 1000000 64000 18000 3000 150000 40000

echo '--- 200K 창 모델 ---'
./budget.sh 200000 64000 18000 3000 150000 40000

echo '--- 200K 창 모델, 대화 기록 100K ---'
./budget.sh 200000 64000 18000 3000 100000 40000

echo '--- 200K 창 모델, 대화 기록 60K ---'
./budget.sh 200000 64000 18000 3000 60000 40000
```

실행 결과는 다음과 같다.

```text
--- 1M 창 모델 ---
입력 합계        : 211000
출력 상한        : 64000 (생각 토큰 포함)
입력 + 출력 상한 : 275000 / 1000000
판정: 여유 725000 토큰
--- 200K 창 모델 ---
입력 합계        : 211000
출력 상한        : 64000 (생각 토큰 포함)
입력 + 출력 상한 : 275000 / 200000
판정: 입력만으로 창을 넘음 -> 400 prompt is too long
--- 200K 창 모델, 대화 기록 100K ---
입력 합계        : 161000
출력 상한        : 64000 (생각 토큰 포함)
입력 + 출력 상한 : 225000 / 200000
판정: 요청은 받지만 생성 중 창이 차면 model_context_window_exceeded로 멈출 수 있음
--- 200K 창 모델, 대화 기록 60K ---
입력 합계        : 121000
출력 상한        : 64000 (생각 토큰 포함)
입력 + 출력 상한 : 185000 / 200000
판정: 여유 15000 토큰
```

같은 입력도 1M 모델에서는 충분하지만 200K 모델에서는 요청 자체가 실패할 수 있다. 세 번째 경우는 입력이 창 안에 있으므로 요청을 받지만, 응답이 길어지면 창 끝에서 잘릴 수 있다.

마지막 경우에는 15,000토큰의 여유만 남는다. 이번 응답이 다음 요청의 대화 기록에 추가되면 곧 한도에 닿을 수 있다. 컨텍스트 예산은 세션 시작 때 한 번만 계산하는 것이 아니라 요청마다 다시 확인해야 한다.

# 실습 2: 대화가 쌓일 때 입력 토큰 비교하기

다음 조건으로 다섯 턴의 입력 토큰을 계산한다.

- 시스템 프롬프트와 도구 정의: 20,000토큰
- 각 사용자 메시지: 2,000토큰
- 각 생각: 4,000토큰
- 각 답변 본문: 1,000토큰

생각을 모두 유지하는 모델과 이전 생각을 제거하는 모델을 비교한다.

```bash
#!/usr/bin/env bash
#turns.sh 숫자는 동작을 설명하기 위한 예시다.

system=20000
user=2000
think=4000
text=1000

echo "턴, 입력(생각 유지 모델), 입력(생각 제거 모델)"

keep=0
strip=0

for turn in 1 2 3 4 5; do
  input_keep=$((system + keep + user))
  input_strip=$((system + strip + user))
  echo "$turn, $input_keep, $input_strip"

  keep=$((keep + user + think + text))
  strip=$((strip + user + text))
done

echo "턴마다 출력 과금 토큰: $((think + text)) (생각 $think, 본문 $text)"
```

실행 결과다.

```text
턴, 입력(생각 유지 모델), 입력(생각 제거 모델)
1, 22000, 22000
2, 29000, 25000
3, 36000, 28000
4, 43000, 31000
5, 50000, 34000
턴마다 출력 과금 토큰: 5000 (생각 4000, 본문 1000)
```

두 모델 모두 이전 질문과 답이 다음 요청에 들어가기 때문에 입력이 계속 늘어난다.

생각 유지 모델은 턴마다 7,000토큰이 늘어난다. 사용자 메시지 2,000, 생각 4,000, 답변 1,000을 모두 보존하기 때문이다. 생각 제거 모델은 생각을 제외한 3,000토큰만 늘어난다.

어느 모델이든 현재 턴의 생각 4,000토큰은 출력으로 한 번 계산된다. 화면에 답변 본문 1,000토큰만 보여도 출력 사용량은 5,000토큰이다.

생각 유지 모델에서는 다섯 번째 턴 입력 50,000토큰 중 16,000토큰이 앞선 네 턴의 생각이다. 긴 에이전트 작업에서는 생각도 일반 대화 기록처럼 예산에 넣어야 한다.

# 실습 3: OrderService의 입력 토큰 계산하기

주문 서비스의 취소 흐름을 리뷰하기 위해 Java와 Kotlin 파일을 모델에 전달한다고 가정한다.

Java 예제다.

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
            .orElseThrow(() ->
                new IllegalArgumentException("주문이 없습니다: " + orderId)
            );
        order.cancel();
        paymentClient.refund(orderId, order.totalAmount());
        orderRepository.save(order);
    }

    public void partialCancel(long orderId, int lineNo, int quantity) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() ->
                new IllegalArgumentException("주문이 없습니다: " + orderId)
            );
        long refundAmount = order.partialCancel(lineNo, quantity);
        paymentClient.refund(orderId, refundAmount);
        orderRepository.save(order);
    }
}
```

같은 기능을 작성한 Kotlin 예제다.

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
        order.cancel()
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

먼저 줄, 문자, 바이트 수를 확인한다.

```bash
wc -l OrderService.java OrderService.kt
wc -m OrderService.java OrderService.kt
wc -c OrderService.java OrderService.kt
```

원문의 예제 파일을 실행해 확인한 결과다.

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

Kotlin 파일은 줄 수와 문자 수가 Java 파일의 약 4분의 3이다. 문자 수와 바이트 수가 다른 이유는 한글 주석과 문자열이 UTF-8에서 여러 바이트를 사용하기 때문이다.

문자 수가 줄었다고 토큰도 같은 비율로 줄었다고 단정할 수는 없다. 코드의 토큰 경계는 모델의 토크나이저가 정한다.

다음 명령은 Java 파일과 시스템 프롬프트를 Token counting API 요청에 넣을 JSON을 만든다.

```bash
jq -n --rawfile src OrderService.java '{
  model: "claude-opus-5-5",
  system: "당신은 Spring 코드 리뷰어입니다.",
  messages: [{
    role: "user",
    content: ("다음 코드의 취소 흐름에서 빠진 예외 처리를 찾아 주세요.\n\n" + $src)
  }]
}' > count-request.json

wc -c count-request.json
jq '{
  model,
  system,
  first_message_head: (.messages[0].content[0:60])
}' count-request.json
```

요청 본문을 만든 결과다.

```text
    1748 count-request.json
{
  "model": "claude-opus-5-5",
  "system": "당신은 Spring 코드 리뷰어입니다.",
  "first_message_head": "다음 코드의 취소 흐름에서 빠진 예외 처리를 찾아 주세요.\n\npackage com.example.order;"
}
```

실제 토큰 계산 요청은 다음과 같다.

```bash
curl https://api.anthropic.com/v1/messages/count_tokens \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "content-type: application/json" \
  -H "anthropic-version: 2026-10-21" \
  -d @count-request.json
```

응답 형식은 다음과 같다. 아래 `612`는 API 키 없이 형식을 설명하기 위해 넣은 예시 값이며 실제 측정값이 아니다.

```json
{ "input_tokens": 612 }
```

Java SDK에서는 같은 요청을 다음처럼 만들 수 있다.

```java
import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.models.Model;
import com.anthropic.models.messages.MessageCountTokensParams;
import com.anthropic.models.messages.MessageTokensCount;

import java.nio.file.Files;
import java.nio.file.Path;

public class CountOrderServiceTokens {
    public static void main(String[] args) throws Exception {
        AnthropicClient client = AnthropicOkHttpClient.fromEnv();
        String source = Files.readString(Path.of("OrderService.java"));

        MessageCountTokensParams params = MessageCountTokensParams.builder()
            .model(Model.CLAUDE_OPUS_5_5)
            .system("당신은 Spring 코드 리뷰어입니다.")
            .addUserMessage(
                "다음 코드의 취소 흐름에서 빠진 예외 처리를 찾아 주세요.\n\n" + source
            )
            .build();

        MessageTokensCount count = client.messages().countTokens(params);
        System.out.println(count);
    }
}
```

Kotlin에서는 같은 Java SDK를 호출한다.

```kotlin
import com.anthropic.client.okhttp.AnthropicOkHttpClient
import com.anthropic.models.Model
import com.anthropic.models.messages.MessageCountTokensParams
import java.nio.file.Files
import java.nio.file.Path

fun main() {
    val client = AnthropicOkHttpClient.fromEnv()
    val source = Files.readString(Path.of("OrderService.kt"))

    val params = MessageCountTokensParams.builder()
        .model(Model.CLAUDE_OPUS_5_5)
        .system("당신은 Spring 코드 리뷰어입니다.")
        .addUserMessage(
            "다음 코드의 취소 흐름에서 빠진 예외 처리를 찾아 주세요.\n\n$source"
        )
        .build()

    val count = client.messages().countTokens(params)
    println(count)
}
```

토큰 계산 결과는 요청 전체의 추정 입력 토큰 수다. 파일만 따로 센 값이 아니다. 실제 요청에 시스템 프롬프트와 도구 정의가 있다면 토큰 계산 요청에도 똑같이 넣어야 한다.

Anthropic이 시스템 최적화를 위해 더한 토큰이 결과에 포함될 수 있지만, 이 토큰은 청구되지 않는다. 토큰 계산 호출 자체는 무료지만 별도의 분당 요청 수 제한이 있다.

Java와 Kotlin의 차이는 직접 측정해 비교해야 한다. 모델을 바꿀 때도 같은 파일을 새 모델 ID로 다시 센다.

# 실습 4: 사용량과 종료 이유 읽기

생각이 켜진 모델에 `max_tokens`를 작게 지정하면 답변 본문이 나오기 전에 생각이 한도를 많이 사용할 수 있다.

```bash
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2026-10-21" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-opus-5-5",
    "max_tokens": 1024,
    "messages": [{
      "role": "user",
      "content": "OrderService의 cancel과 partialCancel을 비교 리뷰해 주세요."
    }]
  }'
```

다음 응답은 필드 구조를 설명하기 위해 재구성한 예시다. 텍스트와 숫자는 실제 호출 결과가 아니다.

```json
{
  "type": "message",
  "role": "assistant",
  "content": [
    {
      "type": "thinking",
      "thinking": "",
      "signature": "EuYBCkQYAiJA..."
    },
    {
      "type": "text",
      "text": "두 메서드는 주문을 찾는 부분이 같지만, 환불 금액을 정하는 방식이 다릅니다. cancel은"
    }
  ],
  "stop_reason": "max_tokens",
  "usage": {
    "input_tokens": 96,
    "output_tokens": 1024
  }
}
```

`stop_reason`이 `max_tokens`이므로 모델이 답을 정상적으로 끝낸 것이 아니다. 출력 상한에 닿아 중간에서 멈춘 것이다.

`output_tokens`는 1,024인데 화면에 보이는 본문은 짧다. 나머지 상당 부분을 생각이 사용했을 수 있다. `display`가 `omitted`이면 생각 텍스트는 비어 있어도 실제 생각 토큰은 출력에 포함된다.

해결 방법은 두 가지다.

- 생각과 본문이 모두 들어가도록 `max_tokens`를 늘린다.
- 단순한 작업이라면 노력 수준을 낮춰 생각의 양을 줄인다.

긴 출력을 요청할 때는 스트리밍을 사용한다. 공식 SDK는 큰 `max_tokens` 값에서 HTTP 연결 시간 초과를 막기 위해 스트리밍 사용을 요구할 수 있다.

다음 요청에 이 응답을 다시 보낼 때는 생각 블록과 서명을 그대로 유지한다. 생각 보존 모델에서는 이 블록이 다음 요청의 입력 토큰에도 포함된다.

# 실습 5: Claude Code에 같은 원리 적용하기

Claude Code도 Claude API에 요청을 보내는 프로그램이므로 같은 컨텍스트 규칙을 따른다.

Claude Code 세션에는 사용자가 입력한 대화 외에도 다음 내용이 들어간다.

- `CLAUDE.md`의 프로젝트 규칙
- 자동 메모리
- MCP 도구 이름과 설명
- 스킬 설명
- Claude가 읽은 파일
- 명령 실행 결과
- Claude 자신의 이전 응답

서브에이전트는 별도의 컨텍스트 창에서 작업하고 결과 요약만 돌려준다. 큰 파일과 명령 결과가 주 세션의 입력을 계속 차지하지 않도록 분리할 때 유용하다.

로컬 환경에서 버전과 자동 압축 옵션을 확인한다.

```bash
claude --version
claude --help | grep -A1 -- '--autocompact'
```

2026년 12월 15일 현재 이 환경의 실행 결과다.

```text
2.1.322 (Claude Code)
  --autocompact <auto|tokens>           Auto-compact window size (auto, or
                                        100k–1M tokens)
```

`--autocompact`는 자동 압축이 시작되는 창 크기를 정한다. `auto` 또는 100K에서 1M 사이의 토큰 수를 받을 수 있다.

세션 안에서 `/context`를 실행하면 컨텍스트 사용량을 범주별로 확인할 수 있다. 어떤 프로젝트 규칙과 자동 메모리가 들어왔는지도 볼 수 있다.

회사 게이트웨이가 200K보다 큰 요청을 허용하지 않는다면 1M 컨텍스트 사용을 끄거나 자동 압축 경계를 200K로 맞출 수 있다.

```bash
#이 셸에서 시작하는 Claude Code 세션을 200K 컨텍스트로 제한하는 예시
export CLAUDE_CODE_DISABLE_1M_CONTEXT=1
export CLAUDE_CODE_AUTO_COMPACT_WINDOW=200000
claude
```

`CLAUDE_CODE_DISABLE_1M_CONTEXT=1`을 사용하면 모델 선택 화면의 `[1m]` 변형이 사라지고 기본 1M 모델도 200K 컨텍스트로 다룬다. 자동 압축이 켜져 있으면 200K 경계에 가까워질 때 앞선 대화를 요약한다. 자동 압축이 꺼져 있으면 한도 오류로 멈출 수 있다.

# 모델 세대에 따라 달라지는 부분

| 항목 | 이전 모델 | 이후 모델 |
|---|---|---|
| 컨텍스트 창 | Opus 4.5, Sonnet 4.5, Haiku 4.5 등은 200K | Opus 4.6 이후, Sonnet 4.6 이후, Haiku 5.5, Fable 계열 등은 1M |
| 최대 출력 | 200K 모델은 주로 64K, 더 이전 모델은 32K | 현재 1M 모델은 128K |
| 입력과 출력 상한의 합이 창을 넘을 때 | Claude 4.5 이전은 검증 오류 | Claude 4.5 이후는 요청을 받고 창 끝에서 `model_context_window_exceeded` |
| 이전 생각 블록 | 오래된 모델은 API가 제거 | 최신 모델은 대화 기록처럼 보존하는 경우가 많음 |
| 생각 설정 | 일부 이전 모델은 `budget_tokens`를 사용하는 확장 생각 | Claude 5 이후는 적응형 생각이 기본 |
| 생각 표시 기본값 | 일부 이전 모델은 요약 표시 | 최신 모델은 주로 `omitted` |
| 토크나이저 | 이전 토크나이저 | Claude Opus 4.7 이후는 새 토크나이저 |

기능과 한도는 모델별로 다르다. “Claude는 항상 이렇다”라고 일반화하기보다 요청에 사용하는 모델의 공식 사양을 확인해야 한다.

# 실무에서 사용하는 방법

## 작업 전에 토큰 예산을 나눈다

다음 항목을 따로 적는다.

- 고정 입력: 시스템 프롬프트, 도구 정의, 프로젝트 규칙
- 작업 입력: 파일, 로그, 이미지, 문서
- 누적 입력: 이전 대화와 도구 결과
- 출력 예산: 생각, 답변 본문, 도구 호출

처음에는 대략값으로 시작해도 된다. 실제 응답의 `usage`를 보고 값을 보정한다.

## 생각을 대화 기록처럼 계산한다

생각 보존 모델을 사용하면 앞선 생각이 다음 요청의 입력이 된다. 긴 코드 리뷰나 에이전트 작업에서는 생각이 컨텍스트를 상당히 차지할 수 있다.

## 출력 한도와 노력 수준의 역할을 구분한다

`max_tokens`는 넘으면 응답이 잘리는 엄격한 상한이다. 답변을 충분히 완성할 수 있는 크기로 지정한다. 생각의 양과 비용을 줄일 때는 노력 수준을 낮춘다.

## 모델을 바꾸면 다시 센다

모델마다 토크나이저, 컨텍스트 창, 최대 출력, 생각 보존 방식이 다를 수 있다. 프롬프트 템플릿과 실제 업무 문서를 새 모델 ID로 다시 센다.

## 큰 창을 전부 채우지 않는다

1M 컨텍스트는 저장소 전체를 무조건 넣으라는 뜻이 아니다. 코드 리뷰라면 다음 순서로 필요한 내용을 고른다.

1. 변경된 파일
2. 관련 테스트
3. 적용할 규칙
4. 재현 로그
5. 직접 연결된 의존 코드

관련 없는 자료는 비용뿐 아니라 정보 회수 정확도에도 영향을 줄 수 있다.

# 자주 생기는 문제

| 증상 | 원인 | 해결 방법 |
|---|---|---|
| 화면의 답은 짧은데 출력 사용량이 크다. | 화면에 보이지 않는 생각 토큰이 출력으로 계산됐다. | `usage.output_tokens`를 확인하고 단순한 작업은 노력 수준을 낮춘다. |
| 답이 문장 중간에서 끊겼다. | 생각과 본문이 `max_tokens`를 모두 사용했다. | `max_tokens`를 늘리거나 노력 수준을 낮춘다. 긴 응답은 스트리밍한다. |
| `prompt is too long` 400 오류가 발생했다. | 입력만으로 컨텍스트 창을 넘었다. | 입력을 줄이거나 압축한다. `max_tokens`를 줄이는 것으로는 해결되지 않는다. |
| `model_context_window_exceeded`로 멈췄다. | 생성 중 입력과 출력의 합이 창 끝에 닿았다. | 잘린 응답으로 처리하고 입력을 줄이거나 이어서 생성한다. |
| 이전 대화 비용을 계산에서 뺐다. | 이전 턴을 모델의 무료 기억으로 생각했다. | 매 요청에 이전 대화 전체가 다시 들어간다고 계산한다. |
| 캐싱을 켰는데 컨텍스트 여유가 늘지 않았다. | 캐시가 컨텍스트에서 토큰을 제거한다고 오해했다. | 캐시는 비용과 처리 시간을 줄일 뿐 토큰은 창을 차지한다. |
| 다른 모델에서 센 토큰 수로 새 모델을 계산했다. | 모델별 토크나이저 차이를 고려하지 않았다. | 새 모델 ID로 Token counting API를 다시 호출한다. |
| 도구 결과를 보낼 때 생각 블록을 지웠다. | 생각 블록이 필요 없다고 판단했다. | 모델이 반환한 생각 블록과 서명을 수정하지 않고 다시 보낸다. |

# 이해 확인

1. 컨텍스트 창과 학습 데이터는 어떻게 다른가?
   - 학습 데이터는 모델을 만들 때 사용한 자료다. 컨텍스트 창은 요청마다 새로 채우는 작업 기억이며 이번 응답도 포함한다.
2. 한 요청에서 컨텍스트 창을 차지하는 항목은 무엇인가?
   - 시스템 프롬프트, 도구 정의, 모든 메시지와 도구 결과, 이미지와 문서, 이번 응답의 생각·본문·도구 호출이다.
3. 답변 본문은 1,000토큰인데 `output_tokens`가 5,000이라면 나머지는 무엇일 수 있는가?
   - 화면에 표시되지 않은 생각 토큰일 수 있다. 생각도 출력으로 계산되고 `max_tokens`를 사용한다.
4. 생각 유지 모델과 제거 모델의 긴 대화는 어떻게 달라지는가?
   - 유지 모델은 이전 생각이 다음 요청의 입력으로 누적된다. 제거 모델은 API가 오래된 생각을 빼므로 입력이 더 천천히 증가한다.
5. 200K 모델에 입력 161,000토큰과 `max_tokens` 64,000으로 요청하면 어떻게 되는가?
   - Claude 4.5 이후 모델은 입력이 창 안이므로 요청을 받는다. 출력 중 창 끝에 닿으면 `model_context_window_exceeded`로 멈춘다.
6. 입력만 210,000토큰이라면 어떻게 되는가?
   - 입력이 200K 창을 넘으므로 400 `invalid_request_error`와 `prompt is too long` 오류가 발생한다.
7. 프롬프트 캐싱을 사용하면 캐시된 토큰이 컨텍스트 창에서 빠지는가?
   - 아니다. 캐시는 비용과 처리 방식을 바꾸지만 해당 토큰은 컨텍스트 창을 차지한다.
8. Claude Code에서 첫 메시지를 보내기 전에도 컨텍스트를 차지하는 내용은 무엇인가?
   - 프로젝트 규칙, 자동 메모리, MCP 도구 정보, 스킬 설명과 Claude Code의 기본 지시가 포함될 수 있다.

# 정리

- 컨텍스트 창은 모델이 응답을 만들 때 참고하는 모든 입력과 이번 출력을 담는 작업 기억이다.
- 입력 토큰에는 시스템 프롬프트, 도구 정의, 이전 대화, 도구 결과, 파일과 이번 메시지가 들어간다.
- 출력 토큰에는 답변 본문, 도구 호출, 생각이 들어간다.
- 생각 토큰은 화면에 보이지 않아도 출력으로 계산되고 `max_tokens`를 사용한다.
- 생각 보존 모델에서는 이전 생각이 다음 요청의 입력에도 포함된다.
- 입력만으로 창을 넘으면 400 오류가 발생하고, 생성 중 창 끝에 닿으면 `model_context_window_exceeded`로 잘릴 수 있다.
- 프롬프트 캐싱은 토큰을 컨텍스트에서 제거하지 않는다.
- 큰 컨텍스트 창을 모두 채우기보다 필요한 자료를 선택해야 한다.
- Claude Code 세션도 같은 원리로 프로젝트 규칙, 파일, 명령 결과와 대화를 컨텍스트에 쌓고 한계에 가까워지면 압축한다.

다음 글에서는 품질, 비용, 속도, 컨텍스트 길이, 도구 사용 능력을 기준으로 작업에 맞는 모델을 고르는 방법을 살펴본다.

# 용어 정의

- **컨텍스트 창(context window)** — 모델이 응답 하나를 만들 때 참고할 수 있는 모든 입력과 이번 출력을 담는 범위다. 모델의 작업 기억에 해당한다.
- **입력 토큰(input tokens)** — 시스템 프롬프트, 도구 정의, 대화 기록, 파일처럼 요청에 담아 보내는 모든 내용의 토큰이다.
- **출력 토큰(output tokens)** — 모델이 이번 응답으로 만든 토큰이다. 답변 본문, 도구 호출, 생각을 포함한다.
- **생각 토큰(thinking tokens)** — 모델이 답을 만들기 전에 문제를 분석하고 해결 방법을 점검하는 데 사용한 토큰이다. 출력 토큰으로 계산된다.
- **컨텍스트 부패(context rot)** — 컨텍스트가 길어질수록 모델이 필요한 정보를 정확히 찾아 사용하는 능력이 떨어지는 현상이다.
- **토큰(token)** — 모델이 텍스트를 처리하는 작은 단위다. 단어, 단어 일부, 글자, 바이트가 될 수 있다.
- **토크나이저(tokenizer)** — 텍스트를 토큰으로 나누고 토큰 ID로 바꾸는 규칙과 도구다.
- **Messages API** — 메시지 목록을 Claude에 보내고 응답을 받는 Anthropic API다.
- **시스템 프롬프트(system prompt)** — 대화 전체에 적용할 역할과 규칙을 사용자 메시지와 별도로 전달하는 입력이다.
- **도구 정의(tool definition)** — 모델이 호출할 수 있는 도구의 이름, 설명, 입력 형식을 적은 정보다.
- **턴(turn)** — 사용자 메시지와 그에 대한 모델 응답으로 이루어진 대화의 한 차례다.
- **max_tokens** — 이번 응답에서 사용할 수 있는 출력 토큰의 엄격한 상한이다. 생각 토큰도 포함한다.
- **프롬프트 캐싱(prompt caching)** — 반복되는 입력 앞부분의 처리 결과를 재사용해 비용과 지연 시간을 줄이는 기능이다.
- **생각(thinking)** — 모델이 최종 답을 만들기 전에 문제를 분석하고 중간 결과를 점검하는 과정이다.
- **적응형 생각(adaptive thinking)** — 요청 난이도에 따라 생각 여부와 깊이를 모델이 정하는 방식이다.
- **확장 생각(extended thinking)** — `budget_tokens`로 생각 토큰 상한을 직접 지정하는 이전 방식이다.
- **노력 수준(effort)** — 모델이 응답 전체에 사용할 작업량과 토큰 규모를 조절하는 설정이다.
- **서명(signature)** — 생각 블록의 전체 내용을 암호화해 담는 필드다. 다음 요청에 생각 블록을 다시 보낼 때 그대로 유지해야 한다.
- **속도 제한(rate limit)** — 일정 시간 안에 사용할 수 있는 요청 수나 토큰 수의 제한이다.
- **Token counting API** — 메시지를 생성하기 전에 입력 토큰 수를 추정하는 Anthropic API다.
- **stop_reason** — 모델의 응답 생성이 끝난 이유를 알려 주는 필드다.
- **스트리밍(streaming)** — 응답을 모두 만든 뒤 받지 않고 생성되는 내용을 조금씩 받는 방식이다.
- **압축(compaction)** — 오래된 대화를 요약으로 바꿔 컨텍스트 사용량을 줄이는 기능이다.
- **컨텍스트 편집(context editing)** — 오래된 도구 결과나 생각 블록을 정리해 컨텍스트를 관리하는 기능이다.
- **Claude Code** — 프로젝트 파일을 읽고 수정하며 명령을 실행하는 Anthropic의 AI 코딩 에이전트다.
- **CLAUDE.md** — Claude Code가 세션마다 읽는 프로젝트 규칙과 지시를 담은 마크다운 파일이다.
- **자동 메모리(auto memory)** — Claude Code가 작업에서 배운 내용을 저장하고 다음 세션에 다시 읽는 기능이다.
- **MCP(Model Context Protocol)** — AI 애플리케이션이 외부 도구와 데이터에 연결하는 방식을 표준화한 규약이다.
- **스킬(skill)** — 특정 작업의 절차와 지시를 묶고 필요할 때 불러 사용하는 확장 기능이다.
- **서브에이전트(subagent)** — 주 대화와 분리된 컨텍스트에서 작업한 뒤 결과를 돌려주는 보조 에이전트다.
- **API 키(API key)** — API를 호출하는 사용자나 조직을 확인하는 비밀 문자열이다.
- **환경 변수(environment variable)** — 운영체제가 프로그램에 전달하는 이름과 값의 쌍이다.
- **JSON(JavaScript Object Notation)** — 중괄호와 대괄호로 키와 값을 표현하는 텍스트 데이터 형식이다.
- **jq** — 명령줄에서 JSON을 만들고 읽고 변환하는 도구다.
- **cURL** — 명령줄에서 HTTP 요청을 보내고 응답을 받는 도구다.
- **SDK(Software Development Kit)** — 특정 서비스를 코드에서 쉽게 사용하도록 제공하는 라이브러리 묶음이다.
- **게이트웨이(LLM gateway)** — 애플리케이션과 모델 제공자 사이에서 인증, 기록, 비용 관리와 요청 중계를 담당하는 서버다.

# 참고 자료

- [Claude 공식 문서, Context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows)
- [Claude 공식 문서, Thinking](https://platform.claude.com/docs/en/build-with-claude/thinking)
- [Claude 공식 문서, Token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting)
- [Claude 공식 문서, Models overview](https://platform.claude.com/docs/en/models/overview)
- [Claude 공식 문서, Pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- [Claude 공식 문서, Handling stop reasons](https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons)
- [Claude 공식 문서, Effort](https://platform.claude.com/docs/en/build-with-claude/effort)
- [Claude Code 공식 문서, Explore the context window](https://code.claude.com/docs/en/context-window)
- [Claude Code 공식 문서, Model configuration](https://code.claude.com/docs/en/model-config)
