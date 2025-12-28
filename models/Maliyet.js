const db = require('../config/database');

class Maliyet {
    // Tüm maliyetleri getir
    static async getAll() {
        const [rows] = await db.query(
            `SELECT m.*, b.bina_yapim_yili, b.kat_sayisi, b.daire_sayisi,
                    p.ada_no, p.parsel_no, bg.bolgeler_ad
             FROM kds_kentsel_donusum_maliyetler m
             LEFT JOIN kds_kentsel_donusum_binalar b ON m.bina_id = b.bina_id
             LEFT JOIN kds_kentsel_donusum_parseller p ON b.parsel_id = p.parsel_id
             LEFT JOIN kds_kentsel_donusum_bolgeler bg ON p.bolgeler_id = bg.bolgeler_id
             ORDER BY m.toplam_maliyet DESC`
        );
        return rows;
    }

    // ID'ye göre maliyet getir
    static async getById(id) {
        const [rows] = await db.query(
            'SELECT * FROM kds_kentsel_donusum_maliyetler WHERE maliyet_id = ?',
            [id]
        );
        return rows[0];
    }

    // Bina ID'ye göre maliyet getir
    static async getByBinaId(binaId) {
        const [rows] = await db.query(
            'SELECT * FROM kds_kentsel_donusum_maliyetler WHERE bina_id = ?',
            [binaId]
        );
        return rows[0];
    }

    // Maliyet oluştur veya güncelle
    static async createOrUpdate(binaId, data) {
        const { yikim_maliyeti, insaat_maliyeti, tasima_maliyeti, toplam_maliyet } = data;
        
        // Önce var mı kontrol et
        const existing = await this.getByBinaId(binaId);
        
        if (existing) {
            // Güncelle
            const [result] = await db.query(
                `UPDATE kds_kentsel_donusum_maliyetler 
                SET yikim_maliyeti = ?, insaat_maliyeti = ?, tasima_maliyeti = ?, toplam_maliyet = ?
                WHERE bina_id = ?`,
                [yikim_maliyeti, insaat_maliyeti, tasima_maliyeti, toplam_maliyet, binaId]
            );
            return existing.maliyet_id;
        } else {
            // Yeni oluştur
            const [result] = await db.query(
                `INSERT INTO kds_kentsel_donusum_maliyetler 
                (bina_id, yikim_maliyeti, insaat_maliyeti, tasima_maliyeti, toplam_maliyet) 
                VALUES (?, ?, ?, ?, ?)`,
                [binaId, yikim_maliyeti, insaat_maliyeti, tasima_maliyeti, toplam_maliyet]
            );
            return result.insertId;
        }
    }

    // Maliyet sil
    static async delete(id) {
        const [result] = await db.query(
            'DELETE FROM kds_kentsel_donusum_maliyetler WHERE maliyet_id = ?',
            [id]
        );
        return result.affectedRows > 0;
    }

    // Toplam maliyet istatistikleri
    static async getTotalStats() {
        const [rows] = await db.query(
            `SELECT 
                SUM(toplam_maliyet) as toplam_maliyet,
                SUM(yikim_maliyeti) as toplam_yikim,
                SUM(insaat_maliyeti) as toplam_insaat,
                SUM(tasima_maliyeti) as toplam_tasima,
                AVG(toplam_maliyet) as ortalama_maliyet,
                COUNT(*) as bina_sayisi
             FROM kds_kentsel_donusum_maliyetler`
        );
        return rows[0];
    }
}

module.exports = Maliyet;






















