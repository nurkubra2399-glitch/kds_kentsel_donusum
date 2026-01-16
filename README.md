Bu proje, İzmir Karabağlar ilçesinde yer alan yapıların deprem riski ve kentsel dönüşüm önceliklerinin belirlenmesi amacıyla geliştirilmiş bir Kentsel Dönüşüm Karar Destek Sistemi (KDS)’dir. Sistem; bina yaşı, yapı tipi, kat ve daire sayısı, zemin etüdü verileri, nüfus istatistikleri, risk puanları ve maliyet bilgilerini birlikte analiz ederek, hangi bina ve mahallelerin dönüşüme öncelikli olarak alınması gerektiğine dair veri temelli karar desteği sunmayı amaçlamaktadır.

Geliştirilen karar destek sistemi, bina ve mahalle bazlı risk analizlerini yapısal, zemin, nüfus ve sosyal risk kriterleri üzerinden değerlendirmekte; bu riskleri sayısal skorlar halinde hesaplayarak düşük, orta ve yüksek risk kategorilerine ayırmaktadır. Aynı zamanda her bina için yıkım, inşaat ve taşıma maliyetleri hesaplanmakta ve toplam maliyet analizleri gerçekleştirilmektedir. Bu sayede karar vericiler, yalnızca risk düzeyine değil, ekonomik etkilere göre de önceliklendirme yapabilmektedir.

Sistem içerisinde oluşturulan senaryo yapısı, farklı dönüşüm yaklaşımlarının (acil dönüşüm, kademeli dönüşüm vb.) karşılaştırılmasına olanak tanımaktadır. Senaryo bazlı maliyet ve risk hesaplamaları sayesinde, yöneticiler alternatif planları karşılaştırarak en uygun dönüşüm stratejisini belirleyebilmektedir. Dashboard ekranları üzerinden sunulan grafikler ve tablolar, karmaşık verilerin sade ve anlaşılır bir biçimde görselleştirilmesini sağlamaktadır.

Sonuç olarak bu proje, Karabağlar ilçesindeki kentsel dönüşüm sürecinde karar vericilerin nesnel, şeffaf ve sürdürülebilir kararlar almasını destekleyen; afet risklerinin azaltılmasına ve kamu kaynaklarının daha etkin kullanılmasına katkı sağlayan bir karar destek sistemi tasarımıdır.

Bu projede senaryolar, Karabağlar ilçesindeki bina ve mahallelerin risk ve maliyet verilerine göre farklı kentsel dönüşüm yaklaşımlarını karşılaştırmak amacıyla oluşturulmuştur. Her senaryo; belirli bir bölge için bina bazlı risk skorları ve yıkım, inşaat ve taşıma maliyetlerini dikkate alarak sistem tarafından otomatik olarak üretilmektedir. Böylece karar vericiler, acil dönüşüm veya kademeli dönüşüm gibi alternatif senaryoları risk ve bütçe açısından karşılaştırarak en uygun dönüşüm stratejisini belirleyebilmektedir.

Projeyi çalıştırmak için repository klonlanır, bağımlılıklar yüklenir, .env dosyası yapılandırılır ve uygulama başlatılır.
API Endpoint Listesi
Kimlik Doğrulama

POST /login → Yönetici girişi

POST /register → Yeni yönetici kaydı

Bölgeler

GET /bolgeler → Tüm mahalleleri listeler

GET /bolgeler/:id → Bölge detaylarını getirir

Binalar

GET /binalar → Bina listesini getirir

POST /binalar → Yeni bina ekler

PUT /binalar/:id → Bina bilgilerini günceller

DELETE /binalar/:id → Bina kaydını siler

Risk Analizi

GET /riskler → Risk puanlarını listeler

GET /riskler/:bina_id → Bina bazlı risk detayını getirir

Maliyet Analizi

GET /maliyetler → Maliyet analizlerini listeler

GET /maliyetler/:bina_id → Bina maliyet detaylarını getirir

Senaryolar

GET /senaryolar → Senaryoları listeler

POST /senaryolar → Yeni senaryo oluşturur

GET /senaryolar/:id → Senaryo detaylarını getirir
