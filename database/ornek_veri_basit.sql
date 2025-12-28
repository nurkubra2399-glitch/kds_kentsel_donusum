-- Risk - Maliyet Karşılaştırması Grafiği İçin Basit Örnek Veri
-- Bu dosyayı phpMyAdmin'de veya MySQL komut satırında çalıştırın

USE yeni_kds_pr;

-- ============================================
-- ADIM 1: Bölge ekle (eğer yoksa)
-- ============================================
INSERT IGNORE INTO kds_kentsel_donusum_bolgeler 
(bolgeler_ad, il, ilce, nufus, toplam_bina_sayisi, ortalama_risk_skoru) 
VALUES 
('Limontepe', 'İzmir', 'Karabağlar', 15234, 312, 58.5);

-- ============================================
-- ADIM 2: Parsel ekle
-- ============================================
-- Önce bölge ID'sini bul
INSERT INTO kds_kentsel_donusum_parseller 
(bolgeler_id, ada_no, parsel_no, yuzolcumu_m2, imar_durumu) 
SELECT 
    bolgeler_id, '123', '45', 500.00, '2.5 Kat'
FROM kds_kentsel_donusum_bolgeler 
WHERE bolgeler_ad = 'Limontepe' AND ilce = 'Karabağlar' 
LIMIT 1;

INSERT INTO kds_kentsel_donusum_parseller 
(bolgeler_id, ada_no, parsel_no, yuzolcumu_m2, imar_durumu) 
SELECT 
    bolgeler_id, '123', '46', 600.00, '3 Kat'
FROM kds_kentsel_donusum_bolgeler 
WHERE bolgeler_ad = 'Limontepe' AND ilce = 'Karabağlar' 
LIMIT 1;

INSERT INTO kds_kentsel_donusum_parseller 
(bolgeler_id, ada_no, parsel_no, yuzolcumu_m2, imar_durumu) 
SELECT 
    bolgeler_id, '123', '47', 450.00, '2 Kat'
FROM kds_kentsel_donusum_bolgeler 
WHERE bolgeler_ad = 'Limontepe' AND ilce = 'Karabağlar' 
LIMIT 1;

-- ============================================
-- ADIM 3: Bina ekle
-- ============================================
INSERT INTO kds_kentsel_donusum_binalar 
(parsel_id, bina_yapim_yili, bina_yasi, acil_durum_onceligi, kat_sayisi, daire_sayisi, yapi_tipi) 
SELECT 
    parsel_id, 1985, 39, 'Yüksek', 3, 12, 'Betonarme'
FROM kds_kentsel_donusum_parseller 
WHERE ada_no = '123' AND parsel_no = '45' 
LIMIT 1;

INSERT INTO kds_kentsel_donusum_binalar 
(parsel_id, bina_yapim_yili, bina_yasi, acil_durum_onceligi, kat_sayisi, daire_sayisi, yapi_tipi) 
SELECT 
    parsel_id, 1978, 46, 'Yüksek', 4, 16, 'Betonarme'
FROM kds_kentsel_donusum_parseller 
WHERE ada_no = '123' AND parsel_no = '46' 
LIMIT 1;

INSERT INTO kds_kentsel_donusum_binalar 
(parsel_id, bina_yapim_yili, bina_yasi, acil_durum_onceligi, kat_sayisi, daire_sayisi, yapi_tipi) 
SELECT 
    parsel_id, 1990, 34, 'Orta', 2, 8, 'Betonarme'
FROM kds_kentsel_donusum_parseller 
WHERE ada_no = '123' AND parsel_no = '47' 
LIMIT 1;

-- ============================================
-- ADIM 4: Risk Puanı Ekle
-- Grafikte görünecek 3 nokta:
-- 1. Orta Risk (50) - 1.0 Mn ₺
-- 2. Yüksek Risk (70) - 2.0 Mn ₺
-- 3. Yüksek Risk (85) - 3.0 Mn ₺
-- ============================================
INSERT INTO kds_kentsel_donusum_risk_puani 
(bina_id, yapisal_risk, zemin_risk, nufus_risk, sosyal_risk, toplam_risk) 
SELECT 
    bina_id, 35.00, 8.00, 4.00, 3.00, 50.00
FROM kds_kentsel_donusum_binalar b
JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
WHERE p.ada_no = '123' AND p.parsel_no = '45'
LIMIT 1
ON DUPLICATE KEY UPDATE
    toplam_risk = 50.00;

INSERT INTO kds_kentsel_donusum_risk_puani 
(bina_id, yapisal_risk, zemin_risk, nufus_risk, sosyal_risk, toplam_risk) 
SELECT 
    bina_id, 45.00, 12.00, 8.00, 5.00, 70.00
FROM kds_kentsel_donusum_binalar b
JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
WHERE p.ada_no = '123' AND p.parsel_no = '46'
LIMIT 1
ON DUPLICATE KEY UPDATE
    toplam_risk = 70.00;

INSERT INTO kds_kentsel_donusum_risk_puani 
(bina_id, yapisal_risk, zemin_risk, nufus_risk, sosyal_risk, toplam_risk) 
SELECT 
    bina_id, 55.00, 15.00, 10.00, 5.00, 85.00
FROM kds_kentsel_donusum_binalar b
JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
WHERE p.ada_no = '123' AND p.parsel_no = '47'
LIMIT 1
ON DUPLICATE KEY UPDATE
    toplam_risk = 85.00;

-- ============================================
-- ADIM 5: Maliyet Ekle
-- ============================================
INSERT INTO kds_kentsel_donusum_maliyetler 
(bina_id, yikim_maliyeti, insaat_maliyeti, tasima_maliyeti, toplam_maliyet) 
SELECT 
    bina_id, 150000.00, 700000.00, 150000.00, 1000000.00
FROM kds_kentsel_donusum_binalar b
JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
WHERE p.ada_no = '123' AND p.parsel_no = '45'
LIMIT 1
ON DUPLICATE KEY UPDATE
    toplam_maliyet = 1000000.00;

INSERT INTO kds_kentsel_donusum_maliyetler 
(bina_id, yikim_maliyeti, insaat_maliyeti, tasima_maliyeti, toplam_maliyet) 
SELECT 
    bina_id, 300000.00, 1400000.00, 300000.00, 2000000.00
FROM kds_kentsel_donusum_binalar b
JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
WHERE p.ada_no = '123' AND p.parsel_no = '46'
LIMIT 1
ON DUPLICATE KEY UPDATE
    toplam_maliyet = 2000000.00;

INSERT INTO kds_kentsel_donusum_maliyetler 
(bina_id, yikim_maliyeti, insaat_maliyeti, tasima_maliyeti, toplam_maliyet) 
SELECT 
    bina_id, 450000.00, 2100000.00, 450000.00, 3000000.00
FROM kds_kentsel_donusum_binalar b
JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
WHERE p.ada_no = '123' AND p.parsel_no = '47'
LIMIT 1
ON DUPLICATE KEY UPDATE
    toplam_maliyet = 3000000.00;

-- ============================================
-- ADIM 6: Veri Kontrolü
-- ============================================
-- Bu sorgu grafikte görünecek verileri gösterir
SELECT 
    b.bina_id,
    r.toplam_risk AS risk_puani,
    m.toplam_maliyet,
    CONCAT(ROUND(m.toplam_maliyet / 1000000, 1), ' Mn ₺') AS maliyet_formatted,
    CASE 
        WHEN r.toplam_risk >= 60 THEN 'Yüksek Risk'
        WHEN r.toplam_risk >= 40 THEN 'Orta Risk'
        ELSE 'Düşük Risk'
    END AS risk_kategorisi
FROM kds_kentsel_donusum_binalar b
JOIN kds_kentsel_donusum_risk_puani r ON r.bina_id = b.bina_id
JOIN kds_kentsel_donusum_maliyetler m ON m.bina_id = b.bina_id
WHERE r.toplam_risk IS NOT NULL
  AND m.toplam_maliyet IS NOT NULL
ORDER BY r.toplam_risk DESC;

-- ============================================
-- SONUÇ:
-- ============================================
-- Bu SQL dosyasını çalıştırdıktan sonra:
-- 1. Dashboard sayfasını yenileyin (F5)
-- 2. Grafikte 3 nokta görünecek:
--    - Orta Risk (50) - 1.0 Mn ₺ (Turuncu)
--    - Yüksek Risk (70) - 2.0 Mn ₺ (Kırmızı)
--    - Yüksek Risk (85) - 3.0 Mn ₺ (Kırmızı)









