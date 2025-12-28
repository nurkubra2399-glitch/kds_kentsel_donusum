const express = require('express');
const router = express.Router();
const maliyetController = require('../controllers/maliyetController');

// Tüm maliyetler
router.get('/', maliyetController.index);

// Maliyet ekle/güncelle formu
router.get('/create', maliyetController.createForm);

// Maliyet oluştur veya güncelle
router.post('/create', maliyetController.createOrUpdate);

// Maliyet detay
router.get('/:id', maliyetController.detail);

module.exports = router;






















