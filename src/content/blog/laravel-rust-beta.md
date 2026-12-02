---
title: 'Laravel Rust beta: Laravel felsefesi Rust’ta, 18× throughput’un bedeli ne?'
description: 'Laravel Rust 1 Aralık 2026’da beta çıktı. Axum/Tokio mimarisi, compile-time model ve validation, durable workflow, kurulum ve 18× benchmark’ın sınırları.'
pubDate: '2026-12-02'
heroImage: ../../assets/laravel-rust-beta-hero.jpg
tags: ['laravel', 'rust', 'web-framework', 'axum', 'tokio', 'performans', 'ai']
repo: 'https://github.com/laravel/rust-framework'
---

1 Aralık 2026’da Laravel ekibi, Laravel Rust’ın ilk beta sürümünü yayımladı. Bu, Laravel felsefesinin PHP dışına taşındığı en kapsamlı resmi adım: routing, middleware, oturumlar, authentication, ORM, kuyruklar, mail, workflow’lar ve test yardımcıları aynı çatı altında Rust’a geliyor.

Taylor Otwell’in duyurudaki cümlesi framework’ün ne olmadığını net söylüyor: “Laravel Rust is not a blind port of Laravel to Rust.” Yani PHP kodunu Rust’a çeviren bir köprü değil; API’leri Rust’ın tip sistemi ve AI destekli geliştirme için yeniden tasarlanmış bir framework. Bu yazıda ne duyurulduğuna, framework’ün nasıl kurgulandığına, günlük kullanımına ve 18× benchmark iddiasının neyi kapsamadığına bakıyorum.

## Kısa özet

| Alan | Değer |
|---|---|
| Çıkış | İlk beta, 1 Aralık 2026 |
| Temel | Axum + Tokio, baştan sona async |
| Gereksinim | Rust 1.99+, Node.js, Git |
| Veritabanı | Varsayılan PostgreSQL; MySQL, MariaDB, SQLite |
| Ön yüz | Inertia React/Vue/Svelte, SSR; sunucu tarafı view desteği |
| Kapsam | Auth, typed validation, ORM, migrations, queues, durable workflows, Reverb, mail, OpenTelemetry |
| Benchmark | En iyi 10 saniyede 1.774 RPS; Laravel PHP 97 RPS |
| Maliyet | Cloud cold build ~3 dakika; Laravel PHP ~27 saniye |
| Durum | Beta; 1.0 öncesi breaking change olabilir |

![Laravel Rust isteğinin Axum rotasından tipli handler, ORM ve kuyruk katmanlarına geçişi](/diagrams/laravel-rust-beta.svg)

## Ne oldu?

Laravel Rust, Laravel PHP’nin yerini almak için çıkmadı. Laravel PHP tam olarak desteklenmeye devam ediyor. Yeni framework, aynı konvansiyonları ve “batteries included” yaklaşımını Rust’a taşıyor. Resmi duyuruya göre özellik seti Laravel PHP’ye yakın; kalan küçük boşlukların birkaç hafta içinde kapatılması planlanıyor. Stabil sürüm için ise yaklaşık 6-8 haftalık geri bildirim süreci hedefleniyor.

Buradaki asıl motivasyon yalnızca hız değil. Laravel ekibi, AI’nın uygulama kodunu giderek daha fazla yazdığı ve insanların kodu eskisi kadar satır satır okumadığı bir döneme yatırım yapıyor. Bu senaryoda gevşek dinamik diller yerine güçlü derleyici kontrolleri, net konvansiyonlar ve hazır güvenlik bileşenleri öne çıkıyor. Her yeni Laravel Rust uygulamasının içinde, coding agent’lara idiomatik Laravel Rust kodu yazmayı ve test etmeyi öğreten agent skill’leri geliyor.

Laravel Cloud tarafında da tablo değişti: platform artık Rails, Django, Go ve Rust uygulamalarını çalıştırıyor. Laravel Rust için managed queue ve scale-to-zero desteği var. Yani uygulama derlenmiş tek bir binary olarak kendi sunucunuzda da çalışabilir, Laravel Cloud’da da yönetilebilir.

## Nasıl yapılmış?

### Axum + Tokio, baştan sona async

Laravel Rust’ın temeli Axum ve Tokio. HTTP handler’lar, middleware, veritabanı sorguları, HTTP client, Redis, kuyruklar, S3, SQS ve WebSocket’ler non-blocking. Bcrypt gibi CPU-bound işler ve yerel disk I/O’su Tokio’nun blocking thread pool’una devrediliyor.

Bunun pratik anlamı şu: bir istek yavaş bir veritabanı sorgusunu, üçüncü parti webhook’u veya uzun süren bir AI API çağrısını beklerken aynı thread’ler diğer istekleri ve kuyruk işlerini serve etmeye devam ediyor. Resmi dokümantasyonun ifadesiyle “birkaç thread binlerce eşzamanlı isteği” karşılayabiliyor.

Uygulama sonunda tek bir Rust binary’sine derleniyor. Migration’lar da binary’nin içine giriyor; `build.rs`, yeni bir migration eklendiğinde uygulamayı yeniden derliyor. Bu sayede deploy sırasında migration çalıştırmak için kaynak dosyaları sunucuya taşımak gerekmiyor.

### Tip sistemi, framework’ün asıl güvenlik katmanı

Laravel Rust’ın en ilginç kısmı, Laravel alışkanlıklarını Rust’ın compile-time kontrolleriyle birleştirmesi. Veritabanı kolon adları, ilişkiler, valide edilmiş form girdileri, authorization kontrolleri ve secret değerler kod production’a çıkmadan önce derleyici tarafından kontrol ediliyor.

Model tarafında ilişkiler `#[belongs_to]` ve `#[has_many]` ile tanımlanıyor; sorgularda kolon adı, operatör ve değer tipi derleme sırasında doğrulanıyor. Resmi duyurunun altını çizdiği nokta önemli: ilişkiler arka planda sessizce lazy-load edilmiyor. Bir sayfanın ihtiyacı olan ilişkiler `with(...)` ile açıkça yükleniyor; böylece kazara oluşan N+1 sorguları mimari olarak engelleniyor.

Validation tarafında form ve JSON payload’ları Rust struct’ları olarak tanımlanıyor. Her input struct’ı kimin submit edebileceğini açıkça belirtmek zorunda; “anyone”, “authenticated” veya özel bir authorize fonksiyonu yoksa kod derlenmiyor. Handler yalnızca validation geçtikten sonra çalışıyor. `..input` ile yapılan fill işlemi yalnızca struct’ta tanımlı kolonları yazdığı için mass-assignment sorunu da daha baştan kapanıyor.

### Laravel sözleşmeleri, Rust macro’ları

Laravel Rust, Laravel’in isimlerini ve akışlarını koruyor; fakat bunları Rust macro’ları ve tipleriyle ifade ediyor:

- `#[model]` ile ORM modelleri
- `#[laravel::input]` ve `#[validate(...)]` ile form struct’ları
- `create!`, `update!` ve `redirect!` gibi yazma/yonlendirme macro’ları
- `route!` ile compile-time kontrol edilen URL üretimi
- `#[job]` ile keşfedilen kuyruk işleri
- `#[workflow]` ile durable workflow’lar
- `db::query!` ile parametreleri otomatik bind eden raw SQL

Burada amaç PHP sözdizimini taklit etmek değil. Aynı geliştirici deneyimini, Rust’ın derleyicisinin yakalayabileceği hatalara dönüştürmek. Örneğin route URL’si string olarak elle yazılmadığı için handler adı değiştiğinde kırık link kalmıyor; `db::query!` içindeki `{...}` ifadeleri SQL string’ine eklenmiyor, gerçek bound parametrelere dönüşüyor.

### AI için tasarım

Laravel Rust’ın “AI-first” iddiası pazarlama cümlesi olarak kalabilir; ama teknik karşılığı var. Uygulamayla birlikte gelen agent skill’leri, coding agent’a hangi dosyanın nereye gideceğini, hangi macro’nun kullanılacağını ve testlerin nasıl çalıştırılacağını söylüyor. Derleyici de agent’ın ürettiği kodu erken reddediyor. Bu kombinasyon, “her projede auth, validation ve encryption’ı sıfırdan vibe-code etme” yaklaşımına karşı bir güvenlik kemeri gibi konumlanıyor.

## Nasıl kullanılıyor?

Önce Rust, Node.js ve Git gerekiyor. Laravel Rust, Rust 1.99 veya üzerini istiyor. Ardından Laravel CLI ve yeni uygulama:

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
curl -fsSL https://laravel.com/install.sh | sh

laravel new example-app --rust
cd example-app
laravel migrate
laravel dev
```

`laravel new` normalde dili soruyor; `--rust` bu adımı atlıyor. Yeni uygulama Inertia, React, TypeScript, Tailwind ve Vite Plus ile geliyor. Varsayılan veritabanı PostgreSQL. SQLite veya MySQL kullanmak için `Cargo.toml` içindeki `database-postgres` feature’ını değiştirmek gerekiyor.

`laravel dev`, uygulamayı, kuyruk worker’ını ve Vite Plus’ı birlikte başlatıyor. Production için önce frontend build alınıyor, sonra binary release modunda çalıştırılıyor:

```bash
npm run build
cargo run --release
```

Kod tarafında dizin yapısı Laravel’e benziyor: rotalar `src/routes/web.rs` ve `src/routes/api.rs`, handler’lar `src/http/handlers/`, modeller `src/models/`, migration’lar `database/migrations/`, kuyruk işleri `src/jobs/`, workflow’lar `src/workflows/` altında.

Basit bir route dosyası şöyle görünüyor:

```rust
// src/routes/web.rs
use laravel::prelude::*;

use crate::http::handlers::posts;
use crate::models::User;

pub fn routes(route: &mut Router) {
    route.get("/greeting", async || "Hello World");

    route.get("/users/{user}", async |user: User| user.name);

    route.get("/posts", posts::index);
    route.get("/posts/{post}", posts::show);
    route.post("/posts", posts::store);
}
```

`/users/42` isteğinde Laravel, 42 numaralı kullanıcıyı yükleyip handler’a veriyor; kullanıcı yoksa 404 dönüyor. Daha büyük endpoint’ler handler modüllerine taşınıyor.

Typed validation ve form struct’ları ise şöyle:

```rust
// src/http/handlers/posts.rs
use laravel::model::create;
use laravel::prelude::*;

use crate::models::{Post, User};

#[laravel::input(fills = Post)]
#[validate(authenticated)]
pub struct StorePost {
    #[validate(required, max_length = 255, unique(Post::title))]
    pub title: String,
    #[validate(required)]
    pub body: String,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<StorePost>,
) -> laravel::Result<Redirect> {
    let post = create!(Post { user: &user, ..input }).await?;

    Ok(redirect!(show, &post))
}
```

Burada `Valid<StorePost>` handler’a yalnızca validation geçmiş veriyi sokuyor. Browser formunda hata varsa geri yönlendirme ve hata mesajları, API isteğinde ise 422 JSON cevabı üretiliyor.

Model sorguları da tip kontrolünden geçiyor:

```rust
let posts = Post::query()
    .filter(
        Post::published_at.is_not_null()
            & (Post::votes.ge(10) | Post::user_id.eq(user.id)),
    )
    .order_by(Post::published_at.desc())
    .with((Post::user, Post::comments))
    .limit(10)
    .get()
    .await?;
```

Kuyruk işleri `#[derive(Queueable)]` ve `#[job]` ile tanımlanıyor; `ProcessPodcast { podcast }.dispatch().await?` ile gönderiliyor. Laravel, modeli serialize ederken yalnızca primary key’i saklıyor ve `handle` çalışmadan önce taze kaydı yeniden yüklüyor.

Durable workflow’lar ise günler süren işleri tek bir async fonksiyon gibi yazmayı sağlıyor:

```rust
#[workflow]
impl OnboardUser {
    async fn handle(self, run: &Run) -> laravel::Result<()> {
        run.step("send welcome email", self.send_welcome_email()).await?;

        run.sleep(3.days()).await?;

        if run.step("count projects", self.count_projects()).await? == 0 {
            run.step("send tips", self.send_tips()).await?;
        }

        Ok(())
    }
}
```

Workflow’lar mevcut kuyruk worker’larında çalışıyor; ayrı bir orchestration servisi yok. Her step bir kez çalışıyor, sonucu kaydediliyor ve run uyurken worker kaynağı tüketmiyor. Deployment veya worker restart’ından sonra kaldığı yerden devam edebiliyor. Bu, özellikle onboarding, ödeme onayı ve çok günlük iş akışları için Laravel PHP tarafında yeni olan bir yetenek.

Ön yüz tarafında Inertia React, Vue ve Svelte destekleniyor; deferred/live props, prefetch, polling, flash data ve SSR var. Daha klasik sunucu tarafı HTML isteyenler için view ve template desteği de bulunuyor. Reverb’in Rust implementasyonu framework’e dahil; `reverb` feature’ı açılıp `laravel reverb:start` ile lokal WebSocket geliştirmesi yapılabiliyor.

## 18× benchmark: ne diyor, ne demiyor?

Laravel’in yayımladığı benchmark, altı framework’ü aynı basit API üzerinde karşılaştırıyor: Laravel Rust, Laravel PHP, Django, Rails, Rocket ve Beego. k6 ile 20 dakika boyunca saniyede 1 istekten 2.000 isteğe çıkan bir yük veriliyor. Uygulamalar 4 GiB Pro instance’da, MySQL de ayrı bir 4 GiB Pro instance’da çalışıyor. Veri seti kasıtlı olarak küçük: 200 chirp ve 10 yazar.

| Ölçüm | Laravel Rust | Laravel PHP |
|---|---:|---:|
| En iyi 10 saniyelik throughput | 1.774 RPS | 97 RPS |
| 50 RPS’te CPU | ~%4 | ~%52 |
| Scale-to-zero medyan uyanma | 154 ms | 712 ms |
| p95 platform restore | 257 ms | 886 ms |
| Cloud cold build medyanı | ~3 dakika | ~27 saniye |

Buradaki “18×” iddiası, en iyi 10 saniyelik pencerede başarılı istek sayısı üzerinden geliyor. Benchmark Laravel Cloud’da, Laravel ekibi tarafından çalıştırılmış; bağımsız bir üçüncü taraf testi değil. Uygulama kasıtlı olarak basit ve read-only. Daha karmaşık uygulamalarda, farklı veritabanı boyutlarında veya farklı yük profillerinde sonuçlar değişir.

Yani doğru cümle “her Laravel uygulaması 18 kat hızlanır” değil. Doğru cümle şu: Aynı basit API ve aynı instance boyutunda, bu benchmark’ın en iyi penceresinde Laravel Rust 1.774 RPS’ye çıkarken Laravel PHP 97 RPS’de kaldı; steady-state CPU farkı da yaklaşık %4’e %52 oldu. Build maliyeti ise gerçek: Cloud’da Rust cold build’i yaklaşık 3 dakika, PHP ise 27 saniye.

## Sınırlar ve kimin için?

Laravel Rust’ı mevcut bir Laravel PHP uygulamasına “sürüm güncellemesi” gibi uygulamak mümkün değil. PHP runtime, Composer ve Blade yok; uygulama Rust kodu, Rust crate’leri ve Inertia/view katmanıyla yeniden yazılmalı. Laravel PHP uzmanlığı kavramları tanıdık tutuyor ama dil, toolchain ve hata ayıklama deneyimi farklı.

Beta olması da önemli. 1.0 öncesi sürümlerde API ve konfigürasyon breaking change içerebilir. Rust’ın compile-time kontrolleri güvenlik ve doğruluk sağlıyor; karşılığında build süreleri uzuyor ve geliştirme döngüsü PHP’ye göre yavaşlıyor. Ekosistem de henüz PHP kadar geniş değil; her ihtiyaç için olgun bir crate bulmak, Composer paketi bulmak kadar kolay olmayabilir.

Buna karşılık Laravel Rust şu durumlarda mantıklı:

- Yeni bir servis veya ürün geliştiriyorsanız ve baştan Rust ile başlamak istiyorsanız
- CPU/memory maliyeti, tail latency veya ölçeklenme gerçek bir problemse
- Çok günlük, dayanıklı iş akışları ve kuyruklar merkezdeyse
- Kodun önemli kısmını AI agent’lara yazdırıp derleyici ve konvansiyonlarla sınırlamak istiyorsanız
- Mevcut Laravel PHP uygulamasının yalnızca yoğun bir parçasını ayrı bir Rust servisine taşımayı düşünüyorsanız

Mevcut uygulamayı olduğu gibi taşımak, Laravel Rust’ın vaadi değil. Laravel PHP ve Laravel Rust aynı bölgede aynı veritabanına bağlanarak yan yana çalışabiliyor; bu, kademeli geçiş için kapıyı açık tutuyor ama “lift-and-shift” anlamına gelmiyor.

## Sonuç

Laravel Rust’ın en önemli tarafı 18× rakamı değil. Rakam dikkat çekiyor, ama framework’ün asıl iddiası Laravel’in konvansiyonlarını Rust’ın tip sistemiyle birleştirip AI çağında denetlenebilir bir geliştirme yüzeyi sunmak. Compile-time validation, zorunlu authorization tanımı, lazy-loading’in kaldırılması ve migration’ların binary’ye gömülmesi; hepsi “daha az sürpriz” için tasarlanmış kararlar.

Bedeli de net: daha uzun build süreleri, beta olgunluğu ve PHP ekosisteminden kopuş. Yeni ve performans kritik bir servis için Laravel Rust ciddi biçimde denenebilir. Mevcut bir Laravel PHP uygulamasını taşımak ise ayrı bir karar; burada doğru soru “nasıl taşırım?” değil, “hangi parçayı neden yeniden yazıyorum?” olmalı.

## Kaynaklar

- [Laravel Rust duyurusu - Taylor Otwell](https://laravel.com/blog/introducing-laravel-for-rust)
- [Laravel Rust benchmark - Sam Rose](https://laravel.com/blog/laravel-rust-benchmark)
- [Laravel Cloud ve Laravel Rust duyurusu - Aaron Francis](https://laravel.com/blog/laravel-rust-and-laravel-cloud-for-every-framework)
- [Laravel Rust dokümantasyonu](https://laravel.com/rust/docs)
- [Kurulum](https://laravel.com/rust/docs/installation)
- [Dizin yapısı](https://laravel.com/rust/docs/structure)
- [Routing](https://laravel.com/rust/docs/routing)
- [Validation](https://laravel.com/rust/docs/validation)
- [Models](https://laravel.com/rust/docs/models)
- [Queues](https://laravel.com/rust/docs/queues)
- [Workflows](https://laravel.com/rust/docs/workflows)
- [GitHub - laravel/rust-framework](https://github.com/laravel/rust-framework)
