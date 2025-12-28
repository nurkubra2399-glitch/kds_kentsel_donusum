const mysql = require('mysql2/promise');
require('dotenv').config();

// Veritabanı bağlantı havuzu oluştur
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'yeni_kds_pr',
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4'
});

// Bağlantıyı test et
pool.getConnection()
    .then(connection => {
        console.log('✅ Veritabanı bağlantısı başarılı');
        connection.release();
    })
    .catch(err => {
        console.error('❌ Veritabanı bağlantı hatası:', err.message);
        console.error('   Hata kodu:', err.code);
        console.error('');
        console.error('🔧 ÇÖZÜM ÖNERİLERİ:');
        console.error('   1. .env dosyasının proje kök dizininde olduğundan emin olun');
        console.error('   2. MySQL/MariaDB servisinin çalıştığından emin olun');
        console.error('   3. Veritabanı bilgilerini kontrol edin:');
        console.error('      - DB_HOST:', process.env.DB_HOST || 'localhost');
        console.error('      - DB_USER:', process.env.DB_USER || 'root');
        console.error('      - DB_NAME:', process.env.DB_NAME || 'yeni_kds_pr');
        console.error('      - DB_PORT:', process.env.DB_PORT || 3306);
        console.error('   4. Veritabanının oluşturulduğundan emin olun');
        console.error('');
    });

module.exports = pool;
