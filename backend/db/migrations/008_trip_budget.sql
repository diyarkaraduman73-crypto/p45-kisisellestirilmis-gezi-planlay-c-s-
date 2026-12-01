-- Migration 008: Bütçe Optimizasyon Modülü (Hafta 11)

-- Rotanın bütçe kısıtı: kişi sayısı ve TÜM gezi için toplam üst sınır (TL).
-- budget_limit NULL = sınır konmamış (maliyet yine hesaplanır, öneri üretilmez).
-- Maliyetin kendisi SAKLANMAZ: plan veya katalog değişince bayat kalmasın diye her istekte yeniden hesaplanır.
ALTER TABLE trips ADD COLUMN IF NOT EXISTS budget_limit INTEGER;
ALTER TABLE trips ADD COLUMN IF NOT EXISTS travelers    SMALLINT NOT NULL DEFAULT 1;

ALTER TABLE trips DROP CONSTRAINT IF EXISTS chk_trips_budget_limit;
ALTER TABLE trips ADD CONSTRAINT chk_trips_budget_limit
  CHECK (budget_limit IS NULL OR budget_limit BETWEEN 1 AND 10000000);        -- iş kuralı B1
ALTER TABLE trips DROP CONSTRAINT IF EXISTS chk_trips_travelers;
ALTER TABLE trips ADD CONSTRAINT chk_trips_travelers CHECK (travelers BETWEEN 1 AND 20); -- iş kuralı B2

-- Bütçe önerilerinde "aynı ilgi alanında, daha ucuz" alternatif aranır
CREATE INDEX IF NOT EXISTS idx_pois_city_interest_price ON pois (city_id, interest_id, price_level) WHERE is_active;
