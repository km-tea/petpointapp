-- Neon SQL Editor에서 한 번 실행하세요.
CREATE TABLE IF NOT EXISTS donations (
  id          BIGSERIAL PRIMARY KEY,
  class_no    SMALLINT NOT NULL CHECK (class_no BETWEEN 1 AND 4),
  student_no  SMALLINT NOT NULL CHECK (student_no BETWEEN 1 AND 30),
  bottle_type TEXT     NOT NULL CHECK (bottle_type IN ('small', 'medium', 'large', 'cup', 'milk_s', 'milk_l')),
  qty         INTEGER  NOT NULL CHECK (qty > 0),
  points      INTEGER  NOT NULL CHECK (points > 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_donations_student ON donations (class_no, student_no);

-- ===== 뽑기(룰렛) 기능용 테이블 (Neon SQL Editor에서 실행) =====
CREATE TABLE IF NOT EXISTS spins (
  id         BIGSERIAL PRIMARY KEY,
  class_no   SMALLINT NOT NULL CHECK (class_no BETWEEN 1 AND 4),
  student_no SMALLINT NOT NULL CHECK (student_no BETWEEN 1 AND 30),
  prize      TEXT     NOT NULL CHECK (prize IN ('miss', 'p4', 'p3', 'p2', 'p1')),
  cost       INTEGER  NOT NULL CHECK (cost >= 0),
  claimed    BOOLEAN  NOT NULL DEFAULT false,   -- 교사가 상품을 지급했는지
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_spins_student ON spins (class_no, student_no);
