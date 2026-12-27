---
layout: post
title: "[Spring Kafka] 예외 cause 깊으면 consumer 멈춤"
date: 2026-12-27 09:00:00 +0900
tags: [Spring, Kafka, Spring Kafka, 보안, CVE]
img: 2026-12-27-spring-kafka-cve-2026-59498-thumbnail.svg
---

Spring for Apache Kafka `4.2.1`, `4.1.4`, `4.0.10`이 12월 24일 나왔습니다. 셋 다 Maven Central에 올라갔고, 핵심은 CVE-2026-59498 하나예요. 등급은 LOW인데, 버그 모양이 재밌습니다. 예외 cause chain이 깊어지면 분류 시간이 지수 시간으로 늘어나는 문제거든요.

## 어디서 느려지나

listener가 예외를 던지면 `DefaultErrorHandler` 같은 error handler가 이 record를 retry할지 정해야 합니다. 그 판정을 `ExceptionMatcher`가 하는데, cause chain을 따라가면서 분류해 둔 예외 타입이 있는지 찾습니다.

기존 코드는 cause 하나를 볼 때마다 남은 chain을 처음부터 다시 훑었습니다. 분류된 타입이 하나도 없으면 중첩이 한 단계 깊어질 때마다 시간이 두 배씩 늘어나요. Spring advisory 기준으로 cause가 30단계쯤만 돼도 분류에 수십 초가 걸립니다.

이 분류는 consumer thread에서, 실패한 delivery attempt마다 돕니다. `max.poll.interval.ms`를 넘기면 consumer가 group에서 빠지고 partition rebalance가 일어나는데, 같은 record를 다시 받으면 또 같은 일이 반복됩니다. record 하나로 rebalance를 계속 일으키는 그림이에요.

수정본은 cause traversal을 linear하게 바꿨습니다. 당연히 처음부터 그랬어야 하는 쪽이죠.

## 누가 해당되나

영향 버전은 `4.2.0`, `4.1.0`~`4.1.3`, `4.0.0`~`4.0.9`입니다. 조건이 두 개 더 붙어요.

- 공격자가 produce할 수 있는 topic을 consume하고 있을 것
- 그 입력으로 listener나 거기서 부르는 라이브러리가 깊은 cause chain 예외를 던질 수 있을 것

프레임워크가 스스로 깊은 chain을 만들지는 않습니다. 전형적인 케이스는 재귀 파싱·처리 코드가 단계마다 예외를 다시 wrapping하는 경우예요. 내부 topic만 읽고 wrapping도 얕다면 급하지 않습니다. 반대로 외부에서 들어오는 메시지를 읽는다면 얘기가 달라요.

## 올리는 법

쓰는 라인에 맞춰 올리면 됩니다. `4.2.x`는 `4.2.1`, `4.1.x`는 `4.1.4`, `4.0.x`는 `4.0.10`이에요.

```kotlin
// build.gradle.kts — Boot가 관리하는 버전이 패치 전이면 직접 고정
implementation("org.springframework.kafka:spring-kafka:4.2.1")
```

선언한 버전 말고 실제로 resolve된 버전을 확인하세요. Boot dependency management나 BOM이 다른 버전을 잡고 있을 수 있습니다.

바로 못 올리면 우회법도 있습니다. 재귀 단계마다 wrapping하지 말고 root cause를 그대로 던지거나, wrapping용 예외 타입을 `addRetryableExceptions()`로 명시 분류해서 traversal을 거기서 끊는 방법이에요. 다만 후자는 부작용이 있습니다. 그 안에 `ClassCastException`처럼 원래는 retry하면 안 되는 예외가 들어 있어도, back-off를 타고 retry한 뒤에야 recovery로 넘어갑니다.

## 같이 고쳐진 것

이번 릴리스에서 눈에 띄는 버그 수정이 하나 더 있습니다. retry topic back-off가 하루를 넘으면 조용히 skip되고 있었어요. `3.3.16`, `4.0.6`, `4.1.0`부터 있던 문제입니다. 하루 넘는 지연을 걸어 둔 팀은 업그레이드 뒤에 record가 이제야 설정대로 기다리기 시작하니, 타이밍 테스트를 한 번 돌려보는 게 좋습니다.

그 밖에 filtering 뒤 indexed `BatchListenerFailedException`이 엉뚱한 record를 recovery하던 문제, share consumer 설정이 안 먹던 문제 등이 같이 고쳐졌습니다. `4.2.1`은 Spring Framework `7.1.1`로, `4.1.4`와 `4.0.10`은 `7.0.12`로 dependency가 올라갔어요.

참고로 `4.0.10`은 `4.0.x` 라인의 마지막 OSS 릴리스입니다. 아직 `4.0.x`에 있다면 이번 패치를 올리면서 `4.1.x`나 `4.2.x`로 옮길 계획도 같이 잡는 게 맞습니다.

출처: [Spring Blog](https://spring.io/blog/2026/12/24/spring-kafka-4), [Spring Security Advisory CVE-2026-59498](https://spring.io/security/cve-2026-59498)
