const express = require('express');
const router = express.Router();
const riskController = require('../controllers/riskController');

// Tüm risk puanları
router.get('/', riskController.index);

// Risk puanı ekle/güncelle formu
router.get('/create', riskController.createForm);

// Risk puanı oluştur veya güncelle
router.post('/create', riskController.createOrUpdate);

// Risk puanı detay
router.get('/:id', riskController.detail);

module.exports = router;

















