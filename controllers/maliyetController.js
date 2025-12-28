const Maliyet = require('../models/Maliyet');
const Bina = require('../models/Bina');

// Tüm maliyetleri listele
exports.index = async (req, res) => {
    try {
        const maliyetler = await Maliyet.getAll() || [];
        res.render('maliyet/index', { maliyetler, title: 'Maliyetler' });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Maliyet ekle/güncelle formu
exports.createForm = async (req, res) => {
    try {
        const { bina_id } = req.query;
        const binalar = await Bina.getAll() || [];
        let maliyet = null;
        
        if (bina_id) {
            maliyet = await Maliyet.getByBinaId(bina_id);
        }
        
        res.render('maliyet/create', { 
            binalar, 
            maliyet, 
            selectedBina: bina_id,
            title: maliyet ? 'Maliyet Güncelle' : 'Maliyet Ekle'
        });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Maliyet oluştur veya güncelle
exports.createOrUpdate = async (req, res) => {
    try {
        const { bina_id, yikim_maliyeti, insaat_maliyeti, tasima_maliyeti } = req.body;
        const toplam_maliyet = parseFloat(yikim_maliyeti || 0) + 
                              parseFloat(insaat_maliyeti || 0) + 
                              parseFloat(tasima_maliyeti || 0);
        
        await Maliyet.createOrUpdate(bina_id, {
            yikim_maliyeti,
            insaat_maliyeti,
            tasima_maliyeti,
            toplam_maliyet
        });
        res.redirect(`/binalar/${bina_id}`);
    } catch (error) {
        console.error(error);
        const binalar = await Bina.getAll() || [];
        res.status(500).render('maliyet/create', { 
            error: error.message,
            title: 'Maliyet Ekle',
            binalar,
            data: req.body
        });
    }
};

// Maliyet detay
exports.detail = async (req, res) => {
    try {
        const { id } = req.params;
        const maliyet = await Maliyet.getById(id);
        if (!maliyet) {
            return res.status(404).render('error', { error: 'Maliyet bulunamadı' });
        }
        const bina = await Bina.getById(maliyet.bina_id);
        res.render('maliyet/detail', { maliyet, bina, title: `Maliyet Detayı: ${id}` });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};


