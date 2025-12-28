const db = require('../config/database');

class ZeminEtudu {
    // Tüm zemin etütlerini getir
    static async getAll() {
        const [rows] = await db.query(
            `SELECT z.*, b.bolgeler_ad, b.il, b.ilce
             FROM kds_kentsel_donusum_zemin_etudu z
             LEFT JOIN kds_kentsel_donusum_bolgeler b ON z.bolgeler_id = b.bolgeler_id
             ORDER BY z.deprem_tehlike_katsayisi DESC`
        );
        return rows;
    }

    // ID'ye göre zemin etüdü getir
    static async getById(id) {
        const [rows] = await db.query(
            'SELECT * FROM kds_kentsel_donusum_zemin_etudu WHERE zemin_id = ?',
            [id]
        );
        return rows[0];
    }

    // Bölgeye göre zemin etüdü getir
    static async getByBolge(bolgeId) {
        const [rows] = await db.query(
            'SELECT * FROM kds_kentsel_donusum_zemin_etudu WHERE bolgeler_id = ?',
            [bolgeId]
        );
        return rows[0];
    }

    // Zemin etüdü oluştur veya güncelle
    static async createOrUpdate(bolgeId, data) {
        const { zemin_tipi, sivilasma_riski, zemin_sinifi, deprem_tehlike_katsayisi } = data;
        
        // Önce var mı kontrol et
        const existing = await this.getByBolge(bolgeId);
        
        if (existing) {
            // Güncelle
            const [result] = await db.query(
                `UPDATE kds_kentsel_donusum_zemin_etudu 
                SET zemin_tipi = ?, sivilasma_riski = ?, zemin_sinifi = ?, deprem_tehlike_katsayisi = ?
                WHERE bolgeler_id = ?`,
                [zemin_tipi, sivilasma_riski, zemin_sinifi, deprem_tehlike_katsayisi, bolgeId]
            );
            return existing.zemin_id;
        } else {
            // Yeni oluştur
            const [result] = await db.query(
                `INSERT INTO kds_kentsel_donusum_zemin_etudu 
                (bolgeler_id, zemin_tipi, sivilasma_riski, zemin_sinifi, deprem_tehlike_katsayisi) 
                VALUES (?, ?, ?, ?, ?)`,
                [bolgeId, zemin_tipi, sivilasma_riski, zemin_sinifi, deprem_tehlike_katsayisi]
            );
            return result.insertId;
        }
    }

    // Zemin etüdü sil
    static async delete(id) {
        const [result] = await db.query(
            'DELETE FROM kds_kentsel_donusum_zemin_etudu WHERE zemin_id = ?',
            [id]
        );
        return result.affectedRows > 0;
    }
}

module.exports = ZeminEtudu;






















