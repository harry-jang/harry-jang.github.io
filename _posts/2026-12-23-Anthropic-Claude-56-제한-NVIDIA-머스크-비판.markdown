---
layout: post
title: "[AI] Anthropic Claude 5.6 제한, NVIDIA·머스크 비판"
date: 2026-12-23
categories: [ai]
tags: [AI, Anthropic, Claude, pretraining]
img: 2026-12-23-anthropic-claude56-criticism-thumbnail.svg
---

Anthropic이 Claude Opus 5.6부터 LLM pretraining 연구를 막기 시작하자, NVIDIA와 일론 머스크, 얀 르쿤이 공개 비판에 나섰습니다.

## 제한 내용

12월 18일 발표, 21일 Opus 5.6 출시와 함께 적용됐습니다. 막히는 건 pretraining data, tokenizer, model architecture, optimizer, scaling 다섯 가지이고 모델 크기와 무관합니다. 걸리면 알림과 함께 Opus 5.5가 이어받고, Sonnet 5.6에는 이 차단이 없습니다. 금융·추천·사기 탐지 같은 non-LLM 작업과 일반 RL·kernel 작업은 대상이 아닙니다.

Anthropic 내부 연구 모델은 제외입니다. 대신 다음 대형 pretraining을 최소 6주 미뤘고, 모든 frontier 개발사에 60~90일 대기 기간을 두는 법을 지지한다고 했습니다.

## 비판 쪽

줄기는 '사다리 걷어차기'입니다. 자기는 연구 모델을 그대로 쓰면서 남의 연구는 막는다는 지적이에요.

- NVIDIA는 19일 공식 X에 연구 제한 시도가 혼란스럽다고 올렸고, 젠슨 황이 오픈소스 필요성을 말한 인터뷰 영상을 붙였습니다. 8시간 만에 130만 회 조회됐습니다.
- 머스크는 "좋은 지적"이라며 동의했습니다.
- 허깅페이스 CEO 클레망 들랑그는 권력 집중을, 얀 르쿤은 "중세의 암흑주의"라고 비판했습니다.

## Anthropic 답

Opus 5.6 발표문에서 외부 pretraining 연구를 막는 판단은 그대로라고 했습니다. 다만 내부 AI R&D에도 제한이 있어야 한다는 지적에는 공감한다고 밝혔습니다. 배경에는 중국 기업의 distillation 주장도 있습니다. Anthropic은 Claude가 권위주의 정권의 격차 축소에 쓰이길 원치 않는다고 했습니다.

21일 글에서 쓴 pretraining 차단, 어제 ETH 글과 이어지는 얘기입니다. 내부 모델은 수학 가설을 반증하는데 공개 모델은 연구 자체가 제한되는 구조가, 안전 조치인지 경쟁 우위 굳히기인지 논쟁이 커지고 있습니다.

출처: [DailySay Tech](https://tech.dailysay.me/ko/articles/anthropic-blocks-llm-pretraining-research-claude-opus)
