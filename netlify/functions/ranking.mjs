import { neon } from "@neondatabase/serverless";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });

export default async () => {
  const sql = neon(process.env.DATABASE_URL);

  // 반별 랭킹 (기부 기록이 없는 반도 0점으로 표시)
  const classes = await sql`
    SELECT c.class_no,
           COALESCE(SUM(d.points), 0)::int AS total
    FROM generate_series(1, 4) AS c(class_no)
    LEFT JOIN donations d ON d.class_no = c.class_no
    GROUP BY c.class_no
    ORDER BY total DESC, c.class_no ASC
  `;

  // 개인별 랭킹 TOP 20
  const students = await sql`
    SELECT class_no, student_no, SUM(points)::int AS total
    FROM donations
    GROUP BY class_no, student_no
    ORDER BY total DESC, class_no ASC, student_no ASC
    LIMIT 20
  `;

  return json({ classes, students });
};

export const config = { path: "/api/ranking" };
