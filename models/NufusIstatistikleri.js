const db = require('../config/database');

class NufusIstatistikleri {
    // Tüm nüfus istatistiklerini getir
    static async getAll() {
        const [rows] = await db.query(
            `SELECT n.*, b.bolgeler_ad, b.il, b.ilce
             FROM kds_kentsel_donusum_nufus_istatistikleri n
             LEFT JOIN kds_kentsel_donusum_bolgeler b ON n.bolgeler_id = b.bolgeler_id
             ORDER BY n.toplam_nufus DESC`
        );
        return rows;
    }

    // ID'ye göre nüfus istatistiği getir
    static async getById(id) {
        const [rows] = await db.query(
            'SELECT * FROM kds_kentsel_donusum_nufus_istatistikleri WHERE nufus_id = ?',
            [id]
        );
        return rows[0];
    }

    // Bölgeye göre nüfus istatistiği getir
    static async getByBolge(bolgeId) {
        const [rows] = await db.query(
            'SELECT * FROM kds_kentsel_donusum_nufus_istatistikleri WHERE bolgeler_id = ?',
            [bolgeId]
        );
        return rows[0];
    }

    // Nüfus istatistiği oluştur veya güncelle
    static async createOrUpdate(bolgeId, data) {
        const { toplam_nufus, yas_ortalamasi, nufus_yogunlugu, hane_sayisi } = data;
        
        // Önce var mı kontrol et
        const existing = await this.getByBolge(bolgeId);
        
        if (existing) {
            // Güncelle
            const [result] = await db.query(
                `UPDATE kds_kentsel_donusum_nufus_istatistikleri 
                SET toplam_nufus = ?, yas_ortalamasi = ?, nufus_yogunlugu = ?, hane_sayisi = ?
                WHERE bolgeler_id = ?`,
                [toplam_nufus, yas_ortalamasi, nufus_yogunlugu, hane_sayisi, bolgeId]
            );
            return existing.nufus_id;
        } else {
            // Yeni oluştur
            const [result] = await db.query(
                `INSERT INTO kds_kentsel_donusum_nufus_istatistikleri 
                (bolgeler_id, toplam_nufus, yas_ortalamasi, nufus_yogunlugu, hane_sayisi) 
                VALUES (?, ?, ?, ?, ?)`,
                [bolgeId, toplam_nufus, yas_ortalamasi, nufus_yogunlugu, hane_sayisi]
            );
            return result.insertId;
        }
    }

    // Nüfus istatistiği sil
    static async delete(id) {
        const [result] = await db.query(
            'DELETE FROM kds_kentsel_donusum_nufus_istatistikleri WHERE nufus_id = ?',
            [id]
        );
        return result.affectedRows > 0;
    }
}

module.exports = NufusIstatistikleri;






















