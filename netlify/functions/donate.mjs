import { neon } from "@neondatabase/serverless";

// 점수는 반드시 서버에서 계산합니다 (브라우저 값을 믿지 않음)
// small/medium/large: 페트병, cup: 테이크아웃컵, milk_s/milk_l: 우유곽(500ml 이하 / 500ml 이상)
const POINTS = { small: 1, medium: 2, large: 3, cup: 1, milk_s: 1, milk_l: 2 };
const MAX_QTY = 100;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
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
  const type = String(body.type);
  const qty = Number(body.qty);

  if (!Number.isInteger(classNo) || classNo < 1 || classNo > 4)
    return json({ error: "반을 확인해 주세요." }, 400);
  if (!Number.isInteger(studentNo) || studentNo < 1 || studentNo > 30)
    return json({ error: "번호를 확인해 주세요." }, 400);
  if (!(type in POINTS)) return json({ error: "유형을 확인해 주세요." }, 400);
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY)
    return json({ error: `개수는 1~${MAX_QTY} 사이로 입력해 주세요.` }, 400);

  const points = POINTS[type] * qty;
  const sql = neon(process.env.DATABASE_URL);

  await sql`
    INSERT INTO donations (class_no, student_no, bottle_type, qty, points)
    VALUES (${classNo}, ${studentNo}, ${type}, ${qty}, ${points})
  `;

  const [total] = await sql`
    SELECT COALESCE(SUM(points), 0)::int AS total
    FROM donations
    WHERE class_no = ${classNo} AND student_no = ${studentNo}
  `;

  return json({ ok: true, points, total: total.total });
};

export const config = { path: "/api/donate" };
