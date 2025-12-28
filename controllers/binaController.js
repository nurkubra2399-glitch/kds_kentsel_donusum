const Bina = require('../models/Bina');
const RiskPuani = require('../models/RiskPuani');
const Maliyet = require('../models/Maliyet');
const Parsel = require('../models/Parsel');
const Bolge = require('../models/Bolge');

// Tüm binaları listele
exports.index = async (req, res) => {
    try {
        const binalar = await Bina.getAll();
        
        // Risk kategorilerine göre sayıları hesapla
        const riskIstatistikleri = {
            yuksek: 0,  // >= 60
            orta: 0,    // 40-59
            dusuk: 0    // < 40 veya risk puanı yok
        };
        
        binalar.forEach(bina => {
            const risk = parseFloat(bina.toplam_risk) || 0;
            if (risk >= 60) {
                riskIstatistikleri.yuksek++;
            } else if (risk >= 40) {
                riskIstatistikleri.orta++;
            } else {
                riskIstatistikleri.dusuk++;
            }
        });
        
        res.render('binalar/index', { 
            binalar, 
            riskIstatistikleri,
            title: 'Binalar' 
        });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Risk puanına göre binaları listele
exports.riskSiralama = async (req, res) => {
    try {
        const order = req.query.order || 'DESC';
        const binalar = await Bina.getByRiskScore(order);
        res.render('binalar/risk-siralama', { binalar, order, title: 'Risk Puanına Göre Binalar' });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Bina detay sayfası
exports.detail = async (req, res) => {
    try {
        const { id } = req.params;
        const bina = await Bina.getById(id);
        if (!bina) {
            return res.status(404).render('error', { error: 'Bina bulunamadı' });
        }
        const risk = await RiskPuani.getByBinaId(id);
        const maliyet = await Maliyet.getByBinaId(id);
        res.render('binalar/detail', { 
            bina, 
            risk, 
            maliyet,
            title: `Bina Detayı: ${bina.bina_id}`
        });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Yeni bina formu
exports.createForm = async (req, res) => {
    try {
        const parseller = await Parsel.getAll();
        res.render('binalar/create', { parseller, title: 'Yeni Bina Ekle' });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Yeni bina oluştur
exports.create = async (req, res) => {
    try {
        const binaId = await Bina.create(req.body);
        res.redirect(`/binalar/${binaId}`);
    } catch (error) {
        console.error(error);
        const parseller = await Parsel.getAll();
        res.status(500).render('binalar/create', { 
            error: error.message,
            title: 'Yeni Bina Ekle',
            parseller,
            data: req.body
        });
    }
};

// Bina düzenleme formu
exports.editForm = async (req, res) => {
    try {
        const { id } = req.params;
        const bina = await Bina.getById(id);
        if (!bina) {
            return res.status(404).render('error', { error: 'Bina bulunamadı' });
        }
        const parseller = await Parsel.getAll();
        res.render('binalar/edit', { bina, parseller, title: `Bina Düzenle: ${id}` });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Bina güncelle
exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        const updated = await Bina.update(id, req.body);
        if (updated) {
            res.redirect(`/binalar/${id}`);
        } else {
            res.status(404).render('error', { error: 'Bina bulunamadı' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Bina sil
exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const deleted = await Bina.delete(id);
        if (deleted) {
            res.redirect('/binalar');
        } else {
            res.status(404).render('error', { error: 'Bina bulunamadı' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};
















