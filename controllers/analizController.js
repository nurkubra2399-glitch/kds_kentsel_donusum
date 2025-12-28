const Bolge = require('../models/Bolge');
const Senaryo = require('../models/Senaryo');

// Parse helper fonksiyonları
const parseCount = (value) => {
    if (value === null || value === undefined) return 0;
    if (typeof value === 'bigint') return Number(value);
    const num = typeof value === 'string' ? parseInt(value, 10) : Number(value);
    return isNaN(num) ? 0 : num;
};

const parseDecimal = (value) => {
    if (value === null || value === undefined) return 0;
    if (typeof value === 'bigint') return Number(value);
    const num = typeof value === 'string' ? parseFloat(value) : Number(value);
    return isNaN(num) ? 0 : num;
};

// Dashboard
exports.dashboard = async (req, res) => {
    try {
        const db = require('../config/database');
        
        // Veritabanından direkt istatistikleri çek
        const [bolgeCount] = await db.query('SELECT COUNT(*) as count FROM kds_kentsel_donusum_bolgeler');
        const [binaCount] = await db.query('SELECT COUNT(*) as count FROM kds_kentsel_donusum_binalar');
        const [yuksekRiskCount] = await db.query('SELECT COUNT(*) as count FROM kds_kentsel_donusum_risk_puani WHERE toplam_risk >= 60');
        // Ortalama Risk Skoru: toplam_risk alanından AVG hesapla (0-100 aralığında)
        const [ortalamaRiskData] = await db.query(`
            SELECT 
                COALESCE(AVG(toplam_risk), 0) as avg_risk 
            FROM kds_kentsel_donusum_risk_puani 
            WHERE toplam_risk IS NOT NULL 
                AND toplam_risk >= 0 
                AND toplam_risk <= 100
        `);
        // Maliyet verilerini veritabanından ve trigger'lara göre hesapla
        // toplam_maliyet kolonu trigger ile otomatik hesaplanıyor, direkt kullan
        const [maliyetData] = await db.query(`
            SELECT 
                COALESCE(SUM(yikim_maliyeti), 0) as toplam_yikim,
                COALESCE(SUM(insaat_maliyeti), 0) as toplam_insaat,
                COALESCE(SUM(tasima_maliyeti), 0) as toplam_tasima,
                COALESCE(SUM(toplam_maliyet), 0) as toplam_maliyet,
                COALESCE(AVG(CASE WHEN toplam_maliyet IS NOT NULL AND toplam_maliyet > 0 THEN toplam_maliyet END), 0) as ortalama_maliyet,
                COUNT(*) as toplam_bina
            FROM kds_kentsel_donusum_maliyetler
        `);
        const [nufusData] = await db.query('SELECT IFNULL(SUM(toplam_nufus), 0) AS toplam_nufus FROM kds_kentsel_donusum_nufus_istatistikleri');
        
        // İstatistikleri parse et
        const stats = {
            toplamBolge: parseCount(bolgeCount[0]?.count),
            toplamBina: parseCount(maliyetData[0]?.toplam_bina), // Maliyet tablosundan bina sayısı
            yuksekRiskliBina: parseCount(yuksekRiskCount[0]?.count),
            ortalamaRisk: Math.min(100, Math.max(0, parseDecimal(ortalamaRiskData[0]?.avg_risk))), // 0-100 aralığında sınırla
            toplamMaliyet: parseDecimal(maliyetData[0]?.toplam_maliyet), // yikim + insaat + tasima
            toplamYikim: parseDecimal(maliyetData[0]?.toplam_yikim),
            toplamInsaat: parseDecimal(maliyetData[0]?.toplam_insaat),
            toplamTasima: parseDecimal(maliyetData[0]?.toplam_tasima),
            ortalamaBinaMaliyeti: parseDecimal(maliyetData[0]?.ortalama_maliyet),
            toplamNufus: parseCount(nufusData[0]?.toplam_nufus)
        };
        
        // Grafik verileri - Risk dağılımı
        const [riskDagilimi] = await db.query(`
            SELECT 
                COALESCE(SUM(CASE WHEN toplam_risk >= 80 THEN 1 ELSE 0 END), 0) as cok_yuksek,
                COALESCE(SUM(CASE WHEN toplam_risk >= 60 AND toplam_risk < 80 THEN 1 ELSE 0 END), 0) as yuksek,
                COALESCE(SUM(CASE WHEN toplam_risk >= 40 AND toplam_risk < 60 THEN 1 ELSE 0 END), 0) as orta,
                COALESCE(SUM(CASE WHEN toplam_risk < 40 AND toplam_risk >= 0 THEN 1 ELSE 0 END), 0) as dusuk
            FROM kds_kentsel_donusum_risk_puani
            WHERE toplam_risk IS NOT NULL
        `);
        
        const [maliyetDagilimi] = await db.query(`
            SELECT 
                COALESCE(SUM(yikim_maliyeti), 0) as yikim,
                COALESCE(SUM(insaat_maliyeti), 0) as insaat,
                COALESCE(SUM(tasima_maliyeti), 0) as tasima
            FROM kds_kentsel_donusum_maliyetler
        `);
        
        // Acil Durum Önceliği - Mahalle bazında
        const [acilDurum] = await db.query(`
            SELECT
                bg.bolgeler_ad AS mahalle,
                bg.bolgeler_id AS bolge_id,
                b.acil_durum_onceligi,
                COUNT(*) AS bina_sayisi,
                GROUP_CONCAT(b.bina_id ORDER BY b.bina_id) AS bina_id_listesi
            FROM kds_kentsel_donusum_binalar b
            JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
            JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
            WHERE b.acil_durum_onceligi IS NOT NULL
            GROUP BY bg.bolgeler_id, bg.bolgeler_ad, b.acil_durum_onceligi
            ORDER BY bg.bolgeler_ad, b.acil_durum_onceligi
        `);
        
        // Bölgelere Göre Yüksek Riskli Bina Sayısı (60+)
        const [bolgeYuksekRiskli] = await db.query(`
            SELECT 
                bg.bolgeler_ad,
                COUNT(DISTINCT b.bina_id) as yuksek_riskli_bina_sayisi
            FROM kds_kentsel_donusum_bolgeler bg
            LEFT JOIN kds_kentsel_donusum_parseller p ON bg.bolgeler_id = p.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_binalar b ON p.parsel_id = b.parsel_id
            LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
            WHERE r.toplam_risk >= 60
            GROUP BY bg.bolgeler_id, bg.bolgeler_ad
            ORDER BY yuksek_riskli_bina_sayisi DESC
        `);
        
        // Sistem Önerisi için bölge bazlı detaylı veri
        const [sistemOnerisiData] = await db.query(`
            SELECT 
                bg.bolgeler_ad as bolge_adi,
                COALESCE(AVG(r.toplam_risk), 0) as ortalama_risk,
                COUNT(DISTINCT CASE WHEN r.toplam_risk >= 60 THEN b.bina_id END) as yuksek_riskli_bina_sayisi,
                COALESCE(AVG(m.toplam_maliyet), 0) as ortalama_bina_maliyeti
            FROM kds_kentsel_donusum_bolgeler bg
            LEFT JOIN kds_kentsel_donusum_parseller p ON bg.bolgeler_id = p.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_binalar b ON p.parsel_id = b.parsel_id
            LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
            LEFT JOIN kds_kentsel_donusum_maliyetler m ON b.bina_id = m.bina_id
            WHERE r.toplam_risk IS NOT NULL
            GROUP BY bg.bolgeler_id, bg.bolgeler_ad
            HAVING COUNT(r.risk_id) > 0
            ORDER BY ortalama_risk DESC, yuksek_riskli_bina_sayisi DESC
        `);
        
        // Genel ortalama maliyet (sistem önerisi için referans)
        const genelOrtalamaMaliyet = stats.ortalamaBinaMaliyeti || 0;
        
        // ============================================
        // SİSTEM ÖNERİSİ - KARAR DESTEK MANTIĞI (Yeni Kural Seti)
        // ============================================
        // KURAL SETİ:
        // 1️⃣ ACİL: Ortalama Risk ≥ 70 VE Yüksek Riskli Bina ≥ 2
        // 2️⃣ ERTELENEBİLİR: Ortalama Risk < 50 VE Yüksek Riskli Bina = 0
        // 3️⃣ KADEMELİ: Diğer tüm durumlar
        // ============================================
        const sistemOnerisiListesi = sistemOnerisiData.map(bolge => {
            const ortalamaRisk = parseDecimal(bolge.ortalama_risk);
            const yuksekRiskliBina = parseCount(bolge.yuksek_riskli_bina_sayisi);
            const ortalamaMaliyet = parseDecimal(bolge.ortalama_bina_maliyeti);
            
            let sistemOnerisi = 'KADEMELİ'; // Varsayılan
            let gerekce = '';
            
            // 1️⃣ ACİL DÖNÜŞÜM: Ortalama Risk ≥ 70 VE Yüksek Riskli Bina ≥ 2
            if (ortalamaRisk >= 70 && yuksekRiskliBina >= 2) {
                sistemOnerisi = 'ACİL';
                gerekce = `Yüksek ortalama risk (${ortalamaRisk.toFixed(1)}) ve ${yuksekRiskliBina} yüksek riskli bina bulunması nedeniyle acil dönüşüm gereklidir.`;
            }
            // 2️⃣ ERTELENEBİLİR: Ortalama Risk < 50 VE Yüksek Riskli Bina = 0
            else if (ortalamaRisk < 50 && yuksekRiskliBina === 0) {
                sistemOnerisi = 'ERTELENEBİLİR';
                gerekce = `Bölgedeki risk seviyesi düşük (${ortalamaRisk.toFixed(1)}) olduğu için dönüşüm kısa vadede ertelenebilir.`;
            }
            // 3️⃣ KADEMELİ DÖNÜŞÜM: Diğer tüm durumlar
            else {
                sistemOnerisi = 'KADEMELİ';
                if (ortalamaRisk >= 50 && ortalamaRisk < 70) {
                    gerekce = `Risk seviyesi yüksek olmakla birlikte (${ortalamaRisk.toFixed(1)}), dönüşümün kontrollü ve aşamalı şekilde yapılması daha uygundur.`;
                } else if (ortalamaRisk >= 60 && yuksekRiskliBina <= 1) {
                    gerekce = `Risk seviyesi yüksek (${ortalamaRisk.toFixed(1)}) ancak yüksek riskli bina sayısı sınırlı (${yuksekRiskliBina}) olduğu için kontrollü dönüşüm uygundur.`;
                } else {
                    gerekce = `Risk seviyesi (${ortalamaRisk.toFixed(1)}) ve bina profili göz önüne alındığında kontrollü dönüşüm stratejisi önerilir.`;
                }
            }
            
            return {
                bolge_adi: bolge.bolge_adi || 'Bilinmeyen',
                ortalama_risk: ortalamaRisk,
                yuksek_riskli_bina_sayisi: yuksekRiskliBina,
                ortalama_bina_maliyeti: ortalamaMaliyet,
                sistem_onerisi: sistemOnerisi,
                gerekce: gerekce
            };
        });
        
        // Bölgelere Göre Yüksek ve Çok Yüksek Riskli Bina Sayısı (Stacked)
        const [bolgeRiskDagilimi] = await db.query(`
            SELECT 
                bg.bolgeler_ad,
                COUNT(DISTINCT CASE WHEN r.toplam_risk >= 80 THEN b.bina_id END) as cok_yuksek_risk,
                COUNT(DISTINCT CASE WHEN r.toplam_risk >= 60 AND r.toplam_risk < 80 THEN b.bina_id END) as yuksek_risk
            FROM kds_kentsel_donusum_bolgeler bg
            LEFT JOIN kds_kentsel_donusum_parseller p ON bg.bolgeler_id = p.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_binalar b ON p.parsel_id = b.parsel_id
            LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
            WHERE r.toplam_risk >= 60
            GROUP BY bg.bolgeler_id, bg.bolgeler_ad
            ORDER BY (COUNT(DISTINCT CASE WHEN r.toplam_risk >= 80 THEN b.bina_id END) + COUNT(DISTINCT CASE WHEN r.toplam_risk >= 60 AND r.toplam_risk < 80 THEN b.bina_id END)) DESC
        `);
        
        // Yüksek riskli binalar
        const [yuksekRiskliBinalar] = await db.query(`
            SELECT 
                b.bina_id,
                b.bina_yasi,
                b.acil_durum_onceligi,
                b.kat_sayisi,
                b.daire_sayisi,
                b.yapi_tipi,
                r.toplam_risk,
                r.yapisal_risk,
                r.zemin_risk,
                r.nufus_risk,
                r.sosyal_risk,
                bg.bolgeler_ad,
                bg.il,
                bg.ilce,
                COALESCE(m.toplam_maliyet, 0) as toplam_maliyet
            FROM kds_kentsel_donusum_binalar b
            INNER JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
            LEFT JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
            LEFT JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_maliyetler m ON b.bina_id = m.bina_id
            WHERE r.toplam_risk >= 60
            ORDER BY r.toplam_risk DESC
            LIMIT 10
        `);
        
        // Tüm bölgeleri getir
        const bolgeler = await Bolge.getAll() || [];
        
        // Gelişmiş Analizler için veriler
        // 1. Bölge Bazlı Ortalama Risk (Karabağlar için harita)
        const [bolgeOrtalamaRisk] = await db.query(`
            SELECT 
                bg.bolgeler_id,
                bg.bolgeler_ad as ad,
                bg.ilce,
                COALESCE(AVG(r.toplam_risk), 0) as ortalamaRisk,
                COUNT(DISTINCT b.bina_id) as toplam_bina_sayisi
            FROM kds_kentsel_donusum_bolgeler bg
            LEFT JOIN kds_kentsel_donusum_parseller p ON bg.bolgeler_id = p.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_binalar b ON p.parsel_id = b.parsel_id
            LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
            WHERE r.toplam_risk IS NOT NULL
            GROUP BY bg.bolgeler_id, bg.bolgeler_ad, bg.ilce
            HAVING COUNT(r.risk_id) > 0
            ORDER BY ortalamaRisk DESC
        `);
        
        // Toplam bina sayısını doğru hesapla (tüm binalar, risk puanı olsun ya da olmasın)
        const [bolgeToplamBinaSayisi] = await db.query(`
            SELECT 
                bg.bolgeler_id,
                COUNT(DISTINCT b.bina_id) as toplam_bina_sayisi
            FROM kds_kentsel_donusum_bolgeler bg
            LEFT JOIN kds_kentsel_donusum_parseller p ON bg.bolgeler_id = p.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_binalar b ON p.parsel_id = b.parsel_id
            GROUP BY bg.bolgeler_id
        `);
        
        // Toplam bina sayılarını bolgeOrtalamaRisk'e ekle
        const toplamBinaMap = {};
        bolgeToplamBinaSayisi.forEach(item => {
            toplamBinaMap[item.bolgeler_id] = parseInt(item.toplam_bina_sayisi) || 0;
        });
        
        bolgeOrtalamaRisk.forEach(bolge => {
            bolge.toplam_bina_sayisi = toplamBinaMap[bolge.bolgeler_id] || 0;
        });
        
        // 2. Risk-Maliyet Karşılaştırması (Mahalle bilgisi ile)
        const [riskMaliyetKarsilastirma] = await db.query(`
            SELECT 
                r.toplam_risk as risk,
                COALESCE(m.toplam_maliyet, 0) as maliyet,
                b.bina_id,
                bg.bolgeler_ad as mahalle
            FROM kds_kentsel_donusum_risk_puani r
            LEFT JOIN kds_kentsel_donusum_maliyetler m ON r.bina_id = m.bina_id
            LEFT JOIN kds_kentsel_donusum_binalar b ON r.bina_id = b.bina_id
            LEFT JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
            LEFT JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
            WHERE r.toplam_risk IS NOT NULL AND m.toplam_maliyet > 0
            ORDER BY r.toplam_risk DESC
        `);
        
        // Grafikteki binaların ortalama maliyetini hesapla (daha doğru referans çizgisi için)
        const grafikOrtalamaMaliyet = riskMaliyetKarsilastirma.length > 0
            ? riskMaliyetKarsilastirma.reduce((sum, item) => sum + parseDecimal(item.maliyet), 0) / riskMaliyetKarsilastirma.length
            : parseDecimal(maliyetOrtalamaData[0]?.ortalama);
        
        // 3. Nüfus Etkisi Analizi
        const [nufusEtkisi] = await db.query(`
            SELECT 
                bg.bolgeler_ad as bolge,
                COALESCE(n.toplam_nufus, 0) as nufus,
                COALESCE(AVG(r.toplam_risk), 0) as ortalamaRisk
            FROM kds_kentsel_donusum_bolgeler bg
            LEFT JOIN kds_kentsel_donusum_nufus_istatistikleri n ON bg.bolgeler_id = n.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_parseller p ON bg.bolgeler_id = p.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_binalar b ON p.parsel_id = b.parsel_id
            LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
            WHERE n.toplam_nufus > 0 AND r.toplam_risk IS NOT NULL
            GROUP BY bg.bolgeler_id, bg.bolgeler_ad, n.toplam_nufus
            HAVING COUNT(r.risk_id) > 0
            ORDER BY n.toplam_nufus DESC
        `);
        
        // Nüfus Etkisi Analizi için otomatik yorum oluştur
        const nufusEtkisiYorum = (() => {
            if (!nufusEtkisi || nufusEtkisi.length === 0) {
                return 'Veri yetersiz. Analiz için yeterli nüfus ve risk verisi bulunmamaktadır.';
            }
            
            const veriler = nufusEtkisi.map(item => ({
                bolge: item.bolge,
                nufus: parseDecimal(item.nufus),
                risk: parseDecimal(item.ortalamaRisk)
            }));
            
            // Ortalama değerler
            const ortalamaNufus = veriler.reduce((sum, v) => sum + v.nufus, 0) / veriler.length;
            const ortalamaRisk = veriler.reduce((sum, v) => sum + v.risk, 0) / veriler.length;
            
            // Yüksek nüfuslu bölgeler (ortalama üstü)
            const yuksekNufuslu = veriler.filter(v => v.nufus > ortalamaNufus);
            const dusukNufuslu = veriler.filter(v => v.nufus <= ortalamaNufus);
            
            // Yüksek riskli bölgeler (60+)
            const yuksekRiskli = veriler.filter(v => v.risk >= 60);
            const dusukRiskli = veriler.filter(v => v.risk < 60);
            
            // Düşük nüfuslu ama yüksek riskli bölgeler (önemli bulgu)
            const dusukNufusYuksekRisk = veriler.filter(v => v.nufus <= ortalamaNufus && v.risk >= 60);
            
            // Yüksek nüfuslu ama düşük riskli bölgeler
            const yuksekNufusDusukRisk = veriler.filter(v => v.nufus > ortalamaNufus && v.risk < 60);
            
            // En yüksek riskli bölge
            const enYuksekRiskli = veriler.reduce((max, v) => v.risk > max.risk ? v : max, veriler[0]);
            
            // En düşük nüfuslu ama yüksek riskli
            const enDusukNufusYuksekRisk = dusukNufusYuksekRisk.length > 0
                ? dusukNufusYuksekRisk.reduce((min, v) => v.nufus < min.nufus ? v : min, dusukNufusYuksekRisk[0])
                : null;
            
            let yorum = '<strong>Analiz Sonuçları:</strong><br><br>';
            
            // Genel gözlem
            yorum += `Grafik, ${veriler.length} mahallede nüfus yoğunluğu ile ortalama risk skoru arasındaki ilişkiyi göstermektedir. `;
            yorum += `Ortalama nüfus: ${Math.round(ortalamaNufus).toLocaleString('tr-TR')}, Ortalama risk: ${ortalamaRisk.toFixed(2)}.<br><br>`;
            
            // Doğrusal olmayan ilişki vurgusu
            yorum += '<strong>📊 Doğrusal Olmayan İlişki:</strong> Analiz, nüfusun artmasıyla riskin her zaman doğrusal artmadığını göstermektedir. ';
            yorum += `Yüksek nüfuslu bölgelerden ${yuksekNufuslu.length} tanesi yüksek riskli (≥60) iken, `;
            yorum += `${yuksekNufusDusukRisk.length} tanesi düşük riskli (<60) kategorisindedir. Bu durum, risk faktörlerinin sadece nüfus yoğunluğuna bağlı olmadığını göstermektedir.<br><br>`;
            
            // Düşük nüfuslu ama yüksek riskli bölgeler
            if (dusukNufusYuksekRisk.length > 0) {
                yorum += '<strong>⚠️ Nüfustan Bağımsız Yüksek Risk:</strong> ';
                yorum += `${dusukNufusYuksekRisk.length} mahalle, düşük nüfus yoğunluğuna rağmen yüksek risk seviyesine (≥60) sahiptir: `;
                yorum += dusukNufusYuksekRisk.map(v => `${v.bolge} (Nüfus: ${Math.round(v.nufus).toLocaleString('tr-TR')}, Risk: ${v.risk.toFixed(2)})`).join(', ');
                yorum += '. ';
                if (enDusukNufusYuksekRisk) {
                    yorum += `Özellikle <strong>${enDusukNufusYuksekRisk.bolge}</strong> mahallesi, `;
                    yorum += `düşük nüfusuna (${Math.round(enDusukNufusYuksekRisk.nufus).toLocaleString('tr-TR')}) rağmen `;
                    yorum += `yüksek risk skoru (${enDusukNufusYuksekRisk.risk.toFixed(2)}) ile dikkat çekmektedir. `;
                }
                yorum += 'Bu bölgeler, yapısal risk, zemin koşulları veya sosyal faktörler gibi nüfustan bağımsız risk kaynaklarına sahip olabilir.<br><br>';
            }
            
            // En yüksek riskli bölge
            if (enYuksekRiskli) {
                yorum += `<strong>🔴 En Yüksek Risk:</strong> <strong>${enYuksekRiskli.bolge}</strong> mahallesi, `;
                yorum += `ortalama risk skoru ${enYuksekRiskli.risk.toFixed(2)} ile en yüksek risk seviyesine sahiptir. `;
                yorum += `Nüfusu ${Math.round(enYuksekRiskli.nufus).toLocaleString('tr-TR')} olan bu bölge, `;
                yorum += enYuksekRiskli.nufus > ortalamaNufus ? 'yüksek nüfus yoğunluğu ile birlikte ' : 'düşük nüfus yoğunluğuna rağmen ';
                yorum += 'acil müdahale gerektiren bir risk profiline sahiptir.<br><br>';
            }
            
            // Çok boyutlu değerlendirme vurgusu
            yorum += '<strong>🎯 Çok Boyutlu Değerlendirme:</strong> Bu analiz, Kentsel Dönüşüm Karar Destek Sistemi kapsamında ';
            yorum += 'karar verme sürecinin sadece nüfus yoğunluğuna değil, yapısal risk, zemin koşulları, sosyal faktörler ';
            yorum += 've maliyet gibi çoklu kriterlere dayandığını göstermektedir. Her mahalle, kendine özgü risk profili ile ';
            yorum += 'değerlendirilmeli ve önceliklendirme bu çok boyutlu yaklaşım üzerinden yapılmalıdır.';
            
            return yorum;
        })();
        
        // 4. Bina Yaşına Göre Risk Seviyeleri (Veriye Dayalı Yaş Grupları)
        const [binaYasiRisk] = await db.query(`
            SELECT 
                CASE 
                    WHEN b.bina_yasi >= 0 AND b.bina_yasi <= 14 THEN '0-14 Yıl'
                    WHEN b.bina_yasi >= 15 AND b.bina_yasi <= 24 THEN '15-24 Yıl'
                    WHEN b.bina_yasi >= 25 AND b.bina_yasi <= 34 THEN '25-34 Yıl'
                    WHEN b.bina_yasi >= 35 THEN '35+ Yıl'
                    ELSE 'Bilinmeyen'
                END as yasGrubu,
                COALESCE(AVG(r.toplam_risk), 0) as ortalamaRisk,
                COUNT(b.bina_id) as binaSayisi
            FROM kds_kentsel_donusum_binalar b
            LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
            WHERE r.toplam_risk IS NOT NULL AND b.bina_yasi IS NOT NULL
            GROUP BY yasGrubu
            HAVING COUNT(b.bina_id) > 0
            ORDER BY 
                CASE yasGrubu
                    WHEN '0-14 Yıl' THEN 1
                    WHEN '15-24 Yıl' THEN 2
                    WHEN '25-34 Yıl' THEN 3
                    WHEN '35+ Yıl' THEN 4
                    ELSE 5
                END
        `);
        
        // 5. Senaryo Karşılaştırması (Bölge üzerinden ilişkilendirme)
        const [senaryoKarsilastirmaRaw] = await db.query(`
            SELECT 
                s.senaryo_tipi,
                s.senaryo_id,
                COUNT(DISTINCT b.bina_id) as bina_sayisi,
                COALESCE(SUM(m.toplam_maliyet), 0) as toplam_maliyet
            FROM kds_kentsel_donusum_senaryolar s
            LEFT JOIN kds_kentsel_donusum_bolgeler bg ON s.bolgeler_id = bg.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_parseller p ON bg.bolgeler_id = p.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_binalar b ON p.parsel_id = b.parsel_id
            LEFT JOIN kds_kentsel_donusum_maliyetler m ON b.bina_id = m.bina_id
            GROUP BY s.senaryo_id, s.senaryo_tipi
            ORDER BY toplam_maliyet DESC
        `);
        
        // Senaryo adlarını açıklayıcı hale getir (kapsamı anlatan etiketler)
        const senaryoTipCount = {};
        const maliyetlerRaw = senaryoKarsilastirmaRaw.map(s => parseFloat(s.toplam_maliyet) || 0).filter(m => m > 0);
        const maxMaliyetRaw = maliyetlerRaw.length > 0 ? Math.max(...maliyetlerRaw) : 0;
        const minMaliyetRaw = maliyetlerRaw.length > 0 ? Math.min(...maliyetlerRaw) : 0;
        const ortaMaliyetRaw = maliyetlerRaw.length > 0 ? (maxMaliyetRaw + minMaliyetRaw) / 2 : 0;
        
        const senaryoKarsilastirma = senaryoKarsilastirmaRaw.map(s => {
            const tip = s.senaryo_tipi || 'Bilinmeyen Senaryo';
            const maliyet = parseFloat(s.toplam_maliyet) || 0;
            
            if (!senaryoTipCount[tip]) {
                senaryoTipCount[tip] = 0;
            }
            senaryoTipCount[tip]++;
            
            // Senaryo tipine ve maliyetine göre açıklayıcı etiket oluştur
            let kapsamEtiketi = '';
            
            if (tip === 'Kademeli Dönüşüm') {
                if (maliyet >= ortaMaliyetRaw && maliyet > 0) {
                    kapsamEtiketi = 'Geniş Kapsam';
                } else if (maliyet > 0 && maliyet < ortaMaliyetRaw) {
                    kapsamEtiketi = 'Öncelikli Alanlar';
                } else {
                    kapsamEtiketi = 'Sınırlı Kapsam';
                }
            } else if (tip === 'Acil Dönüşüm') {
                kapsamEtiketi = 'Acil Müdahale';
            } else if (tip === 'Güçlendirme ve İzleme') {
                if (maliyet >= ortaMaliyetRaw && maliyet > 0) {
                    kapsamEtiketi = 'Orta Risk';
                } else {
                    kapsamEtiketi = 'Düşük Risk';
                }
            } else {
                // Diğer senaryo tipleri için genel etiket
                if (maliyet >= ortaMaliyetRaw && maliyet > 0) {
                    kapsamEtiketi = 'Yüksek Kapsam';
                } else if (maliyet > 0) {
                    kapsamEtiketi = 'Orta Kapsam';
                } else {
                    kapsamEtiketi = 'Düşük Kapsam';
                }
            }
            
            let uniqueLabel = tip;
            if (senaryoTipCount[tip] > 1 || kapsamEtiketi) {
                uniqueLabel = `${tip} – ${kapsamEtiketi}`;
            }
            
            return {
                ...s,
                unique_label: uniqueLabel,
                toplam_maliyet: maliyet
            };
        });
        
        // En yüksek ve en düşük maliyetli senaryoları belirle
        const maliyetler = senaryoKarsilastirma.map(s => s.toplam_maliyet).filter(m => m > 0);
        const maxMaliyet = maliyetler.length > 0 ? Math.max(...maliyetler) : 0;
        const minMaliyet = maliyetler.length > 0 ? Math.min(...maliyetler) : 0;
        
        // 6. Öncelik Sıralama Tablosu
        const [oncelikSiralama] = await db.query(`
            SELECT 
                b.bina_id as binaId,
                bg.bolgeler_ad as bolge,
                COALESCE(r.toplam_risk, 0) as risk,
                COALESCE(m.toplam_maliyet, 0) as maliyet,
                b.acil_durum_onceligi as acilDurum,
                b.bina_yasi as binaYasi,
                CASE 
                    WHEN r.toplam_risk >= 70 AND m.toplam_maliyet < 5000000 THEN 'Yüksek Öncelik'
                    WHEN r.toplam_risk >= 60 AND m.toplam_maliyet < 10000000 THEN 'Orta-Yüksek Öncelik'
                    WHEN m.toplam_maliyet < 3000000 THEN 'Maliyet Odaklı'
                    ELSE 'Normal Öncelik'
                END as oncelikKategori
            FROM kds_kentsel_donusum_binalar b
            LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
            LEFT JOIN kds_kentsel_donusum_maliyetler m ON b.bina_id = m.bina_id
            LEFT JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
            LEFT JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
            WHERE r.toplam_risk IS NOT NULL
            ORDER BY 
                CASE oncelikKategori
                    WHEN 'Yüksek Öncelik' THEN 1
                    WHEN 'Orta-Yüksek Öncelik' THEN 2
                    WHEN 'Maliyet Odaklı' THEN 3
                    ELSE 4
                END,
                r.toplam_risk DESC,
                m.toplam_maliyet ASC
            LIMIT 20
        `);
        
        // Bölge Bazlı Maliyet Kırılımı (Stacked Bar Chart için)
        const [bolgeMaliyetKirilimi] = await db.query(`
            SELECT 
                bg.bolgeler_ad as bolge_ad,
                COALESCE(SUM(m.yikim_maliyeti), 0) as yikim_maliyeti,
                COALESCE(SUM(m.insaat_maliyeti), 0) as insaat_maliyeti,
                COALESCE(SUM(m.tasima_maliyeti), 0) as tasima_maliyeti,
                COALESCE(SUM(m.toplam_maliyet), 0) as toplam_maliyet
            FROM kds_kentsel_donusum_bolgeler bg
            LEFT JOIN kds_kentsel_donusum_parseller p ON bg.bolgeler_id = p.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_binalar b ON p.parsel_id = b.parsel_id
            LEFT JOIN kds_kentsel_donusum_maliyetler m ON b.bina_id = m.bina_id
            GROUP BY bg.bolgeler_id, bg.bolgeler_ad
            HAVING SUM(COALESCE(m.toplam_maliyet, 0)) > 0
            ORDER BY toplam_maliyet DESC
        `);
        
        // Erken vs Geç Dönüşüm Maliyet Simülasyonu (5 yıl)
        const mevcutToplamMaliyet = stats.toplamMaliyet;
        const yillikEnflasyonOrani = 0.15; // %15 yıllık maliyet artışı
        const erkenGecMaliyetKarsilastirma = [];
        for (let yil = 0; yil <= 5; yil++) {
            const erkenMaliyet = mevcutToplamMaliyet; // Erken dönüşüm: mevcut maliyet
            const gecMaliyet = mevcutToplamMaliyet * Math.pow(1 + yillikEnflasyonOrani, yil); // Geç dönüşüm: enflasyon artışı
            erkenGecMaliyetKarsilastirma.push({
                yil: 2025 + yil,
                erkenMaliyet: erkenMaliyet,
                gecMaliyet: gecMaliyet,
                fark: gecMaliyet - erkenMaliyet,
                farkYuzde: ((gecMaliyet - erkenMaliyet) / erkenMaliyet * 100)
            });
        }
        
        // Senaryo Bazlı Toplam Bütçe Karşılaştırması
        const [senaryoButceKarsilastirma] = await db.query(`
            SELECT 
                s.senaryo_id,
                s.senaryo_tipi,
                s.bolgeler_id,
                bg.bolgeler_ad,
                COALESCE(SUM(sbm.yikim_maliyeti + sbm.insaat_maliyeti + sbm.tasima_maliyeti), 0) as toplam_butce
            FROM kds_kentsel_donusum_senaryolar s
            LEFT JOIN kds_kentsel_donusum_bolgeler bg ON s.bolgeler_id = bg.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_senaryo_bina_maliyetleri sbm ON s.senaryo_id = sbm.senaryo_id
            GROUP BY s.senaryo_id, s.senaryo_tipi, s.bolgeler_id, bg.bolgeler_ad
            HAVING toplam_butce > 0
            ORDER BY toplam_butce DESC
        `);
        
        // Karar Destek Önerileri - Bölge bazlı strateji önerileri
        const [kararDestekOnerileri] = await db.query(`
            SELECT 
                bg.bolgeler_id,
                bg.bolgeler_ad,
                COALESCE(AVG(r.toplam_risk), 0) as ortalama_risk,
                COUNT(DISTINCT CASE WHEN r.toplam_risk >= 60 THEN b.bina_id END) as yuksek_riskli_bina_sayisi,
                COALESCE(SUM(m.toplam_maliyet), 0) as toplam_maliyet,
                COALESCE(AVG(m.toplam_maliyet), 0) as ortalama_bina_maliyeti,
                COUNT(DISTINCT b.bina_id) as toplam_bina_sayisi
            FROM kds_kentsel_donusum_bolgeler bg
            LEFT JOIN kds_kentsel_donusum_parseller p ON bg.bolgeler_id = p.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_binalar b ON p.parsel_id = b.parsel_id
            LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
            LEFT JOIN kds_kentsel_donusum_maliyetler m ON b.bina_id = m.bina_id
            WHERE r.toplam_risk IS NOT NULL
            GROUP BY bg.bolgeler_id, bg.bolgeler_ad
            HAVING COUNT(DISTINCT b.bina_id) > 0
            ORDER BY ortalama_risk DESC, yuksek_riskli_bina_sayisi DESC
        `);
        
        // Yöneticiye Net Karar Cümlesi için veri hazırla
        // Yüksek risk + düşük maliyetli bölgeleri bul
        const oncelikliBolgeler = kararDestekOnerileri
            .filter(bolge => {
                const ortalamaRisk = parseDecimal(bolge.ortalama_risk);
                const yuksekRiskliSayisi = parseCount(bolge.yuksek_riskli_bina_sayisi);
                const toplamMaliyet = parseDecimal(bolge.toplam_maliyet);
                const toplamBina = parseCount(bolge.toplam_bina_sayisi);
                const ortalamaBinaMaliyeti = toplamBina > 0 ? toplamMaliyet / toplamBina : 0;
                
                // Yüksek risk (≥60) ve görece düşük maliyet (ortalama altı) olan bölgeler
                return ortalamaRisk >= 60 && yuksekRiskliSayisi >= 1 && 
                       (ortalamaBinaMaliyeti < stats.ortalamaBinaMaliyeti || toplamMaliyet < stats.toplamMaliyet / stats.toplamBina * toplamBina);
            })
            .sort((a, b) => {
                const riskA = parseDecimal(a.ortalama_risk);
                const riskB = parseDecimal(b.ortalama_risk);
                const maliyetA = parseDecimal(a.toplam_maliyet);
                const maliyetB = parseDecimal(b.toplam_maliyet);
                // Önce yüksek risk, sonra düşük maliyet
                if (Math.abs(riskA - riskB) > 5) return riskB - riskA;
                return maliyetA - maliyetB;
            })
            .slice(0, 3) // İlk 3 bölge
            .map(bolge => bolge.bolgeler_ad);
        
        // Her bölge için strateji önerisi oluştur
        const kararOnerileri = kararDestekOnerileri.map(bolge => {
            const ortalamaRisk = parseDecimal(bolge.ortalama_risk);
            const yuksekRiskliSayisi = parseCount(bolge.yuksek_riskli_bina_sayisi);
            const toplamMaliyet = parseDecimal(bolge.toplam_maliyet);
            const ortalamaBinaMaliyeti = parseDecimal(bolge.ortalama_bina_maliyeti);
            const toplamBina = parseCount(bolge.toplam_bina_sayisi);
            
            let strateji = '';
            let oncelik = '';
            let gerekce = '';
            
            if (ortalamaRisk >= 70 && yuksekRiskliSayisi >= 3) {
                strateji = 'Acil Dönüşüm';
                oncelik = 'Çok Yüksek';
                gerekce = `Ortalama risk ${ortalamaRisk.toFixed(1)} ve ${yuksekRiskliSayisi} yüksek riskli bina ile acil müdahale gerektiriyor.`;
            } else if (ortalamaRisk >= 60 && yuksekRiskliSayisi >= 2) {
                strateji = 'Kademeli Dönüşüm';
                oncelik = 'Yüksek';
                gerekce = `Ortalama risk ${ortalamaRisk.toFixed(1)} ve ${yuksekRiskliSayisi} yüksek riskli bina ile öncelikli dönüşüm planlanmalı.`;
            } else if (ortalamaRisk >= 50 && ortalamaBinaMaliyeti < 5000000) {
                strateji = 'Güçlendirme ve İzleme';
                oncelik = 'Orta';
                gerekce = `Orta risk seviyesi (${ortalamaRisk.toFixed(1)}) ve düşük maliyet profili ile güçlendirme stratejisi uygun.`;
            } else if (ortalamaRisk < 50) {
                strateji = 'İzleme ve Bakım';
                oncelik = 'Düşük';
                gerekce = `Düşük risk seviyesi (${ortalamaRisk.toFixed(1)}) ile izleme ve bakım yeterli.`;
            } else {
                strateji = 'Kademeli Dönüşüm';
                oncelik = 'Orta-Yüksek';
                gerekce = `Risk ve maliyet profili kademeli dönüşüm stratejisini destekliyor.`;
            }
            
            return {
                bolge_ad: bolge.bolgeler_ad,
                ortalama_risk: ortalamaRisk,
                yuksek_riskli_bina_sayisi: yuksekRiskliSayisi,
                toplam_maliyet: toplamMaliyet,
                ortalama_bina_maliyeti: ortalamaBinaMaliyeti,
                toplam_bina_sayisi: toplamBina,
                onerilen_strateji: strateji,
                oncelik: oncelik,
                gerekce: gerekce
            };
        });
        
        res.render('dashboard', {
            title: 'Dashboard',
            stats,
            riskDagilimi: riskDagilimi[0] || { cok_yuksek: 0, yuksek: 0, orta: 0, dusuk: 0 },
            maliyetDagilimi: maliyetDagilimi[0] || { yikim: 0, insaat: 0, tasima: 0 },
            acilDurum: acilDurum || [],
            bolgeYuksekRiskli: bolgeYuksekRiskli || [],
            sistemOnerisiListesi: sistemOnerisiListesi || [],
            genelOrtalamaMaliyet: genelOrtalamaMaliyet,
            bolgeRiskDagilimi: bolgeRiskDagilimi || [],
            yuksekRiskliBinalar: yuksekRiskliBinalar || [],
            bolgeler: bolgeler,
            // Gelişmiş Analizler verileri
            bolgeOrtalamaRisk: bolgeOrtalamaRisk || [],
            riskMaliyetKarsilastirma: riskMaliyetKarsilastirma || [],
            grafikOrtalamaMaliyet: grafikOrtalamaMaliyet || 0,
            nufusEtkisi: nufusEtkisi || [],
            nufusEtkisiYorum: nufusEtkisiYorum || '',
            binaYasiRisk: binaYasiRisk || [],
            senaryoKarsilastirma: senaryoKarsilastirma || [],
            senaryoMaxMaliyet: maxMaliyet,
            senaryoMinMaliyet: minMaliyet,
            oncelikSiralama: oncelikSiralama || [],
            bolgeMaliyetKirilimi: bolgeMaliyetKirilimi || [],
            // Yeni simülasyon ve karar destek verileri
            erkenGecMaliyetKarsilastirma: erkenGecMaliyetKarsilastirma || [],
            senaryoButceKarsilastirma: senaryoButceKarsilastirma || [],
            kararOnerileri: kararOnerileri || [],
            // Yöneticiye net karar cümlesi için
            oncelikliBolgeler: oncelikliBolgeler || []
        });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Risk analizi
exports.riskAnalizi = async (req, res) => {
    try {
        const db = require('../config/database');
        
        // Risk kategorilerini toplam_risk değerine göre dinamik olarak hesapla
        const [riskKategorileri] = await db.query(`
            SELECT 
                COALESCE(SUM(CASE WHEN toplam_risk >= 80 THEN 1 ELSE 0 END), 0) as cok_yuksek,
                COALESCE(SUM(CASE WHEN toplam_risk >= 60 AND toplam_risk < 80 THEN 1 ELSE 0 END), 0) as yuksek,
                COALESCE(SUM(CASE WHEN toplam_risk >= 40 AND toplam_risk < 60 THEN 1 ELSE 0 END), 0) as orta,
                COALESCE(SUM(CASE WHEN toplam_risk < 40 AND toplam_risk >= 0 THEN 1 ELSE 0 END), 0) as dusuk
            FROM kds_kentsel_donusum_risk_puani
            WHERE toplam_risk IS NOT NULL
        `);
        
        const [riskDetaylari] = await db.query(`
            SELECT 
                r.*,
                b.bina_id,
                b.bina_yasi,
                b.yapi_tipi,
                bg.bolgeler_ad
            FROM kds_kentsel_donusum_risk_puani r
            LEFT JOIN kds_kentsel_donusum_binalar b ON r.bina_id = b.bina_id
            LEFT JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
            LEFT JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
            ORDER BY r.toplam_risk DESC
        `);
        
        // Risk kategorilerini parse et (BigInt veya string olabilir)
        const parsedRiskKategorileri = {
            cok_yuksek: parseCount(riskKategorileri[0]?.cok_yuksek),
            yuksek: parseCount(riskKategorileri[0]?.yuksek),
            orta: parseCount(riskKategorileri[0]?.orta),
            dusuk: parseCount(riskKategorileri[0]?.dusuk)
        };
        
        res.render('analiz/riskAnalizi', {
            title: 'Risk Analizi',
            riskKategorileri: parsedRiskKategorileri,
            riskDetaylari: riskDetaylari || []
        });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Maliyet analizi
exports.maliyetAnalizi = async (req, res) => {
    try {
        const db = require('../config/database');
        
        // TÜM binalar için maliyet istatistikleri (maliyet kaydı olmasa bile)
        const [maliyetStats] = await db.query(`
            SELECT 
                COALESCE(SUM(m.yikim_maliyeti), 0) as toplam_yikim,
                COALESCE(SUM(m.insaat_maliyeti), 0) as toplam_insaat,
                COALESCE(SUM(m.tasima_maliyeti), 0) as toplam_tasima,
                COALESCE(SUM(COALESCE(m.toplam_maliyet, 
                    COALESCE(m.yikim_maliyeti, 0) + 
                    COALESCE(m.insaat_maliyeti, 0) + 
                    COALESCE(m.tasima_maliyeti, 0)
                )), 0) as toplam_maliyet,
                COUNT(DISTINCT b.bina_id) as bina_sayisi,
                COALESCE(AVG(COALESCE(m.toplam_maliyet, 
                    COALESCE(m.yikim_maliyeti, 0) + 
                    COALESCE(m.insaat_maliyeti, 0) + 
                    COALESCE(m.tasima_maliyeti, 0)
                )), 0) as ortalama_maliyet
            FROM kds_kentsel_donusum_binalar b
            LEFT JOIN kds_kentsel_donusum_maliyetler m ON b.bina_id = m.bina_id
        `);
        
        // TÜM binaları getir, maliyet kaydı olsun ya da olmasın
        const [maliyetDetaylari] = await db.query(`
            SELECT 
                b.bina_id,
                b.yapi_tipi,
                bg.bolgeler_ad,
                COALESCE(m.yikim_maliyeti, 0) as yikim_maliyeti,
                COALESCE(m.insaat_maliyeti, 0) as insaat_maliyeti,
                COALESCE(m.tasima_maliyeti, 0) as tasima_maliyeti,
                COALESCE(m.toplam_maliyet, 
                    COALESCE(m.yikim_maliyeti, 0) + 
                    COALESCE(m.insaat_maliyeti, 0) + 
                    COALESCE(m.tasima_maliyeti, 0)
                ) as toplam_maliyet,
                m.maliyet_id
            FROM kds_kentsel_donusum_binalar b
            LEFT JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
            LEFT JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_maliyetler m ON b.bina_id = m.bina_id
            ORDER BY COALESCE(m.toplam_maliyet, 0) DESC, b.bina_id ASC
        `);
        
        // Maliyet detaylarını işle - NULL değerleri 0'a çevir
        const maliyetDetaylariHesaplanmis = maliyetDetaylari.map(m => ({
            bina_id: m.bina_id,
            yapi_tipi: m.yapi_tipi || '-',
            bolgeler_ad: m.bolgeler_ad || '-',
            yikim_maliyeti: parseDecimal(m.yikim_maliyeti) || 0,
            insaat_maliyeti: parseDecimal(m.insaat_maliyeti) || 0,
            tasima_maliyeti: parseDecimal(m.tasima_maliyeti) || 0,
            toplam_maliyet: parseDecimal(m.toplam_maliyet) || 0,
            maliyet_id: m.maliyet_id || null
        }));
        
        // Grafik 1: Genel Maliyet Dağılımı için veri (stats'tan alınıyor)
        const genelMaliyetDagilimi = {
            yikim: parseDecimal(maliyetStats[0]?.toplam_yikim) || 0,
            insaat: parseDecimal(maliyetStats[0]?.toplam_insaat) || 0,
            tasima: parseDecimal(maliyetStats[0]?.toplam_tasima) || 0
        };
        
        // Grafik 2: Bölge Bazlı Ortalama Maliyet Karşılaştırması
        const [bolgeOrtalamaMaliyet] = await db.query(`
            SELECT 
                bg.bolgeler_ad as bolge_adi,
                COALESCE(AVG(COALESCE(m.toplam_maliyet, 
                    COALESCE(m.yikim_maliyeti, 0) + 
                    COALESCE(m.insaat_maliyeti, 0) + 
                    COALESCE(m.tasima_maliyeti, 0)
                )), 0) as ortalama_maliyet,
                COUNT(DISTINCT b.bina_id) as bina_sayisi
            FROM kds_kentsel_donusum_bolgeler bg
            LEFT JOIN kds_kentsel_donusum_parseller p ON bg.bolgeler_id = p.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_binalar b ON p.parsel_id = b.parsel_id
            LEFT JOIN kds_kentsel_donusum_maliyetler m ON b.bina_id = m.bina_id
            GROUP BY bg.bolgeler_id, bg.bolgeler_ad
            HAVING COUNT(DISTINCT b.bina_id) > 0
            ORDER BY ortalama_maliyet DESC
        `);
        
        const bolgeMaliyetData = bolgeOrtalamaMaliyet.map(b => ({
            bolge_adi: b.bolge_adi || '-',
            ortalama_maliyet: parseDecimal(b.ortalama_maliyet) || 0,
            bina_sayisi: parseCount(b.bina_sayisi) || 0
        }));
        
        // URL'den bina_id parametresini al
        const selectedBinaId = req.query.bina_id ? parseInt(req.query.bina_id) : null;
        
        // Seçili binanın maliyet bilgilerini al
        let selectedBinaMaliyet = null;
        if (selectedBinaId) {
            selectedBinaMaliyet = maliyetDetaylariHesaplanmis.find(m => m.bina_id === selectedBinaId) || null;
        }
        
        res.render('analiz/maliyetAnalizi', {
            title: 'Maliyet Analizi',
            selectedBinaId: selectedBinaId,
            selectedBinaMaliyet: selectedBinaMaliyet,
            stats: {
                toplam_maliyet: parseDecimal(maliyetStats[0]?.toplam_maliyet),
                toplam_yikim: parseDecimal(maliyetStats[0]?.toplam_yikim),
                toplam_insaat: parseDecimal(maliyetStats[0]?.toplam_insaat),
                toplam_tasima: parseDecimal(maliyetStats[0]?.toplam_tasima),
                bina_sayisi: parseCount(maliyetStats[0]?.bina_sayisi),
                ortalama_maliyet: parseDecimal(maliyetStats[0]?.ortalama_maliyet)
            },
            maliyetDetaylari: maliyetDetaylariHesaplanmis || [],
            genelMaliyetDagilimi: genelMaliyetDagilimi,
            bolgeMaliyetData: bolgeMaliyetData || []
        });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Senaryo karşılaştırma
exports.senaryoKarsilastirma = async (req, res) => {
    try {
        const db = require('../config/database');
        const bolgeId = req.query.bolge_id;
        const butce = req.query.butce ? parseFloat(req.query.butce) : null;
        
        let senaryolar;
        if (bolgeId) {
            senaryolar = await Senaryo.getByBolge(bolgeId) || [];
        } else {
            senaryolar = await Senaryo.getAll() || [];
        }
        
        const bolgeler = await Bolge.getAll() || [];
        
        // Senaryo detayları
        const senaryoDetaylari = [];
        for (const senaryo of senaryolar) {
            const [detay] = await db.query(`
                SELECT 
                    COUNT(DISTINCT b.bina_id) as bina_sayisi,
                    COALESCE(SUM(m.toplam_maliyet), 0) as toplam_maliyet,
                    COALESCE(AVG(m.toplam_maliyet), 0) as ortalama_maliyet
                FROM kds_kentsel_donusum_senaryolar s
                LEFT JOIN kds_kentsel_donusum_bolgeler bg ON s.bolgeler_id = bg.bolgeler_id
                LEFT JOIN kds_kentsel_donusum_parseller p ON bg.bolgeler_id = p.bolgeler_id
                LEFT JOIN kds_kentsel_donusum_binalar b ON p.parsel_id = b.parsel_id
                LEFT JOIN kds_kentsel_donusum_maliyetler m ON b.bina_id = m.bina_id
                WHERE s.senaryo_id = ?
                GROUP BY s.senaryo_id
            `, [senaryo.senaryo_id]);
            
            senaryoDetaylari.push({
                ...senaryo,
                bina_sayisi: parseCount(detay[0]?.bina_sayisi),
                toplam_maliyet: parseDecimal(detay[0]?.toplam_maliyet),
                ortalama_maliyet: parseDecimal(detay[0]?.ortalama_maliyet)
            });
        }
        
        // Ortalama bina maliyeti ve toplam bina sayısı (tüm binalar için)
        const [ortalamaMaliyetStats] = await db.query(`
            SELECT 
                COALESCE(AVG(toplam_maliyet), 0) as ortalama_maliyet,
                COUNT(*) as toplam_bina_sayisi
            FROM kds_kentsel_donusum_maliyetler
            WHERE toplam_maliyet > 0
        `);
        
        const ortalamaBinaMaliyeti = parseDecimal(ortalamaMaliyetStats[0]?.ortalama_maliyet) || 0;
        const toplamBinaSayisi = parseCount(ortalamaMaliyetStats[0]?.toplam_bina_sayisi) || 0;
        
        // Bütçe hesaplama
        let butceHesaplama = null;
        if (butce && butce > 0 && ortalamaBinaMaliyeti > 0) {
            const donusturulebilirBinaSayisi = Math.floor(butce / ortalamaBinaMaliyeti);
            const kullanilacakMaliyet = donusturulebilirBinaSayisi * ortalamaBinaMaliyeti;
            const kalanButce = butce - kullanilacakMaliyet;
            
            butceHesaplama = {
                butce: butce,
                ortalamaBinaMaliyeti: ortalamaBinaMaliyeti,
                donusturulebilirBinaSayisi: donusturulebilirBinaSayisi,
                kullanilacakMaliyet: kullanilacakMaliyet,
                kalanButce: kalanButce
            };
        }
        
        // Erken vs Geç Dönüşüm Senaryosu
        const [erkenGecSenaryoData] = await db.query(`
            SELECT 
                COALESCE(SUM(r.toplam_risk), 0) as mevcut_toplam_risk,
                COALESCE(AVG(r.toplam_risk), 0) as mevcut_ortalama_risk,
                COALESCE(SUM(m.toplam_maliyet), 0) as mevcut_toplam_maliyet,
                COUNT(DISTINCT b.bina_id) as toplam_bina_sayisi
            FROM kds_kentsel_donusum_binalar b
            LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
            LEFT JOIN kds_kentsel_donusum_maliyetler m ON b.bina_id = m.bina_id
            WHERE r.toplam_risk IS NOT NULL AND m.toplam_maliyet > 0
        `);
        
        const mevcutToplamRisk = parseDecimal(erkenGecSenaryoData[0]?.mevcut_toplam_risk) || 0;
        const mevcutOrtalamaRisk = parseDecimal(erkenGecSenaryoData[0]?.mevcut_ortalama_risk) || 0;
        const mevcutToplamMaliyet = parseDecimal(erkenGecSenaryoData[0]?.mevcut_toplam_maliyet) || 0;
        
        // Erken Dönüşüm Senaryosu
        const erkenDonusum = {
            senaryo: 'Erken Dönüşüm',
            toplam_risk: mevcutToplamRisk,
            ortalama_risk: mevcutOrtalamaRisk,
            toplam_maliyet: mevcutToplamMaliyet
        };
        
        // Geç Dönüşüm Senaryosu (Risk %20 artış, Maliyet %30 artış)
        const gecDonusum = {
            senaryo: 'Geç Dönüşüm',
            toplam_risk: mevcutToplamRisk * 1.20,
            ortalama_risk: mevcutOrtalamaRisk * 1.20,
            toplam_maliyet: mevcutToplamMaliyet * 1.30
        };
        
        const erkenGecSenaryo = [erkenDonusum, gecDonusum];
        
        res.render('analiz/senaryoKarsilastirma', {
            title: 'Senaryo Karşılaştırma',
            senaryolar: senaryoDetaylari,
            bolgeler,
            selectedBolge: bolgeId,
            butceHesaplama,
            ortalamaBinaMaliyeti,
            toplamBinaSayisi,
            erkenGecSenaryo: erkenGecSenaryo
        });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Bölge karşılaştırma
exports.bolgeKarsilastirma = async (req, res) => {
    try {
        const db = require('../config/database');
        
        // Tüm bölgeleri getir
        const bolgeler = await Bolge.getAll() || [];
        
        // Her bölge için detaylı istatistikleri hesapla
        const bolgeKarsilastirma = [];
        
        for (const bolge of bolgeler) {
            const [bolgeStats] = await db.query(`
                SELECT 
                    bg.bolgeler_id,
                    bg.bolgeler_ad,
                    bg.il,
                    bg.ilce,
                    COUNT(DISTINCT b.bina_id) as toplam_bina,
                    COUNT(DISTINCT CASE WHEN r.toplam_risk >= 60 THEN b.bina_id END) as yuksek_riskli_bina,
                    COALESCE(AVG(r.toplam_risk), 0) as ortalama_risk,
                    COALESCE(MAX(r.toplam_risk), 0) as en_yuksek_risk,
                    COALESCE(SUM(m.toplam_maliyet), 0) as toplam_donusum_maliyeti,
                    COALESCE(AVG(m.toplam_maliyet), 0) as ortalama_bina_maliyeti,
                    COALESCE(SUM(m.yikim_maliyeti), 0) as toplam_yikim,
                    COALESCE(SUM(m.insaat_maliyeti), 0) as toplam_insaat,
                    COALESCE(SUM(m.tasima_maliyeti), 0) as toplam_tasima,
                    COALESCE(n.toplam_nufus, 0) as toplam_nufus,
                    COALESCE(n.nufus_yogunlugu, 0) as nufus_yogunlugu,
                    COALESCE(z.deprem_tehlike_katsayisi, 0) as deprem_tehlike_katsayisi
                FROM kds_kentsel_donusum_bolgeler bg
                LEFT JOIN kds_kentsel_donusum_parseller p ON bg.bolgeler_id = p.bolgeler_id
                LEFT JOIN kds_kentsel_donusum_binalar b ON p.parsel_id = b.parsel_id
                LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
                LEFT JOIN kds_kentsel_donusum_maliyetler m ON b.bina_id = m.bina_id
                LEFT JOIN kds_kentsel_donusum_nufus_istatistikleri n ON bg.bolgeler_id = n.bolgeler_id
                LEFT JOIN kds_kentsel_donusum_zemin_etudu z ON bg.bolgeler_id = z.bolgeler_id
                WHERE bg.bolgeler_id = ?
                GROUP BY bg.bolgeler_id, bg.bolgeler_ad, bg.il, bg.ilce, n.toplam_nufus, n.nufus_yogunlugu, z.deprem_tehlike_katsayisi
            `, [bolge.bolgeler_id]);
            
            if (bolgeStats[0]) {
                const stats = bolgeStats[0];
                
                // Risk kategorisi belirle
                let riskKategorisi = 'Düşük';
                let riskRenk = 'success';
                const ortalamaRisk = parseDecimal(stats.ortalama_risk);
                if (ortalamaRisk >= 70) {
                    riskKategorisi = 'Çok Yüksek';
                    riskRenk = 'danger';
                } else if (ortalamaRisk >= 60) {
                    riskKategorisi = 'Yüksek';
                    riskRenk = 'warning';
                } else if (ortalamaRisk >= 40) {
                    riskKategorisi = 'Orta';
                    riskRenk = 'info';
                }
                
                bolgeKarsilastirma.push({
                    bolge_id: parseCount(stats.bolgeler_id),
                    bolge_ad: stats.bolgeler_ad || 'Bilinmeyen',
                    il: stats.il || '-',
                    ilce: stats.ilce || '-',
                    toplam_bina: parseCount(stats.toplam_bina),
                    yuksek_riskli_bina: parseCount(stats.yuksek_riskli_bina),
                    ortalama_risk: ortalamaRisk,
                    en_yuksek_risk: parseDecimal(stats.en_yuksek_risk),
                    risk_kategorisi: riskKategorisi,
                    risk_renk: riskRenk,
                    toplam_donusum_maliyeti: parseDecimal(stats.toplam_donusum_maliyeti),
                    ortalama_bina_maliyeti: parseDecimal(stats.ortalama_bina_maliyeti),
                    toplam_yikim: parseDecimal(stats.toplam_yikim),
                    toplam_insaat: parseDecimal(stats.toplam_insaat),
                    toplam_tasima: parseDecimal(stats.toplam_tasima),
                    toplam_nufus: parseCount(stats.toplam_nufus),
                    nufus_yogunlugu: parseDecimal(stats.nufus_yogunlugu),
                    deprem_tehlike_katsayisi: parseDecimal(stats.deprem_tehlike_katsayisi)
                });
            }
        }
        
        // Bölgeleri ortalama riske göre sırala (yüksek risk önce)
        bolgeKarsilastirma.sort((a, b) => b.ortalama_risk - a.ortalama_risk);
        
        res.render('analiz/bolgeKarsilastirma', {
            bolgeKarsilastirma,
            title: 'Bölge Karşılaştırması'
        });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};
