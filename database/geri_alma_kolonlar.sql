-- Bugün eklenen kolonları kaldırma scripti
-- Bu dosyayı çalıştırarak bugün eklediğimiz kolonları ve trigger'ları kaldırabilirsiniz

USE yeni_kds_pr;

-- 1. Trigger'ları kaldır
DROP TRIGGER IF EXISTS trg_risk_kategorisi_insert;
DROP TRIGGER IF EXISTS trg_risk_kategorisi_update_existing;

-- 2. RİSK PUANI tablosundan risk_kategorisi kolonunu kaldır
-- Not: Eğer kolon yoksa hata alırsınız, bu normaldir
ALTER TABLE kds_kentsel_donusum_risk_puani 
DROP COLUMN risk_kategorisi;

-- 3. BÖLGELER tablosundan mahalle_risk_yogunlugu kolonunu kaldır
-- Not: Eğer kolon yoksa hata alırsınız, bu normaldir
ALTER TABLE kds_kentsel_donusum_bolgeler 
DROP COLUMN mahalle_risk_yogunlugu;

SELECT 'Kolónlar ve trigger\'lar başarıyla kaldırıldı!' AS mesaj;







