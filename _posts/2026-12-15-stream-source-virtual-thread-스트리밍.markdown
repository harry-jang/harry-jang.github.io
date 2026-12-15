---
layout: post
title: "[stream-source] virtual thread용 스트리밍"
date: 2026-12-15 09:00:00 +0900
tags: [Java, Spring, virtual thread, stream-source]
img: 2026-12-15-stream-source-thumbnail.svg
---

virtual thread가 나오고 나서 blocking 코드에 대한 계산이 바뀌었습니다. 스케일하려고 꼭 async·non-blocking으로 갈 필요는 없고, 그냥 block하면 JDK가 platform thread를 알아서 나눠 씁니다. Spring MVC 앱도 rewrite 없이 그 혜택을 볼 수 있고요.

그런데 한 조각이 비어 있었습니다. SSE, LLM token, MCP 응답 같은 스트리밍 데이터요.

## push 말고 pull

Java에서 스트리밍은 보통 push-style callback handler로 모델링해 왔습니다. 단순하게 짜면 handler 안에서 blocking하는 순간 producer가 같이 멈추고, 전용 thread를 두면 그만큼 복잡해집니다.

imperative 코드에서 자연스러운 건 pull-style consumer loop입니다. 네트워크에서 아이템을 하나씩 꺼내 쓰고, lifecycle까지 같이 관리하는 방식이죠. 문제는 Java에 그걸 위한 단순한 표준 방법이 없었다는 겁니다. Structured Concurrency JEP에서 "channels"를 future goal로 언급하긴 하지만, 지금 쓸 수 있는 건 아니니까요.

그래서 Spring 팀이 stream-source를 내놨습니다. 12월 1일 발표, 현재 버전은 0.8.0입니다.

## Source 하나로 읽는다

핵심 계약은 `Source`입니다. consumer 쪽은 이렇게 생겼습니다.

```java
try (Source<String> source = ...) {

    while (source.receiveNext()) {

        String item = source.next();

        // process item

    }

}
```

`receiveNext()`가 다음 아이템을 기다리며 block하고, `next()`로 꺼냅니다. `try-with-resources`로 underlying resource 해제까지 챙기고, loop는 `receiveNext()`가 false를 반환하거나 예외를 던지면 끝납니다. 그냥 평범한 while loop라 stacktrace도 평범하게 나옵니다. 이게 제일 마음에 드는 부분이에요.

producer 쪽은 `Source`를 구현하는데, 보통 `AbstractSource`를 extend합니다. decorator로 공통 기능을 얹을 수도 있고요.

consumer가 아이템을 처리하는 동안 I/O를 하면 producer가 다음 `receiveNext()`까지 기다려야 하는데, 그걸 풀어주는 게 `Exchange`입니다. push하는 `Sink` 쪽과 pull하는 `Source` 쪽을 나눠서 producer와 consumer가 다른 thread에서 돌게 합니다. 기본 구현은 hand-off에 `BlockingQueue`를 써서, producer·consumer 속도 차이가 나면 backpressure가 걸립니다.

`SourceTask`를 쓰면 background thread에서 producer를 돌리는 것까지 묶어줍니다.

```java
Source<String> sseSource = ... ;
SourceTask<String> sourceTask = SourceTask.fromSource(sseSource);

try (Source<String> source = sourceTask.start()) {

    while (source.receiveNext()) {

        String item = source.next();

        // process item

    }

}
```

## Spring 전용은 아닙니다

이름만 보면 Spring 라이브러리 같지만, Spring에 의존하지 않습니다. Micrometer나 Reactor 같은 low-level 프로젝트 포지션이고, 의존성은 JSpecify와 SLF4J 둘뿐입니다. baseline은 Java 17, Java 21 이상에서는 virtual thread를 기본으로 씁니다. Reactive Streams adapter도 있어서 JDK HttpClient 같은 기존 라이브러리·코드베이스와 bridge할 수 있습니다.

로드맵도 같이 공개됐습니다.

- 0.8.0은 지금 사용 가능
- 내년 초 milestone phase 시작, 1.0 GA는 2027년 5월 예정
- Spring AI 3.0과 MCP Java SDK가 2027년 5월 GA에서 stream-source 기반으로 streaming API를 만들 계획
- Spring Framework 7.2에 stream-source 지원이 들어가는 건 2027년 11월 예정
- `RestClient`용 experimental SSE 지원은 stream-source-spring-extensions에서 먼저 써볼 수 있음

## 그래서 지금 써도 되나

0.8.0이니까 production에 바로 넣을 단계는 아닙니다. API가 바뀔 수 있다는 전제로 봐야 해요.

그래도 방향은 읽어둘 가치가 있습니다. LLM token streaming이나 MCP 응답을 다루는 코드가 늘어나는 중인데, 그걸 Reactor `Flux`로 끌고 갈지 virtual thread 위에서 blocking loop로 짤지는 앞으로 자주 마주칠 선택이거든요. Spring AI 3.0이 이 위에 올라간다면, 그 선택의 기본값이 어느 쪽으로 기울지도 같이 정해지는 셈입니다.

개인적으로는 `RestClient` SSE 쪽부터 가볍게 만져볼 생각입니다. callback 지옥 없이 while loop로 token을 받는 그림이 실제로 얼마나 깔끔한지, 직접 봐야 감이 올 것 같아서요.

## 참고

- [Spring: Introducing Stream-Source: Virtual-Thread Friendly Data Streaming](https://spring.io/blog/2026/12/01/stream-source-announcement)
