---
layout: post
title: "[PostgreSQL 19] ON CONFLICT DO SELECT, get-or-create 한 문장으로"
date: 2027-01-02 09:00:00 +0900
tags: [PostgreSQL, 데이터베이스, 백엔드, SQL]
img: 2027-01-02-postgresql19-on-conflict-thumbnail.svg
---

태그가 있으면 가져오고, 없으면 만들어서 가져오는 코드. 백엔드 하다 보면 꼭 한 번은 만나죠. 이메일로 유저 찾기, 이름으로 태그 찾기, 푸시 토큰으로 디바이스 찾기 같은 get-or-create 패턴입니다.

지금까지 이걸 한 문장으로 처리하려면 보통 이렇게 썼습니다.

```sql
INSERT INTO tags (name)
VALUES ('postgres')
ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
RETURNING *;
```

동작은 합니다. 그런데 이 `DO UPDATE`는 사실 아무것도 바꾸지 않으면서 행을 새로 쓰는 척하는 코드예요. `DO NOTHING`으로는 기존 행을 돌려받을 수 없어서, 읽으려고 쓰는 흉내를 낸 겁니다.

PostgreSQL 19부터는 원래 하고 싶었던 문장이 그대로 됩니다. 이 패턴과 기존 우회법의 비용은 [Postgres 19 Fixes the Get-or-Create Race](https://dev.to/tl77/postgres-19-fixes-the-get-or-create-race-4dhp) 글에서 자세히 다뤘고, 아래 정리도 그 내용을 기준으로 했습니다.

```sql
INSERT INTO tags (name)
VALUES ('postgres')
ON CONFLICT (name) DO SELECT
RETURNING *;
```

새 태그면 insert 되고, 이미 있으면 기존 행이 그대로 돌아옵니다. 행을 수정하지 않으니 새 버전도 안 생기고, UPDATE 트리거도 안 돌고, `updated_at`이 괜히 바뀌는 일도 없습니다.

## 기존 방식이 왜 아쉬웠나

SELECT 먼저 하고 없으면 INSERT 하는 방식은 동시 요청에서 깨집니다. 두 요청이 동시에 "없네"를 보고 둘 다 insert를 시도하죠. unique 제약이 있으면 하나가 에러 나고, 없으면 중복 행이 조용히 생깁니다.

그래서 보통 세 가지 중 하나를 골랐습니다.

- unique violation 예외를 잡고 다시 SELECT 하기. 트랜잭션 안이면 실패한 문장이 트랜잭션 전체를 abort 시켜서 savepoint까지 챙겨야 합니다.
- `DO NOTHING` 후 SELECT 하기. 충돌 시 `RETURNING`이 비어서, 이미 있는 경우가 오히려 쿼리 두 번입니다.
- `DO UPDATE SET name = EXCLUDED.name` 하기. 한 문장이지만 호출할 때마다 행 버전이 새로 생기고, WAL도 쓰고, UPDATE 트리거까지 돕니다. 자주 조회되는 행이면 lock contention도 붙습니다.

`DO SELECT`는 이 셋의 단점을 한 번에 없앱니다. 한 문장, 추가 write 없음, 행은 항상 반환.

## 쓸 때 챙길 것

규칙은 짧습니다.

- `RETURNING`이 필수입니다. 행을 돌려받는 게 목적이라 없으면 에러가 납니다.
- 충돌 기준이 될 unique 제약이나 unique index가 있어야 합니다. exclusion 제약은 안 됩니다.
- 테이블에 `SELECT` 권한이 필요합니다. `FOR UPDATE`나 `FOR SHARE`를 붙이면 최소 한 컬럼에 `UPDATE` 권한도 필요합니다.
- `WHERE` 조건을 붙일 수 있는데, 조건에 안 맞는 기존 행은 반환되지 않습니다. "활성 유저만 가져오거나 만들기" 같은 쿼리는 빈 결과가 나올 수 있으니 그 경우를 코드에서 따로 처리해야 합니다.

새로 만든 건지 원래 있던 건지 구분하고 싶으면 `old`를 쓸 수 있습니다.

```sql
INSERT INTO users (email, name)
VALUES ('alice@example.com', 'Alice')
ON CONFLICT (email) DO SELECT
RETURNING (old.id IS NULL) AS created, *;
```

가입 환영 메일을 신규 가입 때만 보내야 한다면 이 플래그 하나로 충분합니다. 다만 이 쿼리 형태는 문서가 예시로 보여주는 건 아니라서, 운영에 넣기 전에 19 환경에서 한 번 돌려보고 쓰는 게 안전합니다.

## lock은 필요할 때만

기본 `DO SELECT`는 기존 행에 lock을 걸지 않습니다. 태그 id만 가져다 쓰는 경우라면 그게 맞죠. 인기 태그 하나에 동시 조회가 몰려도 줄 설 일이 없습니다.

반대로 같은 트랜잭션 안에서 그 행 상태가 그대로여야 한다면 lock을 명시해야 합니다.

```sql
BEGIN;

INSERT INTO carts (user_id) VALUES (42)
ON CONFLICT (user_id) DO SELECT FOR UPDATE
RETURNING id, status;

-- status가 open인지 확인한 뒤 아이템 추가
COMMIT;
```

장바구니가 그 사이 결제 완료로 바뀌는 걸 막아야 할 때 쓰는 형태입니다. lock은 트랜잭션 끝까지 유지되니, 이 상태에서 외부 API 호출 같은 느린 작업을 끼워 넣으면 안 됩니다.

그리고 진짜로 값을 바꿔야 하는 경우, 예를 들어 디바이스 토큰의 `last_seen_at`을 매번 갱신해야 한다면 그건 여전히 `DO UPDATE`가 맞습니다. `DO SELECT`가 대체하는 건 가짜 update지, 진짜 update가 아닙니다.

## 전환 순서

이 문법은 PostgreSQL 19부터만 됩니다. 18 이하에서는 파싱 자체가 안 되니 순서가 중요합니다. DB를 먼저 19로 올리고, 쿼리 변경은 그다음에 따로 배포하세요. 코드가 먼저 나가면 get-or-create가 전부 한 번에 깨집니다.

운영 DB만 챙기면 끝이 아닙니다. CI 컨테이너 이미지, 로컬 docker-compose, 스테이징까지 쿼리가 닿는 곳은 전부 19여야 합니다.

get-or-create는 사소해 보여서 대충 짜기 쉬운데, 동시성 앞에서는 꼭 티가 나는 패턴입니다. 19로 올린 뒤에는 읽으려고 쓰는 흉내를 그만둬도 됩니다.
