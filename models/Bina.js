const db = require('../config/database');

class Bina {
    // Tüm binaları getir (Risk puanı ile)
    static async getAll() {
        const [rows] = await db.query(
            `SELECT b.*, p.ada_no, p.parsel_no, p.yuzolcumu_m2, 
                    bg.bolgeler_ad, bg.il, bg.ilce,
                    r.toplam_risk, r.yapisal_risk, r.zemin_risk, r.nufus_risk, r.sosyal_risk
             FROM kds_kentsel_donusum_binalar b
             LEFT JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
             LEFT JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
             LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
             ORDER BY COALESCE(r.toplam_risk, 0) DESC, b.acil_durum_onceligi DESC, b.bina_id`
        );
        return rows;
    }

    // ID'ye göre bina getir
    static async getById(id) {
        const [rows] = await db.query(
            `SELECT b.*, p.ada_no, p.parsel_no, p.yuzolcumu_m2, 
                    bg.bolgeler_ad, bg.il, bg.ilce
             FROM kds_kentsel_donusum_binalar b
             LEFT JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
             LEFT JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
             WHERE b.bina_id = ?`,
            [id]
        );
        return rows[0];
    }

    // Parsel'e göre binaları getir
    static async getByParsel(parselId) {
        const [rows] = await db.query(
            'SELECT * FROM kds_kentsel_donusum_binalar WHERE parsel_id = ? ORDER BY bina_id',
            [parselId]
        );
        return rows;
    }

    // Yeni bina oluştur
    static async create(data) {
        const { parsel_id, bina_yapim_yili, bina_yasi, acil_durum_onceligi, 
                kat_sayisi, daire_sayisi, yapi_tipi } = data;
        const [result] = await db.query(
            `INSERT INTO kds_kentsel_donusum_binalar 
            (parsel_id, bina_yapim_yili, bina_yasi, acil_durum_onceligi, kat_sayisi, daire_sayisi, yapi_tipi) 
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [parsel_id, bina_yapim_yili, bina_yasi || 0, acil_durum_onceligi || 'Orta', 
             kat_sayisi || 1, daire_sayisi || 1, yapi_tipi]
        );
        return result.insertId;
    }

    // Bina güncelle
    static async update(id, data) {
        const { parsel_id, bina_yapim_yili, bina_yasi, acil_durum_onceligi, 
                kat_sayisi, daire_sayisi, yapi_tipi } = data;
        const [result] = await db.query(
            `UPDATE kds_kentsel_donusum_binalar 
            SET parsel_id = ?, bina_yapim_yili = ?, bina_yasi = ?, acil_durum_onceligi = ?, 
                kat_sayisi = ?, daire_sayisi = ?, yapi_tipi = ?
            WHERE bina_id = ?`,
            [parsel_id, bina_yapim_yili, bina_yasi, acil_durum_onceligi, 
             kat_sayisi, daire_sayisi, yapi_tipi, id]
        );
        return result.affectedRows > 0;
    }

    // Bina sil
    static async delete(id) {
        const [result] = await db.query(
            'DELETE FROM kds_kentsel_donusum_binalar WHERE bina_id = ?',
            [id]
        );
        return result.affectedRows > 0;
    }

    // Risk puanına göre sıralı binalar
    static async getByRiskScore(order = 'DESC') {
        const [rows] = await db.query(
            `SELECT b.*, r.toplam_risk, r.yapisal_risk, r.zemin_risk, r.nufus_risk, r.sosyal_risk,
                    p.ada_no, p.parsel_no, bg.bolgeler_ad
             FROM kds_kentsel_donusum_binalar b
             LEFT JOIN kds_kentsel_donusum_risk_puani r ON b.bina_id = r.bina_id
             LEFT JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
             LEFT JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
             ORDER BY r.toplam_risk ${order}, b.acil_durum_onceligi DESC`
        );
        return rows;
    }
}

module.exports = Bina;
















