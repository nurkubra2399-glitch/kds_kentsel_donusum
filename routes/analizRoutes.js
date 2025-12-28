const express = require('express');
const router = express.Router();
const analizController = require('../controllers/analizController');

// Dashboard
router.get('/dashboard', analizController.dashboard);

// Risk analizi
router.get('/risk', analizController.riskAnalizi);

// Maliyet analizi
router.get('/maliyet', analizController.maliyetAnalizi);

// Senaryo karşılaştırma
router.get('/senaryo', analizController.senaryoKarsilastirma);

// Bölge karşılaştırma
router.get('/bolge-karsilastirma', analizController.bolgeKarsilastirma);

module.exports = router;






