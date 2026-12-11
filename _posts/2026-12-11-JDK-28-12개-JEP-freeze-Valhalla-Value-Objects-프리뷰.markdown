---
layout: post
title:  "[JDK 28] 12개 JEP freeze, Valhalla Value Objects 프리뷰"
date:   2026-12-11 09:00:00 +0900
tags: [Java, JDK 28, Valhalla, JEP]
img: jdk28-thumbnail-v2.svg
---

JDK 28이 12월 3일 Rampdown Phase One에 들어가면서 기능 목록이 프리징됐습니다. 이제 새 기능은 안 들어오고, 안정화만 남았어요. 정식 출시는 2027년 3월 9일 예정입니다.

이번 릴리스, 솔직히 제일 궁금했던 건 Valhalla입니다. 2014년부터 컨퍼런스에서만 듣던 얘기가, 드디어 OpenJDK 메인 라인에 들어왔거든요. 지금까지는 Valhalla 전용 빌드를 받아야만 써볼 수 있었는데, 이제는 일반 EA 빌드에 플래그 하나면 됩니다.

## 일정 정리

- 2026년 12월 3일: Rampdown Phase One, 기능 프리징 (12개 JEP)
- 2027년 1월 14일: Rampdown Phase Two
- 2027년 2월 4일: Release Candidate 단계
- 2027년 3월 9일: GA 예정

## 12개 JEP, 뭐가 들어갔나

| JEP | 내용 | 상태 |
| --- | --- | --- |
| 401 | Value Objects | Preview |
| 535 | Shenandoah GC: Generational Mode by Default | - |
| 539 | Strict Field Initialization in the JVM | Preview |
| 540 | Simple JSON API | Incubator |
| 541 | Deprecate the macOS/x64 Port for Removal | - |
| 542 | PEM Encodings of Cryptographic Objects | Final |
| 543 | Structured Concurrency | Final |
| 544 | Ahead-of-time Code Compilation (AOT Cache) | - |
| 545 | ZGC: Faster Startup | - |
| 546 | ZGC: Adaptive Heap Sizing | - |
| 547 | Lazy Constants | Fourth Preview |
| 548 | Vector API | Thirteenth Incubator |

## Value Objects (JEP 401), 이게 왜 큰 뉴스인가

Value class는 불변이고, identity가 없습니다. 쉽게 말해, 같은 참조인지가 아니라 필드 값이 같은지를 보고 동등성을 판단합니다. 그래서 JVM이 객체 헤더를 생략하고 더 compact하게 저장할 수 있게 됩니다.

프리뷰라서 `--enable-preview` 플래그는 필수입니다. 플래그 없이 컴파일하면 바로 에러가 나요.

```
value classes are a preview feature and are disabled by default
```

쓰는 법은 간단합니다. `record` 앞에 `value` 한 단어만 붙이면 됩니다.

```java
value record Point(int x, int y) {}
```

이렇게 만든 `Point(1, 2)` 두 개는 서로 다른 객체여도 `==`로 비교하면 같습니다. 값으로 비교하니까요.

여기서 실무에 바로 닿는 변화가 하나 더 있습니다. `Integer`, `Optional`, `LocalDate` 같은 플랫폼 API 클래스 30개가 value class로 선언됐습니다. 평소에 `==`로 비교하던 코드가 있었다면, 이제는 값 비교가 된다는 걸 알고 쓰는 게 좋습니다.

JEP 539(Strict Field Initialization)도 같이 프리뷰로 들어왔는데, 이건 401의 짝꿍이라고 보면 됩니다. value object의 필드가 쓰이기 전에 반드시 초기화되도록, 바이트코드 검증 단계에서 강제해 주는 장치입니다.

## 드디어 Final이 된 것들

**Structured Concurrency (JEP 543)**, 드디어 Final입니다. JDK 19부터 인큐베이션을 시작했으니 9개 릴리스 만이네요. 여러 스레드로 나눈 작업을 하나의 단위로 묶어서, 취소랑 관찰을 같이 처리하는 방식입니다. 가상 스레드랑 같이 쓰면 코드가 눈에 띄게 단순해집니다.

**PEM Encodings of Cryptographic Objects (JEP 542)**도 Final이 됐습니다. 암호화 객체를 PEM 형식으로 읽고 쓰는 표준 API가 생긴 거라, 키 파일 다룰 때 직접 파싱하던 코드가 줄어들 겁니다.

## 그 외에 눈에 띄는 것들

- **Simple JSON API (JEP 540, Incubator)**: JSON 다루는 가벼운 표준 API가 처음 들어왔습니다. 간단한 파싱만 필요할 때 Jackson이나 Gson 없이도 되겠네요.
- **Vector API (JEP 548, Thirteenth Incubator)**: 이번 라운드의 변화는 `Float16` 벡터 지원입니다. AI 추론에서 많이 쓰는 16비트 부동소수점 연산이라, 의미가 있습니다.
- **ZGC / Shenandoah**: ZGC는 시작 속도 개선이랑 적응형 힙 크기 조절이 들어갔고, Shenandoah는 generational 모드가 기본값이 됩니다.

## 직접 해보기

EA 빌드 받아서 바로 해볼 수 있습니다.

1. JDK 28 EA 빌드를 설치합니다.
2. 아래처럼 컴파일하고 실행해 봅니다.

```bash
javac --enable-preview --release 28 Point.java
java --enable-preview Point
```

3. `value record`를 일반 `record`로 바꿔서 `==` 결과가 어떻게 달라지는지 비교해 보세요. 체감이 확 옵니다.

한 가지만 주의하세요. JDK 28은 LTS가 아닙니다. 다음 LTS는 2027년 9월로 예상됩니다. 프로덕션에 바로 적용하기보다는, 지금은 EA 빌드로 맛보는 정도가 맞습니다.

## 참고

- [InfoQ: Java News Roundup: JDK 28 in Rampdown](https://www.infoq.com/news/2026/12/java-news-roundup-nov30-2026/)
- [JVM Weekly: Feature freeze for JDK 28](https://www.jvm-weekly.com/p/feature-freeze-for-jdk-28-what-is)
