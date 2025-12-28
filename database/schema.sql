-- KDS Kentsel Dönüşüm Veritabanı Şeması

CREATE DATABASE IF NOT EXISTS yeni_kds_pr CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE yeni_kds_pr;

-- 1. BÖLGELER Tablosu
CREATE TABLE IF NOT EXISTS kds_kentsel_donusum_bolgeler (
    bolgeler_id INT(11) NOT NULL AUTO_INCREMENT,
    bolgeler_ad VARCHAR(100) NOT NULL,
    il VARCHAR(50) NOT NULL,
    ilce VARCHAR(50) NOT NULL,
    nufus INT(11) DEFAULT 0,
    toplam_bina_sayisi INT(11) DEFAULT 0,
    ortalama_risk_skoru DECIMAL(10,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (bolgeler_id),
    INDEX idx_il_ilce (il, ilce)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. PARSELER Tablosu
CREATE TABLE IF NOT EXISTS kds_kentsel_donusum_parseller (
    parsel_id INT(11) NOT NULL AUTO_INCREMENT,
    bolgeler_id INT(11) NOT NULL,
    ada_no VARCHAR(50) NOT NULL,
    parsel_no VARCHAR(50) NOT NULL,
    yuzolcumu_m2 DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    imar_durumu VARCHAR(50) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (parsel_id),
    FOREIGN KEY (bolgeler_id) REFERENCES kds_kentsel_donusum_bolgeler(bolgeler_id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_bolgeler_id (bolgeler_id),
    UNIQUE KEY uk_ada_parsel (ada_no, parsel_no, bolgeler_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. BİNALAR Tablosu
CREATE TABLE IF NOT EXISTS kds_kentsel_donusum_binalar (
    bina_id INT(11) NOT NULL AUTO_INCREMENT,
    parsel_id INT(11) NOT NULL,
    bina_yapim_yili INT(11) NOT NULL,
    bina_yasi INT(11) NOT NULL,
    acil_durum_onceligi ENUM('Düşük', 'Orta', 'Yüksek') DEFAULT 'Orta',
    kat_sayisi INT(11) NOT NULL DEFAULT 1,
    daire_sayisi INT(11) NOT NULL DEFAULT 1,
    yapi_tipi VARCHAR(50) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (bina_id),
    FOREIGN KEY (parsel_id) REFERENCES kds_kentsel_donusum_parseller(parsel_id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_parsel_id (parsel_id),
    INDEX idx_acil_durum (acil_durum_onceligi),
    CHECK (bina_yapim_yili > 1800 AND bina_yapim_yili <= 3000),
    CHECK (bina_yasi >= 0),
    CHECK (kat_sayisi > 0),
    CHECK (daire_sayisi > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. NÜFUS İSTATİSTİKLERİ Tablosu
CREATE TABLE IF NOT EXISTS kds_kentsel_donusum_nufus_istatistikleri (
    nufus_id INT(11) NOT NULL AUTO_INCREMENT,
    bolgeler_id INT(11) NOT NULL,
    toplam_nufus INT(11) NOT NULL DEFAULT 0,
    yas_ortalamasi DECIMAL(5,2) DEFAULT 0.00,
    nufus_yogunlugu DECIMAL(8,2) DEFAULT 0.00,
    hane_sayisi INT(11) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (nufus_id),
    FOREIGN KEY (bolgeler_id) REFERENCES kds_kentsel_donusum_bolgeler(bolgeler_id) ON DELETE CASCADE ON UPDATE CASCADE,
    UNIQUE KEY uk_bolgeler_nufus (bolgeler_id),
    CHECK (toplam_nufus >= 0),
    CHECK (yas_ortalamasi >= 0),
    CHECK (nufus_yogunlugu >= 0),
    CHECK (hane_sayisi >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. SENARYOLAR Tablosu
CREATE TABLE IF NOT EXISTS kds_kentsel_donusum_senaryolar (
    senaryo_id INT(11) NOT NULL AUTO_INCREMENT,
    bolgeler_id INT(11) NOT NULL,
    senaryo_tipi VARCHAR(50) NOT NULL,
    aciklama TEXT,
    oneri_skoru DECIMAL(6,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (senaryo_id),
    FOREIGN KEY (bolgeler_id) REFERENCES kds_kentsel_donusum_bolgeler(bolgeler_id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_bolgeler_id (bolgeler_id),
    INDEX idx_oneri_skoru (oneri_skoru DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. ZEMİN ETÜDÜ Tablosu
CREATE TABLE IF NOT EXISTS kds_kentsel_donusum_zemin_etudu (
    zemin_id INT(11) NOT NULL AUTO_INCREMENT,
    bolgeler_id INT(11) NOT NULL,
    zemin_tipi VARCHAR(50) DEFAULT NULL,
    sivilasma_riski VARCHAR(50) DEFAULT NULL,
    zemin_sinifi VARCHAR(10) DEFAULT NULL,
    deprem_tehlike_katsayisi DECIMAL(5,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (zemin_id),
    FOREIGN KEY (bolgeler_id) REFERENCES kds_kentsel_donusum_bolgeler(bolgeler_id) ON DELETE CASCADE ON UPDATE CASCADE,
    UNIQUE KEY uk_bolgeler_zemin (bolgeler_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. RİSK PUANI Tablosu
CREATE TABLE IF NOT EXISTS kds_kentsel_donusum_risk_puani (
    risk_id INT(11) NOT NULL AUTO_INCREMENT,
    bina_id INT(11) NOT NULL,
    yapisal_risk DECIMAL(6,2) DEFAULT 0.00,
    zemin_risk DECIMAL(6,2) DEFAULT 0.00,
    nufus_risk DECIMAL(6,2) DEFAULT 0.00,
    sosyal_risk DECIMAL(6,2) DEFAULT 0.00,
    toplam_risk DECIMAL(6,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (risk_id),
    FOREIGN KEY (bina_id) REFERENCES kds_kentsel_donusum_binalar(bina_id) ON DELETE CASCADE ON UPDATE CASCADE,
    UNIQUE KEY uk_bina_risk (bina_id),
    CHECK (yapisal_risk >= 0 AND yapisal_risk <= 100),
    CHECK (zemin_risk >= 0 AND zemin_risk <= 100),
    CHECK (nufus_risk >= 0 AND nufus_risk <= 100),
    CHECK (sosyal_risk >= 0 AND sosyal_risk <= 100),
    CHECK (toplam_risk >= 0 AND toplam_risk <= 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. MALİYETLER Tablosu
CREATE TABLE IF NOT EXISTS kds_kentsel_donusum_maliyetler (
    maliyet_id INT(11) NOT NULL AUTO_INCREMENT,
    bina_id INT(11) NOT NULL,
    yikim_maliyeti DECIMAL(12,2) DEFAULT 0.00,
    insaat_maliyeti DECIMAL(12,2) DEFAULT 0.00,
    tasima_maliyeti DECIMAL(12,2) DEFAULT 0.00,
    toplam_maliyet DECIMAL(12,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (maliyet_id),
    FOREIGN KEY (bina_id) REFERENCES kds_kentsel_donusum_binalar(bina_id) ON DELETE CASCADE ON UPDATE CASCADE,
    UNIQUE KEY uk_bina_maliyet (bina_id),
    CHECK (yikim_maliyeti >= 0),
    CHECK (insaat_maliyeti >= 0),
    CHECK (tasima_maliyeti >= 0),
    CHECK (toplam_maliyet >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

