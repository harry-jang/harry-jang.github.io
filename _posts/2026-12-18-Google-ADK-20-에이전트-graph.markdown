---
layout: post
title: "[Java] Google ADK 2.0, 에이전트 graph"
date: 2026-12-18 09:00:00 +0900
tags: [Java, AI Agent, ADK, Spring AI]
img: 2026-12-18-adk-java-20-thumbnail.svg
---

Google이 12월 16일에 ADK(Agent Development Kit) for Java 2.0을 발표했습니다. 핵심은 graph-based workflow. 에이전트가 다음에 뭘 할지 LLM한테 맡기는 게 아니라, 개발자가 코드로 순서와 분기를 고정하는 방식입니다.

## 왜 graph인가

LLM이 흐름을 정하면 편하긴 한데, 운영에 올리면 얘기가 달라집니다. 정책 체크를 건너뛰면 안 되는 단계, 사람 승인이 꼭 필요한 지점, 여러 검사를 다 끝낸 뒤에야 내리는 결정 같은 건 "모델이 알아서"로 둘 수 없거든요.

ADK 2.0은 이걸 node와 edge로 된 graph로 표현합니다. 에이전트, Java 함수, tool, 라우팅 규칙, retry, human-in-the-loop 승인 단계까지 전부 node로 연결하고, 실행 순서·분기·루프·병렬 처리를 개발자가 정합니다. Python과 Kotlin ADK에 먼저 들어간 모델을 Java 17+로 가져온 거라, 언어 간 개념도 맞춰졌습니다.

type safety한 것도 포인트입니다. function/tool node가 strongly typed라 데이터 흐름이 컴파일 타임에 잡히고, `ClassifierNode`로 분류 결과에 따라 라우팅하거나 선언적으로 retry를 거는 식의 구성이 됩니다. Dev UI에서 workflow graph를 눈으로 볼 수 있는 것도 디버깅할 때 꽤 도움이 될 것 같습니다.

## Spring 쪽 연동

Java 개발자 입장에서 반가운 건 Spring AI / Spring Boot 연동이 양방향이라는 점입니다. `google-adk-spring-ai`를 쓰면 Spring AI 모델과 tool을 ADK 에이전트 안에서 쓸 수 있고, 반대로 ADK 에이전트를 Spring Boot 앱 안에서 돌릴 수도 있습니다. 이미 Spring으로 서비스 짜고 있으면 에이전트만 따로 Python으로 빼지 않아도 되는 선택지가 하나 늘어난 셈입니다.

그 밖에 Gemini context caching, MCP·A2A 관련 업데이트도 같이 들어갔습니다.

## 써보려면

Maven Central에 `com.google.adk:google-adk:2.0.0`으로 올라와 있습니다. Java 17 이상이 필요합니다.

```xml
<dependency>
    <groupId>com.google.adk</groupId>
    <artifactId>google-adk</artifactId>
    <version>2.0.0</version>
</dependency>
```

1.x에서 올리는 경우엔 주의할 게 있습니다. 2.0에서 code execution, file URI, 에이전트 설정 경로, dev server 쪽 보안 기본값이 조여졌습니다. 기존 설정이 그대로 동작하는지, 특히 경로 관련 설정은 한 번 확인하고 올리는 게 좋습니다.

## 정리

- ADK for Java 2.0, 12월 16일 발표, Maven Central 배포 완료
- 핵심은 graph workflow: LLM이 아니라 코드가 흐름을 정함
- Spring AI / Spring Boot 양방향 연동, Java 17+
- 1.x 업그레이드 시 보안 기본값 변경 확인 필요

며칠 전 Spring AI Agent도 typed graph 얘기를 했는데, Google까지 같은 방향으로 오니 "에이전트 흐름은 코드로 고정하고, 판단만 LLM에 맡긴다"가 JVM 쪽 표준 그림이 되어가는 느낌입니다.

출처: [ADK for Java 2.0 발표 정리](https://devsocial.io/news/google-releases-adk-for-java-2-0-with-typed-graph-workflows), [발표 내용 요약](https://ppc.land/googles-adk-for-java-2-0-gives-ai-agents-a-flowchart-to-follow/)
