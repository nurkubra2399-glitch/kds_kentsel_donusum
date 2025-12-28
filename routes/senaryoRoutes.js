const express = require('express');
const router = express.Router();
const senaryoController = require('../controllers/senaryoController');

// Tüm senaryolar
router.get('/', senaryoController.index);

// Yeni senaryo formu
router.get('/create', senaryoController.createForm);

// Yeni senaryo oluştur
router.post('/create', senaryoController.create);

// Senaryo detay
router.get('/:id', senaryoController.detail);

// Senaryo düzenleme formu
router.get('/:id/edit', senaryoController.editForm);

// Senaryo güncelle
router.post('/:id/edit', senaryoController.update);

// Senaryo sil
router.post('/:id/delete', senaryoController.delete);

module.exports = router;






















