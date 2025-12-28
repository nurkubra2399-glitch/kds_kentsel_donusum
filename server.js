// ============================================
// EN ÜSTTE: dotenv config - .env dosyasını yükle
// ============================================
require('dotenv').config();

// .env dosyasının okunduğunu doğrula
console.log('=== .ENV DOSYASI KONTROLÜ ===');
console.log('DB_HOST:', process.env.DB_HOST || 'localhost (varsayılan)');
console.log('DB_USER:', process.env.DB_USER || 'root (varsayılan)');
console.log('DB_NAME:', process.env.DB_NAME || 'yeni_kds_pr (varsayılan)');
console.log('DB_PORT:', process.env.DB_PORT || '3306 (varsayılan)');
console.log('DB_PASSWORD:', process.env.DB_PASSWORD ? '*** (ayarlanmış)' : '(boş)');
console.log('PORT:', process.env.PORT || '3000 (varsayılan)');
console.log('================================\n');

const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const session = require('express-session');

const app = express();
const PORT = process.env.PORT || 3000;

// Session middleware
app.use(session({
    secret: process.env.SESSION_SECRET || 'kds-kentsel-donusum-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // HTTPS için true yapın
        maxAge: 24 * 60 * 60 * 1000 // 24 saat
    }
}));

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ============================================
// API ROUTES - Ana app dosyasında tanımla
// ÖNEMLİ: Bu route'lar routes middleware'inden ÖNCE tanımlanmalı
// ============================================
const db = require('./config/database');

// Binalar Detaylı Liste API endpoint (Grafik için)
app.get('/api/binalar/detayli-liste', async (req, res) => {
    try {
        const db = require('./config/database');
        
        console.log('[Binalar Detaylı Liste] Endpoint çağrıldı');
        
        // Tüm binaları detaylı bilgilerle getir
        const [binalar] = await db.query(`
            SELECT 
                b.bina_id,
                b.bina_yapim_yili,
                b.bina_yasi,
                b.kat_sayisi,
                b.daire_sayisi,
                b.acil_durum_onceligi,
                COALESCE(r.toplam_risk, 0) as toplam_risk_skoru,
                COALESCE(bg.bolgeler_ad, 'Bilinmeyen') as mahalle,
                COALESCE(bg.ilce, '') as ilce,
                CASE 
                    WHEN bg.bolgeler_ad IS NOT NULL AND bg.ilce IS NOT NULL THEN CONCAT(bg.bolgeler_ad, ', ', bg.ilce)
                    WHEN bg.bolgeler_ad IS NOT NULL THEN bg.bolgeler_ad
                    ELSE 'Bilinmeyen'
                END as bolge
            FROM kds_kentsel_donusum_binalar b
            LEFT JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
            LEFT JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
            ORDER BY COALESCE(r.toplam_risk, 0) DESC, b.bina_id ASC
        `);
        
        console.log('[Binalar Detaylı Liste] Bulunan bina sayısı:', binalar?.length || 0);
        
        // Veriyi formatla
        const formattedData = binalar.map(bina => ({
            bina_id: parseInt(bina.bina_id) || 0,
            bolge: bina.bolge || (bina.mahalle ? `${bina.mahalle}, ${bina.ilce || ''}` : 'Bilinmeyen'),
            mahalle: bina.mahalle || 'Bilinmeyen',
            ilce: bina.ilce || '',
            yapim_yili: parseInt(bina.bina_yapim_yili) || null,
            bina_yasi: parseInt(bina.bina_yasi) || 0,
            kat_sayisi: parseInt(bina.kat_sayisi) || 0,
            daire_sayisi: parseInt(bina.daire_sayisi) || 0,
            acil_durum_onceligi: bina.acil_durum_onceligi || 'Belirtilmemiş',
            toplam_risk_skoru: parseFloat(bina.toplam_risk_skoru) || 0
        }));
        
        res.json({
            success: true,
            data: formattedData
        });
    } catch (error) {
        console.error('[Binalar Detaylı Liste] Hata:', error);
        res.status(500).json({
            success: false,
            error: 'Bina verileri alınırken hata oluştu',
            details: error.message
        });
    }
});

// Bina Risk Skoru Dağılımı API endpoint (EN ÜSTTE - routes'dan önce)
app.get('/api/binalar/risk-dagilimi', async (req, res) => {
    try {
        const db = require('./config/database');
        
        console.log('[Bina Risk Dağılımı] Endpoint çağrıldı');
        
        // Risk aralıklarına göre bina sayılarını hesapla (bölge bilgileri ile)
        const [riskDagilimi] = await db.query(`
            SELECT 
                CASE 
                    WHEN r.toplam_risk < 40 THEN '0-39'
                    WHEN r.toplam_risk BETWEEN 40 AND 59 THEN '40-59'
                    WHEN r.toplam_risk BETWEEN 60 AND 79 THEN '60-79'
                    ELSE '80+'
                END AS risk_araligi,
                COUNT(*) AS bina_sayisi,
                bg.bolgeler_ad,
                bg.bolgeler_id
            FROM kds_kentsel_donusum_risk_puani r
            JOIN kds_kentsel_donusum_binalar b ON r.bina_id = b.bina_id
            JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
            JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
            GROUP BY risk_araligi, bg.bolgeler_id, bg.bolgeler_ad
            ORDER BY 
                CASE risk_araligi
                    WHEN '0-39' THEN 1
                    WHEN '40-59' THEN 2
                    WHEN '60-79' THEN 3
                    WHEN '80+' THEN 4
                END,
                bg.bolgeler_ad
        `);
        
        // Bölge bazlı dağılımı hazırla
        const bolgeDagilimi = {};
        const genelDagilim = {
            '0-39': 0,
            '40-59': 0,
            '60-79': 0,
            '80+': 0
        };
        
        riskDagilimi.forEach(item => {
            const bolgeAd = item.bolgeler_ad || 'Bilinmeyen';
            const riskAraligi = item.risk_araligi;
            const binaSayisi = parseInt(item.bina_sayisi) || 0;
            
            // Genel dağılım
            if (genelDagilim.hasOwnProperty(riskAraligi)) {
                genelDagilim[riskAraligi] += binaSayisi;
            }
            
            // Bölge bazlı dağılım
            if (!bolgeDagilimi[bolgeAd]) {
                bolgeDagilimi[bolgeAd] = {
                    bolge_adi: bolgeAd,
                    bolge_id: item.bolgeler_id,
                    '0-39': 0,
                    '40-59': 0,
                    '60-79': 0,
                    '80+': 0
                };
            }
            if (bolgeDagilimi[bolgeAd].hasOwnProperty(riskAraligi)) {
                bolgeDagilimi[bolgeAd][riskAraligi] += binaSayisi;
            }
        });
        
        // Genel dağılımı formatla
        const genelResult = [
            { risk_araligi: '0-39', bina_sayisi: genelDagilim['0-39'] },
            { risk_araligi: '40-59', bina_sayisi: genelDagilim['40-59'] },
            { risk_araligi: '60-79', bina_sayisi: genelDagilim['60-79'] },
            { risk_araligi: '80+', bina_sayisi: genelDagilim['80+'] }
        ];
        
        // Bölge bazlı dağılımı array'e çevir
        const bolgeResult = Object.values(bolgeDagilimi);
        
        // Sonuç: Genel dağılım + bölge bazlı dağılım
        const result = {
            genel: genelResult,
            bolgeler: bolgeResult
        };
        
        console.log('[Bina Risk Dağılımı] Genel Sonuç:', genelResult);
        console.log('[Bina Risk Dağılımı] Bölge Sonuç:', bolgeResult);
        console.log('[Bina Risk Dağılımı] Bölge sayısı:', bolgeResult.length);
        
        // Bölge bilgilerini de içeren format döndür
        res.json({
            genel: genelResult,
            bolgeler: bolgeResult
        });
    } catch (error) {
        console.error('[Bina Risk Dağılımı] Hata:', error);
        console.error('[Bina Risk Dağılımı] Hata Stack:', error.stack);
        res.status(500).json({
            error: 'Bina risk dağılımı hesaplanırken hata oluştu',
            details: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

// Parsel Öncelik Skorları API endpoint (EN ÜSTTE - routes'dan önce)
app.get('/api/parseller/oncelik-skorlari', async (req, res) => {
    try {
        const db = require('./config/database');
        
        console.log('[Parsel Öncelik Skorları] Endpoint çağrıldı');
        
        // Tüm parselleri risk, yüzölçümü ve dönüşüm potansiyeli ile getir
        const [parseller] = await db.query(`
            SELECT 
                p.parsel_id,
                p.ada_no,
                p.parsel_no,
                p.yuzolcumu_m2,
                risk_avg.avg_risk as ortalama_risk,
                CASE 
                    WHEN risk_avg.avg_risk IS NULL THEN 'Düşük'
                    WHEN risk_avg.avg_risk >= 70 THEN 'Yüksek'
                    WHEN risk_avg.avg_risk >= 50 THEN 'Orta'
                    ELSE 'Düşük'
                END as donusum_potansiyeli,
                bg.bolgeler_ad
            FROM kds_kentsel_donusum_parseller p
            LEFT JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
            LEFT JOIN (
                SELECT 
                    bin.parsel_id,
                    AVG(r.toplam_risk) as avg_risk
                FROM kds_kentsel_donusum_binalar bin
                JOIN kds_kentsel_donusum_risk_puani r ON bin.bina_id = r.bina_id
                GROUP BY bin.parsel_id
            ) risk_avg ON p.parsel_id = risk_avg.parsel_id
            WHERE risk_avg.avg_risk IS NOT NULL
            ORDER BY p.parsel_id
        `);
        
        if (!parseller || parseller.length === 0) {
            return res.json([]);
        }
        
        // Yüzölçümü normalize etmek için min-max değerleri bul
        const yuzolcumleri = parseller.map(p => parseFloat(p.yuzolcumu_m2) || 0).filter(y => y > 0);
        const minYuzolcum = yuzolcumleri.length > 0 ? Math.min(...yuzolcumleri) : 0;
        const maxYuzolcum = yuzolcumleri.length > 0 ? Math.max(...yuzolcumleri) : 1;
        const yuzolcumRange = maxYuzolcum - minYuzolcum || 1;
        
        // Dönüşüm potansiyeli katsayıları
        const potansiyelKatsayi = {
            'Yüksek': 1,
            'Orta': 0.6,
            'Düşük': 0.3
        };
        
        // Öncelik skoru hesapla
        const parsellerOncelik = parseller.map(parsel => {
            const ortalamaRisk = parseFloat(parsel.ortalama_risk) || 0;
            const yuzolcum = parseFloat(parsel.yuzolcumu_m2) || 0;
            const potansiyel = parsel.donusum_potansiyeli || 'Düşük';
            
            // Yüzölçümü normalize et (0-1 aralığına)
            const yuzolcumuNormalize = yuzolcumRange > 0 
                ? (yuzolcum - minYuzolcum) / yuzolcumRange 
                : 0;
            
            // Dönüşüm potansiyeli katsayısı
            const donusumPotansiyeliKatsayi = potansiyelKatsayi[potansiyel] || 0.3;
            
            // Öncelik skoru hesapla
            // ortalama_risk * 0.5 + yuzolcumu_normalize * 0.3 + donusum_potansiyeli_katsayi * 0.2
            const oncelikSkoru = (ortalamaRisk * 0.5) + (yuzolcumuNormalize * 0.3) + (donusumPotansiyeliKatsayi * 0.2);
            
            return {
                parsel_id: parsel.parsel_id,
                bolge_adi: parsel.bolgeler_ad || 'Bilinmeyen',
                ada_parsel_no: `${parsel.ada_no}/${parsel.parsel_no}`,
                yuzolcumu: parseFloat(yuzolcum.toFixed(2)),
                ortalama_risk: parseFloat(ortalamaRisk.toFixed(2)),
                donusum_potansiyeli: potansiyel,
                oncelik_skoru: parseFloat(oncelikSkoru.toFixed(2))
            };
        });
        
        // Öncelik skoruna göre sırala (yüksekten düşüğe - DESC)
        parsellerOncelik.sort((a, b) => b.oncelik_skoru - a.oncelik_skoru);
        
        // JSON array döndür
        res.json(parsellerOncelik);
    } catch (error) {
        console.error('[Parsel Öncelik Skorları] Hata:', error);
        console.error('[Parsel Öncelik Skorları] Hata Stack:', error.stack);
        res.status(500).json({
            error: 'Parsel öncelik skorları hesaplanırken hata oluştu',
            details: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

// Basit test endpoint - Route çalışıyor mu kontrol et
app.get('/api/test', (req, res) => {
    res.json({ 
        success: true, 
        message: 'API route çalışıyor!',
        timestamp: new Date().toISOString()
    });
});

// Veritabanı test endpoint
app.get('/api/test-db', async (req, res) => {
    try {
        console.log('=== /api/test-db ENDPOINT ÇAĞRILDI ===');
        
        // 1. Aktif veritabanını sorgula
        const [dbResult] = await db.query('SELECT DATABASE() AS aktif_db');
        const aktifDb = dbResult[0]?.aktif_db || 'Bilinmiyor';
        
        // 2. Veritabanı bağlantı bilgilerini al
        const [connectionInfo] = await db.query('SELECT CONNECTION_ID() AS connection_id, USER() AS user, @@hostname AS hostname');
        
        // 3. Tablo sayısını kontrol et
        const [tableCount] = await db.query(`
            SELECT COUNT(*) AS table_count 
            FROM information_schema.tables 
            WHERE table_schema = DATABASE()
        `);
        
        // 4. Risk ve Maliyet tablolarının varlığını kontrol et
        const [riskTable] = await db.query(`
            SELECT COUNT(*) AS count 
            FROM information_schema.tables 
            WHERE table_schema = DATABASE() 
            AND table_name = 'kds_kentsel_donusum_risk_puani'
        `);
        
        const [maliyetTable] = await db.query(`
            SELECT COUNT(*) AS count 
            FROM information_schema.tables 
            WHERE table_schema = DATABASE() 
            AND table_name = 'kds_kentsel_donusum_maliyetler'
        `);
        
        // 5. Risk-Maliyet JOIN sorgusunu test et
        const [testQuery] = await db.query(`
            SELECT COUNT(*) AS count
            FROM kds_kentsel_donusum_binalar b
            JOIN kds_kentsel_donusum_risk_puani r ON r.bina_id = b.bina_id
            JOIN kds_kentsel_donusum_maliyetler m ON m.bina_id = b.bina_id
            WHERE r.toplam_risk IS NOT NULL
            AND m.toplam_maliyet IS NOT NULL
        `);
        
        const result = {
            success: true,
            timestamp: new Date().toISOString(),
            database: {
                aktif_veritabani: aktifDb,
                beklenen_veritabani: process.env.DB_NAME || 'yeni_kds_pr',
                eslesme: aktifDb === (process.env.DB_NAME || 'yeni_kds_pr') ? '✅ EŞLEŞİYOR' : '❌ EŞLEŞMİYOR',
                connection_id: connectionInfo[0]?.connection_id,
                user: connectionInfo[0]?.user,
                hostname: connectionInfo[0]?.hostname
            },
            tablolar: {
                toplam_tablo_sayisi: tableCount[0]?.table_count || 0,
                risk_tablosu_var: riskTable[0]?.count > 0 ? '✅ VAR' : '❌ YOK',
                maliyet_tablosu_var: maliyetTable[0]?.count > 0 ? '✅ VAR' : '❌ YOK'
            },
            test_sorgu: {
                risk_maliyet_birlikte_kayit_sayisi: testQuery[0]?.count || 0,
                aciklama: 'Hem risk hem maliyet bilgisi olan bina sayısı'
            },
            env_ayarlari: {
                DB_HOST: process.env.DB_HOST || 'localhost',
                DB_USER: process.env.DB_USER || 'root',
                DB_NAME: process.env.DB_NAME || 'yeni_kds_pr',
                DB_PORT: process.env.DB_PORT || 3306
            }
        };
        
        console.log('✅ Test başarılı:', JSON.stringify(result, null, 2));
        
        res.json(result);
    } catch (error) {
        console.error('❌ Test endpoint hatası:', error);
        res.status(500).json({
            success: false,
            error: error.message,
            code: error.code,
            timestamp: new Date().toISOString()
        });
    }
});

// Senaryolar API endpoint
// Erken vs Geç Dönüşüm Senaryosu API endpoint
app.get('/api/senaryo/erken-gec-senaryo', async (req, res) => {
    try {
        const bolgeIds = req.query.bolge_ids ? req.query.bolge_ids.split(',').filter(id => id.trim() !== '') : [];
        
        let whereClause = '';
        let queryParams = [];
        
        if (bolgeIds.length > 0) {
            whereClause = `
                AND bg.bolgeler_id IN (${bolgeIds.map(() => '?').join(',')})
            `;
            queryParams = bolgeIds.map(id => parseInt(id.trim()));
        }
        
        const [erkenGecSenaryoData] = await db.query(`
            SELECT 
                COALESCE(SUM(r.toplam_risk), 0) as mevcut_toplam_risk,
                COALESCE(AVG(r.toplam_risk), 0) as mevcut_ortalama_risk,
                COALESCE(SUM(m.toplam_maliyet), 0) as mevcut_toplam_maliyet,
                COUNT(DISTINCT b.bina_id) as toplam_bina_sayisi
            FROM kds_kentsel_donusum_binalar b
            LEFT JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
            LEFT JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
            LEFT JOIN kds_kentsel_donusum_maliyetler m ON b.bina_id = m.bina_id
            WHERE r.toplam_risk IS NOT NULL AND m.toplam_maliyet > 0
            ${whereClause}
        `, queryParams);
        
        const parseDecimal = (value) => {
            if (value === null || value === undefined) return 0;
            if (typeof value === 'bigint') return Number(value);
            const num = typeof value === 'string' ? parseFloat(value) : Number(value);
            return isNaN(num) ? 0 : num;
        };
        
        const mevcutToplamRisk = parseDecimal(erkenGecSenaryoData[0]?.mevcut_toplam_risk);
        const mevcutOrtalamaRisk = parseDecimal(erkenGecSenaryoData[0]?.mevcut_ortalama_risk);
        const mevcutToplamMaliyet = parseDecimal(erkenGecSenaryoData[0]?.mevcut_toplam_maliyet);
        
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
        
        res.json({
            success: true,
            data: [erkenDonusum, gecDonusum]
        });
    } catch (error) {
        console.error('[Erken Geç Senaryo API] Hata:', error);
        res.status(500).json({
            success: false,
            error: 'Erken vs geç dönüşüm senaryosu hesaplanırken hata oluştu',
            details: error.message
        });
    }
});

app.get('/api/senaryolar', async (req, res) => {
    try {
        const db = require('./config/database');
        const [senaryolar] = await db.query(`
            SELECT s.senaryo_id, s.senaryo_tipi, s.senaryo_tipi as senaryo_ad, s.bolgeler_id, 
                   b.bolgeler_ad, s.oneri_skoru, s.created_at
            FROM kds_kentsel_donusum_senaryolar s
            LEFT JOIN kds_kentsel_donusum_bolgeler b ON s.bolgeler_id = b.bolgeler_id
            ORDER BY s.oneri_skoru DESC, s.senaryo_id DESC
        `);
        console.log(`[Senaryolar API] Toplam ${senaryolar?.length || 0} senaryo bulundu`);
        res.json({ success: true, senaryolar: senaryolar || [] });
    } catch (error) {
        console.error('Senaryolar API hatası:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Sistem Önerisi API endpoint
app.get('/api/dashboard/sistem-onerisi', async (req, res) => {
    try {
        const db = require('./config/database');
        
        console.log('[Sistem Önerisi] Endpoint çağrıldı - URL:', req.url);
        
        const [sistemOnerisiData] = await db.query(`
            SELECT 
                bl.bolgeler_id,
                bl.bolgeler_ad AS bolge,
                ROUND(AVG(r.toplam_risk), 2) AS ort_risk,
                COUNT(CASE WHEN r.toplam_risk >= 60 THEN 1 END) AS yuksek_riskli_bina,
                COUNT(b.bina_id) AS toplam_bina,
                ROUND(AVG(m.toplam_maliyet), 0) AS ort_maliyet
            FROM kds_kentsel_donusum_bolgeler bl
            LEFT JOIN kds_kentsel_donusum_parseller p ON bl.bolgeler_id = p.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_binalar b ON p.parsel_id = b.parsel_id
            LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
            LEFT JOIN kds_kentsel_donusum_maliyetler m ON b.bina_id = m.bina_id
            WHERE r.toplam_risk IS NOT NULL
            GROUP BY bl.bolgeler_id, bl.bolgeler_ad
            HAVING COUNT(r.risk_id) > 0
            ORDER BY ort_risk DESC
        `);
        
        // Genel ortalama maliyet hesapla
        const [genelOrtalamaData] = await db.query(`
            SELECT ROUND(AVG(toplam_maliyet), 0) AS genel_ortalama
            FROM kds_kentsel_donusum_maliyetler
            WHERE toplam_maliyet IS NOT NULL AND toplam_maliyet > 0
        `);
        
        const genelOrtalamaMaliyet = genelOrtalamaData[0]?.genel_ortalama || 0;
        
        // ============================================
        // SİSTEM ÖNERİSİ - KARAR DESTEK MANTIĞI
        // ============================================
        // Bu fonksiyon her mahalle için 3 kategoriden birini önerir.
        // Karar, 3 temel kritere göre verilir:
        // 1) Ortalama Risk Skoru
        // 2) Yüksek Riskli Bina Sayısı (Risk ≥ 60)
        // 3) Ortalama Dönüşüm Maliyeti
        //
        // KURAL SETİ:
        //
        // 1️⃣ ACİL DÖNÜŞÜM
        //    Koşul: Ortalama Risk Skoru ≥ 70 VE Yüksek Riskli Bina Sayısı ≥ 2
        //    Açıklama: "Yüksek ortalama risk ve birden fazla yüksek riskli bina bulunması
        //              nedeniyle acil dönüşüm gereklidir."
        //
        // 2️⃣ KADEMELİ DÖNÜŞÜM
        //    Koşul: Ortalama Risk Skoru 50-69 arasında
        //           VEYA
        //           Ortalama Risk ≥ 60 fakat Yüksek Riskli Bina Sayısı ≤ 1
        //    Açıklama: "Risk seviyesi yüksek olmakla birlikte, dönüşümün kontrollü ve
        //              aşamalı şekilde yapılması daha uygundur."
        //
        // 3️⃣ ERTELENEBİLİR
        //    Koşul: Ortalama Risk Skoru < 50 VE Yüksek Riskli Bina Sayısı = 0
        //    Açıklama: "Bölgedeki risk seviyesi düşük olduğu için dönüşüm kısa vadede
        //              ertelenebilir."
        // ============================================
        const sistemOnerisiListesi = sistemOnerisiData.map(bolge => {
            const ortalamaRisk = parseFloat(bolge.ort_risk) || 0;
            const yuksekRiskliBina = parseInt(bolge.yuksek_riskli_bina) || 0;
            const ortalamaMaliyet = parseFloat(bolge.ort_maliyet) || 0;
            
            let sistemOnerisi = 'KADEMELİ'; // Varsayılan
            let gerekce = '';
            
            // ============================================
            // KARAR AĞACI: Yeni kural setine göre öneri belirleme
            // ============================================
            // KURAL SETİ:
            // 1️⃣ ACİL: Risk ≥ 70 VE Bina ≥ 2
            // 2️⃣ ERTELENEBİLİR: Risk < 50 VE Bina = 0
            // 3️⃣ KADEMELİ: Diğer tüm durumlar (Risk 50-69 VEYA Risk ≥ 60 ama Bina ≤ 1)
            // ============================================
            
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
            //    - Ortalama Risk 50-69 arası
            //    - VEYA Ortalama Risk ≥ 60 ama Yüksek Riskli Bina ≤ 1
            //    - VEYA diğer tüm durumlar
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
            
            // Debug log (geliştirme ortamında)
            if (process.env.NODE_ENV === 'development') {
                console.log(`[Sistem Önerisi] ${bolge.bolge || 'Bilinmeyen'}: Risk=${ortalamaRisk.toFixed(1)}, Bina=${yuksekRiskliBina} → ${sistemOnerisi}`);
            }
            
            return {
                bolge_adi: bolge.bolge || 'Bilinmeyen',
                bolge_id: bolge.bolgeler_id,
                ortalama_risk: ortalamaRisk,
                yuksek_riskli_bina_sayisi: yuksekRiskliBina,
                ortalama_bina_maliyeti: ortalamaMaliyet,
                sistem_onerisi: sistemOnerisi,
                gerekce: gerekce
            };
        });
        
        res.json({
            success: true,
            data: sistemOnerisiListesi,
            genel_ortalama_maliyet: genelOrtalamaMaliyet
        });
        
    } catch (error) {
        console.error('[Sistem Önerisi] Hata:', error);
        console.error('[Sistem Önerisi] Hata Stack:', error.stack);
        res.status(500).json({
            success: false,
            error: 'Sistem önerisi verisi alınırken hata oluştu',
            details: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

// Mahalle bazlı risk haritası için API endpoint
app.get('/api/dashboard/mahalle-risk-harita', async (req, res) => {
    try {
        const db = require('./config/database');
        
        // Mahalle (bölge) bazlı risk verileri
        // Her mahalle için: ortalama risk, yüksek riskli bina sayısı
        // WHERE koşulunu kaldırdık - tüm bölgeleri göster, risk verisi olmasa bile
        const [mahalleRiskData] = await db.query(`
            SELECT 
                bl.bolgeler_id,
                bl.bolgeler_ad AS mahalle_adi,
                COALESCE(ROUND(AVG(r.toplam_risk), 2), 0) AS mahalle_ortalama_risk,
                COALESCE(COUNT(CASE WHEN r.toplam_risk >= 60 THEN 1 END), 0) AS yuksek_riskli_bina_sayisi,
                COALESCE(COUNT(DISTINCT b.bina_id), 0) AS toplam_bina_sayisi
            FROM kds_kentsel_donusum_bolgeler bl
            LEFT JOIN kds_kentsel_donusum_parseller p ON bl.bolgeler_id = p.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_binalar b ON p.parsel_id = b.parsel_id
            LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
            GROUP BY bl.bolgeler_id, bl.bolgeler_ad
            ORDER BY mahalle_ortalama_risk DESC, bl.bolgeler_ad ASC
        `);
        
        res.json({
            success: true,
            data: mahalleRiskData.map(m => ({
                bolge_id: m.bolgeler_id,
                mahalle_adi: m.mahalle_adi || 'Bilinmeyen',
                mahalle_ortalama_risk: parseFloat(m.mahalle_ortalama_risk) || 0,
                yuksek_riskli_bina_sayisi: parseInt(m.yuksek_riskli_bina_sayisi) || 0,
                toplam_bina_sayisi: parseInt(m.toplam_bina_sayisi) || 0
            }))
        });
        
    } catch (error) {
        console.error('[Mahalle Risk Haritası] Hata:', error);
        res.status(500).json({
            success: false,
            error: 'Mahalle risk haritası verisi alınırken hata oluştu',
            details: error.message
        });
    }
});

// Senaryo bazlı maliyet kırılımı API endpoint
app.get('/api/dashboard/senaryo-maliyet-kirilim', async (req, res) => {
    try {
        const { senaryo_id } = req.query;
        const db = require('./config/database');
        
        if (!senaryo_id) {
            return res.status(400).json({ 
                success: false, 
                error: 'senaryo_id parametresi gerekli' 
            });
        }

        console.log(`[Senaryo Maliyet Kırılımı] Senaryo ID: ${senaryo_id}`);

        // Senaryo bilgilerini al
        const [senaryoRows] = await db.query(`
            SELECT s.senaryo_id, s.senaryo_tipi as senaryo_ad, s.bolgeler_id, b.bolgeler_ad
            FROM kds_kentsel_donusum_senaryolar s
            LEFT JOIN kds_kentsel_donusum_bolgeler b ON s.bolgeler_id = b.bolgeler_id
            WHERE s.senaryo_id = ?
        `, [senaryo_id]);

        if (!senaryoRows || senaryoRows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'Senaryo bulunamadı' 
            });
        }

        const senaryo = senaryoRows[0];
        const senaryoTipi = senaryo.senaryo_tipi || '';

        // Senaryo bazlı maliyetleri BÖLGE BAZLI getir (KDS için daha anlamlı)
        // Güçlendirme senaryolarında yikim_maliyeti = 0 olmalı
        const [bolgeMaliyetleri] = await db.query(`
            SELECT 
                b.bolgeler_id,
                b.bolgeler_ad,
                COUNT(DISTINCT sbm.bina_id) as bina_sayisi,
                COALESCE(SUM(
                    CASE 
                        WHEN s.senaryo_tipi LIKE '%Güçlendirme%' OR s.senaryo_tipi LIKE '%güçlendirme%' THEN 0
                        ELSE COALESCE(sbm.yikim_maliyeti, 0)
                    END
                ), 0) as yikim,
                COALESCE(SUM(COALESCE(sbm.insaat_maliyeti, 0)), 0) as insaat,
                COALESCE(SUM(COALESCE(sbm.tasima_maliyeti, 0)), 0) as tasima
            FROM kds_kentsel_donusum_senaryolar s
            LEFT JOIN kds_kentsel_donusum_senaryo_bina_maliyetleri sbm ON s.senaryo_id = sbm.senaryo_id
            LEFT JOIN kds_kentsel_donusum_binalar bin ON sbm.bina_id = bin.bina_id
            LEFT JOIN kds_kentsel_donusum_parseller p ON bin.parsel_id = p.parsel_id
            LEFT JOIN kds_kentsel_donusum_bolgeler b ON p.bolgeler_id = b.bolgeler_id
            WHERE s.senaryo_id = ?
            GROUP BY b.bolgeler_id, b.bolgeler_ad
            HAVING COUNT(DISTINCT sbm.bina_id) > 0
            ORDER BY (yikim + insaat + tasima) DESC
        `, [senaryo_id]);

        // Toplam maliyetleri hesapla (özet için)
        const toplamYikim = bolgeMaliyetleri.reduce((sum, b) => sum + parseFloat(b.yikim || 0), 0);
        const toplamInsaat = bolgeMaliyetleri.reduce((sum, b) => sum + parseFloat(b.insaat || 0), 0);
        const toplamTasima = bolgeMaliyetleri.reduce((sum, b) => sum + parseFloat(b.tasima || 0), 0);
        const toplamMaliyet = toplamYikim + toplamInsaat + toplamTasima;

        console.log(`[Senaryo Maliyet Kırılımı] Senaryo ID: ${senaryo_id}, Senaryo Tipi: ${senaryoTipi}`);
        console.log(`[Senaryo Maliyet Kırılımı] Bölge sayısı: ${bolgeMaliyetleri.length}`);
        console.log(`[Senaryo Maliyet Kırılımı] İlk bölge örneği:`, JSON.stringify(bolgeMaliyetleri[0] || {}));

        // Bölge bazlı maliyetleri formatla
        const bolgeler = bolgeMaliyetleri.map(b => ({
            bolge_id: b.bolgeler_id,
            bolge_ad: b.bolgeler_ad || 'Bilinmeyen Bölge',
            bina_sayisi: parseInt(b.bina_sayisi) || 0,
            yikim: parseFloat(b.yikim) || 0,
            insaat: parseFloat(b.insaat) || 0,
            tasima: parseFloat(b.tasima) || 0,
            toplam: (parseFloat(b.yikim) || 0) + (parseFloat(b.insaat) || 0) + (parseFloat(b.tasima) || 0)
        }));

        // Özet hesaplama
        const ozet = {
            toplam_yikim: toplamYikim,
            toplam_insaat: toplamInsaat,
            toplam_tasima: toplamTasima,
            toplam_maliyet: toplamMaliyet,
            toplam_bina_sayisi: bolgeler.reduce((sum, b) => sum + b.bina_sayisi, 0),
            bolge_sayisi: bolgeler.length
        };

        // Response formatı (bölge bazlı maliyet kırılımı)
        const response = {
            success: true,
            senaryo: {
                senaryo_id: senaryo.senaryo_id,
                senaryo_ad: senaryo.senaryo_ad || senaryo.senaryo_tipi || 'Bilinmeyen Senaryo',
                senaryo_tipi: senaryo.senaryo_tipi || '',
                bolge_ad: senaryo.bolgeler_ad || ''
            },
            bolgeler: bolgeler,
            ozet
        };

        res.json(response);
    } catch (error) {
        console.error('Senaryo maliyet kırılımı API hatası:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

// Parsel Öncelik Sıralaması API endpoint (Eski - Geriye dönük uyumluluk için)
app.get('/api/parseller/oncelik-siralamasi', async (req, res) => {
    try {
        const db = require('./config/database');
        
        console.log('[Parsel Öncelik Sıralaması] Endpoint çağrıldı');
        
        // Tüm parselleri risk, yüzölçümü ve dönüşüm potansiyeli ile getir
        const [parseller] = await db.query(`
            SELECT 
                p.parsel_id,
                p.ada_no,
                p.parsel_no,
                p.yuzolcumu_m2,
                risk_avg.avg_risk as ortalama_risk,
                CASE 
                    WHEN risk_avg.avg_risk IS NULL THEN 'Düşük'
                    WHEN risk_avg.avg_risk >= 70 THEN 'Yüksek'
                    WHEN risk_avg.avg_risk >= 50 THEN 'Orta'
                    ELSE 'Düşük'
                END as donusum_potansiyeli,
                bg.bolgeler_ad
            FROM kds_kentsel_donusum_parseller p
            LEFT JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
            LEFT JOIN (
                SELECT 
                    bin.parsel_id,
                    AVG(r.toplam_risk) as avg_risk
                FROM kds_kentsel_donusum_binalar bin
                JOIN kds_kentsel_donusum_risk_puani r ON bin.bina_id = r.bina_id
                GROUP BY bin.parsel_id
            ) risk_avg ON p.parsel_id = risk_avg.parsel_id
            WHERE risk_avg.avg_risk IS NOT NULL
            ORDER BY p.parsel_id
        `);
        
        if (!parseller || parseller.length === 0) {
            return res.json({
                success: true,
                data: []
            });
        }
        
        // Yüzölçümü normalize etmek için min-max değerleri bul
        const yuzolcumleri = parseller.map(p => parseFloat(p.yuzolcumu_m2) || 0).filter(y => y > 0);
        const minYuzolcum = yuzolcumleri.length > 0 ? Math.min(...yuzolcumleri) : 0;
        const maxYuzolcum = yuzolcumleri.length > 0 ? Math.max(...yuzolcumleri) : 1;
        const yuzolcumRange = maxYuzolcum - minYuzolcum || 1;
        
        // Dönüşüm potansiyeli ağırlıkları
        const potansiyelAgirlik = {
            'Yüksek': 1.0,
            'Orta': 0.6,
            'Düşük': 0.3
        };
        
        // Öncelik skoru hesapla
        const parsellerOncelik = parseller.map(parsel => {
            const ortalamaRisk = parseFloat(parsel.ortalama_risk) || 0;
            const yuzolcum = parseFloat(parsel.yuzolcumu_m2) || 0;
            const potansiyel = parsel.donusum_potansiyeli || 'Düşük';
            
            // Yüzölçümü normalize et (0-1 aralığına)
            const normalizeYuzolcum = yuzolcumRange > 0 
                ? (yuzolcum - minYuzolcum) / yuzolcumRange 
                : 0;
            
            // Dönüşüm potansiyeli ağırlığı
            const potansiyelAgirlikDegeri = potansiyelAgirlik[potansiyel] || 0.3;
            
            // Öncelik skoru hesapla
            // ortalama_risk %50, yüzölçümü %30, dönüşüm_potansiyeli %20
            const oncelikSkoru = (ortalamaRisk * 0.5) + (normalizeYuzolcum * 100 * 0.3) + (potansiyelAgirlikDegeri * 100 * 0.2);
            
            return {
                parsel_id: parsel.parsel_id,
                ada_no: parsel.ada_no,
                parsel_no: parsel.parsel_no,
                parsel_label: `${parsel.ada_no}/${parsel.parsel_no}`,
                bolge_ad: parsel.bolgeler_ad || 'Bilinmeyen',
                ortalama_risk: ortalamaRisk,
                yuzolcumu_m2: yuzolcum,
                donusum_potansiyeli: potansiyel,
                oncelik_skoru: Math.round(oncelikSkoru * 100) / 100 // 2 ondalık basamak
            };
        });
        
        // Öncelik skoruna göre sırala (yüksekten düşüğe)
        parsellerOncelik.sort((a, b) => b.oncelik_skoru - a.oncelik_skoru);
        
        res.json({
            success: true,
            data: parsellerOncelik
        });
    } catch (error) {
        console.error('[Parsel Öncelik Sıralaması] Hata:', error);
        console.error('[Parsel Öncelik Sıralaması] Hata Stack:', error.stack);
        res.status(500).json({
            success: false,
            error: 'Parsel öncelik sıralaması hesaplanırken hata oluştu',
            details: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

// Genel Risk Bileşenleri Dağılımı API endpoint
app.get('/api/risk/genel-bilesen-dagilimi', async (req, res) => {
    try {
        const db = require('./config/database');
        
        console.log('[Genel Risk Bileşenleri Dağılımı] Endpoint çağrıldı');
        
        // Önce toplam kayıt sayısını kontrol et
        const [countResult] = await db.query(`
            SELECT COUNT(*) AS toplam FROM kds_kentsel_donusum_risk_puani
        `);
        const toplamKayit = countResult[0]?.toplam || 0;
        console.log('[Genel Risk Bileşenleri] Toplam kayıt sayısı:', toplamKayit);
        
        if (toplamKayit === 0) {
            console.log('[Genel Risk Bileşenleri] Veritabanında kayıt yok');
            return res.json({
                success: false,
                message: 'Bu analiz için yeterli veri bulunmamaktadır'
            });
        }
        
        // Tüm binalar için risk bileşenleri ortalamasını hesapla
        const [riskBilesenleri] = await db.query(`
            SELECT
                COALESCE(ROUND(AVG(yapisal_risk), 2), 0) AS yapisal,
                COALESCE(ROUND(AVG(zemin_risk), 2), 0) AS zemin,
                COALESCE(ROUND(AVG(nufus_risk), 2), 0) AS nufus,
                COALESCE(ROUND(AVG(sosyal_risk), 2), 0) AS sosyal
            FROM kds_kentsel_donusum_risk_puani
        `);
        
        console.log('[Genel Risk Bileşenleri] SQL Sonucu:', JSON.stringify(riskBilesenleri));
        
        if (!riskBilesenleri || riskBilesenleri.length === 0) {
            console.log('[Genel Risk Bileşenleri] SQL sonucu boş');
            return res.json({
                success: false,
                message: 'Bu analiz için yeterli veri bulunmamaktadır'
            });
        }
        
        const data = riskBilesenleri[0];
        console.log('[Genel Risk Bileşenleri] Ham veri:', JSON.stringify(data));
        
        const yapisal = Number(data.yapisal) || 0;
        const zemin = Number(data.zemin) || 0;
        const nufus = Number(data.nufus) || 0;
        const sosyal = Number(data.sosyal) || 0;
        
        console.log('[Genel Risk Bileşenleri] İşlenmiş değerler:', { yapisal, zemin, nufus, sosyal });
        
        // Backend object formatında döndür (yapisal, zemin, nufus, sosyal)
        const result = {
            yapisal: yapisal,
            zemin: zemin,
            nufus: nufus,
            sosyal: sosyal
        };
        
        console.log('[Genel Risk Bileşenleri Dağılımı] Final Sonuç:', JSON.stringify(result));
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error('[Genel Risk Bileşenleri Dağılımı] Hata:', error);
        res.status(500).json({
            success: false,
            error: 'Genel risk bileşenleri dağılımı hesaplanırken hata oluştu',
            details: error.message
        });
    }
});

// Yüksek Riskli Binaların Risk Profili API endpoint
app.get('/api/risk/yuksek-riskli-profil', async (req, res) => {
    try {
        const db = require('./config/database');
        
        console.log('[Yüksek Riskli Binalar Profil] Endpoint çağrıldı');
        
        // Sadece toplam_risk >= 60 olan binalar için risk bileşenleri
        const [riskProfil] = await db.query(`
            SELECT
                bina_id,
                yapisal_risk,
                zemin_risk,
                nufus_risk,
                sosyal_risk,
                toplam_risk
            FROM kds_kentsel_donusum_risk_puani
            WHERE toplam_risk >= 60
            ORDER BY toplam_risk DESC
        `);
        
        console.log('[Yüksek Riskli Binalar] Bulunan bina sayısı:', riskProfil?.length || 0);
        
        if (!riskProfil || riskProfil.length === 0) {
            console.log('[Yüksek Riskli Binalar] Veri bulunamadı');
            return res.json({
                success: false,
                message: 'Bu analiz için yeterli veri bulunmamaktadır'
            });
        }
        
        // Ortalamaları hesapla
        const toplamBina = riskProfil.length;
        let toplamYapisal = 0;
        let toplamZemin = 0;
        let toplamNufus = 0;
        let toplamSosyal = 0;
        let toplamToplam = 0;
        
        riskProfil.forEach(bina => {
            toplamYapisal += Number(bina.yapisal_risk) || 0;
            toplamZemin += Number(bina.zemin_risk) || 0;
            toplamNufus += Number(bina.nufus_risk) || 0;
            toplamSosyal += Number(bina.sosyal_risk) || 0;
            toplamToplam += Number(bina.toplam_risk) || 0;
        });
        
        const result = {
            yapisal_risk: toplamBina > 0 ? Number((toplamYapisal / toplamBina).toFixed(2)) : 0,
            zemin_risk: toplamBina > 0 ? Number((toplamZemin / toplamBina).toFixed(2)) : 0,
            nufus_risk: toplamBina > 0 ? Number((toplamNufus / toplamBina).toFixed(2)) : 0,
            sosyal_risk: toplamBina > 0 ? Number((toplamSosyal / toplamBina).toFixed(2)) : 0,
            toplam_risk: toplamBina > 0 ? Number((toplamToplam / toplamBina).toFixed(2)) : 0,
            bina_sayisi: toplamBina
        };
        
        console.log('[Yüksek Riskli Binalar Profil] Sonuç:', result);
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error('[Yüksek Riskli Binalar Profil] Hata:', error);
        res.status(500).json({
            success: false,
            error: 'Yüksek riskli binalar profili hesaplanırken hata oluştu',
            details: error.message
        });
    }
});

// Bölge Risk Bileşenleri API endpoint (Radar Chart için)
app.get('/api/bolgeler/risk-bilesenleri', async (req, res) => {
    try {
        const db = require('./config/database');
        
        console.log('[Bölge Risk Bileşenleri] Endpoint çağrıldı');
        
        const [riskBilesenleri] = await db.query(`
            SELECT 
                bg.bolgeler_id,
                bg.bolgeler_ad,
                COALESCE(ROUND(AVG(r.yapisal_risk), 2), 0) AS yapisal_risk_ort,
                COALESCE(ROUND(AVG(r.zemin_risk), 2), 0) AS zemin_risk_ort,
                COALESCE(ROUND(AVG(r.nufus_risk), 2), 0) AS nufus_risk_ort,
                COALESCE(ROUND(AVG(r.sosyal_risk), 2), 0) AS sosyal_risk_ort,
                COALESCE(ROUND(AVG(r.toplam_risk), 2), 0) AS toplam_risk_ort
            FROM kds_kentsel_donusum_bolgeler bg
            LEFT JOIN kds_kentsel_donusum_parseller p ON bg.bolgeler_id = p.bolgeler_id
            LEFT JOIN kds_kentsel_donusum_binalar b ON p.parsel_id = b.parsel_id
            LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
            WHERE r.risk_id IS NOT NULL
            GROUP BY bg.bolgeler_id, bg.bolgeler_ad
            HAVING COUNT(r.risk_id) > 0
            ORDER BY toplam_risk_ort DESC
        `);
        
        console.log(`[Bölge Risk Bileşenleri] ${riskBilesenleri?.length || 0} bölge bulundu`);
        
        res.json({
            success: true,
            data: riskBilesenleri || []
        });
    } catch (error) {
        console.error('[Bölge Risk Bileşenleri] Hata:', error);
        console.error('[Bölge Risk Bileşenleri] Hata Stack:', error.stack);
        res.status(500).json({
            success: false,
            error: 'Risk bileşenleri verisi alınırken hata oluştu',
            details: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

// Senaryo karşılaştırmalı maliyet kırılımı API endpoint
app.get('/api/dashboard/senaryo-karsilastirma-maliyet', async (req, res) => {
    try {
        const { senaryoA_id, senaryoB_id } = req.query;
        const db = require('./config/database');
        
        if (!senaryoA_id || !senaryoB_id) {
            return res.status(400).json({ 
                success: false, 
                error: 'senaryoA_id ve senaryoB_id parametreleri gerekli' 
            });
        }

        console.log(`[Senaryo Karşılaştırma] Senaryo A ID: ${senaryoA_id}, Senaryo B ID: ${senaryoB_id}`);

        // Senaryo A bilgilerini al
        const [senaryoARows] = await db.query(`
            SELECT s.senaryo_id, s.senaryo_tipi as senaryo_ad, s.bolgeler_id, b.bolgeler_ad
            FROM kds_kentsel_donusum_senaryolar s
            LEFT JOIN kds_kentsel_donusum_bolgeler b ON s.bolgeler_id = b.bolgeler_id
            WHERE s.senaryo_id = ?
        `, [senaryoA_id]);

        if (!senaryoARows || senaryoARows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'Senaryo A bulunamadı' 
            });
        }

        // Senaryo B bilgilerini al
        const [senaryoBRows] = await db.query(`
            SELECT s.senaryo_id, s.senaryo_tipi as senaryo_ad, s.bolgeler_id, b.bolgeler_ad
            FROM kds_kentsel_donusum_senaryolar s
            LEFT JOIN kds_kentsel_donusum_bolgeler b ON s.bolgeler_id = b.bolgeler_id
            WHERE s.senaryo_id = ?
        `, [senaryoB_id]);

        if (!senaryoBRows || senaryoBRows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'Senaryo B bulunamadı' 
            });
        }

        const senaryoA = senaryoARows[0];
        const senaryoB = senaryoBRows[0];
        const senaryoATipi = senaryoA.senaryo_tipi || '';
        const senaryoBTipi = senaryoB.senaryo_tipi || '';

        // Senaryo A'nın maliyetlerini getir (kds_kentsel_donusum_senaryo_bina_maliyetleri tablosundan)
        const [maliyetlerA] = await db.query(`
            SELECT 
                COALESCE(SUM(
                    CASE 
                        WHEN s.senaryo_tipi LIKE '%Güçlendirme%' OR s.senaryo_tipi LIKE '%güçlendirme%' THEN 0
                        ELSE COALESCE(sbm.yikim_maliyeti, 0)
                    END
                ), 0) as yikim,
                COALESCE(SUM(COALESCE(sbm.insaat_maliyeti, 0)), 0) as insaat,
                COALESCE(SUM(COALESCE(sbm.tasima_maliyeti, 0)), 0) as tasima
            FROM kds_kentsel_donusum_senaryolar s
            LEFT JOIN kds_kentsel_donusum_senaryo_bina_maliyetleri sbm ON s.senaryo_id = sbm.senaryo_id
            WHERE s.senaryo_id = ?
        `, [senaryoA_id]);

        console.log(`[Senaryo Karşılaştırma] Senaryo A ID: ${senaryoA_id}, Tipi: ${senaryoATipi}`);
        console.log(`[Senaryo Karşılaştırma] Senaryo A Maliyetler:`, JSON.stringify(maliyetlerA[0] || {}));

        // Senaryo B'nin maliyetlerini getir
        const [maliyetlerB] = await db.query(`
            SELECT 
                COALESCE(SUM(
                    CASE 
                        WHEN s.senaryo_tipi LIKE '%Güçlendirme%' OR s.senaryo_tipi LIKE '%güçlendirme%' THEN 0
                        ELSE COALESCE(sbm.yikim_maliyeti, 0)
                    END
                ), 0) as yikim,
                COALESCE(SUM(COALESCE(sbm.insaat_maliyeti, 0)), 0) as insaat,
                COALESCE(SUM(COALESCE(sbm.tasima_maliyeti, 0)), 0) as tasima
            FROM kds_kentsel_donusum_senaryolar s
            LEFT JOIN kds_kentsel_donusum_senaryo_bina_maliyetleri sbm ON s.senaryo_id = sbm.senaryo_id
            WHERE s.senaryo_id = ?
        `, [senaryoB_id]);

        console.log(`[Senaryo Karşılaştırma] Senaryo B ID: ${senaryoB_id}, Tipi: ${senaryoBTipi}`);
        console.log(`[Senaryo Karşılaştırma] Senaryo B Maliyetler:`, JSON.stringify(maliyetlerB[0] || {}));

        console.log(`[Senaryo Karşılaştırma] Senaryo B ID: ${senaryoB_id}, Tipi: ${senaryoBTipi}`);
        console.log(`[Senaryo Karşılaştırma] Senaryo B Maliyetler:`, JSON.stringify(maliyetlerB[0] || {}));

        const maliyetAData = maliyetlerA[0] || { yikim: 0, insaat: 0, tasima: 0 };
        const maliyetBData = maliyetlerB[0] || { yikim: 0, insaat: 0, tasima: 0 };

        const yikimA = parseFloat(maliyetAData.yikim) || 0;
        const insaatA = parseFloat(maliyetAData.insaat) || 0;
        const tasimaA = parseFloat(maliyetAData.tasima) || 0;
        const toplamA = yikimA + insaatA + tasimaA;

        const yikimB = parseFloat(maliyetBData.yikim) || 0;
        const insaatB = parseFloat(maliyetBData.insaat) || 0;
        const tasimaB = parseFloat(maliyetBData.tasima) || 0;
        const toplamB = yikimB + insaatB + tasimaB;

        // Response formatı
        const response = {
            success: true,
            senaryoA: {
                senaryo_id: senaryoA.senaryo_id,
                senaryo_ad: senaryoA.senaryo_ad || senaryoA.senaryo_tipi || 'Bilinmeyen Senaryo',
                bolgeler: [{
                    bolge_ad: 'Toplam',
                    yikim: yikimA,
                    insaat: insaatA,
                    tasima: tasimaA,
                    toplam: toplamA
                }],
                toplam_maliyet: toplamA
            },
            senaryoB: {
                senaryo_id: senaryoB.senaryo_id,
                senaryo_ad: senaryoB.senaryo_ad || senaryoB.senaryo_tipi || 'Bilinmeyen Senaryo',
                bolgeler: [{
                    bolge_ad: 'Toplam',
                    yikim: yikimB,
                    insaat: insaatB,
                    tasima: tasimaB,
                    toplam: toplamB
                }],
                toplam_maliyet: toplamB
            }
        };

        res.json(response);
    } catch (error) {
        console.error('Senaryo karşılaştırma API hatası:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

// Risk Bileşenleri Karşılaştırması API endpoint (Chart.js formatında)
// Test: http://localhost:3000/api/risk/high-risk-components
app.get('/api/risk/high-risk-components', async (req, res) => {
    try {
        const db = require('./config/database');
        
        console.log('[Risk Bileşenleri Karşılaştırması] Endpoint çağrıldı');
        
        // Toplam risk skoru 80 ve üzeri olan ilk 5 bina için risk bileşenlerini getir
        // Binalar parseller üzerinden bölgelere bağlanıyor
        const [riskBilesenleri] = await db.query(`
            SELECT 
                r.bina_id,
                r.yapisal_risk,
                r.zemin_risk,
                r.nufus_risk,
                r.sosyal_risk,
                r.toplam_risk,
                bg.bolgeler_ad AS bolge
            FROM kds_kentsel_donusum_risk_puani r
            JOIN kds_kentsel_donusum_binalar b ON b.bina_id = r.bina_id
            JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
            JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
            WHERE r.toplam_risk >= 80
            ORDER BY r.toplam_risk DESC
            LIMIT 5
        `);
        
        console.log('[Risk Bileşenleri Karşılaştırması] Bulunan bina sayısı:', riskBilesenleri?.length || 0);
        
        if (!riskBilesenleri || riskBilesenleri.length === 0) {
            console.log('[Risk Bileşenleri Karşılaştırması] Veri bulunamadı');
            return res.json({
                labels: [],
                datasets: []
            });
        }
        
        // Chart.js formatında veri hazırla - Normalize edilmiş yüzdeler
        const labels = riskBilesenleri.map(bina => `Bina ${bina.bina_id}`);
        
        // Her bina için normalize edilmiş yüzdeleri ve ham değerleri hesapla
        const processedData = riskBilesenleri.map(bina => {
            const yapisal = parseFloat(bina.yapisal_risk) || 0;
            const zemin = parseFloat(bina.zemin_risk) || 0;
            const nufus = parseFloat(bina.nufus_risk) || 0;
            const sosyal = parseFloat(bina.sosyal_risk) || 0;
            
            // Toplam risk = tüm bileşenlerin toplamı
            const toplamRisk = yapisal + zemin + nufus + sosyal;
            
            // Normalize et: Her bileşenin yüzdesi
            const yapisalPct = toplamRisk > 0 ? (yapisal / toplamRisk) * 100 : 0;
            const zeminPct = toplamRisk > 0 ? (zemin / toplamRisk) * 100 : 0;
            const nufusPct = toplamRisk > 0 ? (nufus / toplamRisk) * 100 : 0;
            const sosyalPct = toplamRisk > 0 ? (sosyal / toplamRisk) * 100 : 0;
            
            return {
                yapisal_pct: parseFloat(yapisalPct.toFixed(2)),
                zemin_pct: parseFloat(zeminPct.toFixed(2)),
                nufus_pct: parseFloat(nufusPct.toFixed(2)),
                sosyal_pct: parseFloat(sosyalPct.toFixed(2)),
                // Ham değerler tooltip için
                yapisal_raw: yapisal,
                zemin_raw: zemin,
                nufus_raw: nufus,
                sosyal_raw: sosyal,
                toplam_risk: toplamRisk
            };
        });
        
        const chartData = {
            labels: labels,
            datasets: [
                {
                    label: 'Yapısal Risk',
                    data: processedData.map(d => d.yapisal_pct),
                    rawData: processedData.map(d => d.yapisal_raw) // Tooltip için ham değerler
                },
                {
                    label: 'Zemin Risk',
                    data: processedData.map(d => d.zemin_pct),
                    rawData: processedData.map(d => d.zemin_raw)
                },
                {
                    label: 'Nüfus Risk',
                    data: processedData.map(d => d.nufus_pct),
                    rawData: processedData.map(d => d.nufus_raw)
                },
                {
                    label: 'Sosyal Risk',
                    data: processedData.map(d => d.sosyal_pct),
                    rawData: processedData.map(d => d.sosyal_raw)
                }
            ]
        };
        
        console.log('[Risk Bileşenleri Karşılaştırması] Chart.js formatında veri hazırlandı');
        
        res.json(chartData);
    } catch (error) {
        console.error('[Risk Bileşenleri Karşılaştırması] Hata:', error);
        console.error('[Risk Bileşenleri Karşılaştırması] Hata Stack:', error.stack);
        res.status(500).json({
            error: 'Risk bileşenleri verisi alınırken hata oluştu',
            details: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

// En Yüksek Riskli Binaların Risk Bileşenleri API endpoint (Stacked Bar Chart için) - ESKİ ENDPOINT (Geriye dönük uyumluluk)
app.get('/api/risk/en-yuksek-riskli-binalar-bilesenleri', async (req, res) => {
    try {
        const db = require('./config/database');
        
        console.log('[En Yüksek Riskli Binalar Bileşenleri] Endpoint çağrıldı');
        
        // Toplam risk skoru 80 ve üzeri olan ilk 5 bina için risk bileşenlerini getir
        const [riskBilesenleri] = await db.query(`
            SELECT 
                r.bina_id,
                r.yapisal_risk,
                r.zemin_risk,
                r.nufus_risk,
                r.sosyal_risk,
                r.toplam_risk
            FROM kds_kentsel_donusum_risk_puani r
            WHERE r.toplam_risk >= 80
            ORDER BY r.toplam_risk DESC
            LIMIT 5
        `);
        
        console.log('[En Yüksek Riskli Binalar] Bulunan bina sayısı:', riskBilesenleri?.length || 0);
        
        if (!riskBilesenleri || riskBilesenleri.length === 0) {
            console.log('[En Yüksek Riskli Binalar] Veri bulunamadı - 80+ riskli bina yok');
            
            // Alternatif: En yüksek 5 bina (risk skoru ne olursa olsun)
            const [alternatifVeri] = await db.query(`
                SELECT 
                    r.bina_id,
                    r.yapisal_risk,
                    r.zemin_risk,
                    r.nufus_risk,
                    r.sosyal_risk,
                    r.toplam_risk
                FROM kds_kentsel_donusum_risk_puani r
                WHERE r.toplam_risk IS NOT NULL
                ORDER BY r.toplam_risk DESC
                LIMIT 5
            `);
            
            if (alternatifVeri && alternatifVeri.length > 0) {
                console.log('[En Yüksek Riskli Binalar] Alternatif veri kullanılıyor:', alternatifVeri.length, 'bina');
                const formattedData = alternatifVeri.map(bina => ({
                    bina_id: parseInt(bina.bina_id) || 0,
                    yapisal_risk: parseFloat(bina.yapisal_risk) || 0,
                    zemin_risk: parseFloat(bina.zemin_risk) || 0,
                    nufus_risk: parseFloat(bina.nufus_risk) || 0,
                    sosyal_risk: parseFloat(bina.sosyal_risk) || 0,
                    toplam_risk: parseFloat(bina.toplam_risk) || 0
                }));
                
                return res.json({
                    success: true,
                    data: formattedData,
                    note: '80+ riskli bina bulunamadı, en yüksek riskli 5 bina gösteriliyor'
                });
            }
            
            return res.json({
                success: false,
                message: 'Bu analiz için yeterli veri bulunmamaktadır. Veritabanında risk puanı 80 ve üzeri bina bulunmamaktadır.',
                data: []
            });
        }
        
        // Veriyi formatla
        const formattedData = riskBilesenleri.map(bina => ({
            bina_id: parseInt(bina.bina_id) || 0,
            yapisal_risk: parseFloat(bina.yapisal_risk) || 0,
            zemin_risk: parseFloat(bina.zemin_risk) || 0,
            nufus_risk: parseFloat(bina.nufus_risk) || 0,
            sosyal_risk: parseFloat(bina.sosyal_risk) || 0,
            toplam_risk: parseFloat(bina.toplam_risk) || 0
        }));
        
        console.log('[En Yüksek Riskli Binalar Bileşenleri] Sonuç:', formattedData);
        
        res.json({
            success: true,
            data: formattedData
        });
    } catch (error) {
        console.error('[En Yüksek Riskli Binalar Bileşenleri] Hata:', error);
        console.error('[En Yüksek Riskli Binalar Bileşenleri] Hata Stack:', error.stack);
        res.status(500).json({
            success: false,
            error: 'En yüksek riskli binaların risk bileşenleri hesaplanırken hata oluştu',
            details: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

// Routes
const routes = require('./routes');
app.use('/', routes);

// 404 handler
app.use((req, res) => {
    res.status(404).render('error', { 
        error: 'Sayfa bulunamadı',
        title: '404 - Sayfa Bulunamadı'
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).render('error', { 
        error: err.message || 'Bir hata oluştu',
        title: 'Hata'
    });
});

// Start server
app.listen(PORT, () => {
    console.log('\n================================');
    console.log('🚀 SUNUCU BAŞLATILDI');
    console.log('================================');
    console.log(`📍 URL: http://localhost:${PORT}`);
    console.log(`📊 Dashboard: http://localhost:${PORT}/`);
    console.log(`🔍 DB Test: http://localhost:${PORT}/api/test-db`);
    console.log('================================\n');
    
    // Veritabanı bağlantısını tekrar test et (başlangıçta)
    const db = require('./config/database');
    db.query('SELECT DATABASE() AS aktif_db, CONNECTION_ID() AS conn_id')
        .then(([result]) => {
            console.log('✅ VERİTABANI BAĞLANTI DOĞRULAMASI:');
            console.log(`   Aktif Veritabanı: ${result[0]?.aktif_db || 'Bilinmiyor'}`);
            console.log(`   Bağlantı ID: ${result[0]?.conn_id || 'Bilinmiyor'}`);
            console.log(`   Beklenen DB: ${process.env.DB_NAME || 'yeni_kds_pr'}`);
            if (result[0]?.aktif_db === (process.env.DB_NAME || 'yeni_kds_pr')) {
                console.log('   Durum: ✅ DOĞRU VERİTABANINA BAĞLI');
            } else {
                console.log('   Durum: ⚠️ FARKLI VERİTABANINA BAĞLI - KONTROL EDİN!');
            }
            console.log('');
        })
        .catch(err => {
            console.error('❌ Başlangıçta veritabanı testi başarısız:', err.message);
            console.error('');
        });
});

module.exports = app;
