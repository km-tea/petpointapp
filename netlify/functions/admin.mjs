import { neon } from "@neondatabase/serverless";

// 교사용 코드: Netlify 환경변수 TEACHER_CODE로 바꿀 수 있고, 없으면 0227 사용
const TEACHER_CODE = process.env.TEACHER_CODE || "0227";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });

export default async (req) => {
  if (req.method !== "POST") return json({ error: "POST만 가능합니다." }, 405);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "잘못된 요청입니다." }, 400);
  }

  if (String(body.code) !== TEACHER_CODE)
    return json({ error: "교사용 코드가 올바르지 않아요." }, 401);

  const sql = neon(process.env.DATABASE_URL);

  // 기부 기록 취소(삭제)
  if (body.action === "delete") {
    const id = Number(body.id);
    if (!Number.isInteger(id) || id < 1) return json({ error: "잘못된 기록입니다." }, 400);
    const deleted = await sql`DELETE FROM donations WHERE id = ${id} RETURNING id`;
    if (deleted.length === 0) return json({ error: "이미 삭제되었거나 없는 기록이에요." }, 404);
    return json({ ok: true, id });
  }

  // 뽑기 상품 지급 완료 표시 / 해제
  if (body.action === "claim") {
    const id = Number(body.id);
    if (!Number.isInteger(id) || id < 1) return json({ error: "잘못된 기록입니다." }, 400);
    const claimed = body.claimed === true;
    const updated = await sql`UPDATE spins SET claimed = ${claimed} WHERE id = ${id} RETURNING id`;
    if (updated.length === 0) return json({ error: "없는 뽑기 기록이에요." }, 404);
    return json({ ok: true, id, claimed });
  }

  // 뽑기 기록 취소(삭제) → 사용했던 포인트가 돌아옵니다
  if (body.action === "deleteSpin") {
    const id = Number(body.id);
    if (!Number.isInteger(id) || id < 1) return json({ error: "잘못된 기록입니다." }, 400);
    const deleted = await sql`DELETE FROM spins WHERE id = ${id} RETURNING id`;
    if (deleted.length === 0) return json({ error: "이미 삭제되었거나 없는 기록이에요." }, 404);
    return json({ ok: true, id });
  }

  // 번호별 유형별 개수와 총점
  const students = await sql`
    SELECT class_no, student_no,
           SUM(points)::int AS total,
           COALESCE(SUM(qty) FILTER (WHERE bottle_type = 'small'), 0)::int  AS small,
           COALESCE(SUM(qty) FILTER (WHERE bottle_type = 'medium'), 0)::int AS medium,
           COALESCE(SUM(qty) FILTER (WHERE bottle_type = 'large'), 0)::int  AS large,
           COALESCE(SUM(qty) FILTER (WHERE bottle_type = 'cup'), 0)::int    AS cup
    FROM donations
    GROUP BY class_no, student_no
  `;

  // 최근 기부 기록 200건
  const recent = await sql`
    SELECT id, class_no, student_no, bottle_type, qty, points, created_at
    FROM donations
    ORDER BY created_at DESC, id DESC
    LIMIT 200
  `;

  // 번호별 뽑기에 사용한 포인트
  const spent = await sql`
    SELECT class_no, student_no, SUM(cost)::int AS spent
    FROM spins
    GROUP BY class_no, student_no
  `;

  // 최근 뽑기 기록 200건
  const spins = await sql`
    SELECT id, class_no, student_no, prize, cost, claimed, created_at
    FROM spins
    ORDER BY created_at DESC, id DESC
    LIMIT 200
  `;

  return json({ students, recent, spent, spins });
};

export const config = { path: "/api/admin" };
