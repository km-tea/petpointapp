-- 우유곽(milk_s: 500ml 이하 1점, milk_l: 500ml 이상 2점) 추가용
-- 이미 donations 테이블이 있는 경우 Neon SQL Editor에서 한 번만 실행하세요. (기존 기록은 그대로 유지됩니다)
ALTER TABLE donations DROP CONSTRAINT IF EXISTS donations_bottle_type_check;
ALTER TABLE donations ADD CONSTRAINT donations_bottle_type_check
  CHECK (bottle_type IN ('small', 'medium', 'large', 'cup', 'milk_s', 'milk_l'));
