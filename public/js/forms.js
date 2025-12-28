// Form İşlemleri İçin JavaScript

document.addEventListener('DOMContentLoaded', function() {
    initFormValidation();
    initAutoCalculate();
});

// ============================================
// Form Validasyonu
// ============================================
function initFormValidation() {
    const forms = document.querySelectorAll('form');
    
    forms.forEach(form => {
        form.addEventListener('submit', function(e) {
            if (!validateForm(this)) {
                e.preventDefault();
                return false;
            }
        });
    });
}

function validateForm(form) {
    const requiredFields = form.querySelectorAll('[required]');
    let isValid = true;
    
    requiredFields.forEach(field => {
        if (!field.value.trim()) {
            isValid = false;
            field.classList.add('error');
            showFieldError(field, 'Bu alan zorunludur');
        } else {
            field.classList.remove('error');
        }
    });
    
    // Özel validasyonlar
    const yearFields = form.querySelectorAll('input[name*="yapim_yili"], input[name*="yil"]');
    yearFields.forEach(field => {
        const year = parseInt(field.value);
        const currentYear = new Date().getFullYear();
        if (year > currentYear) {
            isValid = false;
            showFieldError(field, 'Yapım yılı gelecekte olamaz');
        }
    });
    
    return isValid;
}

function showFieldError(field, message) {
    // Hata mesajını göster
    let errorDiv = field.parentElement.querySelector('.error-message');
    if (!errorDiv) {
        errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.style.color = '#e74c3c';
        errorDiv.style.fontSize = '0.875rem';
        errorDiv.style.marginTop = '0.25rem';
        field.parentElement.appendChild(errorDiv);
    }
    errorDiv.textContent = message;
}

// ============================================
// Otomatik Hesaplama
// ============================================
function initAutoCalculate() {
    // Toplam maliyet hesaplama
    const maliyetForm = document.querySelector('form[action*="maliyet"]');
    if (maliyetForm) {
        const yikimInput = maliyetForm.querySelector('[name="yikim_maliyeti"]');
        const insaatInput = maliyetForm.querySelector('[name="insaat_maliyeti"]');
        const tasimaInput = maliyetForm.querySelector('[name="tasima_maliyeti"]');
        const toplamInput = maliyetForm.querySelector('[name="toplam_maliyeti"]');
        
        if (yikimInput && insaatInput && tasimaInput && toplamInput) {
            [yikimInput, insaatInput, tasimaInput].forEach(input => {
                input.addEventListener('input', function() {
                    const yikim = parseFloat(yikimInput.value) || 0;
                    const insaat = parseFloat(insaatInput.value) || 0;
                    const tasima = parseFloat(tasimaInput.value) || 0;
                    const toplam = yikim + insaat + tasima;
                    toplamInput.value = toplam.toFixed(2);
                });
            });
        }
    }
    
    // Bina yaşı otomatik hesaplama
    const binaForm = document.querySelector('form[action*="bina"]');
    if (binaForm) {
        const yapimYiliInput = binaForm.querySelector('[name="bina_yapim_yili"]');
        const yasInput = binaForm.querySelector('[name="bina_yasi"]');
        
        if (yapimYiliInput && yasInput) {
            yapimYiliInput.addEventListener('input', function() {
                const yapimYili = parseInt(this.value);
                const currentYear = new Date().getFullYear();
                if (yapimYili > 0 && yapimYili <= currentYear) {
                    yasInput.value = currentYear - yapimYili;
                }
            });
        }
    }
    
    // Risk puanı toplamı hesaplama
    const riskForm = document.querySelector('form[action*="risk"]');
    if (riskForm) {
        const riskInputs = riskForm.querySelectorAll('[name*="risk"]:not([name="toplam_risk"])');
        const toplamRiskInput = riskForm.querySelector('[name="toplam_risk"]');
        
        if (riskInputs.length > 0 && toplamRiskInput) {
            riskInputs.forEach(input => {
                input.addEventListener('input', function() {
                    let toplam = 0;
                    riskInputs.forEach(r => {
                        toplam += parseFloat(r.value) || 0;
                    });
                    // Ortalama al
                    toplam = toplam / riskInputs.length;
                    toplamRiskInput.value = toplam.toFixed(2);
                });
            });
        }
    }
}






















