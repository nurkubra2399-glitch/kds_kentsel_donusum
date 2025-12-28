-- İzmir Karabağlar İlçesi - Örnek Veri
-- Bu dosyayı SQL sorgusu olarak çalıştırarak örnek verileri ekleyebilirsiniz

USE yeni_kds_pr;

-- ÖNEMLİ: Önce mevcut verileri temizlemek isterseniz:
-- DELETE FROM kds_kentsel_donusum_bolgeler WHERE ilce = 'Karabağlar';

-- ============================================
-- 1. KARABAĞLAR MAHALLELERİ (Örnek)
-- ============================================

-- Limontepe Mahallesi
INSERT INTO kds_kentsel_donusum_bolgeler 
(bolgeler_ad, il, ilce, nufus, toplam_bina_sayisi, ortalama_risk_skoru) 
VALUES 
('Limontepe', 'İzmir', 'Karabağlar', 15234, 312, 58.5);

-- Yeniköy Mahallesi
INSERT INTO kds_kentsel_donusum_bolgeler 
(bolgeler_ad, il, ilce, nufus, toplam_bina_sayisi, ortalama_risk_skoru) 
VALUES 
('Yeniköy', 'İzmir', 'Karabağlar', 12450, 285, 62.3);

-- Egekent Mahallesi
INSERT INTO kds_kentsel_donusum_bolgeler 
(bolgeler_ad, il, ilce, nufus, toplam_bina_sayisi, ortalama_risk_skoru) 
VALUES 
('Egekent', 'İzmir', 'Karabağlar', 18765, 420, 55.8);

-- Bozyaka Mahallesi
INSERT INTO kds_kentsel_donusum_bolgeler 
(bolgeler_ad, il, ilce, nufus, toplam_bina_sayisi, ortalama_risk_skoru) 
VALUES 
('Bozyaka', 'İzmir', 'Karabağlar', 9876, 198, 48.2);

-- Çınartepe Mahallesi
INSERT INTO kds_kentsel_donusum_bolgeler 
(bolgeler_ad, il, ilce, nufus, toplam_bina_sayisi, ortalama_risk_skoru) 
VALUES 
('Çınartepe', 'İzmir', 'Karabağlar', 11234, 245, 65.1);

-- NOT: Gerçek verileri bulduğunuzda bu değerleri güncelleyin!

-- ============================================
-- 2. ÖRNEK PARSEL EKLEME (İsteğe Bağlı)
-- ============================================

-- Önce bolgeler_id'leri öğrenmek için:
-- SELECT bolgeler_id, bolgeler_ad FROM kds_kentsel_donusum_bolgeler WHERE ilce = 'Karabağlar';

-- Örnek: Limontepe için parsel (bolgeler_id = 1 olduğunu varsayıyoruz)
-- INSERT INTO kds_kentsel_donusum_parseller 
-- (bolgeler_id, ada_no, parsel_no, yuzolcumu_m2, imar_durumu) 
-- VALUES 
-- (1, '123', '45', 500.00, '2.5 Kat');

-- ============================================
-- 3. KULLANIM NOTLARI
-- ============================================

-- Bu dosyayı MySQL Workbench, phpMyAdmin veya komut satırından çalıştırabilirsiniz:
-- mysql -u root -p yeni_kds_pr < ornek_veri_karabaglar.sql

-- VEYA VS Code'dan:
-- 1. Bu dosyayı açın
-- 2. İstediğiniz INSERT satırlarını seçin
-- 3. MySQL'de çalıştırın

-- Gerçek verileri bulduğunuzda:
-- 1. Bu dosyayı kopyalayın
-- 2. Gerçek verilerle doldurun
-- 3. SQL olarak çalıştırın






















