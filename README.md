# 페트병 수거함 포인트 웹앱

Neon(Postgres) + Netlify Functions + GitHub 구조입니다.

## 구조
```
public/index.html              학생 화면 (기부하기, 뽑기 룰렛, 반/개인 랭킹)
public/admin.html              교사용 탭 (번호별 점수·남은 점수, 기부 기록 취소, 뽑기 기록·상품 지급 체크)
netlify/functions/donate.mjs   기부 저장 API (점수는 서버에서 계산)
netlify/functions/ranking.mjs  랭킹 조회 API
netlify/functions/balance.mjs  내 포인트(모은 점수 - 뽑기에 쓴 점수) 조회 API
netlify/functions/spin.mjs     뽑기 API (당첨은 서버에서 추첨, 포인트 차감)
netlify/functions/admin.mjs    교사용 API (코드 확인 후 조회/취소/지급 체크)
db/schema.sql                  전체 테이블 (donations + spins)
db/schema_spin_only.sql        뽑기용 테이블(spins)만 추가할 때 사용
netlify.toml, package.json
```

## 배포 순서
1. **Neon**: SQL Editor에서 `db/schema.sql` 실행
   (이미 donations 테이블을 만들었다면 `db/schema_spin_only.sql`만 실행해도 됩니다)
2. **GitHub**: 이 폴더 전체를 저장소에 push
3. **Netlify**: 저장소 연결 → Site settings → Environment variables
   - `DATABASE_URL` = Neon connection string (필수)
   - `TEACHER_CODE` = 교사용 코드 (선택, 없으면 기본값 0227)

## 점수 규칙
| 유형 | 점수 |
|---|---|
| 500ml 이하 | 1점 |
| 500ml~2L 미만 | 2점 |
| 2L 이상 | 3점 |
| 테이크아웃컵 | 1점 |

점수 = 유형별 점수 × 개수 (한 번에 최대 100개)

## 뽑기 규칙
- 뽑기 1회 = 10점을 사용하며, 포인트가 10점 미만이면 뽑을 수 없습니다. 사용한 점수는 "남은 점수"에서만 빠지고, **반/개인 랭킹 점수는 줄어들지 않습니다.**
- 확률: 꽝 60% / 4등(오트밀) 20% / 3등(젤리) 10% / 2등(초콜릿) 7% / 1등(자유 간식) 3%
- 뽑기 전에 반·번호를 고르고 "본인이 맞나요?"를 한 번 더 확인합니다.
- 당첨 상품은 교사용 탭 → "뽑기 기록"에서 확인하고, 나눠준 뒤 "지급 완료"에 체크합니다.
