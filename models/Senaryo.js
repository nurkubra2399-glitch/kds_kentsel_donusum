const db = require('../config/database');

class Senaryo {
    // Tüm senaryoları getir
    static async getAll() {
        const [rows] = await db.query(
            `SELECT s.*, b.bolgeler_ad, b.il, b.ilce
             FROM kds_kentsel_donusum_senaryolar s
             LEFT JOIN kds_kentsel_donusum_bolgeler b ON s.bolgeler_id = b.bolgeler_id
             ORDER BY s.oneri_skoru DESC, s.senaryo_id DESC`
        );
        return rows;
    }

    // ID'ye göre senaryo getir
    static async getById(id) {
        const [rows] = await db.query(
            `SELECT s.*, b.bolgeler_ad, b.il, b.ilce
             FROM kds_kentsel_donusum_senaryolar s
             LEFT JOIN kds_kentsel_donusum_bolgeler b ON s.bolgeler_id = b.bolgeler_id
             WHERE s.senaryo_id = ?`,
            [id]
        );
        return rows[0];
    }

    // Bölgeye göre senaryoları getir
    static async getByBolge(bolgeId) {
        const [rows] = await db.query(
            `SELECT s.*, b.bolgeler_ad, b.il, b.ilce
             FROM kds_kentsel_donusum_senaryolar s
             LEFT JOIN kds_kentsel_donusum_bolgeler b ON s.bolgeler_id = b.bolgeler_id
             WHERE s.bolgeler_id = ?
             ORDER BY s.oneri_skoru DESC, s.senaryo_id DESC`,
            [bolgeId]
        );
        return rows;
    }

    // Yeni senaryo oluştur
    static async create(data) {
        const { bolgeler_id, senaryo_tipi, aciklama, oneri_skoru } = data;
        const [result] = await db.query(
            `INSERT INTO kds_kentsel_donusum_senaryolar 
             (bolgeler_id, senaryo_tipi, aciklama, oneri_skoru) 
             VALUES (?, ?, ?, ?)`,
            [bolgeler_id, senaryo_tipi, aciklama || null, oneri_skoru || 0]
        );
        return result.insertId;
    }

    // Senaryo güncelle
    static async update(id, data) {
        const { bolgeler_id, senaryo_tipi, aciklama, oneri_skoru } = data;
        const [result] = await db.query(
            `UPDATE kds_kentsel_donusum_senaryolar 
             SET bolgeler_id = ?, senaryo_tipi = ?, aciklama = ?, oneri_skoru = ?
             WHERE senaryo_id = ?`,
            [bolgeler_id, senaryo_tipi, aciklama || null, oneri_skoru || 0, id]
        );
        return result.affectedRows > 0;
    }

    // Senaryo sil
    static async delete(id) {
        const [result] = await db.query(
            `DELETE FROM kds_kentsel_donusum_senaryolar WHERE senaryo_id = ?`,
            [id]
        );
        return result.affectedRows > 0;
    }
}

module.exports = Senaryo;
