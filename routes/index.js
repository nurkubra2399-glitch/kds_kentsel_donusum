const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Auth route'ları (korumasız)
const authRoutes = require('./authRoutes');
router.use('/', authRoutes);

// Ana route'lar (korumalı)
const bolgeRoutes = require('./bolgeRoutes');
const parselRoutes = require('./parselRoutes');
const binaRoutes = require('./binaRoutes');
const riskRoutes = require('./riskRoutes');
const maliyetRoutes = require('./maliyetRoutes');
const senaryoRoutes = require('./senaryoRoutes');
const analizRoutes = require('./analizRoutes');

// Korumalı route'lar - Auth middleware ile
router.use('/bolgeler', authController.requireAuth, bolgeRoutes);
router.use('/parseller', authController.requireAuth, parselRoutes);
router.use('/binalar', authController.requireAuth, binaRoutes);
router.use('/risk', authController.requireAuth, riskRoutes);
router.use('/maliyet', authController.requireAuth, maliyetRoutes);
router.use('/senaryo', authController.requireAuth, senaryoRoutes);
router.use('/analiz', authController.requireAuth, analizRoutes);

// Ana sayfa - Giriş yapmışsa dashboard'a, yoksa login'e yönlendir
router.get('/', (req, res) => {
    if (req.session && req.session.isAuthenticated) {
        res.redirect('/analiz/dashboard');
    } else {
        res.redirect('/login');
    }
});

module.exports = router;




