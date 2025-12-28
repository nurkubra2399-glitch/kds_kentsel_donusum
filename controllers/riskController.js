const RiskPuani = require('../models/RiskPuani');
const Bina = require('../models/Bina');

// Tüm risk puanlarını listele
exports.index = async (req, res) => {
    try {
        const riskPuani = await RiskPuani.getAll() || [];
        res.render('risk/index', { riskPuani, title: 'Risk Puanları' });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Risk puanı ekle/güncelle formu
exports.createForm = async (req, res) => {
    try {
        const { bina_id } = req.query;
        const binalar = await Bina.getAll() || [];
        let risk = null;
        
        if (bina_id) {
            risk = await RiskPuani.getByBinaId(bina_id);
        }
        
        res.render('risk/create', { 
            binalar, 
            risk, 
            selectedBina: bina_id,
            title: risk ? 'Risk Puanı Güncelle' : 'Risk Puanı Ekle'
        });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};

// Risk puanı oluştur veya güncelle
exports.createOrUpdate = async (req, res) => {
    try {
        const { bina_id } = req.body;
        await RiskPuani.createOrUpdate(bina_id, req.body);
        res.redirect(`/binalar/${bina_id}`);
    } catch (error) {
        console.error(error);
        const binalar = await Bina.getAll() || [];
        res.status(500).render('risk/create', { 
            error: error.message,
            title: 'Risk Puanı Ekle',
            binalar,
            data: req.body
        });
    }
};

// Risk puanı detay
exports.detail = async (req, res) => {
    try {
        const { id } = req.params;
        const risk = await RiskPuani.getById(id);
        if (!risk) {
            return res.status(404).render('error', { error: 'Risk puanı bulunamadı' });
        }
        const bina = await Bina.getById(risk.bina_id);
        res.render('risk/detail', { risk, bina, title: `Risk Puanı Detayı: ${id}` });
    } catch (error) {
        console.error(error);
        res.status(500).render('error', { error: error.message });
    }
};
