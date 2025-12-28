const db = require('../config/database');

class Parsel {
    // Tüm parselleri getir (Risk puanı ve dönüşüm potansiyeli ile)
    static async getAll() {
        const [rows] = await db.query(
            `SELECT 
                p.parsel_id,
                p.bolgeler_id,
                p.ada_no,
                p.parsel_no,
                p.yuzolcumu_m2,
                p.imar_durumu,
                p.created_at,
                b.bolgeler_ad, 
                b.il, 
                b.ilce,
                risk_avg.avg_risk as ortalama_risk_skoru,
                risk_avg.bina_sayisi,
                CASE 
                    WHEN risk_avg.avg_risk IS NULL THEN NULL
                    WHEN risk_avg.avg_risk >= 70 THEN 'Yüksek'
                    WHEN risk_avg.avg_risk >= 50 THEN 'Orta'
                    ELSE 'Düşük'
                END as donusum_potansiyeli
             FROM kds_kentsel_donusum_parseller p
             LEFT JOIN kds_kentsel_donusum_bolgeler b ON p.bolgeler_id = b.bolgeler_id
             LEFT JOIN (
                 SELECT 
                     bin.parsel_id,
                     AVG(r.toplam_risk) as avg_risk,
                     COUNT(DISTINCT bin.bina_id) as bina_sayisi
                 FROM kds_kentsel_donusum_binalar bin
                 JOIN kds_kentsel_donusum_risk_puani r ON bin.bina_id = r.bina_id
                 GROUP BY bin.parsel_id
             ) risk_avg ON p.parsel_id = risk_avg.parsel_id
             ORDER BY 
                COALESCE(risk_avg.avg_risk, 0) DESC,
                p.parsel_id`
        );
        return rows;
    }

    // ID'ye göre parsel getir
    static async getById(id) {
        const [rows] = await db.query(
            `SELECT p.*, b.bolgeler_ad, b.il, b.ilce 
             FROM kds_kentsel_donusum_parseller p
             LEFT JOIN kds_kentsel_donusum_bolgeler b ON p.bolgeler_id = b.bolgeler_id
             WHERE p.parsel_id = ?`,
            [id]
        );
        return rows[0];
    }

    // Bölgeye göre parselleri getir
    static async getByBolge(bolgeId) {
        const [rows] = await db.query(
            'SELECT * FROM kds_kentsel_donusum_parseller WHERE bolgeler_id = ? ORDER BY ada_no, parsel_no',
            [bolgeId]
        );
        return rows;
    }

    // Yeni parsel oluştur
    static async create(data) {
        const { bolgeler_id, ada_no, parsel_no, yuzolcumu_m2, imar_durumu } = data;
        const [result] = await db.query(
            `INSERT INTO kds_kentsel_donusum_parseller 
            (bolgeler_id, ada_no, parsel_no, yuzolcumu_m2, imar_durumu) 
            VALUES (?, ?, ?, ?, ?)`,
            [bolgeler_id, ada_no, parsel_no, yuzolcumu_m2 || 0.00, imar_durumu]
        );
        return result.insertId;
    }

    // Parsel güncelle
    static async update(id, data) {
        const { bolgeler_id, ada_no, parsel_no, yuzolcumu_m2, imar_durumu } = data;
        const [result] = await db.query(
            `UPDATE kds_kentsel_donusum_parseller 
            SET bolgeler_id = ?, ada_no = ?, parsel_no = ?, yuzolcumu_m2 = ?, imar_durumu = ?
            WHERE parsel_id = ?`,
            [bolgeler_id, ada_no, parsel_no, yuzolcumu_m2, imar_durumu, id]
        );
        return result.affectedRows > 0;
    }

    // Parsel sil
    static async delete(id) {
        const [result] = await db.query(
            'DELETE FROM kds_kentsel_donusum_parseller WHERE parsel_id = ?',
            [id]
        );
        return result.affectedRows > 0;
    }

    // Parsel bazlı tahmini maliyet toplamını getir
    static async getToplamMaliyet(parselId) {
        const [rows] = await db.query(
            `SELECT 
                COALESCE(SUM(m.toplam_maliyet), 0) as toplam_maliyet,
                COALESCE(SUM(m.yikim_maliyeti), 0) as toplam_yikim,
                COALESCE(SUM(m.insaat_maliyeti), 0) as toplam_insaat,
                COALESCE(SUM(m.tasima_maliyeti), 0) as toplam_tasima
             FROM kds_kentsel_donusum_binalar b
             LEFT JOIN kds_kentsel_donusum_maliyetler m ON b.bina_id = m.bina_id
             WHERE b.parsel_id = ?`,
            [parselId]
        );
        return rows[0];
    }
}

module.exports = Parsel;
















