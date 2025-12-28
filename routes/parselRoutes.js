const express = require('express');
const router = express.Router();
const parselController = require('../controllers/parselController');

// Tüm parseller
router.get('/', parselController.index);

// Yeni parsel formu
router.get('/create', parselController.createForm);

// Yeni parsel oluştur
router.post('/create', parselController.create);

// Parsel detay
router.get('/:id', parselController.detail);

// Parsel düzenleme formu
router.get('/:id/edit', parselController.editForm);

// Parsel güncelle
router.post('/:id/edit', parselController.update);

// Parsel sil
router.post('/:id/delete', parselController.delete);

module.exports = router;






















