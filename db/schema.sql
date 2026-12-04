-- Neon SQL Editor에서 한 번 실행하세요.
CREATE TABLE IF NOT EXISTS donations (
  id          BIGSERIAL PRIMARY KEY,
  class_no    SMALLINT NOT NULL CHECK (class_no BETWEEN 1 AND 4),
  student_no  SMALLINT NOT NULL CHECK (student_no BETWEEN 1 AND 30),
  bottle_type TEXT     NOT NULL CHECK (bottle_type IN ('small', 'medium', 'large', 'cup')),
  qty         INTEGER  NOT NULL CHECK (qty > 0),
  points      INTEGER  NOT NULL CHECK (points > 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_donations_student ON donations (class_no, student_no);
