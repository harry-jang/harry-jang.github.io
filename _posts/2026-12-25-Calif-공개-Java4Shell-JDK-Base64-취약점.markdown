---
layout: post
title: "[Java] Calif 공개 Java4Shell, JDK Base64 취약점"
date: 2026-12-25 09:00:00 +0900
tags: [Java, OpenJDK, Spring Boot, 보안, CVE]
img: 2026-12-25-java4shell-jdk-base64-thumbnail.svg
---

의존성은 다 최신인데도 뚫릴 수 있는 쪽이 JDK 자체인 경우입니다. Calif가 11월 17일 공개한 Java4Shell(CVE-2026-114938)은 OpenJDK의 하드웨어 가속 Base64 디코더에 있는 heap 메모리 손상 취약점이에요. 프레임워크 버그가 아니라서, Spring Boot 앱도 실행 중인 JVM이 조건에 걸리면 그대로 노출됩니다.

## 걸리는 조건

네 가지가 한꺼번에 맞아야 합니다.

- x86-64 CPU에 AVX-512 VBMI가 있을 것. AVX-512 BW, BMI2까지 같이 봐야 하고, Intel Ice Lake 이후 Xeon이나 AMD Zen 4 이후가 해당됩니다. ARM64는 해당 없음
- 패치 안 된 JDK일 것. 17.0.6 이후 17 라인, 21, 25, 27이 범위입니다. 표준 Java 8, 11에는 이 디코더 자체가 없었어요
- Base64 intrinsic이 켜져 있을 것. 기본값이 켜짐입니다
- 네트워크 입력이 `java.util.Base64` 디코더에 닿을 것. HTTP Basic 인증은 로그인 전에 Base64 디코딩을 거치니까, Tomcat·Jetty·Spring Security 앞단부터 걸립니다

컨테이너라고 안전한 것도 아닙니다. 컨테이너는 호스트 CPU를 그대로 보니까요.

## 내 서버 확인

호스트 CPU flag부터 봅니다. 네 개가 다 나오면 범위 안입니다.

```bash
grep -o -w -E 'avx512f|avx512bw|avx512vbmi|bmi2' /proc/cpuinfo | sort -u
```

이미지 태그 말고 실제로 떠 있는 JVM을 확인하는 게 포인트예요.

```bash
java -version
jcmd <PID> VM.flags -all | grep -E 'UseAVX|UseBASE64Intrinsics'
```

## 패치 버전

라인별로 이 빌드 이상으로 올리고, JVM 프로세스와 컨테이너를 전부 재시작해야 합니다.

- 17.0.21.1
- 21.0.13.1
- 25.0.5.1
- 27.0.1.1

같은 버전 번호라도 배포판 빌드마다 패치 포함 여부가 갈릴 수 있어서, 숫자만 보지 말고 벤더 빌드를 확인하세요. Java 26처럼 지원 끝난 라인은 수정이 안 나오니 지원 라인으로 옮기는 쪽이 맞습니다.

## 오늘 못 올리면

Base64 intrinsic만 끄는 우회책이 있습니다. 안전한 Java 코드 경로로 떨어지고, Base64 성능만 조금 손해 봐요.

```bash
export JAVA_TOOL_OPTIONS="-XX:+UnlockDiagnosticVMOptions -XX:-UseBASE64Intrinsics"
```

UnlockDiagnosticVMOptions가 필요한지는 출처마다 말이 갈립니다. product flag라 없어도 된다는 쪽과, 진단 옵션이라 같이 넣어야 기동 실패를 피한다는 쪽이 있어요. 같이 넣어서 손해 볼 건 없으니, 스테이징에서 한 번 띄워보고 롤아웃하는 게 안전합니다.

또 다른 우회책인 `-XX:UseAVX=2`는 조심하세요. AVX-512 전체를 끄는 방식인데 x86-64 전용이라, ARM64 JVM에 넣으면 아예 기동이 안 됩니다. 아키텍처 섞인 환경에서 보안 우회책이 장애로 바뀌는 그림이에요.

운영에서 자주 걸리는 함정 두 가지도 같이 적어둡니다.

- `JAVA_OPTS`는 JVM이 직접 읽지 않습니다. 시작 스크립트가 커맨드라인으로 옮겨줘야만 먹어요. `JAVA_TOOL_OPTIONS`는 JVM이 직접 읽고 자식 JVM에도 상속됩니다
- `JAVA_TOOL_OPTIONS`를 새로 세팅하면 이미지에 있던 기존 값을 덮어씁니다. 덮기 전에 뭐가 들어 있었는지 먼저 확인하세요

## 우선순위

전부 한 번에 못 하면 이 순서로 보세요. 인터넷에 열려 있고 로그인 전에 Basic 인증이나 토큰 디코딩을 하는 서비스, 예를 들어 gateway, SSO, CI 서버, artifact repository가 먼저입니다. 그다음이 AVX-512 VBMI 호스트에서 패치 안 된 JDK를 쓰는 서비스, 나머지는 intrinsic 끈 상태로 두고 베이스 이미지 재빌드 일정에 맞춰 올리면 됩니다.

결국 JDK도 attack surface라는 얘기입니다. 의존성 버전만 고정해두고 JDK 빌드, CPU feature, JVM flag를 기록 안 해두면 이런 CVE가 뜰 때마다 조사부터 다시 해야 해요. 세 가지를 평소에 남겨두면 확인이 쿼리 한 번으로 끝납니다.

출처: [DEV Community, Java4Shell Spring Boot 운영자 체크리스트](https://dev.to/backendautomationlab/java4shell-cve-2026-114938-a-spring-boot-operators-checklist-13cn), [Ostorlab, Java4Shell: OpenJDK Base64 RCE](https://blog.ostorlab.co/java4shell-openjdk-base64-rce-cve-2026-114938.html), [Creuto, Java4Shell workaround](https://creuto.com/java4shell-workaround-usebase64intrinsics-rollout)
