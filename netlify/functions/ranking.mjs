import { neon } from "@neondatabase/serverless";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });

// classes : 반별 누적 포인트 (지금까지 모은 점수, 뽑기를 해도 줄지 않음)
// students: 개인별 total(누적) / current(현재 = 누적 - 뽑기에 쓴 점수)
// months  : 개인별 월별 점수
export default async () => {
  const sql = neon(process.env.DATABASE_URL);

  let earned, spent;
  try {
    earned = await sql`
      SELECT class_no, student_no, SUM(points)::int AS total
      FROM donations GROUP BY class_no, student_no`;
    spent = await sql`
      SELECT class_no, student_no, SUM(cost)::int AS spent
      FROM spins GROUP BY class_no, student_no`;
  } catch (e) {
    // spins 테이블이 아직 없어도 누적 랭킹은 보이도록 함
    if (!/relation "spins" does not exist/i.test(String(e?.message || e))) throw e;
    earned = earned ?? (await sql`
      SELECT class_no, student_no, SUM(points)::int AS total
      FROM donations GROUP BY class_no, student_no`);
    spent = [];
  }

  const spentMap = new Map(spent.map((s) => [`${s.class_no}-${s.student_no}`, s.spent]));
  const students = earned.map((e) => ({
    class_no: e.class_no,
    student_no: e.student_no,
    total: e.total,
    current: e.total - (spentMap.get(`${e.class_no}-${e.student_no}`) || 0),
  }));

  // 반별 합계 (기록이 없는 반도 0점으로 표시)
  const classes = [1, 2, 3, 4].map((c) => {
    const mine = students.filter((s) => s.class_no === c);
    return {
      class_no: c,
      total: mine.reduce((a, s) => a + s.total, 0),
      current: mine.reduce((a, s) => a + s.current, 0),
    };
  });

  // 월별 기부 점수 (한국 시간 기준 달). 뽑기에 쓴 점수와 상관없이 그 달에 모은 점수입니다.
  const months = await sql`
    SELECT to_char(created_at AT TIME ZONE 'Asia/Seoul', 'YYYY-MM') AS month,
           class_no, student_no, SUM(points)::int AS points
    FROM donations
    GROUP BY 1, class_no, student_no
  `;

  return json({ classes, students, months });
};

export const config = { path: "/api/ranking" };
