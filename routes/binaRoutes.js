const express = require('express');
const router = express.Router();
const binaController = require('../controllers/binaController');

// Tüm binalar
router.get('/', binaController.index);

// Risk puanına göre binalar
router.get('/risk-siralama', binaController.riskSiralama);

// Yeni bina formu
router.get('/create', binaController.createForm);

// Yeni bina oluştur
router.post('/create', binaController.create);

// Bina detay
router.get('/:id', binaController.detail);

// Bina düzenleme formu
router.get('/:id/edit', binaController.editForm);

// Bina güncelle
router.post('/:id/edit', binaController.update);

// Bina sil
router.post('/:id/delete', binaController.delete);

module.exports = router;






















