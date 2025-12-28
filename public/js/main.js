// KDS Kentsel Dönüşüm - Ana JavaScript Dosyası

// Sayfa yüklendiğinde çalışacak fonksiyonlar
document.addEventListener('DOMContentLoaded', function() {
    console.log('KDS Kentsel Dönüşüm sistemi yüklendi');
    
    // Sidebar toggle
    initSidebar();
    
    // Form validasyonları
    initFormValidations();
    
    // Tablo işlevleri
    initTableFunctions();
    
    // İstatistik animasyonları
    initStatAnimations();
    
    // Aktif sayfayı işaretle
    setActiveNavLink();
});

// ============================================
// Sidebar Toggle
// ============================================
function initSidebar() {
    const sidebar = document.getElementById('sidebar');
    const toggleBtn = document.getElementById('sidebarToggle');
    const mobileToggleBtn = document.getElementById('mobileMenuToggle');
    const closeBtn = document.getElementById('sidebarClose');
    const overlay = document.getElementById('sidebarOverlay');
    const body = document.body;
    
    if (!sidebar) return;
    
    // Menüyü aç/kapat fonksiyonu
    function openSidebar() {
        sidebar.classList.add('expanded');
        body.classList.add('sidebar-expanded');
        if (overlay) overlay.classList.add('active');
        if (closeBtn) closeBtn.style.display = 'flex';
        if (window.innerWidth > 768) {
            localStorage.setItem('sidebarExpanded', 'true');
        }
    }
    
    function closeSidebar() {
        sidebar.classList.remove('expanded');
        body.classList.remove('sidebar-expanded');
        if (overlay) overlay.classList.remove('active');
        if (closeBtn) closeBtn.style.display = 'none';
        if (window.innerWidth > 768) {
            localStorage.setItem('sidebarExpanded', 'false');
        }
    }
    
    // Masaüstü toggle butonuna tıklandığında
    if (toggleBtn) {
        toggleBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            if (sidebar.classList.contains('expanded')) {
                closeSidebar();
            } else {
                openSidebar();
            }
        });
    }
    
    // Mobil toggle butonuna tıklandığında
    if (mobileToggleBtn) {
        mobileToggleBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            openSidebar();
        });
    }
    
    // Kapat butonuna tıklandığında
    if (closeBtn) {
        closeBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            closeSidebar();
        });
    }
    
    // Overlay'e tıklandığında kapat
    if (overlay) {
        overlay.addEventListener('click', function() {
            closeSidebar();
        });
    }
    
    // ESC tuşu ile kapat
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && sidebar.classList.contains('expanded')) {
            closeSidebar();
        }
    });
    
    // Sayfa yüklendiğinde kaydedilmiş durumu geri yükle (sadece masaüstü için)
    if (window.innerWidth > 768) {
        const savedState = localStorage.getItem('sidebarExpanded');
        if (savedState === 'true') {
            openSidebar();
        } else {
            closeSidebar();
        }
    } else {
        // Mobilde varsayılan olarak kapalı
        closeSidebar();
    }
    
    // Hover ile otomatik genişleme (sadece masaüstü)
    if (window.innerWidth > 768) {
        sidebar.addEventListener('mouseenter', function() {
            if (!sidebar.classList.contains('expanded')) {
                body.classList.add('sidebar-hover');
            }
        });
        
        sidebar.addEventListener('mouseleave', function() {
            if (!sidebar.classList.contains('expanded')) {
                body.classList.remove('sidebar-hover');
            }
        });
    }
    
    // Ekran boyutu değiştiğinde kontrol et
    window.addEventListener('resize', function() {
        if (window.innerWidth <= 768) {
            // Mobilde overlay göster
            if (sidebar.classList.contains('expanded') && overlay) {
                overlay.classList.add('active');
            }
            // Mobilde hover class'ını kaldır
            body.classList.remove('sidebar-hover');
        } else {
            // Masaüstünde overlay'i kaldır
            if (overlay) overlay.classList.remove('active');
            // Masaüstünde kaydedilmiş durumu geri yükle
            const savedState = localStorage.getItem('sidebarExpanded');
            if (savedState === 'true') {
                openSidebar();
            }
        }
    });
}

// ============================================
// Aktif Nav Link
// ============================================
function setActiveNavLink() {
    const currentPath = window.location.pathname;
    const navLinks = document.querySelectorAll('.nav-link');
    
    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (currentPath === href || currentPath.startsWith(href + '/')) {
            link.classList.add('active');
        }
    });
}

// ============================================
// Form Validasyonları
// ============================================
function initFormValidations() {
    // Sayısal alanları kontrol et
    const numberInputs = document.querySelectorAll('input[type="number"]');
    numberInputs.forEach(input => {
        input.addEventListener('input', function() {
            if (this.value < 0 && this.min === '0') {
                this.value = 0;
            }
        });
    });
    
    // Tarih alanlarını kontrol et
    const yearInputs = document.querySelectorAll('input[name*="yil"], input[name*="yapim"]');
    const currentYear = new Date().getFullYear();
    yearInputs.forEach(input => {
        input.addEventListener('input', function() {
            const value = parseInt(this.value);
            if (value > currentYear) {
                alert('Yapım yılı mevcut tarihten büyük olamaz!');
                this.value = currentYear;
            }
            if (value < 1800) {
                alert('Yapım yılı 1800\'den küçük olamaz!');
                this.value = 1800;
            }
        });
    });
}

// ============================================
// Tablo İşlevleri
// ============================================
function initTableFunctions() {
    // Tablo satırlarında hover efekti zaten CSS'te var
    // Burada ekstra JavaScript işlevleri eklenebilir
}

// ============================================
// İstatistik Animasyonları
// ============================================
function initStatAnimations() {
    const statCards = document.querySelectorAll('.stat-card h3');
    
    statCards.forEach(stat => {
        const targetValue = parseInt(stat.textContent.replace(/[^0-9]/g, ''));
        if (!isNaN(targetValue) && targetValue > 0) {
            animateNumber(stat, 0, targetValue, 1000);
        }
    });
}

function animateNumber(element, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const currentValue = Math.floor(progress * (end - start) + start);
        element.textContent = currentValue.toLocaleString('tr-TR');
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

// ============================================
// Silme Onayı
// ============================================
function confirmDelete(message = 'Bu kaydı silmek istediğinize emin misiniz?') {
    return confirm(message);
}

// Sayfadaki tüm silme butonlarına onay ekle
document.addEventListener('DOMContentLoaded', function() {
    const deleteButtons = document.querySelectorAll('form[action*="delete"], .btn-danger[onclick*="delete"]');
    deleteButtons.forEach(button => {
        button.addEventListener('submit', function(e) {
            if (!confirmDelete()) {
                e.preventDefault();
            }
        });
    });
});

// ============================================
// Tarih Formatlama
// ============================================
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// ============================================
// Para Formatı
// ============================================
function formatCurrency(amount) {
    return new Intl.NumberFormat('tr-TR', {
        style: 'currency',
        currency: 'TRY'
    }).format(amount);
}

// ============================================
// Risk Skoru Renklendirme
// ============================================
function getRiskBadgeClass(riskScore) {
    const score = parseFloat(riskScore);
    if (score >= 80) return 'badge-danger';
    if (score >= 60) return 'badge-warning';
    if (score >= 40) return 'badge-info';
    return 'badge-success';
}

// ============================================
// Export (eğer modül sistemi kullanılıyorsa)
// ============================================
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        formatDate,
        formatCurrency,
        getRiskBadgeClass,
        confirmDelete
    };
}






