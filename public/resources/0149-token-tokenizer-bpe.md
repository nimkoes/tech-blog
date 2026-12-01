---
title: 토큰과 토크나이저는 글을 어떻게 숫자로 바꾸는가
description: >-
  토큰과 토크나이저의 차이를 글자·바이트·단어와 비교하고, BPE가 자주 나오는 문자열을 서브워드로 만드는 과정을 살펴본다. 한국어·영어·Java 코드·JSON의 차이와 Token counting API 사용법을 Java와 Kotlin 예제로 확인한다.
publishedAt: '2026-12-02'
updatedAt: '2026-12-02'
tags:
  - AI
  - LLM
  - Token
  - Tokenizer
  - BPE
status: published
reviewedAt: '2026-12-02'
sources:
  - 'https://platform.claude.com/docs/en/about-claude/glossary'
  - 'https://platform.claude.com/docs/en/build-with-claude/token-counting'
  - 'https://platform.claude.com/docs/en/models/overview'
  - 'https://arxiv.org/abs/1508.07909'
  - 'https://code.claude.com/docs/en/costs'
---
# 개요

앞선 글에서는 Transformer가 토큰을 임베딩으로 바꾸고, Attention으로 토큰 사이의 문맥을 계산하는 과정을 살펴봤다.

그렇다면 모델이 받는 토큰은 어디에서 오는가. 사람이 입력한 글은 곧바로 모델에 들어가지 않는다. 토크나이저가 글을 작은 조각으로 나누고, 각 조각을 정수인 토큰 ID로 바꾼다. 모델은 글자가 아니라 이 숫자 배열을 처리한다.

이 글에서는 다음 내용을 확인한다.

1. 글자, 바이트, 단어, 토큰의 차이
2. 토크나이저가 글과 토큰 ID를 서로 바꾸는 과정
3. 서브워드와 BPE가 필요한 이유
4. 한국어, 영어, 코드, JSON의 토큰 수가 달라지는 이유
5. Token counting API로 토큰 수를 재는 방법
6. Java와 Kotlin으로 직접 확인하는 다섯 가지 예제

핵심은 단순하다. 토큰 수는 글자 수나 단어 수와 같지 않다. 모델과 토크나이저가 달라지면 같은 글의 토큰 수도 달라지므로, 사용할 모델로 직접 세야 한다.

# 글자는 어떻게 모델의 입력이 되는가

컴퓨터는 글자를 숫자로 저장한다. 유니코드는 세계 여러 글자에 고유한 번호를 붙이고, UTF-8은 그 번호를 1~4바이트 길이의 바이트 배열로 바꾼다.

UTF-8에서 영어 알파벳 한 글자는 보통 1바이트이고, 한글 한 음절은 3바이트다. 그러나 모델은 이 글자나 바이트를 그대로 입력받지 않는다.

토크나이저가 다음 과정을 수행한다.

```text
입력 글
  ↓ 인코딩
토큰 조각
  ↓ 번호로 변환
토큰 ID 배열
  ↓
모델
  ↓
출력 토큰 ID 배열
  ↓ 디코딩
출력 글
```

글을 토큰 ID로 바꾸는 일을 인코딩이라고 한다. 반대로 토큰 ID를 사람이 읽을 수 있는 글로 되돌리는 일을 디코딩이라고 한다.

토크나이저가 사용할 수 있는 모든 조각과 ID의 목록은 어휘라고 부른다. 모델의 임베딩 표에는 어휘의 각 토큰에 대응하는 벡터가 있다. 따라서 토크나이저와 모델은 서로 맞는 한 쌍이어야 한다.

토큰 수가 중요한 이유는 세 가지다.

| 이유 | 설명 |
|---|---|
| 컨텍스트 한도 | 모델이 한 번에 참고할 수 있는 입력과 출력의 크기는 토큰으로 정한다. |
| 비용 | API 비용은 입력 토큰과 출력 토큰을 기준으로 계산한다. |
| 품질 | 컨텍스트가 길어질수록 필요한 정보를 정확히 찾고 사용하는 능력이 떨어질 수 있다. |

# 토큰은 단어가 아니다

Claude 공식 용어집은 토큰을 언어 모델이 처리하는 가장 작은 개별 단위라고 설명한다. 토큰 하나는 단어 전체일 수도 있고, 단어 일부인 서브워드나 글자, 바이트일 수도 있다.

예를 들어 `refund`가 항상 토큰 하나라고 가정할 수 없다. 어떤 토크나이저에서는 `re`와 `fund`로 나뉠 수 있고, 더 작은 여러 조각으로 나뉠 수도 있다.

토큰 하나가 몇 글자에 해당하는지도 고정되어 있지 않다. 모델, 언어, 문자열의 빈도에 따라 달라진다. 영어 기준의 대략값을 한국어, 코드, JSON에 그대로 적용하면 크게 빗나갈 수 있다.

공식 문서에서 확인할 수 있는 대략값도 적용 범위가 정해져 있다.

| 내용 | 주의할 점 |
|---|---|
| Claude Opus 4.7 이전 모델에서 토큰 하나는 영어 약 3.5자에 해당한다. | 영어와 이전 토크나이저를 기준으로 한 대략값이다. |
| Claude 4.7 이후 모델과 일부 후속 모델은 같은 글에서 이전 모델보다 약 30% 많은 토큰을 만들 수 있다. | 정확한 차이는 내용에 따라 달라진다. |
| 현재 토크나이저에서 100만 토큰은 영어 단어 약 55만 5천 개 또는 유니코드 글자 약 250만 자에 해당한다. | 글의 종류와 언어에 따른 근삿값이다. |
| 이전 토크나이저에서 100만 토큰은 영어 단어 약 75만 개에 해당한다. | 새 모델의 계산에 재사용하면 안 된다. |

`글자 수 ÷ 4 = 토큰 수` 같은 계산은 대략적인 감만 준다. 정확한 수가 필요하면 사용할 모델을 지정해 토큰을 세야 한다.

# 왜 단어나 글자 단위로만 나누지 않는가

글을 나누는 단위를 극단적으로 정하면 각각 문제가 생긴다.

| 단위 | 장점 | 문제 |
|---|---|---|
| 단어 | 흔한 문장을 적은 토큰으로 표현할 수 있다. | 신조어, 오타, 고유명사, 코드 식별자처럼 처음 보는 단어를 표현하기 어렵고 어휘가 매우 커진다. |
| 글자 | 작은 어휘로 거의 모든 문자열을 표현할 수 있다. | 같은 글을 나타내는 토큰 수가 많아진다. Attention 계산량과 컨텍스트 사용량도 커진다. |
| 서브워드 | 흔한 문자열은 큰 조각으로, 드문 문자열은 작은 조각으로 표현한다. | 사람이 보는 단어 경계와 토큰 경계가 다를 수 있다. |

서브워드는 두 극단 사이의 절충안이다. 흔한 단어는 하나의 큰 토큰으로 처리하고, 드문 단어는 이미 아는 작은 조각의 조합으로 처리한다.

큰 토큰은 같은 내용을 더 적은 토큰으로 표현해 학습과 추론의 효율을 높인다. 작은 토큰은 처음 보는 단어도 표현할 수 있게 한다. 어떤 문자열을 크게 묶을지는 토크나이저를 만들 때 사용한 말뭉치와 알고리즘에 따라 달라진다.

# BPE는 자주 붙는 조각을 합친다

BPE(Byte Pair Encoding)는 서브워드 어휘를 만드는 대표적인 방법이다. 원래 데이터 압축에 쓰인 방식이며, 2015년 Sennrich, Haddow, Birch는 드물거나 처음 보는 단어를 서브워드 배열로 표현하기 위해 BPE를 사용했다.

BPE의 학습 과정은 다음과 같다.

1. 말뭉치의 단어를 글자 단위로 나눈다.
2. 서로 붙어 나오는 조각의 쌍을 모두 센다.
3. 가장 자주 나온 두 조각을 하나로 합친다.
4. 합친 결과를 병합 규칙으로 기록한다.
5. 원하는 어휘 크기가 될 때까지 반복한다.

새 글을 인코딩할 때는 글자를 작은 조각으로 나눈 뒤, 학습한 병합 규칙을 순서대로 적용한다. 학습 말뭉치에서 자주 본 문자열에는 규칙이 많이 적용되어 큰 조각이 된다. 드문 문자열은 합칠 규칙이 적어 작은 조각으로 남는다.

Claude가 실제로 사용하는 토크나이저의 세부 알고리즘과 어휘는 공개된 공식 문서만으로 확인할 수 없다. 이 글의 BPE 예제는 Claude의 토크나이저를 재현하려는 것이 아니다. 서브워드가 만들어지는 원리를 작은 코드로 확인하기 위한 예제다.

# 언어와 형식에 따라 토큰 수가 달라지는 이유

같은 뜻을 담아도 언어와 형식이 다르면 토큰 수가 달라질 수 있다.

| 종류 | 토큰 수에 영향을 주는 요소 |
|---|---|
| 영어 문장 | 학습 말뭉치에서 자주 본 단어와 문자열은 큰 조각이 되기 쉽다. |
| 한국어 문장 | 조사와 어미가 붙어 같은 낱말도 여러 형태로 나타난다. 한글 한 음절은 UTF-8에서 3바이트다. |
| Java 코드 | `orderService`, `CancelReason`, 괄호, 점, 밑줄처럼 자연어와 다른 패턴이 많다. |
| JSON | 따옴표, 중괄호, 쌍점, 쉼표와 같은 문자가 반복되고 키 이름도 항목마다 반복된다. |

한글이 UTF-8에서 3바이트라는 사실만으로 한국어의 토큰 수를 계산할 수는 없다. 토큰 경계는 바이트 수뿐 아니라 토크나이저의 어휘와 병합 규칙에 따라 정해진다.

따라서 “한국어는 영어보다 몇 배 많은 토큰을 쓴다”처럼 하나의 비율로 단정하면 안 된다. 실제 업무에 사용하는 문서와 모델로 직접 측정해야 한다.

# 모델이 바뀌면 다시 세어야 한다

토크나이저와 모델은 한 쌍이다. 모델을 바꾸면 같은 프롬프트의 토큰 수도 바뀔 수 있다.

Claude 공식 문서에 따르면 Claude 4.7 이후 모델과 일부 후속 모델은 새 토크나이저를 사용한다. 같은 입력은 이전 모델보다 약 30% 많은 토큰이 될 수 있다. 다만 정확한 증가 폭은 내용과 작업 형태에 따라 다르다.

이 차이는 모델을 옮길 때 중요하다. 이전 모델에서 15만 토큰이었던 프롬프트가 새 모델에서도 같은 수라고 가정하면 컨텍스트 한도와 비용 계산이 틀릴 수 있다.

모델을 변경할 때는 다음 항목을 새 모델 ID로 다시 센다.

- 시스템 프롬프트
- 대화 기록
- 도구 정의
- 첨부 문서와 이미지
- 반복해서 사용하는 프롬프트 템플릿

# Token counting API로 토큰 수 세기

Anthropic은 메시지를 실제로 생성하기 전에 입력 토큰을 셀 수 있는 Token counting API를 제공한다.

| 항목 | 내용 |
|---|---|
| 주소 | `POST https://api.anthropic.com/v1/messages/count_tokens` |
| 입력 | Messages API와 같은 구조의 시스템 프롬프트, 메시지, 클라이언트 도구, 이미지, PDF |
| 응답 | 전체 입력 토큰 수인 `input_tokens` |
| 정확도 | 추정값이다. 실제 메시지 생성 시 사용량과 조금 다를 수 있다. |
| 비용 | 무료다. 사용 등급별 분당 요청 수 제한은 있다. |
| 지원 모델 | 모든 활성 모델이 지원된다. |
| 캐싱 | 토큰 계산에는 프롬프트 캐싱이 적용되지 않는다. |

현재 공식 문서의 분당 요청 수 제한은 Start 5,000회, Build 10,000회, Scale 20,000회다. 토큰 계산의 제한은 메시지 생성 제한과 별도로 계산된다.

다음 입력은 Token counting API에서 그대로 지원되지 않는다.

- advisor를 제외한 웹 검색, 웹 가져오기, 코드 실행 등의 서버 도구
- MCP 커넥터
- `url` 또는 `file` 출처를 사용하는 이미지와 문서 블록

이미지와 PDF는 base64로 넣으면 셀 수 있다. 서버 도구나 MCP를 사용한 요청은 실제 Messages API 응답의 `usage` 값으로 확인해야 한다.

토큰 계산값에는 Anthropic이 시스템 최적화를 위해 자동으로 더한 토큰이 포함될 수 있다. 이 시스템 토큰은 청구되지 않는다. 짧은 글을 비교할 때는 이런 고정 토큰이 결과에 미치는 비중이 커질 수 있다.

# Claude Code에서 토큰 확인하기

Claude Code에서도 토큰을 확인할 수 있다.

| 위치 | 확인할 수 있는 내용 |
|---|---|
| `/context` | 현재 컨텍스트 창을 무엇이 얼마나 차지하는지 범주별로 보여 준다. |
| `/usage`의 Session 영역 | 현재 세션의 모델별 입력, 출력, 캐시 읽기, 캐시 쓰기 토큰과 추정 비용을 보여 준다. |
| 작업 중 스피너 옆 숫자 | 현재 턴에서 생성한 출력 토큰의 대략적인 수를 보여 준다. 입력과 전체 대화 기록은 포함하지 않는다. |

세 위치의 숫자는 목적이 다르다. 스피너의 숫자만 보고 전체 세션 비용이나 컨텍스트 사용량이라고 판단하면 안 된다.

# 실습 1: 글자, 바이트, 단어 수 비교하기

먼저 영어, 한국어, Java 코드, JSON의 글자 수와 바이트 수를 비교한다.

```bash
mkdir -p samples
printf 'Cancel the order and refund the payment.' > samples/en.txt
printf '주문을 취소하고 결제 금액을 환불합니다.' > samples/ko.txt
printf 'orderService.cancel(orderId, CancelReason.CUSTOMER_REQUEST);' > samples/java.txt
printf '{"orderId":1001,"status":"CANCELLED","refundAmount":35000}' > samples/json.txt

#wc -m은 글자 수, wc -c는 바이트 수, wc -w는 공백으로 나눈 단어 수다.
for f in en ko java json; do
  printf '%-5s 문자=%3s 바이트=%3s 단어=%2s\n' $f \
    "$(wc -m < samples/$f.txt | tr -d ' ')" \
    "$(wc -c < samples/$f.txt | tr -d ' ')" \
    "$(wc -w < samples/$f.txt | tr -d ' ')"
done

#글자 하나가 몇 바이트인지 16진수로 확인한다.
printf '환' | xxd
printf 'A' | xxd
```

macOS의 UTF-8 환경에서 실행한 결과는 다음과 같다.

```text
en    문자= 40 바이트= 40 단어= 7
ko    문자= 22 바이트= 56 단어= 6
java  문자= 60 바이트= 60 단어= 2
json  문자= 58 바이트= 58 단어= 1

00000000: ed99 98                                  ...
00000000: 41                                       A
```

영어 문장은 40글자와 40바이트로 같다. 한글 문장은 22글자지만 56바이트다. 한글 17자가 3바이트씩 51바이트를 사용하고, 공백 4개와 마침표가 5바이트를 사용한다.

`xxd` 결과에서 `환`은 `ed`, `99`, `98`의 3바이트로 나타난다. `A`는 `41` 한 바이트다.

Java 코드는 `wc -w`에서 두 단어로 계산되고 JSON은 한 단어로 계산된다. 공백만으로 단어를 세면 코드와 JSON의 실제 복잡도를 나타내지 못한다. 글자, 바이트, 단어는 서로 다른 잣대이며 토큰은 여기에 추가되는 또 하나의 잣대다.

# 실습 2: 작은 BPE 토크나이저 만들기

다음 예제는 주문 API에서 자주 볼 법한 단어 다섯 개와 등장 횟수로 작은 말뭉치를 만든다. 병합을 여섯 번 수행하고, 처음 보는 단어를 배운 규칙으로 나눈다.

실제 토크나이저는 훨씬 큰 말뭉치와 많은 병합 규칙을 사용한다.

Java 코드다.

```java
import java.util.*;

public class ToyBpe {
    public static void main(String[] args) {
        Map<String, Integer> corpus = new LinkedHashMap<>();
        corpus.put("order", 5);
        corpus.put("orders", 2);
        corpus.put("reorder", 1);
        corpus.put("refund", 3);
        corpus.put("refunds", 1);

        // 모든 단어를 글자 단위로 나누고 단어 끝에 "_"를 붙인다.
        Map<List<String>, Integer> words = new LinkedHashMap<>();
        corpus.forEach((word, count) -> {
            List<String> symbols = new ArrayList<>();
            for (char ch : word.toCharArray()) {
                symbols.add(String.valueOf(ch));
            }
            symbols.add("_");
            words.put(symbols, count);
        });

        List<String[]> merges = new ArrayList<>();

        // 가장 자주 붙어 나오는 두 조각을 하나로 합친다.
        for (int step = 1; step <= 6; step++) {
            Map<String, Integer> pairCounts = new HashMap<>();
            words.forEach((symbols, count) -> {
                for (int i = 0; i < symbols.size() - 1; i++) {
                    pairCounts.merge(
                        symbols.get(i) + " " + symbols.get(i + 1),
                        count,
                        Integer::sum
                    );
                }
            });

            String best = pairCounts.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed()
                    .thenComparing(Map.Entry.comparingByKey()))
                .findFirst()
                .orElseThrow()
                .getKey();

            String[] pair = best.split(" ");
            String merged = pair[0] + pair[1];
            merges.add(pair);

            Map<List<String>, Integer> next = new LinkedHashMap<>();
            words.forEach((symbols, count) ->
                next.put(applyMerge(symbols, pair[0], pair[1]), count)
            );
            words.clear();
            words.putAll(next);

            System.out.printf(
                "병합 %d: '%s' + '%s' -> '%s' (%d회)%n",
                step, pair[0], pair[1], merged, pairCounts.get(best)
            );
        }

        System.out.println("--- 병합 6번 뒤 단어별 조각 ---");
        words.forEach((symbols, count) ->
            System.out.println(String.join(" | ", symbols))
        );

        System.out.println("--- 처음 보는 단어 쪼개기 ---");
        for (String word : List.of("reorders", "refunded", "zorder")) {
            System.out.println(word + " -> " + String.join(" | ", encode(word, merges)));
        }
    }

    static List<String> applyMerge(List<String> symbols, String a, String b) {
        List<String> result = new ArrayList<>();
        for (int i = 0; i < symbols.size(); i++) {
            if (i < symbols.size() - 1
                && symbols.get(i).equals(a)
                && symbols.get(i + 1).equals(b)) {
                result.add(a + b);
                i++;
            } else {
                result.add(symbols.get(i));
            }
        }
        return result;
    }

    static List<String> encode(String word, List<String[]> merges) {
        List<String> symbols = new ArrayList<>();
        for (char ch : word.toCharArray()) {
            symbols.add(String.valueOf(ch));
        }
        symbols.add("_");

        for (String[] pair : merges) {
            symbols = applyMerge(symbols, pair[0], pair[1]);
        }
        return symbols;
    }
}
```

같은 계산을 Kotlin으로 옮기면 다음과 같다.

```kotlin
fun applyMerge(symbols: List<String>, a: String, b: String): List<String> {
    val result = mutableListOf<String>()
    var index = 0

    while (index < symbols.size) {
        if (index < symbols.size - 1
            && symbols[index] == a
            && symbols[index + 1] == b) {
            result += a + b
            index += 2
        } else {
            result += symbols[index]
            index += 1
        }
    }
    return result
}

fun split(word: String): List<String> = word.map { it.toString() } + "_"

fun main() {
    val corpus = linkedMapOf(
        "order" to 5,
        "orders" to 2,
        "reorder" to 1,
        "refund" to 3,
        "refunds" to 1
    )
    var words: Map<List<String>, Int> =
        corpus.entries.associate { (word, count) -> split(word) to count }
    val merges = mutableListOf<Pair<String, String>>()

    for (step in 1..6) {
        val pairCounts = mutableMapOf<Pair<String, String>, Int>()
        words.forEach { (symbols, count) ->
            symbols.zipWithNext().forEach { pair ->
                pairCounts[pair] = (pairCounts[pair] ?: 0) + count
            }
        }

        val best = pairCounts.entries
            .sortedWith(
                compareByDescending<Map.Entry<Pair<String, String>, Int>> { it.value }
                    .thenBy { "${it.key.first} ${it.key.second}" }
            )
            .first()

        val (a, b) = best.key
        merges += best.key
        words = words.entries.associate { (symbols, count) ->
            applyMerge(symbols, a, b) to count
        }
        println("병합 $step: '$a' + '$b' -> '${a + b}' (${best.value}회)")
    }

    println("--- 병합 6번 뒤 단어별 조각 ---")
    words.keys.forEach { println(it.joinToString(" | ")) }

    println("--- 처음 보는 단어 쪼개기 ---")
    for (word in listOf("reorders", "refunded", "zorder")) {
        val pieces = merges.fold(split(word)) { symbols, (a, b) ->
            applyMerge(symbols, a, b)
        }
        println("$word -> ${pieces.joinToString(" | ")}")
    }
}
```

두 코드의 실행 결과는 같다.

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

`d`와 `e`는 `order` 5회, `orders` 2회, `reorder` 1회에서 모두 붙어 나온다. 합계 8회이므로 첫 병합 대상으로 선택됐다. 같은 빈도의 쌍이 여러 개일 때는 결과를 항상 같게 만들기 위해 사전순으로 정했다.

네 번째 병합에서 `order`가 하나의 조각이 된다. 다섯 번째 병합의 `order_`는 단어 끝에 오는 `order`를 뜻한다. 끝 표시가 있어 `order`로 끝나는 경우와 뒤에 `s`가 붙는 경우를 구분할 수 있다.

`refund`는 덜 자주 나왔기 때문에 여섯 번의 병합 안에서는 `re` 외에 큰 조각을 얻지 못했다. 처음 보는 `reorders`, `refunded`, `zorder`도 기존 조각과 글자의 조합으로 표현할 수 있다. 단어의 글자 수가 비슷해도 이미 배운 큰 조각을 많이 포함할수록 필요한 토큰 수가 줄어드는 원리다.

# 실습 3: Token counting API 호출하기

다음은 공식 문서의 기본 예시다. API 키는 코드에 넣지 않고 `ANTHROPIC_API_KEY` 환경 변수로 전달한다.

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

공식 문서에 나온 응답은 다음과 같다.

```json
{ "input_tokens": 14 }
```

요청 본문은 Messages API와 같은 `model`, `system`, `messages` 구조를 사용한다. 실제로 보낼 요청과 같은 내용을 넣어야 의미 있는 값을 얻을 수 있다.

영어 단어는 여섯 개지만 결과는 14토큰이다. 메시지 구조와 시스템 최적화에 필요한 토큰이 포함될 수 있기 때문이다. 같은 공식 문서에서 날씨 도구 정의를 넣은 예제는 403토큰, 이미지를 넣은 예제는 1,028토큰으로 계산된다. 본문뿐 아니라 도구 정의와 이미지도 컨텍스트를 차지한다.

`anthropic-version`은 API 버전이다. 예제의 값은 2026년 12월 2일에 확인한 공식 문서의 값을 사용했다. 이후 코드를 작성할 때는 현재 공식 문서의 값을 다시 확인하는 편이 안전하다.

# 실습 4: 한국어, 영어, 코드, JSON 비교하기

실습 1에서 만든 네 파일을 모델별로 세면 언어와 형식의 차이를 직접 비교할 수 있다. 아주 짧은 기준 메시지의 토큰 수를 먼저 재고 각 결과에서 빼면, 메시지 구조에 공통으로 붙는 토큰의 영향을 줄일 수 있다.

```bash
#!/bin/bash
#count-samples.sh
#준비: export ANTHROPIC_API_KEY=...

count() {
  #$1은 모델 ID, $2는 사용자 메시지다.
  jq -n --arg model "$1" --arg text "$2" \
    '{model: $model, messages: [{role: "user", content: $text}]}' |
  curl -s https://api.anthropic.com/v1/messages/count_tokens \
    -H "x-api-key: $ANTHROPIC_API_KEY" \
    -H "content-type: application/json" \
    -H "anthropic-version: 2026-10-21" \
    -d @- | jq -r '.input_tokens'
}

for model in claude-opus-5-5 claude-haiku-4-5-20251001; do
  base=$(count "$model" ".")
  echo "== $model (기준 메시지 $base 토큰) =="

  for file in samples/en.txt samples/ko.txt samples/java.txt samples/json.txt; do
    total=$(count "$model" "$(cat "$file")")
    chars=$(wc -m < "$file" | tr -d ' ')
    echo "$(basename "$file" .txt) 문자=$chars 전체=$total 기준을_뺀_값=$((total - base))"
  done
done
```

API 키가 없는 환경에서는 숫자를 만들 수 없다. 측정하지 않은 수를 추정값으로 채우면 비교 자체가 의미를 잃는다. 실행 결과의 형식은 다음과 같다.

```text
== claude-opus-5-5 (기준 메시지 (측정값) 토큰) ==
en 문자=40 전체=(측정값) 기준을_뺀_값=(측정값)
ko 문자=22 전체=(측정값) 기준을_뺀_값=(측정값)
java 문자=60 전체=(측정값) 기준을_뺀_값=(측정값)
json 문자=58 전체=(측정값) 기준을_뺀_값=(측정값)
== claude-haiku-4-5-20251001 (기준 메시지 (측정값) 토큰) ==
en 문자=40 전체=(측정값) 기준을_뺀_값=(측정값)
ko 문자=22 전체=(측정값) 기준을_뺀_값=(측정값)
java 문자=60 전체=(측정값) 기준을_뺀_값=(측정값)
json 문자=58 전체=(측정값) 기준을_뺀_값=(측정값)
```

결과는 `기준을_뺀_값`끼리 비교한다. 영어와 한국어의 값은 이 모델에서 이 두 문장을 비교한 결과일 뿐이다. 문장 하나로 언어 전체를 일반화하면 안 된다. 실제 업무 문서 여러 개를 표본으로 사용해야 한다.

같은 파일의 두 모델 값을 비교하면 토크나이저 변경의 영향을 확인할 수 있다. 팀에 결과를 공유할 때는 모델 ID, 측정 날짜, 표본 글을 함께 남겨야 나중에 다시 비교할 수 있다.

코드와 JSON의 결과를 글자 수로 나누면 형식별 글자당 토큰 비율도 볼 수 있다. 같은 JSON 키를 수천 번 반복하는 작업이라면 키 이름과 구조의 반복이 토큰 사용량에 미치는 영향도 측정할 수 있다.

# 실습 5: Java와 Kotlin에서 토큰 세기

서버에서 긴 사용자 입력을 Claude에 보내기 전에 미리 정한 토큰 예산을 넘는지 확인할 수 있다. 다음 예제는 Anthropic Java SDK의 토큰 계산 기능을 사용한다.

Java 코드다.

```java
import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.models.messages.MessageCountTokensParams;
import com.anthropic.models.messages.MessageTokensCount;
import com.anthropic.models.Model;

public class InquiryTokenCheck {
    public static void main(String[] args) {
        AnthropicClient client = AnthropicOkHttpClient.fromEnv();

        MessageCountTokensParams params = MessageCountTokensParams.builder()
            .model(Model.CLAUDE_OPUS_5_5)
            .system("주문 API 고객 문의를 분류하는 도우미입니다.")
            .addUserMessage("어제 주문한 상품 중 하나만 취소하고 싶어요. 환불은 언제 되나요?")
            .build();

        MessageTokensCount count = client.messages().countTokens(params);
        System.out.println(count);
    }
}
```

같은 Java SDK를 Kotlin에서 호출할 수 있다.

```kotlin
import com.anthropic.client.AnthropicClient
import com.anthropic.client.okhttp.AnthropicOkHttpClient
import com.anthropic.models.Model
import com.anthropic.models.messages.MessageCountTokensParams
import com.anthropic.models.messages.MessageTokensCount

fun main() {
    val client: AnthropicClient = AnthropicOkHttpClient.fromEnv()

    val params = MessageCountTokensParams.builder()
        .model(Model.CLAUDE_OPUS_5_5)
        .system("주문 API 고객 문의를 분류하는 도우미입니다.")
        .addUserMessage("어제 주문한 상품 중 하나만 취소하고 싶어요. 환불은 언제 되나요?")
        .build()

    val count: MessageTokensCount = client.messages().countTokens(params)
    println(count)
}
```

두 예제는 API 키가 필요해 이 글에서는 실행하지 않았다. 응답 객체에는 `input_tokens` 값이 들어 있다.

실제 요청과 같은 모델, 시스템 프롬프트, 사용자 메시지, 도구 정의를 넣어야 값이 의미가 있다. 토큰 계산은 네트워크 요청을 한 번 더 만들고 분당 요청 수 제한도 사용한다. 모든 짧은 요청 앞에서 실행하기보다 입력 길이가 크게 달라질 수 있는 긴 대화나 첨부 파일을 처리할 때 사용하는 편이 낫다.

# 실무에서 사용하는 방법

- 문서 크기를 말할 때는 모델 ID와 토큰 수를 함께 적는다.
- 모델을 바꾸면 시스템 프롬프트, 도구 정의, 템플릿을 다시 센다.
- 같은 JSON 키나 지시문처럼 반복되는 부분을 먼저 줄인다.
- 토큰을 줄이려고 완료 조건이나 중요한 제약을 빼지 않는다. 재요청이 늘면 전체 토큰은 오히려 많아질 수 있다.
- 계산값은 입력을 보내기 전의 추정에 사용하고, 실제 사용량과 비용은 Messages API 응답의 `usage`로 확인한다.
- Claude Code에서는 `/context`로 컨텍스트 구성을 보고 `/usage`로 세션 사용량을 확인한다.

# 자주 생기는 문제

| 증상 | 원인 | 해결 방법 |
|---|---|---|
| 글자 수를 4로 나눈 값이 한국어 문서에서 크게 빗나간다. | 영어 기준 대략값을 다른 언어와 모델에 적용했다. | 사용할 모델로 Token counting API를 호출한다. |
| 이전 모델에서 들어가던 프롬프트가 새 모델에서 한도를 넘는다. | 모델과 함께 토크나이저가 바뀌었다. | 새 모델 ID로 전체 요청을 다시 센다. |
| 짧은 글 두 개의 차이가 예상보다 작다. | 메시지 구조와 시스템 최적화에 필요한 고정 토큰이 섞였다. | 짧은 기준 메시지를 먼저 재고 공통 값을 빼서 비교한다. |
| `invalid_request_error`가 발생한다. | 지원하지 않는 서버 도구, MCP 커넥터, URL 기반 이미지나 문서를 넣었다. | 이미지와 PDF는 base64로 넣고, 서버 도구와 MCP는 실제 응답의 `usage`를 확인한다. |
| 계산 결과와 실제 청구 토큰이 조금 다르다. | 토큰 계산은 추정값이고 청구되지 않는 시스템 토큰이 포함될 수 있다. | 실제 응답의 `usage` 값을 기준으로 정산한다. |
| `cache_control`을 넣어도 수가 줄지 않는다. | 토큰 계산에는 프롬프트 캐싱이 적용되지 않는다. | 캐싱 효과는 실제 메시지 생성 응답에서 확인한다. |
| `wc -w` 결과로 코드 크기를 판단하기 어렵다. | 공백이 적은 코드와 JSON에서는 단어 수가 의미 단위를 나타내지 못한다. | 대상 모델의 토큰 수로 측정한다. |

# 이해 확인

1. 토큰은 무엇에 대응할 수 있는가?
   - 단어, 서브워드, 글자, 바이트에 대응할 수 있다. 모델과 언어에 따라 경계가 달라진다.
2. 한국어 문장이 22글자인데 56바이트인 이유는 무엇인가?
   - UTF-8에서 한글 음절 하나가 3바이트이기 때문이다. 한글 17자는 51바이트이고 공백 4개와 마침표가 5바이트다.
3. 작은 BPE 예제에서 `order`는 하나의 조각이 되고 `refund`는 여러 조각으로 남은 이유는 무엇인가?
   - BPE는 말뭉치에서 자주 붙어 나온 쌍부터 합친다. `order`가 포함된 문자열의 빈도가 더 높아 제한된 여섯 번의 병합 안에서 먼저 큰 조각이 됐다.
4. 서브워드가 단어 단위보다 나은 점은 무엇인가?
   - 처음 보는 단어도 이미 아는 작은 조각의 조합으로 표현할 수 있다.
5. 서브워드가 글자 단위보다 나은 점은 무엇인가?
   - 흔한 문자열을 큰 조각으로 묶어 같은 글을 더 적은 토큰으로 표현할 수 있다.
6. 이전 모델에서 센 12만 토큰을 새 모델의 비용 계산에 그대로 사용해도 되는가?
   - 안 된다. 토크나이저가 바뀌면 같은 입력의 토큰 수도 달라질 수 있으므로 새 모델 ID로 다시 세야 한다.
7. Token counting API의 결과는 실제 청구량과 항상 같은가?
   - 아니다. 결과는 추정값이며 청구되지 않는 시스템 토큰이 포함될 수 있다. 실제 사용량은 메시지 응답의 `usage`로 확인한다.
8. Token counting API는 무료이므로 제한 없이 호출할 수 있는가?
   - 아니다. 호출 비용은 없지만 사용 등급에 따른 분당 요청 수 제한이 있다.

# 정리

- 토큰은 모델이 글을 처리하는 가장 작은 단위다. 단어, 서브워드, 글자, 바이트가 될 수 있다.
- 토크나이저는 글을 토큰 ID로 바꾸고, 출력 토큰 ID를 다시 글로 되돌린다.
- 글자 수, 바이트 수, 단어 수, 토큰 수는 서로 다른 값이다.
- 서브워드는 흔한 문자열을 크게, 드문 문자열을 작게 나누어 효율과 표현 가능성 사이의 균형을 잡는다.
- BPE는 가장 자주 붙는 두 조각을 합치는 과정을 반복해 서브워드 어휘를 만든다.
- 한국어, 영어, 코드, JSON의 토큰 수 차이는 사용할 모델과 실제 표본으로 측정해야 한다.
- 모델을 바꾸면 토크나이저도 달라질 수 있으므로 토큰 수를 다시 세야 한다.
- Token counting API는 메시지를 보내기 전에 입력 토큰을 추정하는 공식 방법이다.

다음 글에서는 입력 토큰, 출력 토큰, 추론 토큰이 어떻게 다르고, 이 토큰들이 컨텍스트 창을 어떻게 나누어 사용하는지 살펴본다.

# 용어 정의

- **토큰(token)** — 모델이 글을 처리하는 가장 작은 단위다. 단어, 서브워드, 글자, 바이트에 대응할 수 있다.
- **토크나이저(tokenizer)** — 글을 토큰으로 나누고 토큰 ID를 붙이며, 토큰 ID를 다시 글로 되돌리는 도구다.
- **토큰 ID(token ID)** — 토크나이저의 어휘에서 토큰을 식별하는 정수다. 번호 자체가 뜻을 담는 것은 아니다.
- **서브워드(subword)** — 단어보다 작은 문자열 조각이다. 흔한 문자열은 큰 조각으로, 드문 문자열은 여러 작은 조각으로 표현될 수 있다.
- **BPE(Byte Pair Encoding)** — 가장 자주 붙는 두 조각을 합치는 작업을 반복해 서브워드 어휘와 병합 규칙을 만드는 방법이다.
- **말뭉치(corpus)** — 토크나이저나 모델을 학습시키는 데 사용하는 많은 글의 모음이다.
- **병합 규칙(merge rule)** — 두 조각이 붙어 있을 때 하나의 새 조각으로 합치도록 기록한 규칙이다.
- **어휘(vocabulary)** — 토크나이저가 사용할 수 있는 토큰 조각과 ID의 전체 목록이다.
- **인코딩(encoding)** — 글을 토큰으로 나누고 토큰 ID 배열로 바꾸는 과정이다.
- **디코딩(decoding)** — 토큰 ID 배열을 사람이 읽을 수 있는 글로 되돌리는 과정이다.
- **유니코드(Unicode)** — 세계 여러 글자에 고유한 번호를 붙인 국제 표준이다.
- **UTF-8** — 유니코드 번호를 1~4바이트의 배열로 표현하는 문자 인코딩 방식이다.
- **바이트(byte)** — 0부터 255까지의 값을 담는 컴퓨터 저장의 기본 단위다. 8비트로 이루어진다.
- **비트(bit)** — 0 또는 1을 나타내는 가장 작은 정보 단위다.
- **컨텍스트 창(context window)** — 한 번의 요청에서 모델이 참고할 수 있는 입력과 출력의 전체 범위다. 크기는 토큰으로 정한다.
- **context rot** — 컨텍스트가 길어질수록 모델이 필요한 정보를 정확히 찾아 사용하는 능력이 떨어지는 현상을 가리킨다.
- **Token counting API** — 메시지를 생성하기 전에 입력 토큰 수를 추정하는 Anthropic API다.
- **시스템 프롬프트(system prompt)** — 대화 전체에 적용할 역할과 규칙을 사용자 메시지와 별도로 전달하는 입력이다.
- **프롬프트 캐싱(prompt caching)** — 반복되는 입력 앞부분의 처리 결과를 재사용해 비용과 지연 시간을 줄이는 기능이다.
- **서버 도구(server tool)** — 사용자 프로그램이 아니라 Anthropic 서버에서 실행되는 도구다.
- **MCP(Model Context Protocol)** — AI 애플리케이션이 외부 도구와 데이터에 연결하는 방식을 표준화한 규약이다.
- **RPM(Requests Per Minute)** — 1분 동안 보낼 수 있는 요청 수의 제한이다.
- **base64** — 바이너리 데이터를 JSON 같은 텍스트 형식 안에 넣을 수 있도록 문자열로 바꾸는 표현 방식이다.
- **API 키(API key)** — API를 호출하는 사용자나 조직을 식별하는 비밀 문자열이다.
- **환경 변수(environment variable)** — 운영체제가 프로그램에 전달하는 이름과 값의 쌍이다.
- **JSON(JavaScript Object Notation)** — 중괄호, 대괄호, 따옴표, 쌍점으로 키와 값을 표현하는 데이터 형식이다.
- **curl** — 명령줄에서 HTTP 요청을 보내고 응답을 받는 도구다.
- **jq** — 명령줄에서 JSON을 만들고 읽고 변환하는 도구다.
- **SDK(Software Development Kit)** — 특정 서비스를 코드에서 쉽게 사용하도록 제공하는 라이브러리 묶음이다.
- **낙타 표기(camelCase)** — 띄어쓰기 없이 다음 단어의 첫 글자를 대문자로 이어 쓰는 이름 규칙이다.
- **임베딩(embedding)** — 토큰을 모델이 계산할 수 있는 숫자 벡터로 바꾼 값이다.

# 참고 자료

- [Claude 공식 문서, Glossary](https://platform.claude.com/docs/en/about-claude/glossary)
- [Claude 공식 문서, Token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting)
- [Claude 공식 문서, Models overview](https://platform.claude.com/docs/en/models/overview)
- [Claude Code 공식 문서, Manage costs effectively](https://code.claude.com/docs/en/costs)
- [Sennrich, Haddow, Birch, Neural Machine Translation of Rare Words with Subword Units](https://arxiv.org/abs/1508.07909)
