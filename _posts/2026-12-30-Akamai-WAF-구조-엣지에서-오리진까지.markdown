---
layout: post
title: "[Akamai] WAF 구조, 엣지에서 오리진까지"
date: 2026-12-30 09:00:00 +0900
tags: [Akamai, WAF, WAAP, 보안, CDN]
img: 2026-12-30-akamai-waf-thumbnail.svg
---

Akamai WAF를 처음 만지면 설정 화면부터 헷갈립니다. Security Configuration, Security Policy, Match Target, Shared Resources. 이름이 많아서 그렇지, 구조 자체는 단순합니다. 요청이 어디서 검사받고, 어떤 설정이 그 요청에 적용되는지만 잡으면 됩니다.

지금 Akamai의 WAF 제품 이름은 App & API Protector입니다. WAF만 있는 게 아니라 DDoS와 rate control, API 보호, 봇 가시성까지 한 제품에 묶인 WAAP 성격입니다. 공식 문서도 이 제품을 [엣지 플랫폼을 지나 오리진으로 가는 HTTP·HTTPS 트래픽에서 위협을 탐지하고 완화하는 서비스](https://techdocs.akamai.com/cloud-security/docs/app-api-protector)로 설명합니다.

## 요청 흐름

```
클라이언트
  -> DNS (CNAME -> Akamai edge hostname)
  -> 엣지 서버: TLS 종료, 보안 검사
       -> 차단이면 여기서 끝 (오리진에 안 닿음)
       -> 통과하면 delivery configuration (캐시 / 오리진 fetch)
  -> 오리진
```

핵심은 검사가 오리진 앞, 엣지에서 일어난다는 점입니다. 도메인을 Akamai edge hostname으로 CNAME 걸어두면 요청이 먼저 엣지 서버에 닿고, 거기서 TLS를 풀고 HTTP 내용을 검사합니다. 차단된 요청은 오리진까지 가지 않습니다. 통과한 요청만 delivery configuration을 타고 캐시에서 응답하거나 오리진으로 fetch합니다.

그래서 Akamai에서는 보안 설정과 delivery 설정이 별개 객체입니다. 캐시 규칙을 바꾸는 property와, WAF 정책을 담는 security configuration은 따로 버전 관리되고 따로 활성화됩니다.

## 설정 객체 모델

객체는 네 층으로 보면 됩니다.

**Security Configuration**은 활성화 단위입니다. 버전을 만들어 staging에 먼저 활성화해 테스트하고, production으로 올리는 식으로 운영합니다. 버전이 남으니 롤백도 됩니다. 기본형 App & API Protector는 configuration이 하나고, Advanced Security Management를 쓰면 사업 단위나 환경별로 여러 개로 나눌 수 있습니다.

**Security Policy**는 configuration 안에 들어가는 보호 묶음입니다. 호스트나 경로별로 다른 정책을 쓸 수 있어서, 웹 페이지용 정책과 API용 정책을 분리하는 식으로 씁니다. 각 protection control에 Alert를 걸지 Deny를 걸지는 정책에서 정합니다.

**Match Target**은 어떤 트래픽에 어떤 정책을 적용할지 연결하는 부분입니다. Advanced Security Management에서 쓰는 개념으로, 호스트명·경로·파일 확장자·API 단위로 범위를 잡습니다. 여기서 실무 포인트가 하나 있습니다. [공식 문서가 "match target 없이는 아무것도 보호되지 않는다"고 못 박을 만큼](https://techdocs.akamai.com/cloud-security/docs/app-api-protector), match target에 안 걸린 요청은 WAF 평가 자체를 받지 않고 그냥 delivery로 넘어갑니다. "WAF가 허용했다"가 아니라 "WAF를 안 거쳤다"인 겁니다. 룰이 왜 안 걸리는지 찾을 때 제일 먼저 볼 곳이 여기입니다.

**Shared Resources**는 정책 간에 공유하는 재료입니다. Network Lists(IP·Geo·ASN 묶음), Rate Policies(요청 속도 임계값), Client Reputation Profiles(공격자·스크래퍼로 의심되는 IP 필터)가 여기에 들어갑니다. 한 곳에서 정의를 고치면 쓰는 정책 전부에 반영되니, 차단 IP 목록 같은 건 정책마다 복사하지 말고 shared resource로 빼는 게 맞습니다.

## Adaptive Security Engine

WAF 엔진 이름은 Adaptive Security Engine, 줄여서 ASE입니다. 옛날 Kona Rule Set과 Automated Attack Groups를 대체한 엔진입니다.

동작 방식이 전통적인 시그니처 WAF와 조금 다릅니다. 룰 하나 걸리면 바로 차단하는 게 아니라, 룰마다 attack group(SQL Injection, XSS, Command Injection, Web Platform Attack 등)에 risk score를 기여하고, 그룹 점수가 threshold를 넘으면 그 그룹에 설정한 액션(Alert나 Deny)이 나갑니다. [공식 문서의 risk scoring 설명](https://techdocs.akamai.com/cloud-security/docs/set-protections)도 이 구조입니다. 약한 신호 몇 개가 겹쳐야 차단되니 오탐이 줄고, 대신 threshold와 액션을 그룹별로 어떻게 잡느냐가 튜닝의 핵심이 됩니다.

룰셋은 Akamai가 계속 업데이트합니다. automatic 모드면 엔진 업데이트가 알아서 따라가고, manual 모드면 일정을 잡고 올립니다. 여기에 self-tuning 추천이 붙어서, 오탐 패턴을 보고 exception을 제안해줍니다. 추천을 받아들일지는 운영자가 정합니다.

새 취약점이 터지면 Rapid Rule이라는 형태로 룰이 빠르게 배포됩니다. 예를 들어 이번 달 NemesIIS 때는 Rapid Rule 3000993이 나왔습니다. Rapid Rule은 ASE 본체와 별도로 액션을 제어할 수 있고, 검증이 끝나면 결국 ASE 룰셋에 흡수됩니다.

## 요청 평가 순서

match target에 걸린 요청은 대략 이 순서로 평가됩니다.

1. IP/Geo control (network list allow/deny)
2. Client Reputation
3. Rate control, Slow POST 같은 DoS 계열
4. Custom rules
5. ASE attack groups (WAF 본체)
6. API constraints (등록한 API 정의와 어긋나는 요청)
7. Bot 탐지와 액션

중간에 Deny 액션이 나오면 거기서 멈추고 오리진으로 안 갑니다. Alert면 로그만 남기고 다음 단계로 넘어갑니다. 그래서 로그를 볼 때 "어느 단계에서, 어느 정책으로 걸렸는지"를 같이 봐야 합니다. ASE에서 안 걸렸다고 안전한 게 아니라, 앞단 rate control에서 이미 막혔을 수도 있고, 반대로 match target에 안 걸려서 평가 자체를 안 받았을 수도 있습니다.

## 운영 포인트

구조를 알고 나면 점검 순서가 정해집니다.

- 내 호스트가 어느 security configuration, 어느 버전에 활성화돼 있는가 (staging인지 production인지 포함)
- 요청이 match target에 걸려서 어느 security policy로 들어가는가
- 그 정책에서 attack group 액션이 Alert인지 Deny인지
- Rapid Rule이 배포됐다면, 내 정책에서 그 룰 액션이 실제로 켜져 있는가

Akamai WAF는 룰 목록을 외우는 제품이 아닙니다. 엣지에서 검사하고, match target으로 범위를 정하고, 정책으로 액션을 정하는 구조입니다. 이 그림이 잡히면 장애든 오탐이든 어디부터 봐야 할지가 바로 정해집니다.
