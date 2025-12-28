// Basit auth middleware
// Gelişmiş bir auth sistemi için daha sonra güncellenebilir

// Oturum kontrolü middleware'i
exports.requireAuth = (req, res, next) => {
    // Eğer oturum yoksa veya kimlik doğrulanmamışsa, giriş sayfasına yönlendir
    if (!req.session || !req.session.isAuthenticated) {
        return res.redirect('/login');
    }
    next();
};

// Giriş yapma (basit örnek - gerçek uygulamada şifre hash'lenmelidir)
exports.login = async (req, res) => {
    const { username, password } = req.body;
    
    // Basit kontrol (gerçek uygulamada veritabanından kontrol edilmeli)
    if (username && password) {
        req.session.isAuthenticated = true;
        req.session.username = username;
        return res.redirect('/');
    }
    
    res.render('auth/login', { 
        error: 'Kullanıcı adı ve şifre gerekli',
        title: 'Giriş Yap'
    });
};

// Çıkış yapma
exports.logout = (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Logout hatası:', err);
        }
        res.redirect('/login');
    });
};

// Giriş sayfası
exports.loginForm = (req, res) => {
    res.render('auth/login', { 
        error: null,
        title: 'Giriş Yap'
    });
};







