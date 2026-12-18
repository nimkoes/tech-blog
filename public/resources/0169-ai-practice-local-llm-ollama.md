---
title: '로컬 LLM: Ollama로 모델 띄우기'
description: >-
  로컬 LLM 을 언제 쓰고 어떤 한계가 있는지, 양자화와 모델 크기를 어떻게 어림하는지 정리한다. Ollama 로 작은 모델을 띄워 대화하고 HTTP API 세 가지로 불러 본다.
publishedAt: '2026-12-19'
updatedAt: '2026-12-19'
tags:
  - 'AI'
  - 'LLM'
  - 'Ollama'
  - 'Local LLM'
status: published
reviewedAt: '2026-12-19'
sources:
  - 'https://docs.ollama.com/quickstart.md'
  - 'https://docs.ollama.com/cli.md'
  - 'https://docs.ollama.com/api/introduction.md'
  - 'https://docs.ollama.com/api/openai-compatibility.md'
  - 'https://docs.ollama.com/api/anthropic-compatibility.md'
  - 'https://docs.ollama.com/integrations/claude-code.md'
  - 'https://docs.ollama.com/context-length.md'
  - 'https://docs.ollama.com/faq.md'
  - 'https://docs.ollama.com/macos.md'
  - 'https://docs.ollama.com/import.md'
  - 'https://github.com/ollama/ollama'
  - 'https://ollama.com/library/gemma3'
  - 'https://code.claude.com/docs/en/llm-gateway.md'
---
# 로컬 LLM: Ollama로 모델 띄우기

> AI 실무 학습 16 / 17, 파트 4. 확장, 로컬 LLM, RAG

## 0. 한눈에 보기

- **로컬 LLM** 은 내 컴퓨터에서 직접 돌리는 모델이다. 요청이 `localhost` 안에서 끝나므로 사내 정보를 밖으로 보내지 않고, 토큰당 요금이 없다. 대신 작은 모델만 돌릴 수 있고 품질이 낮다.
- 모델 크기는 "파라미터 수 × 숫자 하나의 크기" 로 어림한다. **양자화**로 숫자 하나의 크기를 줄여 같은 메모리에 더 큰 모델을 넣는다.
- Ollama 는 모델 받기(`ollama pull`), 대화(`ollama run`), HTTP 서버(포트 11434)를 한 프로그램으로 준다. 서버는 Ollama API, OpenAI 호환 API, Anthropic 호환 API 세 가지로 부를 수 있다.
- Ollama 문서는 Claude Code 를 로컬 모델에 연결하는 방법(`ollama launch claude`)을 안내한다. 반면 Claude Code 문서는 Claude 가 아닌 모델로 연결하는 경로를 지원하지 않는다고 적었다. 두 문서의 범위를 구분해서 쓴다.
- 로컬 모델은 Claude 의 대체품이 아니라 보완 수단이다. 민감한 글 요약, 대량 분류, [17회차](/tech-blog/post/0170-ai-practice-rag-local-basics/)의 임베딩처럼 "작은 모델로 충분한 일" 에 맡긴다.

## 1. 핵심 개념

### 1.1 로컬 LLM 은 무엇이고 언제 쓰나

지금까지 쓴 Claude 는 Anthropic 서버에서 돈다. 요청마다 글이 네트워크를 건너가고, 쓴 토큰만큼 요금이 나온다. **로컬 LLM**(local LLM: 외부 서비스에 보내지 않고 내 컴퓨터의 메모리와 GPU 로 직접 실행하는 언어 모델)은 구조를 뒤집는다. 모델 파일을 내 디스크에 받아 두고 내 컴퓨터가 추론([01회차](/tech-blog/post/0154-ai-practice-ai-llm-model-basics/))한다.

언제 쓸까. 네 가지 이유가 있다.

| 이유 | 로컬 LLM 이 주는 것 | 확인할 점 |
|---|---|---|
| 비용 | 토큰당 요금이 없다 | 대신 컴퓨터 자원과 전기를 쓴다. 품질이 낮아 재시도가 늘면 시간이 든다 |
| 사내 정보 | 요청이 `localhost` 안에서 끝난다. 서버는 기본으로 `127.0.0.1` 에 묶인다 | 모델 이름에 `:cloud` 가 붙으면 Ollama 서버에서 실행된다. 민감한 글에는 쓰지 않는다 |
| 오프라인 | 모델을 받은 뒤 요청이 내 컴퓨터로만 간다 | 모델을 받을 때는 네트워크가 필요하다 |
| 지연 | 네트워크 왕복이 없다 | 첫 호출은 모델을 메모리에 올리느라 느리다. 속도는 하드웨어에 좌우된다 |

쓰지 말아야 할 때도 분명하다. 로컬에서 돌아가는 모델은 Claude 같은 최신 모델보다 훨씬 작다. 작은 모델은 어려운 추론, 긴 코드 수정, 사실 확인에서 약하다. 2절 실습의 1B 모델은 한국 수도 질문에는 맞게 답했다. [17회차](/tech-blog/post/0170-ai-practice-rag-local-basics/) 실습에서는 자료 없이 사내 규정을 묻자 출처 링크까지 붙인 일반론으로 답했다.

```mermaid
flowchart LR
    APP["내 프로그램<br/>curl, Python, Claude Code"] -->|"HTTP 요청"| SRV["Ollama 서버<br/>localhost:11434"]
    CLI["ollama 명령<br/>pull, run, ls, ps"] --> SRV
    SRV --> FILE["모델 파일<br/>~/.ollama/models"]
    SRV --> HW["내 컴퓨터의 메모리와 GPU<br/>모델을 올려 추론"]
    SRV -.->|"모델 이름이 :cloud 일 때만"| CLOUD["Ollama 클라우드 서버"]
```

다이어그램 설명: 모든 요청은 내 컴퓨터의 Ollama 서버 하나로 모인다. 서버가 모델 파일을 메모리에 올려 계산한다. 점선은 클라우드 모델을 고른 경우다. 이때만 글이 내 컴퓨터 밖으로 나간다.

### 1.2 모델 크기와 메모리, 양자화

로컬에서 가장 먼저 부딪히는 제약은 메모리다. 모델이 메모리에 들어가지 않으면 돌릴 수 없다. 크기는 두 숫자로 어림한다.

> 모델 파일 크기 ≈ 파라미터 수 × 파라미터 하나가 차지하는 바이트

파라미터([01회차](/tech-blog/post/0154-ai-practice-ai-llm-model-basics/))는 모델 안의 숫자다. 숫자 하나를 16비트(2바이트)로 저장하면 10억 개에 약 2GB 가 든다. **양자화**(quantization: 파라미터를 더 적은 비트로 저장해 파일과 메모리를 줄이는 방법. 정밀도를 조금 내주고 크기를 얻는다)는 숫자 하나의 크기를 줄여 파일 크기를 낮춘다. 실제로 받은 두 모델에서 확인했다.

| 모델 | 파라미터 수 | 저장 방식 | 파일 크기 | 계산 |
|---|---|---|---|---|
| embeddinggemma | 약 3.08억 | BF16(16비트) | 621MB | 3.08억 × 2바이트 = 약 615MB |
| gemma3:1b | 약 10억 | Q4_K_M | 806MB | 16비트였다면 약 2GB |

`Q4_K_M` 은 양자화 방식 이름이다. 4비트급 저장 방식을 뜻하며, 파일 전체의 평균은 정확히 4비트가 아니다. gemma3:1b 는 806MB 를 10억 개로 나누면 파라미터당 약 6.4비트다. 실제 크기는 이름에서 계산하지 않고 `ollama ls` 와 `ollama show` 로 확인한다.

모델 파일 말고도 메모리가 든다. **컨텍스트 길이**(context length: 모델이 한 번에 메모리에 들고 처리하는 토큰 수의 한도. [03회차](/tech-blog/post/0156-ai-practice-token-context-window-cost/)에서 다룬다)를 늘릴수록 메모리가 더 필요하다. Ollama 문서는 사용할 수 있는 VRAM(그래픽 메모리. Apple Silicon 은 통합 메모리)이 24GiB 미만이면 기본 컨텍스트 길이를 4k 토큰으로 잡는다고 적었다. 에이전트나 코딩 도구에는 64000 토큰 이상을 권한다. 컨텍스트가 길수록 메모리가 더 든다는 점 때문에 기본값이 작다.

Ollama 라이브러리의 gemma3 크기 표(2026-12-19 확인)로 모델 크기별 감을 잡는다.

| 태그 | 파일 크기 | 컨텍스트 창 |
|---|---|---|
| gemma3:270m | 292MB | 32K |
| gemma3:1b | 806MB | 32K |
| gemma3:4b | 3.4GB | 128K |
| gemma3:12b | 8.2GB | 128K |
| gemma3:27b | 17GB | 128K |

Ollama Quickstart 는 7.2GB 모델에 8GB 의 VRAM 또는 Mac 의 통합 메모리를 권한다. VRAM 이 부족하면 시스템 RAM 을 쓰지만 응답이 느려질 수 있다고도 적었다. 파일 크기보다 여유 메모리가 더 커야 한다는 뜻이다. 모델이 GPU 에 다 올라갔는지는 `ollama ps` 의 `PROCESSOR` 열(예: `100% GPU`)로 확인한다.

### 1.3 Ollama 의 구성

**Ollama**(오픈소스 로컬 모델 실행 도구: 모델을 받아 관리하고, 터미널 대화와 HTTP 서버를 함께 제공하는 프로그램)는 세 부분으로 이루어진다.

| 부분 | 하는 일 |
|---|---|
| 서버 | 모델을 메모리에 올리고 HTTP 요청을 처리한다. 포트 11434. 기본으로 `127.0.0.1` 에만 연다 |
| `ollama` 명령 | 서버에 일을 시키는 창구. 받기, 대화, 목록, 삭제 |
| 모델 저장소 | macOS 는 `~/.ollama/models`. `OLLAMA_MODELS` 환경 변수로 위치를 바꾼다 |

설치는 Ollama 문서와 저장소 README 를 따른다. macOS 는 앱을 내려받거나 `curl -fsSL https://ollama.com/install.sh | sh` 를 쓴다. macOS 문서의 요구 사항은 macOS Sonoma(14) 이상이다. Apple M 시리즈는 CPU 와 GPU 를 모두 쓴다. 앱을 연 환경이라면 서버가 이미 켜져 있을 수 있다. 꺼져 있으면 `ollama serve` 로 서버를 직접 띄운다. 이번 실습 환경은 서버가 꺼져 있어서 `ollama serve` 를 백그라운드로 띄워 썼다.

모델 이름은 `이름:태그` 형식이다. 태그가 크기나 변형을 가리킨다. 태그를 생략하면 `latest` 로 받는다. 같은 `gemma3` 라도 `gemma3:1b` 는 806MB 이고 `gemma3:latest` 는 3.4GB 다. 받기 전에 태그를 확인한다.

자주 쓰는 명령은 아래와 같다.

| 명령 | 하는 일 |
|---|---|
| `ollama pull <모델>` | 모델을 내려받는다 |
| `ollama run <모델> "질문"` | 질문 하나에 답하고 끝낸다. 질문 없이 쓰면 대화 화면이 열린다 |
| `ollama ls` | 내려받은 모델 목록과 크기 |
| `ollama ps` | 지금 메모리에 올라간 모델, 크기, 컨텍스트 길이, 언제 내려가는지 |
| `ollama show <모델>` | 파라미터 수, 컨텍스트 길이, 양자화, 기능(completion, embedding 등) |
| `ollama stop <모델>` | 메모리에서 바로 내린다. 기본은 마지막 사용 5분 뒤에 내려간다 |
| `ollama rm <모델>` | 디스크에서 지운다 |
| `ollama serve` | 서버를 직접 띄운다 |
| `ollama launch claude` | Claude Code 를 Ollama 모델로 띄운다 (1.5절) |

### 1.4 로컬 HTTP API 세 가지

서버가 열려 있으면 어떤 프로그램에서든 HTTP 로 모델을 부를 수 있다. Ollama 문서의 Introduction 은 같은 서버가 세 가지 형식을 받는다고 적었다.

| API | 로컬 주소 | 요청 모양 | 어디에 쓰나 |
|---|---|---|---|
| Ollama API | `http://localhost:11434/api/chat`, `/api/embed` | `model`, `messages`, `stream` | Ollama 만의 기능. 임베딩([17회차](/tech-blog/post/0170-ai-practice-rag-local-basics/)) |
| OpenAI 호환 | `http://localhost:11434/v1/chat/completions` | OpenAI 요청 형식 | OpenAI 클라이언트를 쓰는 기존 코드 |
| Anthropic 호환 | `http://localhost:11434` (클라이언트가 `/v1/messages` 를 붙인다) | Anthropic Messages 형식 | Anthropic 클라이언트와 도구 |

세 형식은 모두 **무상태**([01회차](/tech-blog/post/0154-ai-practice-ai-llm-model-basics/))다. 모델은 요청 사이에 기억하지 않으므로 `messages` 배열에 대화 기록을 직접 담아 보낸다. Ollama 문서도 Responses 요청이 무상태여서 `previous_response_id` 를 지원하지 않는다고 적었다.

로컬 서버는 API 키를 검사하지 않는다. 클라이언트 라이브러리가 키 값을 요구하면 `ollama` 같은 아무 문자열을 넣는다. 문서는 "required but ignored" 라고 적었다. 인증이 없으므로 서버 주소를 `OLLAMA_HOST=0.0.0.0` 처럼 바꿔 바깥에 열 때는 신중해야 한다. 다른 사람이 키 없이 내 컴퓨터의 모델을 쓸 수 있게 된다.

Anthropic 호환 API 는 Anthropic Messages API 의 일부만 지원한다. 문서의 지원하지 않는 기능 표는 아래와 같다.

| 지원하지 않는 기능 | 뜻 |
|---|---|
| `/v1/messages/count_tokens` | 토큰 세기 엔드포인트 |
| `tool_choice` | 특정 도구 사용을 강제하거나 막는 옵션 |
| `metadata` | 요청 메타데이터 |
| 프롬프트 캐싱 | `cache_control` 블록. 캐싱은 [11회차](/tech-blog/post/0164-ai-practice-prompt-caching/)에서 다룬다 |
| Batches API, Citations, PDF | 비동기 일괄 처리, 인용 블록, PDF 문서 블록 |

토큰 수도 달라진다. 문서는 토큰 수가 "사용하는 모델의 토크나이저에 근거한 근사치" 라고 적었다. Claude 의 토큰 계산([03회차](/tech-blog/post/0156-ai-practice-token-context-window-cost/))과 숫자가 같지 않다.

### 1.5 Claude Code 와 함께 쓰는 방법

로컬 모델을 Claude Code 에 붙이는 방법은 문서에 따라 두 갈래로 나뉜다. 어느 문서의 말인지 구분해서 읽는다.

**Ollama 문서의 안내** (Claude Code 페이지, Anthropic compatibility 페이지)

Ollama 의 Claude Code 문서에 다음 문장이 있다.

> "Ollama connects Claude Code to local and cloud models through its Anthropic-compatible API."

> 풀이: Ollama 는 Anthropic 호환 API 를 통해 Claude Code 를 로컬 모델과 클라우드 모델에 연결한다.

| 방법 | 명령 |
|---|---|
| 한 줄로 실행 | `ollama launch claude` (모델을 고르는 화면이 뜬다. `--model` 로 지정) |
| 환경 변수로 직접 | `ANTHROPIC_AUTH_TOKEN=ollama`, `ANTHROPIC_API_KEY=""`, `ANTHROPIC_BASE_URL=http://localhost:11434` 를 정하고 `claude --model <모델>` |

문서는 모델이 도구 호출(tool calling)을 지원해야 한다고 적었다. 큰 저장소에는 컨텍스트 길이를 64k 이상으로 정하라고도 권한다. 1.2절에서 본 기본값은 4k 다. `OLLAMA_CONTEXT_LENGTH=64000 ollama serve` 처럼 서버를 띄울 때 정한다. 문서는 `ollama launch claude --model <모델> --yes -- -p "질문"` 처럼 `-p` 로 비대화 실행도 안내한다.

**Claude Code 문서의 입장** (Other LLM gateways 페이지)

> "Anthropic doesn't endorse, maintain, or audit third-party gateway products, and doesn't support routing Claude Code to non-Claude models through any gateway."

> 풀이: Anthropic 은 서드파티 게이트웨이 제품을 보증, 유지, 감사하지 않는다. 게이트웨이를 거쳐 Claude Code 를 Claude 가 아닌 모델로 연결하는 일도 지원하지 않는다.

정리하면 Ollama 쪽은 연결 방법을 안내하고, Anthropic 쪽은 Claude 가 아닌 모델로의 연결을 지원하지 않는다고 밝혔다. 이번 회차에서 Claude Code 를 로컬 모델에 붙이는 실습은 하지 않았다. 직접 실행해 확인하지 않은 내용이므로 "된다" 고 쓰지 않는다. 실험하려면 공식 지원이 아님을 알고, 환경 변수를 터미널 세션 안에서만 정하며, 설정 파일은 건드리지 않는다.

연결해도 격차가 남는다. [01회차](/tech-blog/post/0154-ai-practice-ai-llm-model-basics/)의 하네스 설명대로 Claude Code 는 요청마다 시스템 프롬프트와 대화 전체를 보낸다. 컨텍스트가 4k 로 작으면 담기지 않는다. 모델이 도구 호출을 못 하면 파일 읽기와 수정도 못 한다. Anthropic 호환 API 는 프롬프트 캐싱을 지원하지 않으므로 [11회차](/tech-blog/post/0164-ai-practice-prompt-caching/)의 절감도 얻지 못한다.

**Claude 는 그대로 두고 로컬 모델을 도구로 붙이는 방법**

Claude Code 의 모델은 Claude 로 두고, 로컬 모델을 MCP 서버([14회차](/tech-blog/post/0167-ai-practice-mcp-connect-and-build/))의 도구로 붙이는 설계도 가능하다. 예를 들어 "로그를 로컬 모델로 요약해서 돌려주는 도구" 를 MCP 서버가 `localhost:11434` 를 불러 구현한다. 민감한 원문은 로컬 모델만 보고, Claude 는 요약만 받는다. 이 설계는 직접 구현해 실행하지 않았다. [14회차](/tech-blog/post/0167-ai-practice-mcp-connect-and-build/)의 MCP 서버 만들기 절차를 그대로 쓸 수 있다는 점만 밝힌다.

## 2. 실습

### 실습 1. 작은 모델을 받아 세 가지 방법으로 부르기

**해결할 문제**: 모델을 내 컴퓨터에 받고, CLI 와 세 가지 HTTP API 로 같은 모델을 부른다. 메모리에 어떻게 올라가는지도 본다.

실습 환경은 Apple M2 Pro, 메모리 16GB, Ollama 0.31.1 이다. 서버가 꺼져 있어서 직접 띄웠다. 모델은 가장 작은 쪽을 골랐다. 생성 모델은 `gemma3:1b`(806MB), 임베딩 모델은 `embeddinggemma`(621MB)다. 임베딩 모델은 [17회차](/tech-blog/post/0170-ai-practice-rag-local-basics/)에서 쓴다.

```bash
# 1. 서버를 백그라운드로 띄운다 (앱으로 설치했다면 이미 켜져 있다)
ollama serve > serve.log 2>&1 &
curl -s localhost:11434            # 서버 확인
curl -s localhost:11434/api/version

# 2. 모델 받기와 정보 보기
ollama pull gemma3:1b
ollama pull embeddinggemma
ollama ls
ollama show gemma3:1b
```

**실행 결과** (2026-12-19, macOS, Apple M2 Pro 16GB, Ollama 0.31.1. 받는 속도는 네트워크에 따라 다르다)

```text
Ollama is running
{"version":"0.31.1"}

NAME                     ID              SIZE
embeddinggemma:latest    85462619ee72    621 MB
gemma3:1b                97558784bdc9    806 MB

  Model
    architecture        gemma3
    parameters          999.89M
    context length      32768
    embedding length    1152
    quantization        Q4_K_M
  Capabilities
    completion
```

`ollama ls` 에는 이전에 받아 둔 다른 모델도 보였다. 위에는 이번에 받은 두 모델만 옮겼다. `ollama show` 가 1.2절의 숫자를 확인해 준다. 파라미터 약 10억, 양자화 Q4_K_M, 모델이 지원하는 컨텍스트 길이 32768 토큰이다. 서버가 실제로 잡는 길이는 아래 `ollama ps` 에서 다르게 나온다.

다음 명령은 CLI, Ollama API, OpenAI 호환 API, Anthropic 호환 API 로 같은 모델을 부른다. 마지막에 메모리 상태를 본다.

```bash
# 3. CLI
ollama run gemma3:1b "한국의 수도를 한 문장으로 알려줘."

# 4. Ollama API: stream 을 끄면 JSON 하나로 돌아온다
curl -s localhost:11434/api/chat -d '{
  "model":"gemma3:1b","stream":false,"options":{"temperature":0},
  "messages":[{"role":"user","content":"1부터 3까지 세어 줘. 숫자만."}]}'

# 5. OpenAI 호환 API
curl -s localhost:11434/v1/chat/completions -H "Content-Type: application/json" -d '{
  "model":"gemma3:1b","temperature":0,
  "messages":[{"role":"user","content":"Say hello in one short sentence."}]}'

# 6. Anthropic 호환 API: 키는 아무 값이나 된다
curl -s localhost:11434/v1/messages -H "Content-Type: application/json" \
  -H "x-api-key: ollama" -H "anthropic-version: 2023-06-01" -d '{
  "model":"gemma3:1b","max_tokens":100,
  "messages":[{"role":"user","content":"Say hello in one short sentence."}]}'

# 7. 메모리에 올라간 모델
ollama ps
```

**실행 결과** (같은 환경. 생성 결과는 실행마다 다를 수 있다. 응답 JSON 은 필요한 필드만 옮겼다)

```text
# 3. ollama run (명령 전체 약 2.5초, 첫 호출이라 모델 로딩 포함)
서울은 대한민국 수도입니다.

# 4. /api/chat
message.content = "1, 2, 3"
done_reason = stop, prompt_eval_count = 22, eval_count = 8

# 5. /v1/chat/completions
choices[0].message.content = "Hello there!"   (끝에 이모지가 하나 붙었으나 뺐다)
usage = {prompt_tokens: 16, completion_tokens: 5, total_tokens: 21}

# 6. /v1/messages
{"type":"message","role":"assistant","model":"gemma3:1b",
 "content":[{"type":"text","text":"Hello there!"}],
 "stop_reason":"end_turn",
 "usage":{"input_tokens":16,"output_tokens":5}}

# 7. ollama ps
NAME         SIZE      PROCESSOR    CONTEXT    UNTIL
gemma3:1b    883 MB    100% GPU     4096       4 minutes from now
```

실습을 마치고 직접 띄운 서버 프로세스를 종료했다(`kill`). 종료 뒤 `curl localhost:11434` 는 연결에 실패했다. 받은 모델은 지우지 않았다.

**결과 해석**

- 세 API 는 같은 모델의 같은 답을 돌려준다. 응답 모양만 다르다. 답의 위치가 다르다.
  - Ollama API: `message.content`
  - OpenAI 형식: `choices[0].message.content`
  - Anthropic 형식: `content[0].text`
- 4번과 5번의 토큰 수는 응답에 들어 있다(`prompt_eval_count` 와 `eval_count`, `usage`). 요금이 없어도 토큰 수는 컨텍스트 한도를 지키는 데 필요하다. [03회차](/tech-blog/post/0156-ai-practice-token-context-window-cost/)에서 다룬 입력과 출력 토큰 구분이 같다.
- `ollama ps` 의 `SIZE` 는 883MB 다. 파일 크기 806MB 보다 크다. 컨텍스트를 담는 메모리가 더해졌기 때문이다. `PROCESSOR` 가 `100% GPU` 이므로 모델 전체가 GPU(Apple Silicon 의 통합 메모리)에 올라갔다.
- `CONTEXT` 가 4096 이다. 모델이 지원하는 32768 이 아니다. 1.2절에서 본 기본값(VRAM 24GiB 미만이면 4k)과 맞는다. 긴 글을 넣으려면 서버를 띄울 때 `OLLAMA_CONTEXT_LENGTH` 로 늘린다.
- `UNTIL` 은 모델이 메모리에 머무는 시간이다. 기본은 마지막 사용 5분 뒤에 내려간다. API 에서는 `keep_alive` 로, 서버 전체는 `OLLAMA_KEEP_ALIVE` 로 바꾼다.

## 3. 실무 요령과 자주 하는 실수

로컬 모델과 Claude 중 무엇을 쓸지는 일의 성격으로 정한다.

```mermaid
flowchart TD
    A["맡길 일"] --> B{"원문을 외부 서비스에<br/>보낼 수 없는가"}
    B -->|"예"| C["로컬 모델<br/>:cloud 모델은 제외"]
    B -->|"아니오"| D{"어려운 추론이나<br/>긴 코드 수정인가"}
    D -->|"예"| E["Claude 같은 큰 모델"]
    D -->|"아니오"| F{"대량이라 토큰 요금이<br/>부담인가"}
    F -->|"예"| G["로컬 모델로 먼저 시험<br/>결과를 표본 검사"]
    F -->|"아니오"| H["쓰던 도구 그대로"]
    C --> I["결과 검증 단계를 둔다"]
    G --> I
```

다이어그램 설명: 첫 질문은 데이터가 밖으로 나갈 수 있는지다. 보낼 수 없으면 품질이 낮아도 로컬이 유일한 선택이므로 검증 단계를 반드시 둔다. 어려운 일은 큰 모델에 맡긴다.

| 증상 | 원인 | 해결 |
|---|---|---|
| `curl` 이 `Connection refused` 로 실패한다 | 서버가 꺼져 있다 | `ollama serve` 를 띄우거나 앱을 연다. `curl localhost:11434` 가 "Ollama is running" 을 돌려주는지 본다 |
| 모델을 받았는데 응답이 너무 느리다 | 모델이 메모리보다 커서 일부가 CPU 로 넘어갔다 | `ollama ps` 의 `PROCESSOR` 를 본다. 더 작은 모델이나 더 작은 태그를 쓴다 |
| 긴 문서를 넣었는데 앞부분을 잊은 듯 답한다 | 기본 컨텍스트가 4k 토큰이다. 넘치는 부분은 모델이 보지 못한다 | `OLLAMA_CONTEXT_LENGTH` 를 늘려 서버를 다시 띄운다. 늘리면 메모리가 더 든다 |
| 모델을 지웠는데 디스크가 그대로다 | `ollama rm` 을 하지 않았다. 모델은 `~/.ollama/models` 에 남는다 | `ollama ls` 로 목록을 보고 필요 없는 모델을 `ollama rm` 한다 |
| 사내 문서를 로컬이라 믿고 `:cloud` 모델에 보냈다 | 클라우드 모델은 Ollama 서버에서 실행된다 | 민감한 일에는 `:cloud` 가 붙지 않은 모델만 쓴다 |
| `OLLAMA_HOST=0.0.0.0` 으로 열었더니 다른 컴퓨터에서도 접속된다 | 로컬 서버는 API 키를 검사하지 않는다 | 필요한 경우가 아니면 기본값(`127.0.0.1`)을 유지한다 |
| Claude Code 에 연결했더니 도구를 못 쓴다 | 모델이 도구 호출을 지원하지 않는다 | 문서가 요구하는 "도구 호출을 지원하는 모델" 을 고른다. Anthropic 이 지원하는 경로가 아님도 기억한다 |
| 작은 모델의 답이 그럴듯한데 틀렸다 | 작은 모델은 자료 없이 사실을 만들어 낸다 | 사실 질문에는 자료를 함께 넣는다. [17회차](/tech-blog/post/0170-ai-practice-rag-local-basics/)의 RAG 가 바로 이 방법이다 |

## 4. 이해 확인

1. 파라미터 20억 개 모델을 16비트와 4비트로 저장하면 파일 크기는 각각 대략 얼마인가?
   - 정답: 16비트는 숫자 하나가 2바이트이므로 약 4GB, 4비트는 0.5바이트이므로 약 1GB 다. 실제 4비트급 파일은 일부 값을 더 높은 정밀도로 저장해 조금 더 크다. 이번 실습의 gemma3:1b 는 파라미터당 약 6.4비트였다.
2. `ollama ps` 의 `SIZE` 가 `ollama ls` 의 파일 크기보다 큰 이유는 무엇인가?
   - 정답: 모델 파일에 더해 컨텍스트를 담는 메모리가 올라가기 때문이다. 컨텍스트 길이를 늘리면 더 커진다.
3. 로컬 Ollama 서버에 Anthropic 클라이언트로 요청할 때 API 키는 무엇을 넣는가?
   - 정답: 아무 문자열이나 된다. 로컬 서버는 키를 검사하지 않는다. 문서는 `ollama` 를 예로 들며 "required but ignored" 라고 적었다.
4. Ollama 문서와 Claude Code 문서는 Claude Code 를 로컬 모델에 연결하는 일을 각각 어떻게 다루는가?
   - 정답: Ollama 문서는 `ollama launch claude` 와 환경 변수로 연결하는 방법을 안내한다. Claude Code 문서는 게이트웨이를 거쳐 Claude 가 아닌 모델로 연결하는 일을 지원하지 않는다고 적었다. 연결은 Ollama 쪽의 안내이고 Anthropic 이 지원하는 경로가 아니다.

## 5. 정리

- 로컬 LLM 은 사내 정보 보호, 토큰 요금 절감, 오프라인 사용이 필요할 때 쓴다. 작은 모델이므로 어려운 추론과 사실 확인에는 약하다.
- 모델 크기는 파라미터 수와 파라미터당 비트로 어림한다. 양자화가 비트를 줄이고, 컨텍스트 길이가 메모리를 더 쓴다. 실제 값은 `ollama ls`, `ollama show`, `ollama ps` 로 확인한다.
- Ollama 서버는 포트 11434 에서 Ollama API, OpenAI 호환 API, Anthropic 호환 API 를 받는다. 로컬에서는 API 키를 검사하지 않는다.
- Claude Code 연결은 Ollama 문서가 안내하지만 Anthropic 이 지원하는 경로가 아니다. 이번 회차에서 실행해 확인하지 않았다. Claude 는 그대로 두고 로컬 모델을 MCP 도구로 붙이는 설계가 더 안전한 대안이다.
- 모델 이름에 `:cloud` 가 붙으면 로컬이 아니다. 민감한 글에는 쓰지 않는다.

## 6. 다음 회차

[17회차](/tech-blog/post/0170-ai-practice-rag-local-basics/) — RAG 입문: 임베딩, 검색, 프롬프트 넣기를 로컬에서 작게 만들어 보기. 이번 회차에서 받은 `embeddinggemma` 와 `gemma3:1b` 로 문서 몇 개를 검색해 답하는 작은 프로그램을 직접 실행한다. 작은 모델이 자료 없이 틀리게 답하는 문제를 RAG 가 어떻게 줄이는지 본다.

## 출처

확인일은 따로 적지 않은 경우 2026-12-19 (이번 회차 작성 시 확인) 이다.

- [Ollama, Quickstart](https://docs.ollama.com/quickstart.md) — 데스크톱 앱 설치, 7.2GB 모델에 8GB VRAM 권장, VRAM 이 부족하면 시스템 RAM 을 쓰지만 느릴 수 있다는 설명, `ollama pull` 사용법의 근거
- [Ollama, CLI Reference](https://docs.ollama.com/cli.md) — `ollama run`, `pull`, `rm`, `ls`, `launch` 명령의 근거
- [Ollama, Introduction (API)](https://docs.ollama.com/api/introduction.md) — 세 API 의 로컬 주소, 로컬 요청에 키가 필요 없다는 설명의 근거
- [Ollama, OpenAI compatibility](https://docs.ollama.com/api/openai-compatibility.md) — `/v1/chat/completions` 사용법, 키가 "required but ignored", Responses 가 무상태라는 설명의 근거
- [Ollama, Anthropic compatibility](https://docs.ollama.com/api/anthropic-compatibility.md) — `/v1/messages`, 환경 변수 `ANTHROPIC_AUTH_TOKEN`, `ANTHROPIC_BASE_URL`, 지원하지 않는 기능 표(count_tokens, tool_choice, metadata, 프롬프트 캐싱, Batches, Citations, PDF), 토큰 수가 근사치라는 설명의 근거
- [Ollama, Claude Code](https://docs.ollama.com/integrations/claude-code.md) — `ollama launch claude`, 수동 설정 환경 변수, 64k 이상 컨텍스트 권장, 도구 호출을 지원하는 모델 요구의 근거
- [Ollama, Context length](https://docs.ollama.com/context-length.md) — VRAM 별 기본 컨텍스트 길이(24GiB 미만 4k), `OLLAMA_CONTEXT_LENGTH`, 큰 컨텍스트가 메모리를 더 쓴다는 설명, `ollama ps` 열의 근거
- [Ollama, FAQ](https://docs.ollama.com/faq.md) — 서버 기본 바인드 `127.0.0.1:11434`, `OLLAMA_HOST`, 모델 저장 위치 `~/.ollama/models`, `OLLAMA_MODELS`, `keep_alive` 와 `OLLAMA_KEEP_ALIVE`(기본 5분), `ollama stop`, K/V 캐시 양자화(`OLLAMA_KV_CACHE_TYPE`)의 근거
- [Ollama, macOS](https://docs.ollama.com/macos.md) — macOS Sonoma(14) 이상과 Apple M 시리즈 요구 사항의 근거
- [Ollama, Importing a Model](https://docs.ollama.com/import.md) — Ollama 는 GGUF 가져오기 때 양자화하지 않는다는 설명(양자화 도구를 따로 쓴다)의 근거
- [github.com/ollama/ollama, README](https://github.com/ollama/ollama) — macOS 설치 명령, `ollama launch claude`, REST API 예의 근거
- [Ollama 라이브러리: gemma3, embeddinggemma](https://ollama.com/library/gemma3) — 태그별 파일 크기와 컨텍스트 창 표의 근거. embeddinggemma 페이지는 `https://ollama.com/library/embeddinggemma`
- [Claude Code, Other LLM gateways](https://code.claude.com/docs/en/llm-gateway.md) — "doesn't support routing Claude Code to non-Claude models through any gateway" 문장의 근거
- 실습 1 직접 실행 결과 (2026-12-19, macOS, Apple M2 Pro 16GB, Ollama 0.31.1) — 모델 받기, `ollama show`, `ollama ps`, 세 API 호출의 근거

## 용어 정의

> 본문에 처음 나온 순서대로 정리했다. 정의 안에서 새로 등장한 용어는 끌어들인 항목 바로 아래에 들여 써서 추가했다. 새 용어가 더 나오지 않을 때까지 반복했다.

- **로컬 LLM**(local LLM): 외부 서비스에 보내지 않고 내 컴퓨터의 메모리와 GPU 로 직접 실행하는 언어 모델이다. 요청이 내 컴퓨터 안에서 끝난다.
  - **GPU**(Graphics Processing Unit, 그래픽 처리 장치): 같은 계산을 한꺼번에 많이 하는 데 맞춘 칩이다. 모델의 숫자 계산을 빠르게 한다.
- **추론**(inference): 학습이 끝난 모델에 새 입력을 넣어 출력을 계산하는 과정이다. [01회차](/tech-blog/post/0154-ai-practice-ai-llm-model-basics/)에서 다뤘다.
- **양자화**(quantization): 파라미터를 더 적은 비트로 저장해 파일과 메모리를 줄이는 방법이다. 정밀도를 조금 내주고 크기를 얻는다.
  - **파라미터**(parameter): 학습으로 정해진 모델 안의 숫자다. [01회차](/tech-blog/post/0154-ai-practice-ai-llm-model-basics/)에서 다뤘다.
  - **비트와 바이트**(bit, byte): 컴퓨터가 정보를 세는 단위다. 8비트가 1바이트다. 숫자 하나를 16비트로 저장하면 2바이트를 쓴다.
- **컨텍스트 길이**(context length): 모델이 한 번에 메모리에 들고 처리하는 토큰 수의 한도다. 길수록 메모리가 더 든다. [03회차](/tech-blog/post/0156-ai-practice-token-context-window-cost/)에서 다룬다.
  - **토큰**(token): 모델이 글을 처리하는 가장 작은 단위다. [01회차](/tech-blog/post/0154-ai-practice-ai-llm-model-basics/)에서 다뤘다.
  - **VRAM**(Video RAM, 그래픽 메모리): GPU 가 쓰는 메모리다. Apple Silicon 은 CPU 와 메모리를 나눠 쓰는 통합 메모리를 쓴다.
- **Ollama**: 모델을 받아 관리하고 터미널 대화와 HTTP 서버를 함께 제공하는 오픈소스 로컬 모델 실행 도구다.
  - **HTTP 서버**(HTTP server): 네트워크 요청을 받아 응답을 돌려주는 프로그램이다. 주소와 포트 번호로 찾아간다. Ollama 는 11434 번 포트를 쓴다.
  - **localhost**: 지금 쓰는 컴퓨터 자신을 가리키는 주소 이름이다. 숫자 주소로는 127.0.0.1 이다.
- **무상태**(stateless): 서버가 요청 사이에 클라이언트 정보를 기억하지 않는 성질이다. [01회차](/tech-blog/post/0154-ai-practice-ai-llm-model-basics/)에서 다뤘다.
- **API 키**(API key): 서비스가 요청한 사람을 알아보게 하는 비밀 문자열이다. 로컬 Ollama 서버는 검사하지 않는다.
- **프롬프트 캐싱**(prompt caching): 요청마다 같은 앞부분을 다시 계산하지 않고 저장해 둔 결과를 재사용하는 기능이다. [11회차](/tech-blog/post/0164-ai-practice-prompt-caching/)에서 다룬다.
- **도구 호출**(tool calling): 모델이 "이 도구를 이 입력으로 실행해 달라" 는 요청을 글로 만들어 돌려주는 기능이다. 실행은 바깥 프로그램이 한다.
- **MCP**(Model Context Protocol): AI 프로그램이 외부 도구와 자료에 연결하는 표준 방식이다. [14회차](/tech-blog/post/0167-ai-practice-mcp-connect-and-build/)에서 다룬다.
- **게이트웨이**(gateway): 클라이언트와 모델 서비스 사이에서 요청을 받아 넘겨 주는 중간 서버다. 인증, 사용량 기록, 모델 전환을 한 곳에서 맡는다.
- **RAG**(Retrieval-Augmented Generation, 검색 증강 생성): 질문과 관련된 문서 조각을 찾아 프롬프트에 넣고 답을 만들게 하는 방식이다. [17회차](/tech-blog/post/0170-ai-practice-rag-local-basics/)에서 다룬다.
