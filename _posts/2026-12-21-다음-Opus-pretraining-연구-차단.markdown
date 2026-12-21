---
layout: post
title: "[AI] 다음 Opus, pretraining 연구 차단"
date: 2026-12-21 09:00:00 +0900
tags: [AI, Anthropic, Claude, Opus]
img: 2026-12-21-anthropic-opus-pretraining-thumbnail.svg
---

Anthropic이 다음 Opus부터 LLM pretraining 연구를 차단하겠다고 발표했습니다. 12월 18일, 공동창업자 Sam McCandlish가 "Expanding our safeguards on AI research"라는 글로 공개했습니다.

## 뭐가 막히나

차단 범위는 pretraining data, tokenizer, model architecture, optimizer, scaling입니다. 모델 크기와 무관하게 전부 막힙니다. 작은 모델로 우회하는 것도 안 됩니다.

차단된 요청은 숨기지 않고 보여주며, Anthropic 앱에서는 이전 Claude 모델로 자동 fallback됩니다. API 개발자는 fallback을 opt-in으로 선택할 수 있습니다.

막히지 않는 것도 있습니다. 대부분의 reinforcement learning과 kernel 작업은 다음 Opus에서 차단 대상이 아니고, 금융 모델·추천 시스템·사기 탐지 같은 non-LLM 머신러닝도 대상이 아닙니다. 일반적인 코딩 도움도 마찬가지입니다.

## 왜 막나

핵심 개념은 compute multiplier입니다. 같은 성능을 훨씬 적은 compute로 내게 해주는 알고리즘 개선인데, Anthropic은 이게 퍼지면 누구나 frontier급 모델을 만들 수 있게 된다고 봅니다. 아침에 공개된 compute multiplier가 오후면 전 세계 랩에서 쓰일 수 있다는 게 그들의 설명입니다.

그래서 차단만이 아니라 훈련 방식도 바꿨습니다. 11월 Claude Fable 5.2부터 공개 모델이 pretraining 방법, 아키텍처, kernel 연구에서 천천히만 나아지도록 훈련하고 있습니다. 목표는 공개 모델이 LLM R&D 능력에서 Claude Opus 5.5를 크게 넘지 않게 하는 것입니다.

배경에는 12월 10일 risk report 업데이트가 있습니다. 자동화된 AI R&D로 인한 catastrophic risk 등급이 "low"에서 "uncertain"으로 올라갔고, 내부 모델이 Responsible Scaling Policy의 자동 R&D 임계값을 넘었다고 합니다. Anthropic은 다음 대형 pretraining run을 최소 6주 늦췄습니다.

## 개발자 입장에서

- tokenizer를 만들거나 작은 언어모델 training loop를 짜는 워크플로가 있으면, 다음 Opus가 나왔을 때 깨지는지 테스트해봐야 합니다.
- 차단이 완벽하지 않다는 건 Anthropic도 인정합니다. 의도하지 않은 작업이 걸릴 수 있습니다.
- 내부 연구 모델에는 이 제한이 없습니다. 그래서 "자기들은 쓰고 남은 못 쓰게 한다"는 비판도 나옵니다.

모델이 다음 모델을 만드는 속도를 늦추려고, 모델 자체에 브레이크를 거는 시대가 됐습니다. 안전 조치인지 경쟁 우위 굳히기인지는 보는 사람마다 다르겠지만, 공개 모델의 능력 상한을 의도적으로 정한다는 점 자체가 새로운 국면입니다.

출처: [CNBC-TV18](https://www.cnbctv18.com/technology/anthropic-puts-limits-on-claude-as-ai-models-get-better-at-building-successors-20057836.htm)
