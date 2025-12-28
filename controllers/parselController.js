const Parsel = require('../models/Parsel');
const Bolge = require('../models/Bolge');
const Bina = require('../models/Bina');
const Senaryo = require('../models/Senaryo');

// Tüm parselleri listele
exports.index = async (req, res) => {
    try {
        const parseller = await Parsel.getAll();
        console.log('[Parseller] Toplam parsel sayısı:', parseller.length);
        if (parseller.length > 0) {
            console.log('[Parseller] İlk parsel örneği:', {
                parsel_id: parseller[0].parsel_id,
                ortalama_risk_skoru: parseller[0].ortalama_risk_skoru,
                donusum_potansiyeli: parseller[0].donusum_potansiyeli
            });
        }
        res.render('parseller/index', { parseller, title: 'Parseller' });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Parsel detay sayfası
exports.detail = async (req, res) => {
    try {
        const { id } = req.params;
        const parsel = await Parsel.getById(id);
        if (!parsel) {
            return res.status(404).render('error', { error: 'Parsel bulunamadı' });
        }
        const binalar = await Bina.getByParsel(id);
        
        // Bölgeye göre önerilen senaryoyu getir (en yüksek oneri_skoru'na sahip)
        let onerilenSenaryo = null;
        if (parsel.bolgeler_id) {
            const senaryolar = await Senaryo.getByBolge(parsel.bolgeler_id);
            if (senaryolar && senaryolar.length > 0) {
                onerilenSenaryo = senaryolar[0]; // Zaten oneri_skoru'na göre sıralı geliyor
            }
        }
        
        // Parsel bazlı tahmini maliyet toplamı
        const toplamMaliyet = await Parsel.getToplamMaliyet(id);
        
        res.render('parseller/detail', { 
            parsel, 
            binalar,
            onerilenSenaryo,
            toplamMaliyet,
            title: `Parsel: ${parsel.ada_no}/${parsel.parsel_no}`
        });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Yeni parsel formu
exports.createForm = async (req, res) => {
    try {
        const bolgeler = await Bolge.getAll();
        res.render('parseller/create', { bolgeler, title: 'Yeni Parsel Ekle' });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Yeni parsel oluştur
exports.create = async (req, res) => {
    try {
        const parselId = await Parsel.create(req.body);
        res.redirect(`/parseller/${parselId}`);
    } catch (error) {
        console.error(error);
        const bolgeler = await Bolge.getAll();
        res.status(500).render('parseller/create', { 
            error: error.message,
            title: 'Yeni Parsel Ekle',
            bolgeler,
            data: req.body
        });
    }
};

// Parsel düzenleme formu
exports.editForm = async (req, res) => {
    try {
        const { id } = req.params;
        const parsel = await Parsel.getById(id);
        if (!parsel) {
            return res.status(404).render('error', { error: 'Parsel bulunamadı' });
        }
        const bolgeler = await Bolge.getAll();
        res.render('parseller/edit', { parsel, bolgeler, title: `Parsel Düzenle: ${id}` });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Parsel güncelle
exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        const updated = await Parsel.update(id, req.body);
        if (updated) {
            res.redirect(`/parseller/${id}`);
        } else {
            res.status(404).render('error', { error: 'Parsel bulunamadı' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Parsel sil
exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        const deleted = await Parsel.delete(id);
        if (deleted) {
            res.redirect('/parseller');
        } else {
            res.status(404).render('error', { error: 'Parsel bulunamadı' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};
















