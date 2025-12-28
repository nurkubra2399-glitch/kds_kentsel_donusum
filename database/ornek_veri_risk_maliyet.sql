-- Risk - Maliyet Karşılaştırması Grafiği İçin Örnek Veri
-- Bu dosyayı çalıştırarak grafikte görünecek verileri ekleyebilirsiniz

USE yeni_kds_pr;

-- ============================================
-- 1. BÖLGE EKLEME (Eğer yoksa)
-- ============================================
INSERT IGNORE INTO kds_kentsel_donusum_bolgeler 
(bolgeler_ad, il, ilce, nufus, toplam_bina_sayisi, ortalama_risk_skoru) 
VALUES 
('Limontepe', 'İzmir', 'Karabağlar', 15234, 312, 58.5);

-- Bölge ID'sini al
SET @bolge_id = LAST_INSERT_ID();
-- Eğer bölge zaten varsa ID'sini al
SELECT @bolge_id := bolgeler_id FROM kds_kentsel_donusum_bolgeler WHERE bolgeler_ad = 'Limontepe' AND ilce = 'Karabağlar' LIMIT 1;

-- ============================================
-- 2. PARSEL EKLEME
-- ============================================
INSERT INTO kds_kentsel_donusum_parseller 
(bolgeler_id, ada_no, parsel_no, yuzolcumu_m2, imar_durumu) 
VALUES 
(@bolge_id, '123', '45', 500.00, '2.5 Kat'),
(@bolge_id, '123', '46', 600.00, '3 Kat'),
(@bolge_id, '123', '47', 450.00, '2 Kat'),
(@bolge_id, '124', '10', 550.00, '2.5 Kat'),
(@bolge_id, '124', '11', 700.00, '3 Kat');

-- Parsel ID'lerini al
SET @parsel_1 = (SELECT parsel_id FROM kds_kentsel_donusum_parseller WHERE ada_no = '123' AND parsel_no = '45' AND bolgeler_id = @bolge_id LIMIT 1);
SET @parsel_2 = (SELECT parsel_id FROM kds_kentsel_donusum_parseller WHERE ada_no = '123' AND parsel_no = '46' AND bolgeler_id = @bolge_id LIMIT 1);
SET @parsel_3 = (SELECT parsel_id FROM kds_kentsel_donusum_parseller WHERE ada_no = '123' AND parsel_no = '47' AND bolgeler_id = @bolge_id LIMIT 1);
SET @parsel_4 = (SELECT parsel_id FROM kds_kentsel_donusum_parseller WHERE ada_no = '124' AND parsel_no = '10' AND bolgeler_id = @bolge_id LIMIT 1);
SET @parsel_5 = (SELECT parsel_id FROM kds_kentsel_donusum_parseller WHERE ada_no = '124' AND parsel_no = '11' AND bolgeler_id = @bolge_id LIMIT 1);

-- ============================================
-- 3. BİNA EKLEME
-- ============================================
INSERT INTO kds_kentsel_donusum_binalar 
(parsel_id, bina_yapim_yili, bina_yasi, acil_durum_onceligi, kat_sayisi, daire_sayisi, yapi_tipi) 
VALUES 
(@parsel_1, 1985, 39, 'Yüksek', 3, 12, 'Betonarme'),
(@parsel_2, 1978, 46, 'Yüksek', 4, 16, 'Betonarme'),
(@parsel_3, 1990, 34, 'Orta', 2, 8, 'Betonarme'),
(@parsel_4, 1982, 42, 'Yüksek', 3, 15, 'Betonarme'),
(@parsel_5, 1975, 49, 'Yüksek', 5, 20, 'Betonarme');

-- Bina ID'lerini al
SET @bina_1 = (SELECT bina_id FROM kds_kentsel_donusum_binalar WHERE parsel_id = @parsel_1 LIMIT 1);
SET @bina_2 = (SELECT bina_id FROM kds_kentsel_donusum_binalar WHERE parsel_id = @parsel_2 LIMIT 1);
SET @bina_3 = (SELECT bina_id FROM kds_kentsel_donusum_binalar WHERE parsel_id = @parsel_3 LIMIT 1);
SET @bina_4 = (SELECT bina_id FROM kds_kentsel_donusum_binalar WHERE parsel_id = @parsel_4 LIMIT 1);
SET @bina_5 = (SELECT bina_id FROM kds_kentsel_donusum_binalar WHERE parsel_id = @parsel_5 LIMIT 1);

-- ============================================
-- 4. RİSK PUANI EKLEME
-- Grafikte görünecek veriler:
-- - Bina 1: Orta Risk (50) - 1.0 Mn ₺
-- - Bina 2: Yüksek Risk (70) - 2.0 Mn ₺  
-- - Bina 3: Yüksek Risk (85) - 3.0 Mn ₺
-- ============================================
INSERT INTO kds_kentsel_donusum_risk_puani 
(bina_id, yapisal_risk, zemin_risk, nufus_risk, sosyal_risk, toplam_risk) 
VALUES 
-- Bina 1: Orta Risk (50) - Grafikte turuncu nokta
(@bina_1, 35.00, 8.00, 4.00, 3.00, 50.00),
-- Bina 2: Yüksek Risk (70) - Grafikte kırmızı nokta
(@bina_2, 45.00, 12.00, 8.00, 5.00, 70.00),
-- Bina 3: Yüksek Risk (85) - Grafikte kırmızı nokta
(@bina_3, 55.00, 15.00, 10.00, 5.00, 85.00),
-- Bina 4: Yüksek Risk (65) - Ekstra veri
(@bina_4, 40.00, 12.00, 8.00, 5.00, 65.00),
-- Bina 5: Orta Risk (45) - Ekstra veri
(@bina_5, 30.00, 8.00, 4.00, 3.00, 45.00)
ON DUPLICATE KEY UPDATE
    yapisal_risk = VALUES(yapisal_risk),
    zemin_risk = VALUES(zemin_risk),
    nufus_risk = VALUES(nufus_risk),
    sosyal_risk = VALUES(sosyal_risk),
    toplam_risk = VALUES(toplam_risk);

-- ============================================
-- 5. MALİYET EKLEME
-- Grafikte görünecek veriler:
-- - Bina 1: 1.0 Mn ₺ (1,000,000 TL)
-- - Bina 2: 2.0 Mn ₺ (2,000,000 TL)
-- - Bina 3: 3.0 Mn ₺ (3,000,000 TL)
-- ============================================
INSERT INTO kds_kentsel_donusum_maliyetler 
(bina_id, yikim_maliyeti, insaat_maliyeti, tasima_maliyeti, toplam_maliyet) 
VALUES 
-- Bina 1: 1.0 Mn ₺ toplam maliyet
(@bina_1, 150000.00, 700000.00, 150000.00, 1000000.00),
-- Bina 2: 2.0 Mn ₺ toplam maliyet
(@bina_2, 300000.00, 1400000.00, 300000.00, 2000000.00),
-- Bina 3: 3.0 Mn ₺ toplam maliyet
(@bina_3, 450000.00, 2100000.00, 450000.00, 3000000.00),
-- Bina 4: 1.5 Mn ₺ toplam maliyet
(@bina_4, 225000.00, 1050000.00, 225000.00, 1500000.00),
-- Bina 5: 0.8 Mn ₺ toplam maliyet
(@bina_5, 120000.00, 560000.00, 120000.00, 800000.00)
ON DUPLICATE KEY UPDATE
    yikim_maliyeti = VALUES(yikim_maliyeti),
    insaat_maliyeti = VALUES(insaat_maliyeti),
    tasima_maliyeti = VALUES(tasima_maliyeti),
    toplam_maliyet = VALUES(toplam_maliyet);

-- ============================================
-- 6. VERİ DOĞRULAMA
-- ============================================
-- Hem risk hem maliyet bilgisi olan binaları kontrol et
SELECT 
    b.bina_id,
    r.toplam_risk AS risk_puani,
    m.toplam_maliyet,
    CONCAT(m.toplam_maliyet / 1000000, ' Mn ₺') AS maliyet_formatted
FROM kds_kentsel_donusum_binalar b
JOIN kds_kentsel_donusum_risk_puani r ON r.bina_id = b.bina_id
JOIN kds_kentsel_donusum_maliyetler m ON m.bina_id = b.bina_id
WHERE r.toplam_risk IS NOT NULL
  AND m.toplam_maliyet IS NOT NULL
ORDER BY b.bina_id;

-- ============================================
-- NOTLAR:
-- ============================================
-- 1. Bu SQL dosyasını phpMyAdmin, MySQL Workbench veya komut satırından çalıştırın
-- 2. Grafikte 3 ana nokta görünecek:
--    - Orta Risk (50) - 1.0 Mn ₺ (Turuncu)
--    - Yüksek Risk (70) - 2.0 Mn ₺ (Kırmızı)
--    - Yüksek Risk (85) - 3.0 Mn ₺ (Kırmızı)
-- 3. Ekstra 2 bina daha eklendi (toplam 5 bina)
-- 4. ON DUPLICATE KEY UPDATE kullanıldı, tekrar çalıştırıldığında günceller
-- 5. Dashboard sayfasını yenilediğinizde grafik dolu görünecek









