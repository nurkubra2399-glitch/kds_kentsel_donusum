const db = require('../config/database');

class RiskPuani {
    // Tüm risk puanlarını getir
    static async getAll() {
        const [rows] = await db.query(
            `SELECT r.*, b.bina_yapim_yili, b.bina_yasi, b.acil_durum_onceligi,
                    p.ada_no, p.parsel_no, bg.bolgeler_ad
             FROM kds_kentsel_donusum_risk_puani r
             LEFT JOIN kds_kentsel_donusum_binalar b ON r.bina_id = b.bina_id
             LEFT JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
             LEFT JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
             ORDER BY r.toplam_risk DESC`
        );
        return rows;
    }

    // ID'ye göre risk puanı getir
    static async getById(id) {
        const [rows] = await db.query(
            'SELECT * FROM kds_kentsel_donusum_risk_puani WHERE risk_id = ?',
            [id]
        );
        return rows[0];
    }

    // Bina ID'ye göre risk puanı getir
    static async getByBinaId(binaId) {
        const [rows] = await db.query(
            'SELECT * FROM kds_kentsel_donusum_risk_puani WHERE bina_id = ?',
            [binaId]
        );
        return rows[0];
    }

    // Risk puanı oluştur veya güncelle
    static async createOrUpdate(binaId, data) {
        const { yapisal_risk, zemin_risk, nufus_risk, sosyal_risk, toplam_risk } = data;
        
        // Önce var mı kontrol et
        const existing = await this.getByBinaId(binaId);
        
        if (existing) {
            // Güncelle
            const [result] = await db.query(
                `UPDATE kds_kentsel_donusum_risk_puani 
                SET yapisal_risk = ?, zemin_risk = ?, nufus_risk = ?, sosyal_risk = ?, toplam_risk = ?
                WHERE bina_id = ?`,
                [yapisal_risk, zemin_risk, nufus_risk, sosyal_risk, toplam_risk, binaId]
            );
            return existing.risk_id;
        } else {
            // Yeni oluştur
            const [result] = await db.query(
                `INSERT INTO kds_kentsel_donusum_risk_puani 
                (bina_id, yapisal_risk, zemin_risk, nufus_risk, sosyal_risk, toplam_risk) 
                VALUES (?, ?, ?, ?, ?, ?)`,
                [binaId, yapisal_risk, zemin_risk, nufus_risk, sosyal_risk, toplam_risk]
            );
            return result.insertId;
        }
    }

    // Risk puanı sil
    static async delete(id) {
        const [result] = await db.query(
            'DELETE FROM kds_kentsel_donusum_risk_puani WHERE risk_id = ?',
            [id]
        );
        return result.affectedRows > 0;
    }
}

module.exports = RiskPuani;








