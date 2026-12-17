---
title: 컴퓨팅적 사고는 무엇이고 왜 필요한가
description: >-
  컴퓨팅적 사고의 뜻과 분해, 패턴 인식, 추상화, 알고리즘의 네 가지 핵심 요소를 살펴본다. 문제를 한 번 푸는 데서 그치지 않고 같은 문제가 다시 일어나지 않게 만드는 구조를 Python 실습과 함께 익힌다.
publishedAt: '2026-12-17'
updatedAt: '2026-12-17'
tags:
  - Computer Science
  - Computational Thinking
  - Problem Solving
  - Python
status: published
reviewedAt: '2026-12-17'
sources:
  - 'https://www.cs.cmu.edu/~15110-s13/Wing06-ct.pdf'
  - 'https://cdn.iste.org/www-root/ct-documents/computational-thinking-operational-definition-flyer.pdf'
  - 'https://www.bbc.co.uk/bitesize/guides/zp92mp3/revision/1'
  - 'https://docs.python.org/3.13/library/functions.html#sorted'
  - 'https://docs.python.org/3.13/reference/expressions.html#value-comparisons'
  - 'https://docs.python.org/3.13/library/time.html#time.perf_counter'
---
# 컴퓨팅적 사고는 무엇이고 왜 필요한가

> 컴퓨팅적 사고 연재 01 / 12, 1부 생각의 틀

## 개요

큰 문제 앞에서 사람은 보통 두 군데에서 막힌다. 어디서부터 시작할지 모르고, 같은 일을 손으로 반복하다 지친다. "어제 주문 오류가 왜 늘었는지 찾아라" 는 한 번에 답할 수 없다. 기록은 수만 줄이고 원인 후보도 여러 개다.

**컴퓨팅적 사고**(computational thinking)는 막힌 두 군데를 푸는 생각의 틀이다. 큰 문제를 작은 문제로 나눠 시작점을 만들고, 반복되는 일은 규칙으로 적어 사람이나 컴퓨터에 맡긴다.

컴퓨팅적 사고는 보통 문제 하나를 푸는 방법으로 설명한다. 연재는 여기에 한 가지를 더한다. 문제를 푼 뒤 **같은 문제가 다시 일어나지 않게 만드는 구조를 찾는 일**까지 컴퓨팅적 사고로 본다. 예를 들어 오늘 난 오류를 고치는 일과, 같은 종류의 오류가 다시 나지 않게 만드는 일은 둘 다 4가지 요소를 쓴다. 다른 점은 4가지 요소를 적용하는 대상이다. 앞의 일은 오늘 난 오류 하나에 적용하고, 뒤의 일은 오류가 생길 수 있었던 구조에 적용한다.

01편은 컴퓨팅적 사고를 처음 접하는 사람을 대상으로 다음 내용을 다룬다.

- 컴퓨팅적 사고라는 말은 어디서 왔는가
- 4가지 핵심 요소: 분해, 패턴 인식, 추상화, 알고리즘
- 컴퓨팅적 사고가 "컴퓨터처럼 생각하기" 가 아닌 이유
- 연재가 4가지 요소를 어떤 관점으로 읽는가
- 1부터 100까지 더하기로 4가지 요소 따라가기

실습 환경은 Docker Desktop 27.5.1 위의 `python:3.13-alpine` 컨테이너(Python 3.13.18, aarch64)다. 프로그래밍 경험이 없어도 본문은 코드 없이 읽을 수 있다.

## 컴퓨팅적 사고라는 말은 어디서 왔는가

이 말은 어디서 퍼졌을까. 컴퓨팅적 사고를 "모두에게 필요한 기본 능력" 으로 소개한 글이 있다. Jeannette M. Wing 이 2006년 3월 「Communications of the ACM」(컴퓨터 과학 학회 ACM 이 내는 학회지)에 실은 짧은 글 「Computational Thinking」 이다. 글을 쓸 당시 Wing 은 Carnegie Mellon 대학교 컴퓨터 과학과 학과장이었다.

> "Computational thinking is a fundamental skill for everyone, not just for computer scientists. To reading, writing, and arithmetic, we should add computational thinking to every child's analytical ability."
>
> 풀이: 컴퓨팅적 사고는 컴퓨터 과학자만이 아니라 모두에게 필요한 기본 능력이다. 읽기, 쓰기, 셈하기에 더해 모든 아이의 분석 능력에 컴퓨팅적 사고를 더해야 한다.

Wing 은 같은 글에서 컴퓨팅적 사고를 다음 문장으로 설명한다.

> "Computational thinking involves solving problems, designing systems, and understanding human behavior, by drawing on the concepts fundamental to computer science."
>
> 풀이: 컴퓨팅적 사고는 컴퓨터 과학의 기본 개념을 끌어와 문제를 풀고, 시스템을 설계하고, 사람의 행동을 이해하는 일이다.

2011년에는 **ISTE**(International Society for Technology in Education: 교육에 기술을 쓰는 방법을 연구하는 국제 단체)와 **CSTA**(Computer Science Teachers Association: 컴퓨터 과학 교사 협회)가 학교 교육용 정의를 함께 냈다. 정의는 컴퓨팅적 사고를 "a problem-solving process"(문제 해결 과정)라고 부르고 특징 여섯 가지를 든다. 그중 세 가지는 다음과 같다.

- "Representing data through abstractions such as models and simulations" (모델과 시뮬레이션 같은 추상화로 데이터를 표현하기)
- "Automating solutions through algorithmic thinking (a series of ordered steps)" (순서가 정해진 단계, 곧 알고리즘으로 풀이를 자동화하기)
- "Generalizing and transferring this problem solving process to a wide variety of problems" (문제 해결 과정을 일반화해 여러 문제에 옮겨 쓰기)

마지막 특징이 연재의 관점과 가장 가깝다. 한 번 푼 풀이를 다른 문제에 옮겨 쓸 수 있다면, 같은 종류의 문제를 매번 처음부터 풀 필요가 없다.

```mermaid
timeline
    title 컴퓨팅적 사고가 정리되어 온 길
    2006-03 : Wing 의 글 「Computational Thinking」 이 Communications of the ACM 에 실림
    2011 : ISTE 와 CSTA 가 학교 교육용 정의를 냄
    지금 : BBC Bitesize 같은 교육 자료가 4가지 핵심 요소로 묶어 가르침
```

다이어그램 설명: Wing 의 2006년 글이 "모두를 위한 기본 능력" 이라는 생각을 밝혔다. 2011년 교육 단체들이 학교에서 쓸 수 있는 특징 목록을 정리했다. 지금은 BBC Bitesize 같은 교육 자료가 분해, 패턴 인식, 추상화, 알고리즘의 4가지로 묶어 가르친다.

## 4가지 핵심 요소

영국 공영 방송 BBC 의 학습 사이트 BBC Bitesize 는 컴퓨팅적 사고를 다음처럼 설명한다.

> "Computational thinking allows us to take a complex problem, understand what the problem is and develop possible solutions. We can then present these solutions in a way that a computer, a human, or both, can understand."
>
> 풀이: 컴퓨팅적 사고로 복잡한 문제를 받아 무엇이 문제인지 이해하고 풀이 후보를 만든다. 그리고 풀이를 컴퓨터나 사람, 또는 둘 다 이해할 수 있는 방식으로 나타낸다.

BBC Bitesize 는 4가지 핵심 기법을 "four cornerstones"(네 개의 주춧돌)라고 부른다. 4가지 기법을 탁자의 네 다리에 비유해, 하나라도 빠지면 탁자 다리 하나가 빠진 것처럼 무너진다고 설명한다. 탁자의 다리가 각 기법이고, 무너진다는 말은 문제 해결 과정이 성립하지 않는다는 뜻이다.

| 요소 | BBC Bitesize 의 설명 | 풀이 | 일상 예 |
|---|---|---|---|
| **분해**(decomposition) | "breaking down a complex problem or system into smaller, more manageable parts" | 복잡한 문제나 시스템을 다루기 쉬운 작은 부분으로 나누기 | 이사 준비를 "짐 싸기, 업체 예약, 주소 변경" 으로 나누기 |
| **패턴 인식**(pattern recognition) | "looking for similarities among and within problems" | 문제들 사이, 문제 안에서 비슷한 점 찾기 | 매주 쓰는 보고서가 같은 양식이라는 점을 알아채기 |
| **추상화**(abstraction) | "focusing on the important information only, ignoring irrelevant detail" | 중요한 정보에만 집중하고 관계없는 세부는 무시하기 | 지하철 노선도는 실제 거리와 모양을 버리고 역 순서와 환승만 남긴다 |
| **알고리즘**(algorithm) | "developing a step-by-step solution to the problem, or the rules to follow to solve the problem" | 문제를 푸는 단계별 풀이나 따라야 할 규칙 만들기 | 요리 레시피, 계좌 이체 절차 |

4가지 요소는 차례로 한 번 쓰고 끝나지 않는다. 문제를 나누다가 비슷한 조각을 발견하고, 비슷한 조각을 하나의 규칙으로 묶고, 규칙을 순서로 적는 일이 오가며 일어난다.

```mermaid
flowchart LR
    P["큰 문제"] --> D["분해<br/>작은 문제로 나누기"]
    D --> R["패턴 인식<br/>비슷한 조각 찾기"]
    R --> A["추상화<br/>중요한 것만 남기기"]
    A --> G["알고리즘<br/>단계별 풀이 적기"]
    G --> E["실행과 확인<br/>사람이나 컴퓨터"]
    E -- "결과가 틀리면" --> D
    E -- "맞으면" --> S["풀린 문제"]
```

다이어그램 설명: 큰 문제를 나누고, 비슷한 조각을 찾고, 필요한 것만 남긴 뒤 풀이 순서를 적어 실행한다. 결과가 틀리면 다시 나누기부터 돌아간다. 결과를 확인하고 고치는 방법은 11편에서 다룬다.

## 컴퓨터처럼 생각하기가 아니다

컴퓨팅적 사고를 "사람이 컴퓨터처럼 기계적으로 생각하는 훈련" 으로 오해하기 쉽다. Wing 의 글은 오해를 직접 바로잡는다.

> "Computational thinking is a way humans solve problems; it is not trying to get humans to think like computers. Computers are dull and boring; humans are clever and imaginative."
>
> 풀이: 컴퓨팅적 사고는 사람이 문제를 푸는 방식이다. 사람이 컴퓨터처럼 생각하게 만들려는 것이 아니다. 컴퓨터는 둔하고 지루하며, 사람은 영리하고 상상력이 있다.

컴퓨터는 적힌 명령을 빠르고 정확하게 따라 할 뿐, 무엇을 할지 스스로 정하지 않는다. 그래서 일은 둘로 나뉜다.

```mermaid
sequenceDiagram
    participant H as 사람
    participant S as 풀이 (알고리즘)
    participant C as 컴퓨터
    H->>H: 문제를 나누고 규칙을 찾음
    H->>S: 풀이를 정확한 순서로 적음
    S->>C: 명령을 하나씩 전달
    C->>C: 적힌 대로만 빠르게 반복
    C-->>H: 결과
    Note over H: 결과가 원하던 것인지 판단
```

다이어그램 설명: 생각하고 판단하는 일은 사람이 하고, 정해진 순서를 빠르게 반복하는 일은 컴퓨터가 한다. 둘을 잇는 것이 사람이 적은 풀이, 곧 알고리즘이다. 마지막 판단도 사람의 몫이다.

마지막 판단은 결과를 좌우한다. 컴퓨터가 낸 결과는 틀려도 자신 있게 나온다. 도구가 코드를 대신 써 주는 지금도 마찬가지다. 결과가 맞는지 판단하려면, 같은 문제를 한 번이라도 직접 나누고 풀어 본 경험이 있어야 한다. 경험 없이 결과를 받아들이면 판단을 도구에 넘긴 셈이 된다. 연재가 코드를 짧게 쓰는 대신 생각하는 과정을 길게 쓰는 이유다.

Wing 은 컴퓨팅적 사고가 프로그래밍과 같은 말이 아니라는 점도 강조한다.

> "Conceptualizing, not programming. Computer science is not computer programming. Thinking like a computer scientist means more than being able to program a computer. It requires thinking at multiple levels of abstraction"
>
> 풀이: 프로그래밍이 아니라 개념화다. 컴퓨터 과학은 컴퓨터 프로그래밍이 아니다. 컴퓨터 과학자처럼 생각한다는 것은 컴퓨터를 프로그래밍할 줄 아는 것 이상이고, 여러 단계의 추상화로 생각하는 일을 요구한다.

## 4가지 요소를 어떤 관점으로 읽는가

같은 4가지 요소도 무엇에 적용하느냐에 따라 결과가 달라진다. 눈앞의 증상에만 적용하면 오늘 문제는 풀리지만 다음 주에 비슷한 문제가 또 온다. 연재는 4가지 요소를 다음 관점으로 읽는다.

```mermaid
mindmap
  root((다시 일어나지 않게))
    분해
      원인을 층으로 나눈다
      총량보다 종류로 본다
    패턴 인식
      재발을 알아챈다
      증상이 아니라 종류를 묶는다
    추상화
      기준을 하나로 합친다
      통제할 수 있는 값을 남긴다
    알고리즘
      조치 앞에 기준 문장
      진단에는 대안을 붙인다
```

다이어그램 설명: 4가지 요소마다 연재가 재발을 막는 데 쓰는 방법을 적었다. 분해는 02편, 패턴 인식은 03편, 추상화는 04편, 알고리즘은 05편에서 자세히 다룬다.

| 요소 | 흔히 쓰는 방식 | 연재가 보는 방식 |
|---|---|---|
| 분해 | 할 일을 작게 나눈다 | 원인도 층으로 나눈다. 통제할 수 없는 바깥 요인, 구현의 결함, 문제를 알리는 경로가 따로따로 고장 날 수 있다. "일이 많다" 는 총량이 아니라 "어떤 종류의 일이 섞여 있는가" 로 다시 나눈다 |
| 패턴 인식 | 반복되는 부분을 찾아 줄인다 | 같은 종류의 문제가 다시 왔다는 신호로 읽는다. 지난번과 증상은 달라도 원인의 종류가 같다면 같은 문제다 |
| 추상화 | 필요 없는 세부를 버린다 | 같은 일을 하는 기준이 여러 개로 갈려 있으면 하나로 합친다. 무엇을 남길지 고를 때는 내가 바꿀 수 있는 값을 남긴다 |
| 알고리즘 | 풀이 순서를 적는다 | 조치를 적기 전에 "어떤 기준으로 조치를 골랐는가" 를 한 문장으로 적는다. 기준이 있으면 다음 사건에도 같은 기준으로 조치를 고를 수 있다 |

관점 하나를 예로 들어 두 방식을 비교한다. 서버 오류가 났다고 하자. 오류를 낸 줄을 고치면 오늘 사건은 끝난다. 그런데 "오류가 났는데 왜 사람이 먼저 알아채지 못했는가" 를 물으면 다른 층의 원인이 나온다. 고친 줄은 구현의 층이고, 알아채지 못한 것은 알리는 경로의 층이다. 두 번째 층을 고치지 않으면 다음 오류도 늦게 알아챈다. 원인을 층으로 나누는 법은 02편과 11편에서 다시 다룬다.

반대 방향의 실수도 있다. 사건 하나가 크게 터졌다고 해서 모든 것을 멈추고 대응 범위를 사건 크기만큼 키우면, 풀이가 비대해지고 정작 고쳐야 할 구조 결함이 묻힌다. **사건이 드러낸 구조 결함**과 **사건의 개별 수습**은 나눠서 다룬다. 12편에서 실무 사례로 다시 본다.

## 실제 값으로 따라가기: 1부터 100까지 더하기

작은 문제 하나로 4가지 요소를 따라가 보자. 문제는 "1부터 100까지 모든 정수의 합을 구하라" 다.

**풀이 1. 그대로 따라 하기.** 1을 더하고, 2를 더하고, 3을 더하고, 100까지 간다. **의사 코드**(pseudo code: 특정 프로그래밍 언어 문법에 매이지 않고 풀이 순서를 사람 말에 가깝게 적은 글)로 적으면 다음과 같다.

```text
의사 코드
합계 = 0
숫자 i 를 1부터 100까지 하나씩 바꾸며:
    합계에 i 를 더한다
합계를 출력한다
```

풀이 1은 덧셈을 100번 한다.

**풀이 2. 규칙 찾기.** 맨 앞과 맨 뒤를 짝 지어 본다. 1과 100, 2와 99, 3과 98 은 모두 합이 101 이다. 짝은 50개다. 그래서 합은 101 × 50 = 5,050 이다. 패턴 인식으로 찾은 규칙을 일반화하면 "1부터 n 까지의 합 = n × (n + 1) ÷ 2" 가 된다.

| 요소 | 1부터 100까지 더하기에서 한 일 |
|---|---|
| 분해 | "합 구하기" 를 "짝 만들기", "짝 하나의 합 구하기", "짝 개수 세기" 로 나눴다 |
| 패턴 인식 | 모든 짝의 합이 101 로 같다는 점을 발견했다 |
| 추상화 | 100 이라는 숫자 대신 n 으로 바꿔, 어떤 n 에도 쓸 수 있게 했다 |
| 알고리즘 | "n × (n + 1) ÷ 2 를 계산한다" 는 한 단계 풀이를 적었다 |

두 풀이는 답이 같다. 차이는 단계 수다. 풀이 1은 n 이 커지면 단계도 함께 늘고, 풀이 2는 n 이 아무리 커도 한 단계다. 그리고 풀이 2는 100 에만 맞는 답이 아니라 **n 이 바뀌어도 다시 풀 필요가 없는 답**이다. 연재가 말하는 "다시 일어나지 않게" 의 가장 작은 예다. 단계 수로 풀이를 비교하는 방법은 09편에서 다룬다.

## 컴퓨팅적 사고가 해 주는 것과 해 주지 않는 것

| 해 주는 것 | 해 주지 않는 것 |
|---|---|
| 큰 문제에서 시작점을 찾게 해 준다 | 정답을 자동으로 알려 주지 않는다. 판단은 사람이 한다 |
| 같은 종류의 문제에 풀이를 다시 쓰게 해 준다 | 모든 문제를 컴퓨터로 풀 수 있게 만들지 않는다 |
| 반복되는 일을 컴퓨터에 맡길 수 있는 모양으로 바꿔 준다 | 코드를 써야만 쓸 수 있는 생각이 아니다. 종이와 연필로도 쓴다 |
| 풀이를 다른 사람에게 정확하게 전달하게 해 준다 | 할 일의 우선순위를 대신 정해 주지 않는다. 진짜 필수와 되면 좋은 것은 사람이 나눈다 |

## 실습 1: Python 실습 환경 열기

실습하는 컴퓨터에 Python 을 설치하지 않고 **Docker**(프로그램과 프로그램이 쓰는 파일을 묶어 따로 떼어 실행해 주는 도구) 컨테이너 안에서 실행한다.

```bash
# macOS 터미널에서 실행. Docker 가 동작하는지 확인한다. 버전 숫자가 나오면 된다.
docker version --format '{{.Server.Version}}'

# Python 3.13 이 들어 있는 작은 Linux 컨테이너의 셸로 들어간다.
docker run --rm -it python:3.13-alpine sh

# 컨테이너 안에서 실행
python --version
```

실행 결과(Docker Desktop 27.5.1, Apple Silicon Mac. 마지막 자리 숫자는 이미지를 받은 날에 따라 다른 예시):

```text
Python 3.13.18
```

`python:3.13-alpine` 은 Python 3.13 이 들어 있는 공개 Docker **이미지**(컨테이너를 만들 때 쓰는 파일 묶음)다. `alpine` 은 크기가 작은 Linux 배포판 이름이다. `--rm` 은 셸에서 나오면 컨테이너를 지우라는 옵션이다. 실습이 끝나면 `exit` 로 나온다. 이후 실습은 모두 컨테이너 안에서 `cat > 파일 <<'EOF'` 로 코드 파일을 만든 뒤 실행한다.

## 실습 2: 그대로 따라 하는 풀이

풀이 1을 컴퓨터에 시키고, 덧셈을 몇 번 하는지 센다.

```bash
# 컨테이너 안에서 실행
cat > sum_loop.py <<'EOF'
n = 100
total = 0
steps = 0
for i in range(1, n + 1):   # i 를 1부터 100까지 하나씩 바꾸며 반복
    total += i              # 합계에 i 를 더함
    steps += 1              # 더한 횟수를 셈
print("합계:", total, "더한 횟수:", steps)
EOF
python sum_loop.py
```

실행 결과:

```text
합계: 5050 더한 횟수: 100
```

의사 코드가 Python 몇 줄로 그대로 옮겨졌다. `for i in range(1, n + 1)` 은 의사 코드의 "i 를 1부터 n 까지 하나씩 바꾸며" 를 옮긴 줄이다. 반복문은 07편에서 자세히 다룬다. 덧셈은 100번 했다. n 이 1,000 이면 1,000번, 100만이면 100만 번 한다.

## 실습 3: 규칙을 찾은 풀이

짝 지어 더하기 규칙으로 같은 답이 나오는지, n 이 클 때 얼마나 빨라지는지 잰다.

```bash
# 컨테이너 안에서 실행
cat > sum_pair.py <<'EOF'
n = 100
total = n * (n + 1) // 2    # // 는 나머지를 버리는 나눗셈
print("합계:", total)
EOF
python sum_pair.py

cat > sum_time.py <<'EOF'
import time

def sum_loop(n):            # 풀이 1: 하나씩 더하기
    total = 0
    for i in range(1, n + 1):
        total += i
    return total

def sum_pair(n):            # 풀이 2: 규칙으로 한 번에
    return n * (n + 1) // 2

n = 10_000_000              # 1,000만
for f in (sum_loop, sum_pair):
    start = time.perf_counter()
    result = f(n)
    ms = (time.perf_counter() - start) * 1000
    print(f"{f.__name__}: {result} ({ms:.3f} ms)")
EOF
python sum_time.py
```

실행 결과(시간은 컴퓨터와 실행할 때마다 다른 예시):

```text
합계: 5050
sum_loop: 50000005000000 (271.028 ms)
sum_pair: 50000005000000 (0.003 ms)
```

n 이 100 일 때 두 풀이 모두 5050 이다. 규칙이 맞다. n 이 1,000만일 때도 답은 같다. 그런데 하나씩 더하는 풀이는 약 271**밀리초**(ms: 1,000분의 1초)가 걸렸고, 규칙을 쓴 풀이는 0.003밀리초가 걸렸다. 실행한 컴퓨터에서는 약 9만 배 차이가 났다.

컴퓨터가 빨라도 단계가 1,000만 개면 시간이 든다. 더 빠른 컴퓨터를 사는 것은 단계 수를 그대로 둔 채 속도만 올리는 일이다. 규칙을 찾아 단계 자체를 없애는 일은 사람의 몫이다.

## 실습 4: 컴퓨터는 적힌 대로만 한다

파일 이름 `"10"`, `"9"`, `"2"` 를 작은 순서로 정렬해 달라고 시켰을 때 사람이 기대한 `2, 9, 10` 이 나오는지 본다.

```bash
# 컨테이너 안에서 실행
cat > sort_text.py <<'EOF'
files = ["10", "9", "2"]          # 따옴표로 감싼 값은 숫자가 아니라 글자
print(sorted(files))              # 그냥 정렬
print(sorted(files, key=int))     # 정수로 바꿔서 비교하라고 알려 주고 정렬
EOF
python sort_text.py
```

실행 결과:

```text
['10', '2', '9']
['2', '9', '10']
```

첫 줄은 `10, 2, 9` 순서다. 사람이 기대한 순서가 아니다. 따옴표로 감싼 값은 **문자열**(string: 글자를 차례로 이은 값)이고, Python 은 문자열을 사전처럼 첫 글자부터 비교한다. `"1"` 이 `"2"` 보다 앞이므로 `"10"` 이 맨 앞에 온다. 둘째 줄은 `key=int` 로 "정수로 바꿔서 비교하라" 고 정확하게 적어 주자 `2, 9, 10` 이 나왔다.

컴퓨터는 "작은 순서" 를 사람처럼 짐작하지 않는다. 결과가 틀렸을 때 고칠 곳은 컴퓨터가 아니라 기준을 적지 않은 풀이다. "다음부터 조심하자" 로는 같은 실수가 다시 난다. 비교 기준을 코드에 적어 두면 누가 실행해도 같은 결과가 나온다. 사람의 주의력 대신 구조로 막는 방식이고, 07편과 11편에서 다시 다룬다. 데이터 표현은 06편에서 자세히 다룬다.

## 실습 5: 4가지 요소로 서버 기록 세기

웹 서버 기록 여러 줄에서 응답 결과(상태 코드)별로 몇 번 나왔는지 세고, 많이 나온 순서로 본다. 실무에서 "오류가 몇 번 났나" 를 볼 때 하는 일의 작은 판이다. 먼저 코드 없이 4가지 요소로 생각한다.

```mermaid
flowchart TB
    T["상태 코드별로 세어<br/>많은 순서로 보기"] --> A["1. 기록을 줄로 나누기"]
    T --> B["2. 줄마다 상태 코드만 꺼내기"]
    T --> C["3. 상태 코드별로 세기"]
    T --> D["4. 많은 순서로 정렬하기"]
    B -.-> B1["추상화: 요청 방식과 주소는 버림"]
    C -.-> C1["패턴: 모든 줄에 같은 일을 반복"]
```

다이어그램 설명: 큰 문제를 네 조각으로 분해했다. 조각 2에서는 상태 코드만 남기고 나머지를 버리는 추상화를, 조각 3에서는 모든 줄에 같은 일을 하는 반복 패턴을 쓴다. 네 조각을 순서대로 이으면 알고리즘이 된다.

```bash
# 컨테이너 안에서 실행
cat > status_count.py <<'EOF'
# 1. 입력: 웹 서버 기록 여섯 줄 (요청 방식, 주소, 상태 코드)
log_text = """GET /orders 200
GET /orders/7 404
POST /orders 500
GET /orders 200
GET /users 200
POST /orders 500"""

# 2. 분해한 조각마다 함수 하나
def split_lines(text):
    return text.splitlines()

def pick_status(line):
    # 추상화: 줄에서 상태 코드만 남기고 나머지는 버린다
    return line.split()[-1]

def count(values):
    counts = {}
    for v in values:                     # 패턴: 모든 줄에 같은 일을 반복
        counts[v] = counts.get(v, 0) + 1
    return counts

def most_common(counts):
    return sorted(counts.items(), key=lambda kv: kv[1], reverse=True)

# 3. 알고리즘: 조각을 순서대로 잇는다
lines = split_lines(log_text)
statuses = [pick_status(line) for line in lines]
counts = count(statuses)
for status, n in most_common(counts):
    print(status, n)
EOF
python status_count.py
```

실행 결과:

```text
200 3
500 2
404 1
```

정상 응답 `200` 이 3번, 서버 오류 `500` 이 2번, 없는 주소 `404` 가 1번이다. 여섯 줄을 눈으로 세어도 같은 답이다.

코드의 **함수**(function: 이름을 붙여 둔 코드 묶음. 값을 받아 일을 하고 결과를 돌려준다) 네 개가 분해한 조각 네 개와 하나씩 맞는다. 조각마다 따로 확인하고 고칠 수 있다. 기록이 여섯 줄이 아니라 100만 줄이어도 코드는 그대로다. `pick_status` 와 `count` 는 줄 수와 관계없이 같은 일을 하기 때문이다. 다음 주에 같은 질문이 오면 다시 세지 않고 같은 코드를 실행하면 된다. 코드의 `{}` 는 **사전**(dictionary: 이름표와 값을 짝지어 담는 Python 자료 구조)이다. 자료 구조 고르기는 06편에서 다룬다.

## 실무에서 사용하는 방법

### 큰 일을 받으면 먼저 나눈다

"주문 오류 원인 찾기" 를 "오류 기록 모으기, 오류 종류별로 세기, 가장 많은 종류의 공통점 찾기" 로 나누면 첫 단계가 바로 보인다. 실습 5가 같은 모양이다.

### 같은 일을 두 번째 하게 되면 패턴으로 본다

같은 양식의 보고서, 같은 순서의 배포 점검은 규칙으로 적어 두면 다음부터 사람이나 컴퓨터가 그대로 따라 한다. 반복 업무 자동화는 12편에서 다룬다.

### 고친 다음에 "다시 나지 않으려면" 을 묻는다

오류를 고쳤으면 질문을 하나 더 한다. 같은 종류의 오류가 다시 나면 누가, 언제 알아채는가. 답이 "운 좋으면 누군가 본다" 라면 알리는 경로가 아직 없다.

### 남에게 설명할 때 의사 코드로 적는다

회의에서 처리 순서를 번호 붙은 단계로 적으면 빠진 단계와 순서가 틀린 곳이 드러난다. 단계 앞에 "어떤 기준으로 단계를 골랐는가" 를 한 문장으로 붙이면, 듣는 사람이 단계를 하나씩 따지지 않고 기준부터 합의할 수 있다.

## 자주 생기는 문제

### 큰 일 앞에서 무엇부터 할지 몰라 시작을 미룬다

문제를 한 덩어리로만 보고 있다. 한 시간 안에 끝낼 수 있는 크기가 될 때까지 나눈다(02편).

### 같은 확인 작업을 매주 손으로 반복한다

반복을 패턴으로 보지 않았다. 단계를 적고, 바뀌는 값과 그대로인 값을 나눈다(03편, 12편).

### 프로그램이 시킨 대로 동작했는데 결과가 기대와 다르다

사람이 짐작한 기준을 풀이에 적지 않았다(실습 4의 문자열 정렬). 데이터 표현과 비교 기준을 풀이에 적는다(06편).

### 풀이는 맞는데 데이터가 많아지면 너무 느리다

입력이 커질수록 단계 수가 크게 늘어나는 풀이다(실습 3의 하나씩 더하기). 단계를 줄이는 규칙을 찾는다(09편).

### 고쳤는데 비슷한 문제가 또 온다

증상만 고치고 원인의 층을 나누지 않았다. 구현, 알리는 경로, 바깥 요인을 따로 본다(02편, 11편).

## 이해 확인

1. 컴퓨팅적 사고는 사람이 컴퓨터처럼 생각하는 훈련인가?
   - 정답: 아니다. Wing 의 글은 컴퓨팅적 사고를 "사람이 문제를 푸는 방식" 이라고 부르고, 사람이 컴퓨터처럼 생각하게 만들려는 것이 아니라고 밝힌다. 생각과 판단은 사람이, 정해진 반복은 컴퓨터가 한다.
2. 4가지 핵심 요소의 이름은 무엇인가?
   - 정답: 분해, 패턴 인식, 추상화, 알고리즘이다. BBC Bitesize 는 4가지를 탁자의 네 다리에 비유해, 하나라도 빠지면 무너진다고 설명한다.
3. 지하철 노선도가 실제 거리와 모양을 버리고 역 순서와 환승만 남긴 것은 어떤 요소의 예인가?
   - 정답: 추상화다. 길 찾기라는 목적에 필요한 정보(역 순서, 환승)만 남기고 관계없는 세부(실제 거리, 곡선)는 버렸다.
4. 실습 3에서 두 풀이의 답이 같은데 시간이 9만 배 가까이 차이 난 이유는 무엇인가?
   - 정답: 하나씩 더하는 풀이는 n 번 더하고, 규칙을 쓴 풀이는 n 과 관계없이 한 번 계산하기 때문이다. 패턴 인식으로 단계 수를 줄였다.
5. 실습 4에서 정렬 결과가 틀렸을 때 "다음부터 조심하자" 대신 무엇을 해야 하는가?
   - 정답: 비교 기준(`key=int`)을 코드에 적는다. 사람의 주의력에 기대면 같은 실수가 다시 나고, 기준을 풀이에 적으면 누가 실행해도 같은 결과가 나온다.
6. 서버 오류를 낸 코드 한 줄을 고쳤다. 연재의 관점으로 물어야 할 질문을 하나 들면 무엇인가?
   - 정답: "같은 종류의 오류가 다시 나면 누가 언제 알아채는가" 다. 고친 줄은 구현의 층이고, 알아채는 경로는 다른 층이다. 원인을 층으로 나눠야 다음 사건을 막는다.

## 정리

- 컴퓨팅적 사고는 문제를 나누고, 규칙을 찾고, 필요한 것만 남기고, 풀이 순서를 정해 사람이나 컴퓨터가 실행할 수 있게 만드는 사고 방식이다.
- Wing 은 2006년 글에서 컴퓨팅적 사고를 컴퓨터 과학자만이 아니라 모두의 기본 능력이라고 했다.
- 4가지 핵심 요소는 분해, 패턴 인식, 추상화, 알고리즘이다.
- 컴퓨팅적 사고는 사람이 컴퓨터처럼 생각하기가 아니다. 결과가 맞는지 판단하는 일은 끝까지 사람의 몫이다.
- 연재는 4가지 요소를 "같은 문제가 다시 일어나지 않게 만드는 구조를 찾는 도구" 로 읽는다.

다음 편 「큰 문제는 어떻게 나누는가」 에서는 분해를 자세히 본다. 실습할 내용은 네 가지다. 하위 문제 트리를 그리는 법, 언제까지 나누면 되는지, 조각 사이에 먼저 끝나야 하는 일이 있을 때 순서를 정하는 법, 원인을 층으로 나누는 법이다.

## 용어 정의

> 본문에 처음 나온 순서대로 정리했다. 정의 안에서 새로 등장한 용어는 끌어들인 항목 바로 아래에 들여 써서 추가했다. 새 용어가 더 나오지 않을 때까지 반복했다.

- **컴퓨팅적 사고**(computational thinking): 문제를 나누고, 규칙을 찾고, 필요한 것만 남기고, 풀이 순서를 정한다. 사람이나 컴퓨터가 실행할 수 있는 형태로 문제를 푸는 사고 방식이다. 4가지 핵심 요소는 분해, 패턴 인식, 추상화, 알고리즘이다.
- **Communications of the ACM**: 컴퓨터 과학 학회 ACM 이 내는 학회지다. Wing 의 글 「Computational Thinking」 이 2006년 3월호에 실렸다.
  - **ACM**(Association for Computing Machinery): 컴퓨터 과학 연구자와 실무자가 모인 국제 학회다.
  - **학회지**(journal): 학회가 정기적으로 내는 글 모음이다.
- **시스템**(system): 여러 부분이 서로 맞물려 하나의 일을 하는 묶음이다. 주문 프로그램, 지하철 운행 체계가 시스템이다.
- **ISTE**(International Society for Technology in Education): 교육에 기술을 쓰는 방법을 연구하는 국제 단체다. 2011년 CSTA 와 함께 학교 교육용 컴퓨팅적 사고 정의를 냈다.
- **CSTA**(Computer Science Teachers Association): 컴퓨터 과학 교사 협회다.
- **모델**(model): 실제 대상에서 목적에 필요한 부분만 골라 단순하게 나타낸 것이다. 추상화의 결과물이다.
- **시뮬레이션**(simulation): 모델을 움직여 실제 상황에서 어떤 일이 일어날지 흉내 내 보는 일이다.
- **일반화**(generalization): 한 문제에서 찾은 풀이를 비슷한 여러 문제에 쓸 수 있게 넓히는 일이다. 100 을 n 으로 바꾼 것이 일반화다.
- **분해**(decomposition): 복잡한 문제나 시스템을 다루기 쉬운 작은 부분으로 나누는 일이다. 02편에서 자세히 다룬다.
- **패턴 인식**(pattern recognition): 문제들 사이, 또는 문제 안에서 비슷한 점과 반복을 찾는 일이다. 03편에서 자세히 다룬다.
- **추상화**(abstraction): 목적에 중요한 정보만 남기고 관계없는 세부는 버리는 일이다. 04편에서 자세히 다룬다.
- **알고리즘**(algorithm): 문제를 푸는 단계별 순서나 따라야 할 규칙이다. 의사 코드, 순서도, 프로그램으로 적을 수 있다. 05편에서 자세히 다룬다.
  - **순서도**(flowchart): 풀이의 단계를 상자로, 단계 사이의 흐름을 화살표로 그린 그림이다.
  - **프로그램**(program): 컴퓨터가 실행할 수 있는 언어로 적은 명령의 묶음이다.
- **프로그래밍**(programming): 정한 풀이를 프로그래밍 언어로 적는 일이다. 코딩과 거의 같은 뜻으로 쓴다.
  - **프로그래밍 언어**(programming language): 사람이 컴퓨터에 시킬 일을 정해진 문법으로 적는 언어다. Python, Java 가 프로그래밍 언어다.
- **구조 결함**(structural defect): 한 번의 실수가 아니라, 같은 종류의 문제가 되풀이되게 만드는 짜임새의 빈틈이다. 문제를 알리는 경로가 없는 것이 예다.
- **의사 코드**(pseudo code): 특정 프로그래밍 언어 문법에 매이지 않고 풀이 순서를 사람 말에 가깝게 적은 글이다. 실행할 수는 없다.
- **Docker**: 프로그램과 프로그램이 쓰는 파일을 이미지로 묶고, 이미지로 컨테이너를 띄워 따로 떼어 실행해 주는 도구다.
  - **컨테이너**(container): 이미지로 띄운 실행 단위다. 바깥 컴퓨터와 파일이 분리되어 있어 바깥 컴퓨터의 도구를 바꾸지 않는다.
- **Python**(파이썬): 문법이 짧아 처음 배우기 쉬운 프로그래밍 언어다. 연재는 Python 3.13 으로 실습한다.
- **이미지**(image): 컨테이너를 만들 때 쓰는 읽기 전용 파일 묶음이다. `python:3.13-alpine` 이 이미지다.
- **Linux 배포판**(Linux distribution): Linux 커널과 기본 프로그램을 묶어 설치할 수 있게 내놓은 운영체제 제품이다. Alpine, Ubuntu 가 배포판이다.
  - **커널**(kernel): 하드웨어와 프로그램 사이에서 CPU, 메모리, 장치를 나눠 주는 운영체제의 핵심 프로그램이다.
  - **운영체제**(operating system, OS): 컴퓨터를 쓸 수 있게 해 주는 기본 소프트웨어 묶음이다.
- **셸**(shell): 사람이 친 명령을 받아 프로그램을 실행해 주는 프로그램이다. 실습 1의 `sh` 가 셸이다.
- **반복문**(loop): 같은 코드를 정해진 횟수나 조건만큼 되풀이하게 하는 문법이다. Python 의 `for` 가 반복문이다. 07편에서 자세히 다룬다.
- **밀리초**(millisecond, ms): 1,000분의 1초다.
- **문자열**(string): 글자를 차례로 이은 값이다. Python 에서는 따옴표로 감싸 쓴다. `"10"` 은 숫자 10 이 아니라 글자 `1` 과 `0` 을 이은 문자열이다.
- **정렬**(sorting): 값들을 정한 기준에 따라 순서대로 늘어놓는 일이다.
- **상태 코드**(status code): 웹 서버가 요청을 처리한 결과를 알리는 세 자리 숫자다. `200` 은 정상, `404` 는 없는 주소, `500` 은 서버 오류다.
  - **웹 서버**(web server): 웹 브라우저나 다른 프로그램의 요청을 받아 응답을 돌려주는 프로그램이다.
- **함수**(function): 이름을 붙여 둔 코드 묶음이다. 값을 받아 일을 하고 결과를 돌려줄 수 있다.
- **사전**(dictionary): 이름표(키)와 값을 짝지어 담는 Python 자료 구조다. 이름표로 값을 바로 찾을 수 있다.
  - **자료 구조**(data structure): 여러 값을 어떤 모양으로 담고 꺼낼지 정한 틀이다. 리스트, 사전, 큐가 자료 구조다. 06편에서 다룬다.

## 참고 자료

- [Jeannette M. Wing, 「Computational Thinking」, Communications of the ACM, Vol. 49, No. 3, March 2006, pp. 33-35 (Carnegie Mellon 대학교 강의 사이트 사본 PDF)](https://www.cs.cmu.edu/~15110-s13/Wing06-ct.pdf) — "a fundamental skill for everyone" 문장과 "Computational thinking involves solving problems ..." 문장, "a way humans solve problems" 문장, "Conceptualizing, not programming" 문장, 글 끝에 적힌 Wing 의 소속의 근거. 2026-12-16 확인
- [ISTE and CSTA, 「Operational Definition of Computational Thinking for K–12 Education」 (PDF)](https://cdn.iste.org/www-root/ct-documents/computational-thinking-operational-definition-flyer.pdf) — "a problem-solving process" 와 특징 목록, "Copyright 2011" 표기의 근거. 2026-12-16 확인
- [BBC Bitesize, 「Introduction to computational thinking」](https://www.bbc.co.uk/bitesize/guides/zp92mp3/revision/1) — 컴퓨팅적 사고 설명 문장, "four cornerstones" 와 탁자 다리 비유, 4가지 요소별 설명 문장의 근거. 2026-12-16 확인
- [Python 3.13 문서, Built-in Functions, sorted()](https://docs.python.org/3.13/library/functions.html#sorted) — `sorted` 의 `key` 인자 동작(실습 4)의 근거. 2026-12-16 확인
- [Python 3.13 문서, Expressions, Value comparisons](https://docs.python.org/3.13/reference/expressions.html#value-comparisons) — 문자열을 글자의 코드 값 순서로 사전식 비교한다는 설명(실습 4)의 근거. 2026-12-16 확인
- [Python 3.13 문서, time.perf_counter()](https://docs.python.org/3.13/library/time.html#time.perf_counter) — 짧은 시간을 재는 함수(실습 3)의 근거. 2026-12-16 확인
- 실습 실행 결과 — 2026-12-16 Docker Desktop 27.5.1, `python:3.13-alpine` 컨테이너(Python 3.13.18, aarch64)에서 직접 실행한 결과
