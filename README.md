# 페트병 수거함 포인트 웹앱

Neon(Postgres) + Netlify Functions + GitHub 구조입니다.

## 구조
```
public/index.html              학생 화면 (기부하기, 뽑기 룰렛, 반/개인 랭킹)
public/admin.html              교사용 화면 (점수 현황 / 보상 / 초기화 탭)
netlify/functions/donate.mjs   기부 저장 API (점수는 서버에서 계산)
netlify/functions/ranking.mjs  랭킹 조회 API (누적 포인트 + 현재 포인트)
netlify/functions/balance.mjs  내 포인트(모은 점수 - 뽑기에 쓴 점수) 조회 API
netlify/functions/spin.mjs     뽑기 API (당첨은 서버에서 추첨, 포인트 차감)
netlify/functions/admin.mjs    교사용 API (코드 확인 후 조회/취소/지급 체크)
db/schema.sql                  전체 테이블 (donations + spins)
db/schema_spin_only.sql        뽑기용 테이블(spins)만 추가할 때 사용
db/migrate_milk.sql            우유곽 추가용 (이미 donations 테이블이 있을 때 한 번 실행)
netlify.toml, package.json
```

## 배포 순서
1. **Neon**: SQL Editor에서 아래를 실행
   - 처음 만드는 경우: `db/schema.sql` 전체
   - 이미 donations 테이블이 있는 경우: `db/schema_spin_only.sql`(뽑기 테이블, 아직 안 했다면) + `db/migrate_milk.sql`(우유곽 추가, 필수)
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
| 우유곽 500ml 이하 | 1점 |
| 우유곽 500ml 이상 | 2점 |

점수 = 유형별 점수 × 개수 (한 번에 최대 100개)

## 뽑기 규칙
- 뽑기를 누르면 먼저 **🎰 룰렛** 또는 **🎫 제비뽑기** 중 하나를 고릅니다. 제비뽑기는 12장의 제비 중 하나를 학생이 직접 눌러 결과를 확인합니다.
- 룰렛과 제비뽑기는 **같은 확률**을 씁니다. 결과는 서버가 정하므로 어떤 제비를 골라도 확률은 같습니다.
- 뽑기 1회 = 10점을 사용하며, 포인트가 10점 미만이면 뽑을 수 없습니다. 사용한 점수는 "남은 점수"에서만 빠지고, **반/개인 랭킹 점수는 줄어들지 않습니다.**
- 확률(서버에서만 추첨, 학생 화면에는 공개하지 않음): 꽝 60% / 4등(오트밀) 20% / 3등(젤리) 12% / 2등(초콜릿) 5% / 1등(자유 간식) 3%
- 뽑기 전에 반·번호를 고르고 "본인이 맞나요?"를 한 번 더 확인합니다.
- 4등 이상 당첨은 교사용 화면 → "🎁 보상" 탭에 자동으로 기록됩니다. 상품을 나눠준 뒤 "지급 완료"에 체크하고, 미지급만 따로 볼 수 있습니다.

## 랭킹 (학생 첫 화면)
- **왼쪽 · 반별 누적 랭킹**: 반 전체가 지금까지 모은 점수. 뽑기를 해도 줄어들지 않습니다.
- **오른쪽 · 개인별 랭킹 TOP 20**: 버튼으로 두 가지를 전환합니다.
  - 📅 **월별 랭킹**: 그 달에 모은 점수(한국 시간 기준). 달이 바뀌면 새로 시작하고, ◀ ▶ 로 지난달 랭킹도 볼 수 있습니다.
  - 💰 **현재 포인트 랭킹**: 누적 점수 - 뽑기에 쓴 점수.

## 전체 초기화 (교사용 → ⚙️ 초기화 탭)
- 모든 기부 기록, 뽑기·보상 기록이 삭제되어 반별·개인별(월별·현재 포함) 모든 점수가 0점이 됩니다. 되돌릴 수 없습니다.
- 먼저 "번호별 점수 내려받기(CSV)"로 백업하는 것을 권장합니다.
- 실수 방지를 위해 "초기화" 글자를 직접 입력해야 버튼이 켜지고, 한 번 더 확인 창이 뜹니다.

## 글꼴
- 학생·교사 화면 모두 구글 폰트의 **주아(Jua)** 를 사용합니다. 태블릿이 인터넷에 연결되어 있으면 자동으로 불러옵니다.
- 인터넷이 안 되면 기본 한글 글꼴로 대신 보이며, 기능에는 영향이 없습니다.
- 다른 글꼴로 바꾸려면 `public/index.html`, `public/admin.html` 맨 위의 `fonts.googleapis.com` 링크와 `font-family` 의 `"Jua"` 를 바꾸세요.
  (귀여운 한글 글꼴 예: Gamja Flower, Do Hyeon, Gaegu, Single Day)
