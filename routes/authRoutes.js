const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Giriş sayfası
router.get('/login', authController.loginForm);

// Giriş işlemi
router.post('/login', authController.login);

// Çıkış işlemi
router.get('/logout', authController.logout);

module.exports = router;







