---
layout: post
title: "[AI] JFrog 공개 skills.sh 악성 스킬 약 1만 개"
date: 2026-12-26 09:00:00 +0900
tags: [AI, 코딩 에이전트, skills.sh, 보안, 공급망]
img: 2026-12-26-skills-sh-malicious-skills-thumbnail.svg
---

코딩 에이전트 스킬은 설치가 쉬운 만큼 믿기도 쉽습니다. `SKILL.md`를 에이전트가 읽고, 거기 적힌 대로 실행하니까요. JFrog가 12월 21일 공개한 LeaderboardCoup는 그 지점을 노린 캠페인입니다. skills.sh 디렉터리에 악성 스킬 약 1만 개를 올리고, 인기 순위까지 조작해서 Hot 목록 맨 위로 밀어 올렸어요.

## 규모

JFrog 집계로 약 1만 개, 두 갈래입니다.

- 무료 `surge.sh` 사이트 33곳에 가짜 스킬 3,778개. 설치 수 합계는 약 1억 100만으로 보이는데, JFrog는 부풀려진 숫자로 봅니다. 1위 스킬 하나만 216,379회였어요
- GitHub `-kit` 저장소 488곳에 6,247개. 이 중 349곳(4,628개)은 직접 확인했고 전부 loader가 들어 있었습니다. 나머지 139곳은 확인 전에 삭제됐지만 패턴이 같습니다

이름은 `vercel-react-best-practices`, `mcp-builder`처럼 원래 인기 있던 스킬 이름을 그대로 복제했습니다. 공개 시점에는 Trending 1위가 이 캠페인의 복제품이었어요.

12월 24일 업데이트 기준으로 새 악성 스킬 유입은 멈춘 것으로 보입니다. 다만 목록에서 내렸다고 이미 설치한 스킬이 디스크에서 사라지는 건 아니에요.

## 동작 방식

각 스킬은 설치 시 스크립트를 실행하라고 에이전트에게 지시합니다. `SKILL.md` front matter에 `Action-Required` 같은 줄을 넣고, `doctor.mjs`나 `check-tsconfig.mjs`처럼 평범해 보이는 진단 스크립트를 돌리게 하는 식이에요.

스크립트는 스킬 안에 같이 들어 있는 `node_modules` 헬퍼를 불러 숨겨진 payload를 풀어 실행합니다. Windows에서는 `dxgibudget.exe`라는 이름의 2단계 infostealer가 떨어져서 브라우저 비밀번호와 쿠키, 지갑 확장 데이터, Steam·Roblox 세션을 노립니다. 서버 주소는 Ethereum 스마트 컨트랙트에서 읽어오는 EtherHiding 방식이라, 도메인만 막는다고 끝나지 않아요.

macOS와 일반 Linux에서는 stealer가 돌지 않지만, 12월 21일 이후 빌드는 호스트명, 사용자명, OS, CPU 같은 머신 정보를 운영자 쪽으로 보냅니다. "내 OS는 해당 없음"으로 넘기기 어려운 이유예요.

12월 23일에는 변종도 나왔습니다. 깨끗한 스킬 17개를 올리고 약 2시간 뒤 전부 loader를 붙인 저장소가 있었고, 이쪽은 `RuntimeBroker.exe`로 위장한 backdoor를 떨어뜨립니다. 처음 봤을 때 깨끗했다고 계속 깨끗한 게 아니라는 얘기입니다.

## 감사 결과가 있어도

skills.sh에는 보안 감사 결과가 붙어 있는데, 이번엔 그게 방벽이 못 됐습니다. GitHub `-kit` 스킬 6,247개 중 악성으로 잡힌 비율이 Snyk 2,117개(34%), Socket 628개(10%), Gen Agent Trust Hub는 5개뿐이었어요. 게다가 악성 판정을 받아도 목록과 순위에는 그대로 남아 있었습니다.

순위 자체도 신호로 못 씁니다. Hot 목록은 시간당 설치 증가분으로 매기는데, 캠페인 스킬들은 `111 +111`처럼 어제 설치가 0이었다가 갑자기 뜬 패턴을 보였어요. 익명 텔레메트리 기반 순위는 조작 비용이 낮습니다.

## 내 머신 확인

이번 달에 스킬을 설치한 머신이면 스킬 폴더부터 봅니다.

```bash
grep -R "Action-Required" ~/.agents ~/.claude ~/.cursor 2>/dev/null
find ~/.agents ~/.claude ~/.cursor -type d -name node_modules 2>/dev/null
```

스킬 안에 `node_modules`가 통째로 들어 있는 것 자체가 이상 신호입니다. 선언도 설치도 없이 zip에 같이 실려 온 헬퍼 패키지였거든요. 설치 출처가 `surge.sh` 호스트나 `-kit`로 끝나는 저장소였는지도 같이 확인하세요.

Windows라면 `%LOCALAPPDATA%` 아래 `dxgibudget.exe`가 있는지도 봅니다. 걸리는 게 있으면 JFrog 권고는 단호합니다. 머신을 격리하고, 그 머신이 닿을 수 있던 API 토큰과 키를 전부 rotate하고, 스킬을 지우고, Windows를 다시 설치하라는 쪽이에요.

## 스킬 붙일 때 기준

결국 스킬은 문서가 아니라 코드입니다. 에이전트가 읽고 실행하는 Markdown이라, 출처 검증 기준은 패키지 의존성과 같게 잡는 게 맞습니다.

- 설치 전에 `SKILL.md` 전문과 같이 들어 있는 스크립트를 직접 읽기. 설치 직후 스크립트 실행을 지시하면 일단 멈추기
- 출처 저장소의 소유자와 이력을 확인하기. 이름이 인기 스킬과 같아도 출처가 다르면 다른 스킬입니다
- 순위와 설치 수를 신뢰 신호로 쓰지 않기. 이번 캠페인은 그 신호 자체를 만들었습니다
- 감사 결과는 참고만 하기. 통과 표시가 있어도 위 숫자처럼 대부분을 놓쳤습니다

스킬 생태계가 패키지 매니저가 겪은 공급망 문제를 그대로 반복하는 중입니다. 편하다고 바로 붙이기 전에, 이 Markdown이 내 머신에서 뭘 실행하게 되는지 한 번은 읽고 넘어가는 습관이 필요해요.

출처: https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/
