const db = require('../config/database');

class Bolge {
    // Tüm bölgeleri getir
    static async getAll() {
        const [rows] = await db.query(`
            SELECT * 
            FROM kds_kentsel_donusum_bolgeler 
            ORDER BY COALESCE(ortalama_risk_skoru, 0) DESC, bolgeler_ad
        `);
        return rows;
    }

    // ID'ye göre bölge getir
    static async getById(id) {
        const [rows] = await db.query(
            'SELECT * FROM kds_kentsel_donusum_bolgeler WHERE bolgeler_id = ?',
            [id]
        );
        return rows[0];
    }

    // Yeni bölge oluştur
    static async create(data) {
        const { bolgeler_ad, il, ilce, nufus, toplam_bina_sayisi, ortalama_risk_skoru } = data;
        const [result] = await db.query(
            `INSERT INTO kds_kentsel_donusum_bolgeler 
            (bolgeler_ad, il, ilce, nufus, toplam_bina_sayisi, ortalama_risk_skoru) 
            VALUES (?, ?, ?, ?, ?, ?)`,
            [bolgeler_ad, il, ilce, nufus || 0, toplam_bina_sayisi || 0, ortalama_risk_skoru || 0.00]
        );
        return result.insertId;
    }

    // Bölge güncelle
    static async update(id, data) {
        const { bolgeler_ad, il, ilce, nufus, toplam_bina_sayisi, ortalama_risk_skoru } = data;
        const [result] = await db.query(
            `UPDATE kds_kentsel_donusum_bolgeler 
            SET bolgeler_ad = ?, il = ?, ilce = ?, nufus = ?, toplam_bina_sayisi = ?, ortalama_risk_skoru = ?
            WHERE bolgeler_id = ?`,
            [bolgeler_ad, il, ilce, nufus, toplam_bina_sayisi, ortalama_risk_skoru, id]
        );
        return result.affectedRows > 0;
    }

    // Bölge sil
    static async delete(id) {
        const [result] = await db.query(
            'DELETE FROM kds_kentsel_donusum_bolgeler WHERE bolgeler_id = ?',
            [id]
        );
        return result.affectedRows > 0;
    }

    // Bölge detaylarını ilişkili verilerle getir
    static async getWithDetails(id) {
        const [rows] = await db.query(
            `SELECT b.*, 
                    n.toplam_nufus, n.yas_ortalamasi, n.nufus_yogunlugu, n.hane_sayisi,
                    z.zemin_tipi, z.sivilasma_riski, z.zemin_sinifi, z.deprem_tehlike_katsayisi,
                    COUNT(DISTINCT p.parsel_id) as parsel_sayisi,
                    COUNT(DISTINCT s.senaryo_id) as senaryo_sayisi
             FROM kds_kentsel_donusum_bolgeler b
             LEFT JOIN kds_kentsel_donusum_nufus_istatistikleri n ON b.bolgeler_id = n.bolgeler_id
             LEFT JOIN kds_kentsel_donusum_zemin_etudu z ON b.bolgeler_id = z.bolgeler_id
             LEFT JOIN kds_kentsel_donusum_parseller p ON b.bolgeler_id = p.bolgeler_id
             LEFT JOIN kds_kentsel_donusum_senaryolar s ON b.bolgeler_id = s.bolgeler_id
             WHERE b.bolgeler_id = ?
             GROUP BY b.bolgeler_id`,
            [id]
        );
        return rows[0];
    }
}

module.exports = Bolge;









