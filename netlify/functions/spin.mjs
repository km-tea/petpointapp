import { neon } from "@neondatabase/serverless";
import { randomInt } from "node:crypto";

// 뽑기 1회 비용: 항상 10포인트 (포인트가 10점 미만이면 뽑을 수 없음)
const SPIN_COST = 10;

// 확률(합계 100): 꽝 60 / 4등 20 / 3등 12 / 2등 5 / 1등 3  (학생 화면에는 공개하지 않음)
// 룰렛과 제비뽑기 모두 이 함수 하나로 추첨합니다. (제비를 어느 칸에서 고르든 결과는 서버가 정함)
function drawPrize() {
  const r = randomInt(100); // 0~99, 서버에서만 추첨
  if (r < 60) return "miss";
  if (r < 80) return "p4";
  if (r < 92) return "p3";
  if (r < 97) return "p2";
  return "p1";
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

export default async (req) => {
  if (req.method !== "POST") return json({ error: "POST만 가능합니다." }, 405);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "잘못된 요청입니다." }, 400);
  }

  const classNo = Number(body.classNo);
  const studentNo = Number(body.studentNo);
  if (!Number.isInteger(classNo) || classNo < 1 || classNo > 4)
    return json({ error: "반을 확인해 주세요." }, 400);
  if (!Number.isInteger(studentNo) || studentNo < 1 || studentNo > 30)
    return json({ error: "번호를 확인해 주세요." }, 400);

  try {
  const sql = neon(process.env.DATABASE_URL);
  const prize = drawPrize();

  // 같은 학생이 동시에 여러 번 눌러도 포인트가 모자라면 저장되지 않도록 한 트랜잭션에서 처리
  const [, inserted] = await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(${classNo * 100 + studentNo})`,
    sql`
      INSERT INTO spins (class_no, student_no, prize, cost)
      SELECT ${classNo}, ${studentNo}, ${prize}, ${SPIN_COST}
      WHERE
        (SELECT COALESCE(SUM(points), 0) FROM donations
          WHERE class_no = ${classNo} AND student_no = ${studentNo})
        -
        (SELECT COALESCE(SUM(cost), 0) FROM spins
          WHERE class_no = ${classNo} AND student_no = ${studentNo})
        >= ${SPIN_COST}
      RETURNING id
    `,
  ]);

  if (inserted.length === 0)
    return json({ error: "포인트가 부족해요. 페트병을 더 기부해 주세요!" }, 400);

  const [b] = await sql`
    SELECT
      (SELECT COALESCE(SUM(points), 0) FROM donations WHERE class_no = ${classNo} AND student_no = ${studentNo})::int AS earned,
      (SELECT COALESCE(SUM(cost), 0)   FROM spins     WHERE class_no = ${classNo} AND student_no = ${studentNo})::int AS spent
  `;

  return json({ ok: true, prize, cost: SPIN_COST, balance: b.earned - b.spent });
  } catch (e) {
    console.error("spin error:", e);
    const msg = String(e?.message || e);
    if (/relation "spins" does not exist/i.test(msg))
      return json({ error: "뽑기 테이블이 아직 없어요. 선생님께 알려 주세요. (Neon에서 schema_spin_only.sql 실행 필요)" }, 500);
    return json({ error: "서버 오류가 났어요. 잠시 뒤 다시 해 보세요.", detail: msg }, 500);
  }
};

export const config = { path: "/api/spin" };
