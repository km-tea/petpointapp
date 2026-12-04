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

  const sql = neon(process.env.DATABASE_URL);
  const [b] = await sql`
    SELECT
      (SELECT COALESCE(SUM(points), 0) FROM donations WHERE class_no = ${classNo} AND student_no = ${studentNo})::int AS earned,
      (SELECT COALESCE(SUM(cost), 0)   FROM spins     WHERE class_no = ${classNo} AND student_no = ${studentNo})::int AS spent
  `;

  return json({ earned: b.earned, spent: b.spent, balance: b.earned - b.spent, cost: SPIN_COST });
};

export const config = { path: "/api/balance" };
