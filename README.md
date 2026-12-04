# 페트병 수거함 포인트 웹앱 (초안)

Neon(Postgres) + Netlify Functions + GitHub 구조입니다.

## 구조
```
public/index.html              첫 페이지 (기부하기 버튼, 반/개인 랭킹)
public/admin.html              교사용 탭 (번호별 점수 상세, 최근 기록, 기록 취소)
netlify/functions/admin.mjs    교사용 조회 API (코드 확인 후 데이터 반환)
netlify/functions/donate.mjs   기부 저장 API (점수는 서버에서 계산)
netlify/functions/ranking.mjs  랭킹 조회 API
db/schema.sql                  Neon에서 한 번 실행할 테이블 생성문
netlify.toml, package.json
```

## 배포 순서
1. **Neon**: 프로젝트 생성 → SQL Editor에서 `db/schema.sql` 실행 → Connection string 복사
2. **GitHub**: 이 폴더를 저장소로 push
3. **Netlify**: GitHub 저장소 연결 → Site settings → Environment variables에
   `DATABASE_URL` = Neon connection string 추가 → 배포

   - (선택) `TEACHER_CODE` = 교사용 코드. 설정하지 않으면 기본값 `0227`이 사용됩니다.
   - 코드를 바꾸고 싶다면 코드 파일이 아니라 이 환경변수로 바꾸세요. (GitHub에 코드가 노출되지 않음)

## 점수 규칙
| 유형 | 점수 |
|---|---|
| 500ml 이하 | 1점 |
| 500ml~2L 미만 | 2점 |
| 2L 이상 | 3점 |
| 테이크아웃컵 | 1점 |

점수 = 유형별 점수 × 개수 (한 번에 최대 100개)
