const express = require('express');
const router = express.Router();
const bolgeController = require('../controllers/bolgeController');

// Tüm bölgeler
router.get('/', bolgeController.index);

// Yeni bölge formu
router.get('/create', bolgeController.createForm);

// Yeni bölge oluştur
router.post('/create', bolgeController.create);

// Bölge detay
router.get('/:id', bolgeController.detail);

// Bölge düzenleme formu
router.get('/:id/edit', bolgeController.editForm);

// Bölge güncelle
router.post('/:id/edit', bolgeController.update);

// Bölge sil
router.post('/:id/delete', bolgeController.delete);

module.exports = router;






















