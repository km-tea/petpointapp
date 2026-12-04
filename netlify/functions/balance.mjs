import { neon } from "@neondatabase/serverless";

const SPIN_COST = 10;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

// 내 포인트 조회: 모은 점수 - 뽑기에 쓴 점수
export default async (req) => {
  const url = new URL(req.url);
  const classNo = Number(url.searchParams.get("classNo"));
  const studentNo = Number(url.searchParams.get("studentNo"));
  if (!Number.isInteger(classNo) || classNo < 1 || classNo > 4)
    return json({ error: "반을 확인해 주세요." }, 400);
  if (!Number.isInteger(studentNo) || studentNo < 1 || studentNo > 30)
    return json({ error: "번호를 확인해 주세요." }, 400);

  try {
    const sql = neon(process.env.DATABASE_URL);
    const [b] = await sql`
      SELECT
        (SELECT COALESCE(SUM(points), 0) FROM donations WHERE class_no = ${classNo} AND student_no = ${studentNo})::int AS earned,
        (SELECT COALESCE(SUM(cost), 0)   FROM spins     WHERE class_no = ${classNo} AND student_no = ${studentNo})::int AS spent
    `;
    return json({ earned: b.earned, spent: b.spent, balance: b.earned - b.spent, cost: SPIN_COST });
  } catch (e) {
    console.error("balance error:", e);
    const msg = String(e?.message || e);
    if (/relation "spins" does not exist/i.test(msg))
      return json({ error: "뽑기 테이블이 아직 없어요. 선생님께 알려 주세요. (Neon에서 schema_spin_only.sql 실행 필요)" }, 500);
    return json({ error: "서버 오류가 났어요. 잠시 뒤 다시 해 보세요.", detail: msg }, 500);
  }
};

export const config = { path: "/api/balance" };
