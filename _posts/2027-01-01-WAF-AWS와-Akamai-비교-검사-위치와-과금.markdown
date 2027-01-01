---
layout: post
title: "[WAF] AWS와 Akamai 비교, 검사 위치와 과금"
date: 2027-01-01 09:00:00 +0900
tags: [AWS, Akamai, Cloudflare, WAF, 보안]
img: 2027-01-01-aws-akamai-waf-thumbnail.svg
---

지난 글에서 Akamai WAF 구조를 정리했으니, 이번에는 AWS WAF와 나란히 놓고 비교해봅니다. 결론부터 말하면 룰 목록보다 먼저 봐야 할 건 두 가지입니다. 어디서 검사하는지, 그리고 과금이 어디에 붙는지입니다. Cloudflare도 짧게 같이 넣었습니다. 정액 플랜이라는 세 번째 축을 보여주기 때문입니다.

## 어디서 검사하나

AWS WAF는 AWS 리소스 입구에 붙습니다. CloudFront distribution, ALB, API Gateway 같은 리소스에 web ACL을 연결하면 그 리소스로 들어오는 요청을 검사합니다. 스택이 AWS 안에 있으면 자연스럽습니다. 반대로 AWS 밖에 있는 오리진을 보호하려면 CloudFront를 앞단에 세우는 식으로 구조를 바꿔야 합니다.

Akamai App & API Protector는 Akamai 엣지에서 검사합니다. 도메인을 Akamai edge hostname으로 CNAME 걸어두면 요청이 오리진보다 먼저 엣지에 닿고, 차단된 요청은 오리진까지 가지 않습니다. Hybrid를 쓰면 온프레미스나 멀티 CDN 환경까지 같은 정책을 가져갈 수 있습니다.

Cloudflare도 엣지 리버스 프록시 구조입니다. DNS를 Cloudflare로 넘기면 그 뒤로 WAF, CDN, DDoS 방어가 한 번에 붙습니다. 도입이 빠른 대신 DNS와 프록시 경로를 Cloudflare에 맡기는 결정이 됩니다.

## 룰 운영

AWS WAF는 Managed Rules와 Bot Control 같은 룰 그룹을 web ACL에 조립하는 방식입니다. 룰을 직접 짜는 자유도가 높고, 그만큼 튜닝도 운영자 몫입니다.

Akamai는 Adaptive Security Engine이 중심입니다. 룰 하나에 바로 차단하는 게 아니라 attack group별 risk score가 threshold를 넘으면 액션이 나갑니다. self-tuning 추천도 붙어서 오탐 패턴을 보고 exception을 제안합니다. 운영 부담을 엔진 쪽으로 넘기는 방향입니다.

Cloudflare는 Managed Ruleset과 OWASP Core Ruleset을 플랜에 따라 제공합니다. Free에는 Free Managed Ruleset만 들어가고, Cloudflare Managed Ruleset과 OWASP Core는 Pro부터입니다.

## 과금, 여기가 제일 다릅니다

AWS WAF 과금은 2027년 2월 1일부터 바뀝니다. 이 변경은 [AWS 보안 블로그의 간소화 가격 소개](https://aws.amazon.com/blogs/security/introducing-aws-waf-simplified-pricing)에서 안내됐고, 적용 시점은 2027년 2월 1일 사용분부터입니다.

기존에는 web ACL 월 $5에 룰·룰 그룹당 월 $1, 요청 100만 건당 $0.60이었습니다. 새 방식에서는 [AWS WAF 가격 페이지](https://aws.amazon.com/waf/pricing/) 기준으로 보호 리소스당 시간당 $0.01, 대략 월 $7.30이고 요청 100만 건당 $0.60은 그대로입니다. Bot Control targeted 같은 프리미엄 검사를 거친 요청은 100만 건당 $5가 추가로 붙습니다. 대신 web ACL과 룰 자체는 무료가 되고, WCU 포함 한도도 1,500에서 2,500으로 늘어납니다.

방향이 분명합니다. 룰을 많이 쌓는다고 비싸지지 않으니 룰 구성은 자유로워지고, 대신 보호 리소스 개수가 비용을 정합니다. ALB나 distribution이 많은 계정이라면 리소스 수부터 세어봐야 합니다.

Akamai는 가격이 공개돼 있지 않습니다. 견적 방식이라 AWS나 Cloudflare와 같은 표에 금액을 놓고 비교할 수가 없습니다. 이 비대칭 자체가 비교 포인트입니다. 도입 전에 영업 견적부터 받아야 예산이 잡히고, 대신 엣지·봇·API 보호를 한 계약으로 묶는 협상이 가능합니다.

Cloudflare는 정반대입니다. Pro가 연간 결제 기준 월 $20, Business가 월 $200인 정액 플랜이고 요청 수 과금이 없습니다. 트래픽이 튀어도 WAF 비용은 그대로라 예측이 쉽습니다. 대신 플랜별 룰 개수와 기능 한도가 정해져 있습니다.

세 제품의 공개 가격과 배치 차이는 [TechPlained의 WAF 비교](https://www.techplained.com/best-waf-providers)에서도 확인할 수 있는데, Akamai 가격은 공개되지 않아 추정하지 않았다는 점은 그대로 따라야 합니다.

## 고르는 기준

정리하면 이렇습니다.

- 스택이 AWS 네이티브이고 CloudFront나 ALB가 이미 입구라면 AWS WAF가 제일 마찰이 적습니다. 2월 과금 변경 뒤로는 보호 리소스 수를 기준으로 비용을 다시 계산해두는 게 좋습니다.
- 글로벌 엣지에서 봇과 API까지 한 계약으로 묶고, 튜닝 부담을 엔진과 서비스 쪽으로 넘기고 싶다면 Akamai 쪽입니다. 견적 방식이라는 점은 예산 일정에 미리 반영해야 합니다.
- 비용 예측 가능성과 빠른 도입이 우선이면 Cloudflare 정액 플랜이 단순합니다. DNS를 넘기는 결정만 받아들이면 됩니다.

WAF 비교에서 기능 표만 보면 다 비슷해 보입니다. 실제로 갈리는 건 검사 위치가 내 구조와 맞는지, 그리고 과금이 트래픽에 붙는지 리소스에 붙는지 정액인지입니다.
