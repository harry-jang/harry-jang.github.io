---
layout: post
title: "[Spring Tools 5.5] live information RCE, 또"
date: 2026-12-14 09:00:00 +0900
tags: [Spring Tools, Spring Boot, CVE, 보안]
img: 2026-12-14-spring-tools-live-information-thumbnail.svg
---

12월 9일에 Spring Tools 5.5.0이 나왔습니다. Logical Structure view 개선 같은 새 기능도 있지만, 먼저 봐야 할 건 보안 픽스 쪽입니다. CVE-2026-123885, live information 모드로 띄운 Spring Boot 앱이 JMX 기반 RCE에 노출되는 문제예요. 심각도는 High입니다.

운영 서버 얘기는 아닙니다. IDE에서 Spring Tools로 앱을 실행할 때 live information을 켜둔 경우에 한정됩니다. 그래도 로컬에서 띄운 앱이라고 방심할 건 아닌 게, 공식 CVSS 벡터가 `AV:L/AC:L/PR:N/UI:R/S:U/C:H/I:H/A:H`입니다. 공격 경로는 local이고 사용자 상호작용이 필요하지만, 권한 없이 기밀성·무결성·가용성이 전부 High로 뚫리는 그림이에요. 개발 머신에서 도는 앱은 보통 로컬 DB, 사내망, 각종 credential에 붙어 있으니까요.

## 내 버전이 해당되나

| 환경 | 영향받는 버전 | 픽스 버전 |
| --- | --- | --- |
| Eclipse | 5.4.1 이하 | 5.5.0 |
| VS Code / Cursor / Theia | 2.4.1 이하 | 2.5.0 |

5 이전 버전은 지원 종료 상태인데, 역시 영향받는다고 명시돼 있습니다. Claude Code용 extension은 이번 CVE 대상에서 빠집니다.

대응은 단순합니다. 해당 버전으로 업데이트하면 추가 조치는 필요 없다고 advisory에 적혀 있어요. 당장 업데이트가 안 되면, IDE에서 앱을 띄울 때 live information enablement를 꺼두는 게 공식 workaround입니다.

## 이거, 올해 두 번째입니다

눈에 걸리는 건 이 부분입니다. 지난 7월 29일에도 CVE-2026-47858이라는 이름으로, 제목도 설명도 거의 똑같은 advisory가 나왔었습니다. 그때는 Eclipse 5.3.0, VS Code 쪽 2.3.0이 픽스 버전이었어요.

같은 root cause인지는 advisory만으로는 알 수 없습니다. 다만 live information이라는 기능 자체가 "실행 중인 앱 내부 상태를 IDE가 들여다보는" 구조라, 연결 통로가 열리는 순간 공격 표면이 같이 열린다는 건 두 번 연속으로 확인된 셈입니다. 편한 기능인 건 맞는데, 켜둘 때는 그만큼 값을 치르는 거죠.

그래서 개인적으로는 이렇게 정리했습니다.

1. **extension 자동 업데이트 켜두기.** IDE 플러그인은 라이브러리 의존성처럼 Dependabot이 챙겨주지 않습니다. 버전이 몇인지 모른 채 몇 달씩 가는 게 제일 흔한 케이스예요.
2. **live information은 필요할 때만.** bean 구조나 매핑 확인할 때만 켜고, 평소 실행은 꺼둔 상태로 두는 쪽이 마음 편합니다.
3. **팀이면 extension 버전도 한 번씩 점검.** devcontainer나 워크스페이스 추천 extension 목록에 구버전이 박혀 있으면, 개인이 업데이트해도 새 환경 세팅할 때 그대로 돌아옵니다.

## 5.5.0의 나머지

보안 픽스 말고도 몇 가지 있습니다. Logical Structure view가 dependency 쪽 요소까지 보여주고, 변경되는 부분을 highlight 해줍니다. agent가 코드를 고치는 동안 뭐가 바뀌는지 따라가기 쉬워진 거죠. Claude Code용이던 agent plugin은 Codex, Copilot CLI, OpenCode variant까지 생겼고요. Eclipse 배포판은 Eclipse 2026-12 기반으로 올라갔습니다. 다음 5.6.0은 2027년 3월 중순 예정이라고 합니다.

결론은 짧습니다. Spring Tools 쓰고 있으면 버전부터 확인하세요. Eclipse면 5.5.0, VS Code·Cursor·Theia면 2.5.0 이상이면 됩니다.

## 참고

- [Spring: CVE-2026-123885](https://spring.io/security/cve-2026-123885/)
- [Spring: Spring Tools 5.5.0 released](https://spring.io/blog/2026/12/09/spring-tools-5-5-0-released)
- [Spring: CVE-2026-47858](https://spring.io/security/cve-2026-47858/)
