const Senaryo = require('../models/Senaryo');
const Bolge = require('../models/Bolge');

// Tüm senaryoları listele
exports.index = async (req, res) => {
    try {
        const senaryolar = await Senaryo.getAll() || [];
        res.render('senaryo/index', { senaryolar, title: 'Senaryolar' });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Senaryo detay sayfası
exports.detail = async (req, res) => {
    try {
        const { id } = req.params;
        const senaryo = await Senaryo.getById(id);
        if (!senaryo) {
            return res.status(404).render('error', { error: 'Senaryo bulunamadı' });
        }
        const bolge = await Bolge.getById(senaryo.bolgeler_id);
        res.render('senaryo/detail', { senaryo, bolge, title: `Senaryo: ${senaryo.senaryo_tipi}` });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Yeni senaryo formu
exports.createForm = async (req, res) => {
    try {
        const bolgeler = await Bolge.getAll() || [];
        res.render('senaryo/create', { bolgeler, title: 'Yeni Senaryo Ekle' });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Yeni senaryo oluştur
exports.create = async (req, res) => {
    try {
        const senaryoId = await Senaryo.create(req.body);
        res.redirect(`/senaryo/${senaryoId}`);
    } catch (error) {
        console.error(error);
        const bolgeler = await Bolge.getAll() || [];
        res.status(500).render('senaryo/create', { 
            error: error.message,
            title: 'Yeni Senaryo Ekle',
            bolgeler,
            data: req.body
        });
    }
};

// Senaryo düzenleme formu
exports.editForm = async (req, res) => {
    try {
        const { id } = req.params;
        const senaryo = await Senaryo.getById(id);
        if (!senaryo) {
            return res.status(404).render('error', { error: 'Senaryo bulunamadı' });
        }
        const bolgeler = await Bolge.getAll() || [];
        res.render('senaryo/edit', { senaryo, bolgeler, title: `Senaryo Düzenle: ${id}` });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Senaryo güncelle
exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        const updated = await Senaryo.update(id, req.body);
        if (updated) {
            res.redirect(`/senaryo/${id}`);
        } else {
            res.status(404).render('error', { error: 'Senaryo bulunamadı' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Senaryo sil
exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const deleted = await Senaryo.delete(id);
        if (deleted) {
            res.redirect('/senaryo');
        } else {
            res.status(404).render('error', { error: 'Senaryo bulunamadı' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};
