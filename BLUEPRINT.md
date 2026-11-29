# Cetak Biru Perangkat Lunak — FishPro / FCO

Dokumen ini memetakan arsitektur, basis data, kontrak API, alur proses, infrastruktur, dan kontrol keamanan sistem **FishPro (Fish Catch Operations)** berdasarkan pemeriksaan langsung terhadap repositori Frontend Web (`fishpro`) dan Backend API (`fco-b`). Poin yang bergantung pada konfigurasi di luar kedua repositori, stub antarmuka lokal, atau ketidaksinkronan kode ditandai secara eksplisit dengan label **`"perlu verifikasi"`**.

---

## 1. Tujuan dan Fitur

### 1.1 Tujuan Sistem
FishPro mendigitalisasi rantai pelaporan hasil tangkapan ikan pascaproduksi di pelabuhan perikanan Indonesia. Sistem menghubungkan aktivitas penimbangan di dermaga, pengawasan kuota penangkapan tahunan tiap kapal, penghitungan Penerimaan Negara Bukan Pajak (PNBP) berdasarkan **PP No. 85 Tahun 2021**, peramalan berbasis kecerdasan buatan (LSTM, NSGA-III, dan ensemble 4 model), serta pencatatan jejak audit pada ledger blockchain lokal.

### 1.2 Peran Pengguna dan Perangkat
Sistem melayani lima peran pengguna interaktif serta satu peran perangkat keras IoT:

| Peran / Aktor | Basis Data (`CustomUser.role`) | Portal Web (`fishpro`) | Kewenangan & Ruang Lingkup |
|---|---|---|---|
| **Super Admin** | `superadmin` | `/admin/*` | Tata kelola penuh: RBAC peran & menu, registrasi akun staf/superadmin, perangkat IoT, kuota & AI PNBP, audit blockchain, serta seluruh master data. |
| **Staf Lapangan** | `admin` | `/staff/*` | Operasional harian pelabuhan: penimbangan IoT real-time, pelaporan & impor tangkapan, CRUD master kapal, pemilik, nahkoda, spesies, WPP, serta registrasi akun regulator. |
| **Regulator KKP** | `regulator` | `/regulator/*` | Pengawasan kuota kapal, penetapan kuota manual tahunan, simulasi prediksi kuota AI, pemantauan timbangan IoT, dan verifikasi integritas blockchain. |
| **Pemilik Kapal** | `owner` | `/owner/*` | Manajemen armada milik sendiri, penugasan nahkoda, pemantauan kuota & pendaratan kapal, serta pemeringkatan potensi zona WPP. |
| **Nahkoda** | `captain` | `/captain/*` | Pelaporan tangkapan kapal yang dinahkodai (wizard 3 langkah + geolokasi), pemantauan sisa kuota, serta status segel transaksi blockchain. |
| **Perangkat IoT** | `SmartScale` (`api_key`) | — (Hardware / Simulator) | Mengirim pembacaan berat timbangan dermaga melalui HTTP `POST /api/iot/receive-weight/` dengan autentikasi header `X-Device-Token`. |

### 1.3 Pembagian Portal Frontend (`fishpro`) dan Modul Backend (`fco-b`)

#### Frontend Web (`fishpro` — `src/App.tsx`, `src/pages/`)
- **Rute Publik & Autentikasi**: `/` (redirect ke `/onboard`), `/onboard` (landing page alur, peran, FAQ), `/login`, `/register` (wizard registrasi 4 langkah), dan `/reset-password`.
- **Portal Staf (`/staff`)**: Dashboard ringkasan operasional, Timbangan IoT (`/staff/scales`), Laporan Tangkapan (`/staff/catches`), Kapal (`/staff/ships`), Pemilik (`/staff/owners`), Nahkoda (`/staff/captains`), Spesies Ikan (`/staff/species`), dan Zona WPP dengan peta poligon Leaflet (`/staff/areas`).
- **Portal Super Admin (`/admin`)**: Seluruh modul operasional `/staff` ditambah rute khusus `superadmin`: Manajemen User Admin/Regulator (`/admin/users`), Kuota & AI PNBP (`/admin/quota`), Explorer Blockchain (`/admin/blockchain`), Manajemen Perangkat IoT (`/admin/iot-devices`), dan Matriks RBAC Peran & Menu (`/admin/roles`).
- **Portal Regulator (`/regulator`)**: Dashboard Kepatuhan Kuota, Audit Kuota (`/regulator/audit`, termasuk redirect `/regulator/manual-quota`), Prediksi Kuota AI (`/regulator/predict-quota`), Pemantauan Timbangan (`/regulator/scales`), dan Verifikasi Blockchain (`/regulator/verify`).
- **Portal Owner (`/owner`)**: Dashboard Pemilik Kapal + Peringkat Potensi WPP, Armada Saya (`/owner/fleet` dengan wizard kapal 3 langkah), dan Nahkoda Saya (`/owner/captains`).
- **Portal Captain (`/captain`)**: Dashboard Nahkoda + Status Segel Terakhir, Tangkapan Saya (`/captain/catches` dengan wizard lapor 3 langkah), dan Kapal Saya (`/captain/ship`).

#### Backend API (`fco-b` — 9 Aplikasi Django)
- **`authentication`**: Login (username atau nomor registrasi kapal), registrasi mandiri (`owner`/`captain`), rotasi `RefreshToken`, logout, dan 3 tahap reset kata sandi berbasis OTP cache.
- **`owners`**: Model `CustomUser`, `Owner` (perorangan/perusahaan), `Captain`, custom authentication backend (`ShipNumberOrUsernameBackend`), dan permission anti-IDOR.
- **`admin_module`**: Manajemen profil admin (`AdminProfile`), RBAC dinamis (`Role`, `UserRole`, `Menu`, `RoleMenu`), dan inisialisasi CLI (`initialize_admin`, `sync_user_roles`).
- **`ships`**: Manajemen `Ship` & `Quota` tahunan, impor CSV, skor rekomendasi efisiensi kapal, penetapan kuota manual regulator, serta mesin prediksi AI dual-stage **LSTM + NSGA-III**.
- **`fish`**: Katalog `FishSpecies`, harga patokan `FishPriceReference`, sampel `Fish`, dan impor CSV/template.
- **`regions`**: Wilayah Pengelolaan Perikanan (`FishingArea` / WPP NRI), ekspor template CSV/Excel (`.xlsx`), dan impor massal WPP.
- **`catches`**: Pelaporan `FishCatch` & `CatchDetail`, kalkulator tarif PNBP **PP No. 85/2021** (`Tariff`), peramalan PNBP ensemble 4 model, impor CSV tangkapan (termasuk mode `dry_run`), dan 5 endpoint ringkasan dashboard per peran.
- **`blockchain`**: Rantai blok lokal (`BlockchainBlock`, `FishCatchTransaction`, `BlockchainConfig`) dengan Proof-of-Work SHA-256 dan verifikasi keutuhan rantai.
- **`iot_scales`**: Registrasi `SmartScale`, ingesti data sensor dengan deteksi anomali lonjakan (`> 3.000 kg` dalam `< 3 detik`), streaming real-time WebSocket (Channels/Redis) dan SSE legacy, konversi pembacaan menjadi tangkapan tersegel blockchain, serta ekspor CSV.

### 1.4 Fitur Simulasi / Stub Lokal (**`"perlu verifikasi"`**)
Beberapa komponen di repositori aktif masih berjalan secara lokal atau belum tersambung penuh antar-lapisan:
1. **`TariffConfigTab.tsx` (`fishpro`)** — `"perlu verifikasi"`: Pengaturan batas GT dan tarif PNBP pada tab ini hanya mengubah state React lokal tanpa panggilan API. Backend memiliki model `catches_tariff`, tetapi belum mengekspos endpoint REST CRUD tarif.
2. **Permohonan Mutasi WPP di `WppPotentialCard.tsx` (`fishpro`)** — `"perlu verifikasi"`: Tombol pengajuan pindah WPP untuk `owner`/`captain` menyimulasikan pengiriman ke regulator menggunakan `setTimeout(800)` tanpa endpoint backend.
3. **Alur Reset Password (`/reset-password`)** — `"perlu verifikasi"`: Rute aktif `/reset-password` merender `AuthResetPasswordSection.tsx` yang hanya menjalankan simulasi `setTimeout(800)`. Hook OTP riil (`useResetPassword.ts`) menempel pada `ResetPasswordPage.tsx` yang tidak dirutekan di `App.tsx`. Di sisi backend, tiga endpoint OTP cache sudah tersedia (`/api/auth/reset-password/request|verify|confirm/`), namun belum memiliki integrasi pengirim email/SMTP atau gateway WhatsApp untuk mengirim kode OTP ke pengguna.

---

## 2. Arsitektur Sistem

### 2.1 Arsitektur Frontend Web (`fishpro`)
Frontend dibangun sebagai **Single-Page Application (SPA) Client-Side Rendering (CSR)** menggunakan React 19, Vite 8, dan React Router 7. Seluruh halaman dipecah dengan `React.lazy` dan `Suspense` serta dibungkus ke dalam *vendor/shared chunks* di `vite.config.ts`.

Pengambilan data tidak memakai pustaka pihak ketiga seperti Redux atau TanStack Query, melainkan mengandalkan:
- **`apiClient` (`src/services/api.ts`)**: Pembungkus native `fetch` dengan cache **SWR (Stale-While-Revalidate)** di memori (`DEFAULT_MAX_AGE = 15s`, `DEFAULT_STALE_AGE = 120s`), deduplikasi request `GET` paralel (`inFlightRequests`), invalidasi cache otomatis pada setiap mutasi non-`GET`, dan penangan global `401 Unauthorized` (bersihkan `localStorage` lalu redirect ke `/login`).
- **Real-Time IoT**: Koneksi `WebSocket` ke `/ws/scales/{device_id|all}/` dengan mekanisme fallback HTTP polling (`2,5s` saat tab aktif, `5s` saat tab tersembunyi).
- **Layanan Eksternal**: OpenStreetMap dan ArcGIS World Imagery untuk layer peta Leaflet (`WppMapViewer.tsx`), CDN `unpkg.com` untuk aset ikon marker Leaflet, serta BigDataCloud (`api.bigdatacloud.net`) untuk reverse geocoding dan estimasi koordinat berbasis IP saat GPS perangkat tidak tersedia.

### 2.2 Arsitektur Backend API (`fco-b`)
Backend mengusung pola **Modular Monolith** dengan **Clean Architecture 4 Lapisan** (`Presentation → Application → Domain ← Infrastructure`) pada 8 modul utama (`authentication`, `owners`, `ships`, `fish`, `regions`, `catches`, `blockchain`, `iot_scales`), sementara `admin_module` memakai struktur Django standar.

Titik masuk produksi dijalankan di atas **Daphne ASGI** (`fco_project/asgi.py`):
- **HTTP** diarahkan ke aplikasi ASGI Django melalui 9 lapis middleware (`SecurityMiddleware` → `WhiteNoiseMiddleware` → `SessionMiddleware` → `CorsMiddleware` → `CommonMiddleware` → `CsrfViewMiddleware` → `AuthenticationMiddleware` → `MessageMiddleware` → `XFrameOptionsMiddleware`).
- **WebSocket** melewati `AllowedHostsOriginValidator` → `AuthMiddlewareStack` → `URLRouter` (`iot_scales/consumers.py`).
- **Pesan Real-Time & Komputasi**: Siaran timbangan dipublikasikan ganda ke **Redis Channel Layer** (`channels_redis`, fallback `InMemoryChannelLayer` saat `DISABLE_REDIS`/`USE_REDIS=False`) untuk WebSocket dan ke **`ScaleEventBus`** in-memory (`queue.Queue`) untuk SSE legacy. Tidak ada worker antrean eksternal (Celery/RQ); pelatihan LSTM, optimasi NSGA-III, ensemble PNBP, dan penambangan blok PoW dieksekusi sinkron dalam siklus HTTP request atau signal `post_save`.

### 2.3 Diagram Arsitektur Sistem

```mermaid
flowchart TB
    subgraph Client["Browser Client (SPA CSR)"]
        UI["React 19 + Router 7<br/>5 Portal Peran + Auth"]
        SWR["apiClient (fetch + SWR Cache)<br/>& Zod Validation"]
        WSClient["WebSocket Client<br/>+ Polling Fallback"]
        MapGeo["Leaflet Map &<br/>Geolocation Helper"]
    end

    subgraph Ext["Layanan Eksternal"]
        Tiles["OSM / ArcGIS Tiles<br/>& unpkg Leaflet CDN"]
        GeoAPI["BigDataCloud<br/>Reverse Geocode & IP"]
    end

    subgraph Edge["Web & Reverse Proxy"]
        Nginx["Nginx Alpine (:3000 -> :80)<br/>Static Assets, SPA Fallback & CSP"]
    end

    subgraph Backend["Backend Modular Monolith (Daphne ASGI :8000)"]
        ASGI["ProtocolTypeRouter<br/>(HTTP & WebSocket)"]
        MW["9-Layer Middleware<br/>CORS, Security, WhiteNoise"]
        Pres["Presentation Layer<br/>DRF ViewSets, Serializers, WS Consumer"]
        AppL["Application Layer<br/>Auth, Quota, PNBP, IoT, Blockchain Services"]
        DomL["Domain Layer<br/>PP 85/2021 Rules, Quota Policy, PoW Rules"]
        InfraL["Infrastructure Layer<br/>ORM, LSTM+NSGA-III, 4-Model PNBP, ScaleEventBus"]
    end

    subgraph Data["Data & Messaging"]
        DB[("PostgreSQL (Prod)<br/>SQLite3 (Dev)")]
        Redis[("Redis Channel Layer<br/>(Pub/Sub WS)")]
        FS["Local Filesystem<br/>(staticfiles & pnbp_predictions.json)"]
    end

    IoT["IoT Smart Scale<br/>(X-Device-Token)"]

    UI --> SWR
    UI --> WSClient
    UI --> MapGeo
    MapGeo --> Tiles
    MapGeo --> GeoAPI

    UI --> Nginx
    SWR -->|HTTPS REST JSON| ASGI
    WSClient -->|WSS /ws/scales/| ASGI
    IoT -->|POST /api/iot/receive-weight/| ASGI

    ASGI --> MW --> Pres --> AppL
    AppL --> DomL
    AppL --> InfraL
    InfraL --> DB
    InfraL --> Redis
    InfraL --> FS
    Redis --> Pres
```

---

## 3. Teknologi

### 3.1 Frontend Web (`fishpro` — Terverifikasi dari `package.json` & Konfigurasi Build)

| Kategori | Teknologi | Versi (`package.json`) | Peran di Aplikasi |
|---|---|---|---|
| **Core UI & Routing** | React, React DOM, React Router DOM | `^19.2.8`, `^19.2.8`, `^7.18.4` | Rendering SPA CSR dan pemetaan rute 5 portal peran |
| **Bahasa** | TypeScript | `~6.0.2` | Pengetikan statis (`target: es2023`, `react-jsx`) |
| **Build & Compiler** | Vite, `@vitejs/plugin-react`, `babel-plugin-react-compiler`, `@rolldown/plugin-babel` | `^8.3.0`, `^6.1.1`, `^1.0.0`, `^0.2.3` | Bundler produksi, pemisahan chunk manual, React Compiler |
| **Styling & Tipografi** | Tailwind CSS, `@tailwindcss/vite`, `@fontsource-variable/plus-jakarta-sans` | `^4.3.3`, `^4.3.3`, `^5.3.0` | Utilitas CSS v4 (`@custom-variant dark`) & font lokal |
| **Animasi & UX** | Framer Motion, Lenis, Lucide React | `^14.1.0`, `^1.3.28`, `^1.54.0` | Transisi halaman, smooth scrolling, dan ikon antarmuka |
| **Peta & Validasi** | Leaflet, `@types/leaflet`, Zod | `^1.9.4`, `^1.9.22`, `^4.6.7` | Peta interaktif 11 WPPNRI & validasi skema form/wizard |
| **Kualitas & Uji** | ESLint, `typescript-eslint`, Prettier, Node native strip-types | `^10.10.0`, `^8.69.0`, `^3.9.10` | Linting, pemformatan, serta unit test `src/utils/selfcheck.ts` |

### 3.2 Backend API (`fco-b` — Stack Runtime Aktif)

| Kategori | Teknologi | Versi (`requirements.txt` / Runtime) | Peran di Sistem |
|---|---|---|---|
| **Runtime** | Python (CPython) | `3.11-slim` (Docker) / `3.12` (`.venv` lokal) | Runtime eksekusi aplikasi |
| **Framework & API** | Django, Django REST Framework | `5.2.19`, `3.18.3` | ORM, routing, serializer, pagination, dan throttling |
| **ASGI & Real-time** | Daphne, Django Channels, `channels-redis`, `redis`, `asgiref` | `>=4.1.0`, `>=4.1.0`, `>=4.2.0`, `>=5.0.0`, `3.13.0` | Server HTTP/WebSocket asinkron dan pub/sub timbangan IoT |
| **Basis Data** | PostgreSQL (`psycopg2-binary`), SQLite3 | `>=2.9.9` (driver), bawaan Python | Penyimpanan transaksional produksi (`DB_*`) & pengembangan |
| **Autentikasi & Docs** | DRF `TokenAuthentication` + `RefreshToken` kustom, `drf-spectacular` | Bawaan DRF `3.18.3`, `0.28.0` | Token otentikasi + rotasi refresh token & OpenAPI/Swagger UI |
| **Middleware Web** | `django-cors-headers`, `whitenoise` | `4.8.0`, `>=6.6.0` | Kebijakan CORS & penyajian file statis terkompresi |
| **ML & Optimasi** | `numpy`, `platypus-opt`, `scikit-learn`, `statsmodels`, `pandas` | `2.3.2`, `1.4.0`, `1.5.2`, `0.14.4`, `2.2.3` | LSTM from-scratch (NumPy), NSGA-III, Linear/MLP/ARIMA PNBP |
| **Dokumen & Uji** | `xlsxwriter`, `openpyxl`, `django.test` | `3.2.8`, `3.1.5`, bawaan Django | Ekspor template `.xlsx`/CSV dan `TestCase` unit/integrasi |

### 3.3 Dependensi di `requirements.txt` yang Tidak Aktif di Kode Aplikasi
Pemeriksaan `grep` pada modul aplikasi aktif `fco-b` menunjukkan paket berikut tercantum di `requirements.txt` (dan/atau `Dockerfile`), namun **tidak dipakai pada jalur eksekusi API produksi**:
- `djangorestframework_simplejwt==5.5.1` dan `PyJWT==2.15.1` — autentikasi aktif menggunakan DRF `TokenAuthentication` + tabel `authentication_refreshtoken`, bukan JWT.
- `PyMySQL==1.1.2` — mesin database aktif hanya PostgreSQL (`psycopg2-binary`) dan SQLite3.
- `torch==2.15.0` — hanya diimpor di skrip eksperimen `scripts/fco2.py`; modul prediksi produksi memakai LSTM NumPy di `ships/infrastructure/ml/lstm_network.py`.
- `matplotlib==3.9.2`, `django-import-export==4.3.3`, dan `gunicorn>=21.2.0` — tidak diimpor oleh view/service aktif (`Dockerfile` memakai `daphne`).

---

## 4. Desain Database

### 4.1 Entity Relationship Diagram (Backend `fco-b`)
Skema berikut mencakup seluruh **23 tabel model kustom** dari 9 aplikasi Django ditambah tabel **`authtoken_token`** bawaan DRF (diverifikasi dari `*/models.py` dan DDL `db.sqlite3`):

```mermaid
erDiagram
    owners_owner {
        bigint id PK
        varchar full_name
        varchar owner_type
        text contact_info
        varchar email
        varchar phone
        text address
        datetime created_at
        datetime updated_at
    }

    owners_customuser {
        bigint id PK
        varchar username UK
        varchar password
        varchar email
        varchar role
        bigint owner_id FK "UNIQUE nullable"
        bool is_active
        bool is_staff
        bool is_superuser
    }

    owners_captain {
        bigint id PK
        varchar full_name
        varchar license_number UK
        bigint owner_id FK
        bigint user_id FK "UNIQUE nullable"
        date date_of_birth
        varchar email
        varchar phone
        int years_of_experience
    }

    authentication_refreshtoken {
        bigint id PK
        bigint user_id FK
        varchar token UK
        datetime created_at
        datetime expires_at
        bool is_revoked
    }

    authtoken_token {
        varchar key PK
        bigint user_id FK "UNIQUE"
        datetime created
    }

    admin_module_adminprofile {
        bigint id PK
        bigint user_id FK "UNIQUE"
        varchar full_name
        varchar email
        varchar phone
        varchar department
        varchar position
        bool is_active
    }

    admin_module_role {
        bigint id PK
        varchar name UK
        text description
        datetime created_at
    }

    admin_module_userrole {
        bigint id PK
        bigint user_id FK "UK_user_role"
        bigint role_id FK "UK_user_role"
        datetime assigned_at
    }

    admin_module_menu {
        bigint id PK
        varchar name
        varchar url
        varchar icon
        bigint parent_id FK "nullable self"
        int order
        bool is_active
    }

    admin_module_rolemenu {
        bigint id PK
        bigint role_id FK "UK_role_menu"
        bigint menu_id FK "UK_role_menu"
        bool can_view
        bool can_create
        bool can_edit
        bool can_delete
    }

    ships_ship {
        bigint id PK
        varchar name
        varchar registration_number UK
        bigint owner_id FK "nullable"
        bigint captain_id FK "nullable"
        decimal length
        decimal width
        decimal gross_tonnage
        int year_built
        varchar home_port
        bool active
    }

    ships_quota {
        bigint id PK
        bigint ship_id FK "UK_ship_year"
        int year "UK_ship_year"
        decimal quota
        decimal remaining_quota
        bool is_active
    }

    fish_fishspecies {
        bigint id PK
        varchar name UK
        varchar scientific_name
        text description
    }

    fish_fishpricereference {
        bigint id PK
        bigint fish_species_id FK "UNIQUE"
        decimal price_per_kg
        date effective_date
        bool is_active
    }

    fish_fish {
        bigint id PK
        bigint species_id FK
        varchar name
        decimal weight
        text notes
    }

    regions_fishingarea {
        bigint id PK
        varchar nama
        varchar code UK
        text deskripsi
    }

    catches_fishcatch {
        bigint id PK
        bigint ship_id FK
        date catch_date
        varchar catch_type
        decimal location_latitude
        decimal location_longitude
        text description
    }

    catches_tariff {
        bigint id PK
        varchar name UK
        decimal gt_threshold
        decimal rate_small
        decimal rate_large
        bool is_active
        date effective_date
    }

    catches_catchdetail {
        bigint id PK
        bigint fish_catch_id FK
        bigint fish_species_id FK
        bigint wpp_id FK "nullable"
        decimal quantity
        varchar unit
        decimal value
        decimal tarif_index
        decimal pnkp
        decimal pnbp
    }

    blockchain_blockchainblock {
        int index PK
        datetime timestamp
        text data
        varchar previous_hash
        varchar hash UK
        int nonce
    }

    blockchain_fishcatchtransaction {
        bigint id PK
        bigint fish_catch_id FK
        int block_id FK
        bigint quota_id FK "nullable"
        varchar ship_registration_number
        varchar fishing_area_code
        varchar fish_species_code
        varchar fish_name
        decimal quantity
        varchar unit
        date catch_date
        decimal tarif_index
        decimal pnkp
        decimal pnbp
    }

    blockchain_blockchainconfig {
        bigint id PK
        varchar name UK
        text value
        text description
    }

    iot_scales_smartscale {
        bigint id PK
        varchar device_id UK
        varchar name
        varchar port_name
        varchar api_key
        bool is_active
        datetime last_seen
    }

    iot_scales_scalereading {
        uuid id PK
        bigint scale_id FK "nullable"
        varchar device_id
        decimal weight
        varchar unit
        decimal tare
        bool is_stable
        varchar status
        varchar session_id
        bigint fish_catch_id FK "nullable"
        bigint catch_detail_id FK "nullable"
        datetime created_at
    }

    owners_owner ||--o| owners_customuser : "user"
    owners_owner ||--o{ owners_captain : "captains"
    owners_customuser ||--o| owners_captain : "captain"
    owners_customuser ||--o| admin_module_adminprofile : "admin_profile"
    owners_customuser ||--o{ authentication_refreshtoken : "refresh_tokens"
    owners_customuser ||--o| authtoken_token : "auth_token"
    owners_customuser ||--o{ admin_module_userrole : "user_roles"
    admin_module_role ||--o{ admin_module_userrole : "assigned_users"
    admin_module_role ||--o{ admin_module_rolemenu : "role_menus"
    admin_module_menu ||--o{ admin_module_rolemenu : "menu_roles"
    admin_module_menu ||--o{ admin_module_menu : "children"
    owners_owner ||--o{ ships_ship : "ships"
    owners_captain ||--o{ ships_ship : "operated_ships"
    ships_ship ||--o{ ships_quota : "quotas"
    ships_ship ||--o{ catches_fishcatch : "catch_reports"
    catches_fishcatch ||--o{ catches_catchdetail : "catch_details"
    fish_fishspecies ||--o{ catches_catchdetail : "species"
    regions_fishingarea ||--o{ catches_catchdetail : "wpp"
    fish_fishspecies ||--o| fish_fishpricereference : "price_reference"
    fish_fishspecies ||--o{ fish_fish : "individual_fish"
    catches_fishcatch ||--o{ blockchain_fishcatchtransaction : "blockchain_txs"
    blockchain_blockchainblock ||--o{ blockchain_fishcatchtransaction : "transactions"
    ships_quota ||--o{ blockchain_fishcatchtransaction : "quota_txs"
    iot_scales_smartscale ||--o{ iot_scales_scalereading : "readings"
    catches_fishcatch ||--o{ iot_scales_scalereading : "linked_catch"
    catches_catchdetail ||--o{ iot_scales_scalereading : "linked_detail"
```

*Catatan tabel pendukung Django*: `admin_module_role` juga memiliki relasi many-to-many ke `auth_permission` melalui tabel join `admin_module_role_permissions`. Tabel bawaan Django lainnya (`django_session`, `django_migrations`, `django_content_type`, `auth_group`, `django_admin_log`) dikelola otomatis oleh framework.

### 4.2 Pemetaan DTO Frontend & Penyimpanan Browser (`fishpro`)
- **DTO & Skema Validasi (`src/services/*/types.ts`, `src/utils/schemas.ts`)**: Antarmuka TypeScript pada FE (`Owner`, `Captain`, `Ship`, `QuotaInfo`, `FishSpecies`, `Fish`, `FishingArea`, `FishCatch`, `CatchDetail`, `SmartScale`, `ScaleReading`, `BlockchainBlock`, `FishCatchTransaction`, `Role`, `Menu`, `RoleMenu`, `AdminUser`) umumnya memetakan 1:1 ke serializer BE, dengan satu perbedaan teridentifikasi: FE `QuotaInfo` mengharapkan `used_quota`, sedangkan tabel `ships_quota` hanya menyimpan `quota` dan `remaining_quota` (`"perlu verifikasi"`). Data mutasi WPP dan konfigurasi tarif di `TariffConfigTab` hanya hidup di memori state React (`"perlu verifikasi"`).
- **Penyimpanan `localStorage`**: FE menyimpan `token`, `auth_token`, `refresh_token`, `user_as`, dan `user` (objek JSON termasuk `menus`), serta preferensi UI `fco-theme`, `fco-staff-sidebar-open`, `fco-regulator-sidebar-open`, `fco-owner-sidebar-open`, dan `fco-captain-sidebar-open`. Tidak ada penggunaan `sessionStorage` atau `document.cookie`.

---

## 5. Daftar API

Seluruh endpoint `/api/*` mewajibkan header `Authorization: Token <key>` kecuali yang bertanda `AllowAny` atau `DEBUG=True`. Kolom **Status FE** membedakan endpoint yang aktif dipanggil UI `fishpro` vs yang baru didefinisikan di backend/konstanta FE.

### 5.1 Root & Dokumentasi OpenAPI
| Method | Path | Auth / Role | Fungsi | Status FE |
|---|---|---|---|---|
| `GET` | `/` | `AllowAny` | Redirect ke `/api/docs/` (`DEBUG=True`) atau `{"status":"ok"}` (`DEBUG=False`) | BE only |
| `ALL` | `/admin/` | Session Staff | Antarmuka Django Admin | BE only |
| `GET` | `/api/schema/` | `DEBUG=True` | Skema OpenAPI (`drf-spectacular`) | Konstanta `API_ENDPOINTS.DOCS` |
| `GET` | `/api/docs/` | `DEBUG=True` | Antarmuka Swagger UI | Konstanta `API_ENDPOINTS.DOCS` |
| `GET` | `/api/docs/redoc/` | `DEBUG=True` | Dokumentasi ReDoc | Konstanta `API_ENDPOINTS.DOCS` |

### 5.2 Autentikasi (`/api/auth/`)
| Method | Path | Auth / Role | Fungsi | Status FE |
|---|---|---|---|---|
| `POST` | `/api/auth/login/` | `AllowAny` (`auth_login` 5/min) | Login via username atau no. registrasi kapal; kembalikan token, profil & `menus` | **Aktif** (`AuthLoginSection`) |
| `POST` | `/api/auth/register/` | `AllowAny` | Registrasi mandiri khusus peran `owner` / `captain` | **Aktif** (`AuthRegisterWizardSection`) |
| `POST` | `/api/auth/logout/` | `IsAuthenticated` | Hapus DRF `Token` dan cabut seluruh `RefreshToken` user | **Aktif** (`*Sidebar`, `useLogout`) |
| `POST` | `/api/auth/refresh/` | `AllowAny` | Rotasi `refresh_token` & terbitkan token baru | Belum dipakai (`authService.ts` — `"perlu verifikasi"`) |
| `POST` | `/api/auth/reset-password/request/` | `AllowAny` (`auth_otp` 5/min) | Bangkitkan OTP 6 digit di cache (`timeout=900s`) | Hanya di hook unmounted `useResetPassword.ts` (`"perlu verifikasi"`) |
| `POST` | `/api/auth/reset-password/verify/` | `AllowAny` (`auth_otp` 5/min) | Verifikasi OTP (maks 5 gagal) & terbitkan `reset_token` | Hanya di hook unmounted (`"perlu verifikasi"`) |
| `POST` | `/api/auth/reset-password/confirm/` | `AllowAny` (`auth_otp` 5/min) | Ubah kata sandi via `reset_token` atau `otp` + cabut token lama | Hanya di hook unmounted (`"perlu verifikasi"`) |
| `POST` | `/api/auth/reset-password/` | `AllowAny` (`auth_otp` 5/min) | Alias `confirm` | Hanya konstanta `API_ENDPOINTS` (`"perlu verifikasi"`) |

### 5.3 Pemilik & Nahkoda (`/api/owners/`)
| Method | Path | Auth / Role | Fungsi | Status FE |
|---|---|---|---|---|
| `GET, POST` | `/api/owners/owners/` | `IsOwnerOrAdmin` | Daftar pemilik (terfilter milik sendiri utk `owner`, `?search=`) / tambah pemilik | **Aktif** (`OwnersTab`, `useShipWizard`) |
| `GET, PUT, PATCH, DELETE` | `/api/owners/owners/{id}/` | `IsOwnerOrAdmin` | Detail, ubah, hapus pemilik (DELETE hanya admin/regulator) | **Aktif** (`OwnersTab`) |
| `GET, POST` | `/api/owners/captains/` | `IsCaptainOwnerOrAdmin` | Daftar/tambah nahkoda (`?owner_id=&search=`) | **Aktif** (`useCaptainsManager`, `owner/CaptainsPage`) |
| `GET, PUT, PATCH, DELETE` | `/api/owners/captains/{id}/` | `IsCaptainOwnerOrAdmin` | Detail, ubah, hapus nahkoda | **Aktif** (`useCaptainsManager`, `owner/CaptainsPage`) |

### 5.4 Kapal & Kuota (`/api/ships/`)
| Method | Path | Auth / Role | Fungsi | Status FE |
|---|---|---|---|---|
| `GET, POST` | `/api/ships/ships/` | `IsShipOwnerOrAdmin` | Daftar & tambah kapal (beserta `current_year_quota`) | **Aktif** (`useAdminShips`, `useFleetManager`, `useQuotaAudit`) |
| `GET, PUT, PATCH, DELETE` | `/api/ships/ships/{id}/` | `IsShipOwnerOrAdmin` | Detail, ubah, hapus kapal (`captain` hanya `SAFE_METHODS`) | **Aktif** (`useAdminShips`, `useFleetManager`, `MyShipPage`) |
| `GET` | `/api/ships/ships/by_owner/` | `IsAuthenticated` | Ambil kapal berdasarkan `?owner_id=` (hanya pemilik/admin) | **Aktif** (`shipsService.getFleetForOwner`) |
| `GET` | `/api/ships/ships/by_captain/` | `IsAuthenticated` | Ambil kapal berdasarkan `?captain_id=` | Didefinisikan di `shipsService.ts`, tidak dipanggil UI (`"perlu verifikasi"`) |
| `GET` | `/api/ships/ships/{id}/catch_reports/` | `IsShipOwnerOrAdmin` | Daftar `FishCatch` untuk kapal `{id}` | BE only (`"perlu verifikasi"`) |
| `GET` | `/api/ships/ships/download_template/` | `AllowAny` | Unduh CSV template impor kapal | BE only (`"perlu verifikasi"`) |
| `POST` | `/api/ships/ships/import_ships/` | `IsAuthenticated` | Impor CSV kapal (`clear_existing` khusus admin/superadmin) | BE only (`"perlu verifikasi"`) |
| `GET` | `/api/ships/check-ship/` | `AllowAny` | Cek ketersediaan kapal via `?registration_number=` | Didefinisikan di `shipsService.ts`, tidak dipanggil UI (`"perlu verifikasi"`) |
| `GET` | `/api/ships/ai-recommendations/` | `IsAuthenticated` | Peringkat kapal terbaik AI berdasarkan efisiensi berat/GT & trip | Didefinisikan di `shipsService.ts`, tidak dipanggil UI (`"perlu verifikasi"`) |
| `POST` | `/api/ships/predict-quota/` | `IsAuthenticated` | Prediksi kuota 6–12 bulan dengan LSTM + NSGA-III | **Aktif** (`usePredictQuotaTab`, `useQuotaAudit`) |
| `POST` | `/api/ships/regulator/manual-quota/` | `regulator` / `admin` / `superuser` | Penetapan kuota tahunan kapal secara manual | **Aktif** (`RegulatorDashboard`, `useQuotaAudit`, `useShipQuota`) |

### 5.5 Ikan, Spesies & Wilayah WPP (`/api/fish/`, `/api/regions/`)
| Method | Path | Auth / Role | Fungsi | Status FE |
|---|---|---|---|---|
| `GET, POST, PUT, PATCH, DELETE` | `/api/fish/fish-species/` & `/{id}/` | `IsAdminOrRegulatorOrReadOnly` | CRUD katalog spesies ikan (GET terbuka) | **Aktif** (`useSpeciesList`, `useCatchWizard`, `useIotScales`) |
| `POST` | `/api/fish/fish-species/import_species/` | `IsAdminOrRegulatorOrReadOnly` | Impor CSV massal spesies ikan | **Aktif** (`useSpeciesList`) |
| `GET` | `/api/fish/fish-species/download_template/` | `AllowAny` | Unduh template CSV spesies | **Aktif** (`SpeciesListTab`) |
| `GET` | `/api/fish/fish-species/download_fish_template/` | `AllowAny` | Unduh template CSV sampel ikan | **Aktif** (`FishListTab`) |
| `GET, POST, PUT, PATCH, DELETE` | `/api/fish/fish/` & `/{id}/` | `IsAuthenticated` + `IsAdminOrRegulatorOrReadOnly` | CRUD data sampel ikan individu | **Aktif** (`useFishList`) |
| `POST` | `/api/fish/fish/import_fish/` | `IsAdminOrRegulatorOrReadOnly` | Impor CSV sampel ikan | **Aktif** (`useFishList`) |
| `GET, POST, PUT, PATCH, DELETE` | `/api/regions/fishing-areas/` & `/{id}/` | `IsAdminOrRegulatorOrReadOnly` | CRUD wilayah WPP NRI (terurut `code`, GET terbuka) | **Aktif** (`useAreasManager`, `useCatchWizard`, `WppBarChart`) |
| `GET` | `/api/regions/fishing-areas/download_template/` | `AllowAny` | Unduh template CSV / Excel (`?type=excel`) WPP | **Aktif** (`AreasPage` via `TemplateDropdown`) |
| `POST` | `/api/regions/fishing-areas/import_areas/` | `IsAdminOrRegulatorOrReadOnly` | Impor CSV wilayah penangkapan | **Aktif** (`useAreasManager`) |

### 5.6 Tangkapan, PNBP & Dashboard (`/api/catches/`, `/api/dashboard/`)
| Method | Path | Auth / Role | Fungsi | Status FE |
|---|---|---|---|---|
| `GET, POST, PUT, PATCH, DELETE` | `/api/catches/fish-catches/` & `/{id}/` | `IsCatchOwnerOrAdmin` | CRUD header laporan tangkapan (`ship` diisi `registration_number`) | **Aktif** (`useCatchesManager`, `MyCatchesPage`, `OwnerDashboard`) |
| `GET, POST, PUT, PATCH, DELETE` | `/api/catches/catch-details/` & `/{id}/` | `IsCatchOwnerOrAdmin` | CRUD detail tangkapan terpisah | Didefinisikan di `catchesService.ts`, tidak dipanggil UI (`"perlu verifikasi"`) |
| `GET, POST, PUT, PATCH, DELETE` | `/api/catches/fish-catches-with-details/` & `/{id}/` | `IsCatchOwnerOrAdmin` | Simpan tangkapan + nested details + potong kuota + PNBP + IoT + blockchain | **Aktif** (`useCatchesManager`, `useCaptainDashboard`) |
| `POST` | `/api/catches/fish-catches-with-details/import_csv/` | `IsCatchOwnerOrAdmin` | Impor massal laporan tangkapan (mendukung `dry_run`; alias `/fish-catches/import_csv/`) | **Aktif** (`useCatchesManager`) |
| `GET` | `/api/catches/fish-catches-with-details/download_template/` | `AllowAny` | Unduh `catch_data_import_template.csv` (alias `/fish-catches/download_template/`) | **Aktif** (`CatchesPage`) |
| `POST` | `/api/catches/pnbp/predict/` | `IsAuthenticated` | Jalankan peramalan PNBP ensemble 4 model | **Aktif** (`PnbpAiPipelineTab`) |
| `GET` | `/api/catches/pnbp/latest-predictions/` | `IsAuthenticated` | Ambil hasil prediksi PNBP tersimpan (`pnbp_predictions.json`) | **Aktif** (`PnbpAiPipelineTab`) |
| `GET` | `/api/catches/pnbp/history/` | `IsAuthenticated` | Data historis PNBP dari `CatchDetail` | Didefinisikan di `pnbpService.ts`, tidak dipanggil UI (`"perlu verifikasi"`) |
| `GET` | `/api/catches/charts/unified/` | `IsAuthenticated` | Data terpadu historis PNBP, prediksi, kuota & ringkasan | **Aktif** (`RegulatorDashboard`, `PnbpChart`, `PnbpPredictionBars`) |
| `GET` | `/api/dashboard/admin/` | `admin` / `superadmin` | KPI nasional, grafik PNBP, distribusi WPP, 5 kuota kritis, status blockchain | **Aktif** (`SuperAdminDashboard`, `StaffDashboard`) |
| `GET` | `/api/dashboard/regulator/` | `regulator` / `admin` / `superadmin` | KPI kepatuhan kuota, `vessels_radar`, status IoT & blockchain | **Aktif** (`RegulatorDashboard`) |
| `GET` | `/api/dashboard/owner/` | `owner` / `admin` / `superadmin` | KPI armada, daftar kapal, pendaratan terbaru & top 5 WPP | **Aktif** (`OwnerDashboard`) |
| `GET` | `/api/dashboard/captain/` | `captain` / `admin` / `superadmin` | Info kapal, kuota, tangkapan terakhir & status segel blockchain | **Aktif** (`useCaptainDashboard`) |
| `GET` | `/api/dashboard/wpp-potential/` | `IsAuthenticated` | Pemeringkatan seluruh zona WPP dari data tangkapan riil | **Aktif** (`SuperAdminDashboard`, `WppPotentialCard`) |

### 5.7 RBAC Admin, Blockchain & IoT Smart Scale (`/api/admin/`, `/api/blockchain/`, `/api/iot/`, `/ws/scales/`)
| Method / Protokol | Path | Auth / Role | Fungsi | Status FE |
|---|---|---|---|---|
| `GET, POST, PUT, PATCH, DELETE` | `/api/admin/roles/` & `/{id}/` | `IsAdminRole` | CRUD `Role` + `permissions_ids` | **Aktif** (`RolesTab`, `RoleMenusTab`, `AdminUsersTab`) |
| `POST` | `/api/admin/roles/{id}/assign_permission/` | `IsAdminRole` | Tambah `permission_id` ke `Role` | Didefinisikan di `rolesService.ts`, tidak dipanggil UI (`"perlu verifikasi"`) |
| `GET, POST, PUT, PATCH, DELETE` | `/api/admin/user-roles/` & `/{id}/` | `IsAdminRole` | CRUD mapping `UserRole` | Didefinisikan di `rolesService.ts`, tidak dipanggil UI (`"perlu verifikasi"`) |
| `POST` | `/api/admin/user-roles/assign_role/` | `IsAdminRole` (`superadmin` butuh `IsSuperAdminRole`) | Tetapkan peran ke pengguna | BE only (`"perlu verifikasi"`) |
| `GET, POST, PUT, PATCH, DELETE` | `/api/admin/menus/` & `/{id}/` | `IsAdminRole` | CRUD menu hierarkis | **Aktif** (`MenusTab`, `RoleMenusTab`) |
| `GET, POST, PUT, PATCH, DELETE` | `/api/admin/role-menus/` & `/{id}/` | `IsAdminRole` | CRUD matriks `RoleMenu` | **Aktif** (`RoleMenusTab`) |
| `POST` | `/api/admin/role-menus/assign_menu/` | `IsAdminRole` | Atur izin `can_view`/`create`/`edit`/`delete` menu per peran | **Aktif** (`RoleMenusTab`) |
| `GET` | `/api/admin/admin-users/` & `/{id}/` | `IsAdminRole` | Daftar akun `admin` & `superadmin` | **Aktif** (`AdminUsersTab`) |
| `POST` | `/api/admin/admin-users/register/` | `IsAdminRole` (`IsSuperAdminRole` utk `superadmin`) | Buat akun staf/superadmin + `AdminProfile` | **Aktif** (`AdminUsersTab`) |
| `POST` | `/api/admin/admin-users/register_regulator/` | `IsAdminRole` (`user.role == 'admin'`) | Buat akun regulator + `AdminProfile` (catatan: blokir `superadmin` — `"perlu verifikasi"`) | **Aktif** (`AdminUsersTab`) |
| `GET` | `/api/blockchain/status/` | `IsAuthenticated` | Validasi seluruh rantai blok (`valid`, `block_count`, `transaction_count`) | **Aktif** (`useBlockchainViewer`, `VerifyBlockchainPage`, `BlockchainCard`) |
| `GET` | `/api/blockchain/transactions/` | `IsAuthenticated` | Daftar transaksi tangkapan beserta blok terkait | **Aktif** (`useBlockchainViewer`, `VerifyBlockchainPage`, `useCaptainDashboard`) |
| `GET` | `/api/blockchain/blocks/` | `IsAuthenticated` | Daftar seluruh blok terurut `index` | **Aktif** (`useBlockchainViewer`, `VerifyBlockchainPage`) |
| `GET, POST, PUT, PATCH, DELETE` | `/api/iot/devices/` & `/{id}/` | `IsIoTOperatorOrAdmin` | CRUD `SmartScale` (`api_key` hanya muncul penuh saat `POST`) | **Aktif** (`useIotDevices`, `useIotScales`, `StaffDashboard`) |
| `POST` | `/api/iot/receive-weight/` | `AllowAny` + `X-Device-Token` | Terima bobot timbangan dari perangkat keras / simulator | **Aktif** (`useIotScales` simulator & hardware) |
| `GET` | `/api/iot/latest/` | `IsIoTOperatorOrAdmin` | Ambil `ScaleReading` terbaru (`?device_id=&status=pending`) | **Aktif** (`useIotScales`) |
| `GET` | `/api/iot/readings/` | `IsIoTOperatorOrAdmin` | Riwayat pembacaan timbangan (`?limit=20`, maks 200) | **Aktif** (`useIotScales`, `useCatchWizard`, `SuperAdminDashboard`) |
| `POST` | `/api/iot/save-catch/` | `IsIoTOperatorOrAdmin` | Simpan pembacaan IoT menjadi laporan tangkapan + PNBP + blockchain | **Aktif** (`useIotScales`, `useCatchesManager`) |
| `GET` | `/api/iot/readings/export-csv/` | `IsIoTOperatorOrAdmin` | Ekspor riwayat timbangan CSV UTF-8 BOM | **Aktif** (`ScaleReadingsTable`) |
| `GET` | `/api/iot/stream/` | Manual token + operator check | Stream SSE legacy (`text/event-stream`) | Konstanta di `iotService.ts`, tidak dipanggil UI (`"perlu verifikasi"`) |
| `WS` | `/ws/scales/` & `/ws/scales/{device_id}/` | `AuthMiddlewareStack` / frame `auth` | Stream real-time JSON (`weight_update`, `weight_saved`, `ping`/`pong`) | **Aktif** (`useIotScales`) |

---

## 6. Alur Fitur Utama

### 6.1 Login, Resolusi Menu RBAC, Refresh & Logout
`AuthLoginSection` memvalidasi form via `loginSchema` (Zod) sebelum memanggil backend. Backend mendukung login memakai `username` maupun nomor registrasi kapal (`ShipNumberOrUsernameBackend`), menghitung `user_as` serta daftar `menus` RBAC. Pada FE, fungsi `refreshToken()` sudah tersedia di `authService.ts` namun belum dipanggil otomatis saat token kedaluwarsa (`"perlu verifikasi"`).

```mermaid
sequenceDiagram
    autonumber
    actor U as Pengguna
    participant FE as FishPro SPA
    participant BE as AuthViewSet & AuthService
    participant Cache as Django Cache
    participant DB as Database

    U->>FE: Isi kredensial & klik Masuk
    FE->>FE: Validasi loginSchema (Zod)
    FE->>BE: POST /api/auth/login/ (username/no. kapal, password)
    BE->>Cache: Cek lockout auth_login_fail_user (< 5)
    BE->>DB: Authenticate CustomUser / Ship.registration_number
    alt Kredensial Salah
        BE->>Cache: Increment counter gagal (TTL 900s)
        BE-->>FE: 400 Error & catat log security.audit
    else Valid
        BE->>Cache: Hapus counter gagal
        BE->>DB: get_or_create authtoken_token + buat RefreshToken (7 hari)
        BE->>DB: Query RoleMenu & Menu aktif sesuai peran
        BE-->>FE: 200 OK (token, refresh_token, user_as, roles, profile, menus)
        FE->>FE: Simpan ke localStorage & bersihkan URL via resolveSafeRedirect()
        FE-->>U: Arahkan ke portal peran (/admin, /staff, /regulator, /owner, /captain)
    end

    Note over FE,BE: Refresh Token (API siap, belum terhubung di UI FE - perlu verifikasi)
    FE->>BE: POST /api/auth/refresh/ (refresh_token)
    BE->>DB: Validasi tidak revoked/expired, hapus Token lama, buat Token & RefreshToken baru
    BE-->>FE: 200 OK (token, refresh_token)

    Note over U,DB: Logout
    U->>FE: Klik Keluar
    FE->>BE: POST /api/auth/logout/ (Authorization: Token)
    BE->>DB: Hapus authtoken_token & revoke semua RefreshToken
    BE-->>FE: 200 OK
    FE->>FE: Hapus localStorage & clearApiCache() -> redirect /login
```

### 6.2 Registrasi Mandiri Wizard 4 Langkah & Catatan Reset Password OTP
Registrasi mandiri hanya membuka peran `owner` dan `captain`. Untuk reset kata sandi, rute aktif `/reset-password` di FE saat ini hanya menjalankan simulasi lokal (`AuthResetPasswordSection.tsx`), sedangkan alur OTP 3 tahap di backend belum memiliki pengirim email/SMS (`"perlu verifikasi"`).

```mermaid
sequenceDiagram
    autonumber
    actor U as Calon Owner / Nahkoda
    participant FE as AuthRegisterWizard (4 Langkah)
    participant BE as AuthApplicationService
    participant DB as Database
    participant Cache as Django Cache

    U->>FE: Langkah 1-4 (Peran, Identitas, Akun, Info Kapal/Lisensi, Persetujuan)
    FE->>FE: Validasi registerStep1Schema & registerStep2Schema (Zod)
    FE->>BE: POST /api/auth/register/
    BE->>BE: Validasi role in (owner, captain) & password >= 8
    BE->>DB: transaction.atomic(): buat CustomUser + Owner atau Captain
    BE->>DB: Buat authtoken_token & RefreshToken
    BE-->>FE: 201 Created (token, user_as, profile)
    FE-->>U: Tampilkan toast sukses & alihkan ke /login

    Note over U,Cache: Alur Reset Password OTP (BE siap; rute aktif FE masih stub - perlu verifikasi)
    U->>FE: Buka /reset-password
    alt Rute Aktif FE (AuthResetPasswordSection)
        FE->>FE: Simulasi setTimeout(800) lokal (tidak panggil API)
    else Jalur OTP Backend (via hook unmounted useResetPassword)
        FE->>BE: POST /api/auth/reset-password/request/ (identifier)
        BE->>Cache: Simpan OTP 6 digit di pwd_reset_otp_user (900s, tanpa SMTP/WA)
        BE-->>FE: 200 OK (masked_email)
        FE->>BE: POST /api/auth/reset-password/verify/ (identifier, otp)
        BE->>Cache: Validasi secrets.compare_digest (maks 5 gagal) -> simpan pwd_reset_token
        BE-->>FE: 200 OK (reset_token)
        FE->>BE: POST /api/auth/reset-password/confirm/ (reset_token, new_password)
        BE->>DB: Update password & cabut semua Token/RefreshToken lama
        BE-->>FE: 200 OK
    end
```

### 6.3 Pelaporan Tangkapan Terpadu, Kuota, PNBP PP No. 85/2021 & Blockchain
Pelaporan tangkapan mendukung input manual lewat wizard 3 langkah (dilengkapi pengambilan koordinat GPS/IP BigDataCloud), penautan pembacaan timbangan IoT, pemotongan kuota otomatis, perhitungan PNBP, dan penyegelan ke rantai blok.

```mermaid
sequenceDiagram
    autonumber
    actor P as Nahkoda / Staf Pelabuhan
    participant FE as CatchWizard (3 Langkah)
    participant Geo as Browser GPS / BigDataCloud
    participant BE as FishCatchWithDetailsViewSet
    participant DB as PostgreSQL / SQLite
    participant BC as BlockchainService (SHA-256 PoW)

    P->>FE: Buka Wizard Lapor Tangkapan
    FE->>BE: Fetch paralel spesies, WPP & pending IoT readings
    FE->>Geo: resolveDeviceLocation() (GPS -> coarse -> IP BigDataCloud)
    Geo-->>FE: Koordinat lat/lon & label lokasi
    P->>FE: Isi Langkah 1-3 (Kapal, Jenis, Spesies, WPP, Berat) & Kirim
    FE->>BE: POST /api/catches/fish-catches-with-details/
    BE->>DB: Resolve Ship & buat record FishCatch
    BE->>DB: Normalisasi berat ke kg & kurangi Quota.remaining_quota
    alt Kuota Tidak Cukup
        BE-->>FE: 400 ValidationError
    else Kuota Cukup / Tanpa Batas
        loop Setiap item CatchDetail
            BE->>DB: Ambil Tariff aktif & FishPriceReference (fallback Rp 18.000/kg)
            BE->>BE: Hitung tarif_index (5% atau 10%), PNKP & PNBP (PP 85/2021)
            BE->>DB: Simpan CatchDetail (memicu signal post_save blockchain)
        end
        opt Jika ada scale_reading_id
            BE->>DB: Ubah ScaleReading.status = saved & broadcast WS/SSE
        end
        BE->>BC: record_catch_transaction(fish_catch) (mining nonce PoW)
        BC->>DB: Simpan BlockchainBlock & FishCatchTransaction
        BE-->>FE: 201 Created
        FE->>FE: clearApiCache() & segarkan tabel/dashboard
    end
```

*Catatan teknis (`"perlu verifikasi"`)*: Signal `post_save` pada `CatchDetail` (`blockchain/signals.py`) dan pemanggilan eksplisit `BlockchainApplicationService.record_catch_transaction()` di `FishCatchWithDetailsSerializer.create()` sama-sama mencatat transaksi ke blockchain dalam satu alur penyimpanan.

### 6.4 Penimbangan IoT Real-Time (Hardware → WebSocket/SSE → Simpan Tangkapan)
Perangkat timbangan mengirim data berat menggunakan token perangkat. Backend mendeteksi anomali lonjakan ekstrem (`> 3.000 kg` dalam `< 3 detik`), menyiarkan event melalui Redis Channels ke WebSocket (atau `ScaleEventBus` untuk SSE legacy), lalu operator dermaga mengonversi pembacaan menjadi tangkapan resmi.

```mermaid
sequenceDiagram
    autonumber
    participant HW as Timbangan IoT / Simulator
    participant BE as IoT Views & SmartScaleService
    participant Redis as Redis Channel Layer / EventBus
    participant FE as IotScalesPage (Operator)
    participant DB as Database & Blockchain

    FE->>BE: WS Connect /ws/scales/device_id/ + frame auth token
    Note over FE,BE: Jika WS terputus, FE fallback polling GET /api/iot/latest/ tiap 2,5s-5s
    HW->>BE: POST /api/iot/receive-weight/ (Header X-Device-Token, device_id, weight)
    BE->>DB: Verifikasi SmartScale aktif & secrets.compare_digest(api_key)
    BE->>BE: Cek selisih berat vs reading terakhir (<3s & >3000kg -> unstable)
    BE->>DB: Simpan ScaleReading (status=pending)
    BE->>Redis: group_send(scale_device_id & scale_all) + ScaleEventBus
    Redis-->>FE: Push event weight_update real-time
    BE-->>HW: 201 Created (reading_id, anomaly_warning)

    actor Op as Staf / Regulator
    Op->>FE: Pilih kapal, spesies & WPP lalu klik Simpan
    FE->>FE: Pre-check sisa kuota di sisi klien
    FE->>BE: POST /api/iot/save-catch/ (reading_id, ship_reg, species_id, wpp_id)
    BE->>DB: transaction.atomic(): get_or_create FishCatch, potong Quota, simpan CatchDetail + PNBP
    BE->>DB: Tandai ScaleReading.status = saved & segel ke Blockchain
    BE->>Redis: Broadcast event weight_saved
    Redis-->>FE: Perbarui tampilan status timbangan
    BE-->>FE: 201 Created (detail tangkapan, PNBP, sisa kuota)
```

### 6.5 Prediksi Kuota AI (LSTM + NSGA-III) & Penetapan Kuota Manual Regulator
Regulator atau pengelola armada memicu prediksi kuota berbasis data historis 36 bulan. Apabila riwayat tangkapan kapal kurang dari 7 bulan, modul `data_generator` mensintesis baseline musiman terlebih dahulu sebelum melatih jaringan LSTM NumPy dan mengoptimalkannya dengan NSGA-III (`platypus-opt`).

```mermaid
sequenceDiagram
    autonumber
    actor Reg as Regulator / Admin
    participant FE as PredictQuota / QuotaAudit UI
    participant BE as QuotaEndpoints & QuotaService
    participant ML as LSTM (NumPy) + NSGA-III (Platypus)
    participant DB as Database

    Reg->>FE: Pilih kapal, durasi (6-12 bln) & epoch_level (1-5)
    FE->>BE: POST /api/ships/predict-quota/
    BE->>DB: Agregasi CatchDetail bulanan kapal (36 bulan terakhir)
    alt Data Historis < 7 Bulan
        BE->>ML: synthesize_seasonal_baseline(ship)
    end
    BE->>ML: Latih LSTMQuotaPredictor & prediksi horizon bulan
    ML->>ML: Optimasi multi-objektif NSGA-III (tangkapan, ekologi, keadilan, risiko)
    ML-->>BE: Hasil prediksi, confidence & skor optimasi
    BE-->>FE: 200 OK (lstm_predictions, nsga_optimized, recommended_quota)
    FE-->>Reg: Tampilkan grafik perbandingan & rekomendasi kuota

    Reg->>FE: Klik Terapkan / Isi Kuota Manual Tahunan
    FE->>BE: POST /api/ships/regulator/manual-quota/ (ship_reg, year, quota_amount)
    BE->>BE: Verifikasi role in (regulator, admin) atau superuser
    BE->>DB: Update / buat record Quota tahunan kapal
    BE-->>FE: 200 OK
    FE->>FE: Segarkan tabel audit kuota kapal
```

### 6.6 Peramalan PNBP Ensemble 4 Model, Verifikasi Blockchain & Manajemen RBAC

```mermaid
sequenceDiagram
    autonumber
    actor SA as SuperAdmin / Regulator
    participant FE as QuotaPnbp / Blockchain / RolesUI
    participant BE as PNBP, Blockchain & Admin Views
    participant ML as Ensemble 4 Model AI
    participant DB as Database & File JSON

    Note over SA,DB: A. Peramalan PNBP Ensemble (Regresi 25%, MLP 35%, NSGA-III 25%, ARIMA 15%)
    SA->>FE: Buka Tab Prediksi PNBP & klik Jalankan Prediksi
    FE->>BE: GET /api/catches/pnbp/latest-predictions/
    BE->>DB: Baca data/samples/pnbp_predictions.json
    FE->>BE: POST /api/catches/pnbp/predict/ (use_database_data=true)
    BE->>DB: Muat historis CatchDetail
    BE->>ML: Jalankan LinearRegression, MLPRegressor, NSGA-III & ARIMA(1,1,1)
    ML-->>BE: Hasil normalisasi MinMaxScaler & rata-rata tertimbang
    BE-->>FE: 200 OK (data proyeksi 4 model)

    Note over SA,DB: B. Audit & Verifikasi Ledger Blockchain
    SA->>FE: Buka Explorer / Verify Blockchain
    FE->>BE: GET /api/blockchain/status/, /blocks/, /transactions/
    BE->>DB: Validasi hash & previous_hash berantai dari Genesis Block
    BE-->>FE: 200 OK (valid=true/false, daftar blok & transaksi)

    Note over SA,DB: C. Manajemen RBAC Dinamis (SuperAdmin)
    SA->>FE: Atur Peran, Menu & Matriks Izin di /admin/roles
    FE->>BE: POST /api/admin/role-menus/assign_menu/ (role_id, menu_id, CRUD flags)
    BE->>DB: Update tabel admin_module_rolemenu
    BE-->>FE: 200 OK (izin menu berlaku pada login berikutnya)
```

---

## 7. Infrastruktur / Deployment

### 7.1 Frontend Web (`fishpro`)
- **Container Multi-Stage (`Dockerfile`)**:
  1. Stage `build` (`node:20-alpine`): `npm ci` / `npm install`, menyuntikkan argumen build `VITE_API_BASE_URL` (default `https://api.fishpro.id`), lalu menjalankan `npm run build` (`tsc -b && vite build`) ke `/app/dist`.
  2. Stage runtime (`nginx:alpine`): Menyalin `/app/dist` ke `/usr/share/nginx/html`, menggunakan `nginx.conf`, dan membuka port `80`.
- **Konfigurasi Nginx (`nginx.conf`)**: Kompresi gzip aktif, `server_tokens off`, caching `public, max-age=31536000, immutable` untuk `/assets/`, header `no-cache, no-store, must-revalidate` untuk `/index.html`, dan SPA fallback `try_files $uri $uri/ /index.html;`.
- **Compose Lokal (`docker-compose.yml`)**: Mendefinisikan service `web` (`container_name: fishpro-web`, port `3000:80`).
- **CI/CD (`.github/workflows/deploy.yml`)**: Dipicu pada `push` ke branch `main`. Workflow melakukan SSH (`appleboy/ssh-action@v1.0.3`) ke VPS, melakukan `git clone`/`git pull` ke `/var/www/fishpro/frontend`, lalu menjalankan `docker compose up -d --no-deps --build frontend` di `/var/www/fishpro`.

### 7.2 Backend API (`fco-b`)
- **Container (`Dockerfile`)**: Base image `python:3.11-slim`, menginstal `torch==2.15.0` versi CPU-only diikuti seluruh paket `requirements.txt`, membuka port `8000`, dan menjalankan server ASGI:
  `daphne -b 0.0.0.0 -p 8000 fco_project.asgi:application`.
- **CI/CD (`.github/workflows/deploy.yml`)**: Dipicu pada `push` ke branch `main`. Script SSH melakukan `git pull` di `/var/www/fishpro/backend`, memastikan `SECRET_KEY` acak terisi di `/var/www/fishpro/.env`, menulis `docker-compose.override.yml` untuk memasang `env_file: .env` ke service `backend`, menyalakan `db_baru` & `backend`, menunggu port `db_baru:5432`, lalu mengeksekusi secara berurutan:
  1. `python manage.py migrate`
  2. `python manage.py sync_user_roles`
  3. `python manage.py collectstatic --noinput`
- **Healthcheck**: `Dockerfile` belum mendefinisikan instruksi `HEALTHCHECK`; pada mode produksi (`DEBUG=False`), `GET /` mengembalikan `200 {"status": "ok"}`.

### 7.3 Variabel Lingkungan (Environment Variables)
Tabel berikut hanya mencantumkan nama dan fungsi variabel yang dibaca oleh kode sumber (tanpa nilai rahasia):

| Repositori | Variabel | Fungsi |
|---|---|---|
| **Frontend** | `VITE_API_BASE_URL` | Base URL backend REST API (dan dikonversi menjadi `WS_BASE_URL` untuk WebSocket). |
| **Backend** | `DEBUG`, `SECRET_KEY`, `ALLOWED_HOSTS`, `SECURE_SSL_REDIRECT` | Mode debug Django, kunci kriptografi wajib di produksi, whitelist host, dan paksa HTTPS redirect. |
| **Backend** | `USE_SQLITE`, `DB_ENGINE`, `DB_NAME`/`POSTGRES_DB`, `DB_USER`/`POSTGRES_USER`, `DB_PASSWORD`/`POSTGRES_PASSWORD`, `DB_HOST`/`POSTGRES_HOST`, `DB_PORT`/`POSTGRES_PORT` | Pemilihan SQLite3 (dev) atau koneksi PostgreSQL (produksi). |
| **Backend** | `REDIS_HOST`, `REDIS_PORT`, `REDIS_URL`, `USE_REDIS`, `DISABLE_REDIS` | Konfigurasi `RedisChannelLayer` untuk WebSocket atau fallback `InMemoryChannelLayer`. |
| **Backend** | `ADMIN_INITIAL_PASSWORD` | Kata sandi awal opsional untuk management command `initialize_admin`. |
| **CI/CD (GitHub)** | `VPS_HOST`, `VPS_USERNAME`, `VPS_SSH_KEY`, `VPS_PORT` | Kredensial SSH pipeline deployment GitHub Actions. |

### 7.4 Catatan Infrastruktur di Luar Repositori (**`"perlu verifikasi"`**)
- File `docker-compose.yml` induk di VPS (`/var/www/fishpro`), definisi container `db_baru`, container `redis`, serta konfigurasi reverse proxy utama (Nginx/Traefik/TLS terminator di depan frontend port `3000` dan backend port `8000`) berada di luar kedua repositori sehingga status pastinya **`"perlu verifikasi"`**.
- Pada repo frontend, `docker-compose.yml` lokal menamakan servicenya `web`, sedangkan workflow CI/CD memanggil service `frontend` pada compose induk di VPS (**`"perlu verifikasi"`**).

---

## 8. Keamanan

### 8.1 Kontrol Keamanan yang Terimplementasi

| Aspek | Kontrol pada Frontend (`fishpro`) | Kontrol pada Backend (`fco-b`) |
|---|---|---|
| **Autentikasi & Kredensial** | Penyimpanan token di `localStorage` (`token`, `auth_token`, `refresh_token`, `user`); auto-logout global saat menerima HTTP `401` pada rute privat (`apiClient`). | DRF `TokenAuthentication` (`authtoken_token`) + `RefreshToken` kustom (`secrets.token_urlsafe(32)`, TTL 7 hari, rotasi dengan pencabutan token lama); password hashing `PBKDF2-SHA256` + 4 validator Django. |
| **Brute-Force & Rate Limit** | Validasi input form login dengan Zod sebelum request dikirim. | DRF `ScopedRateThrottle` (`auth_login`: `5/minute`, `auth_otp`: `5/minute`, `anon`: `30/minute`, `user`: `300/minute`) + lockout cache login (`5x` gagal selama `900s`) dan lockout verifikasi OTP (`5x`). |
| **RBAC & Anti-IDOR** | `ProtectedRoute` memeriksa `allowedRoles`, `PublicRoute` mengalihkan sesi aktif, `BackButtonGuard` mencegah tombol *Back* menuju `/login`/`/register`, dan sidebar memfilter menu via `hasMenuPermission()`. | Permission default global `IsAuthenticated`; guard peran (`IsAdminRole`, `IsSuperAdminRole`, `IsAdminOrRegulatorOrReadOnly`, `IsIoTOperatorOrAdmin`); proteksi kepemilikan objek (`IsOwnerOrAdmin`, `IsCaptainOwnerOrAdmin`, `IsShipOwnerOrAdmin`, `IsCatchOwnerOrAdmin`) + scoping `get_queryset()` + blokade override `owner_id` di dashboard. |
| **Keamanan IoT & WebSocket** | Pengiriman token WebSocket lewat frame autentikasi `{"action":"auth","token":"..."}` dan penghindaran pencetakan secret di UI setelah pembuatan perangkat. | `POST /api/iot/receive-weight/` memvalidasi perangkat terdaftar aktif dan membandingkan `X-Device-Token` dengan `secrets.compare_digest()`; `SmartScaleSerializer` menyamarkan `api_key` kecuali saat `POST`; WebSocket memakai `AllowedHostsOriginValidator` + `AuthMiddlewareStack`. |
| **Transport, Header & Origin** | Header Nginx (`nginx.conf`): `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`; dev server Vite turut menyetel header keamanan dasar. | `CORS_ALLOW_ALL_ORIGINS = False` (whitelist `fishpro.id`, `api.fishpro.id`, `localhost:5173`); `ALLOWED_HOSTS` menolak wildcard `*`; saat `DEBUG=False`, aktif `SECURE_SSL_REDIRECT`, HSTS 1 tahun (`includeSubDomains`, `preload`), `SESSION_COOKIE_SECURE/HTTPONLY`, `CSRF_COOKIE_SECURE/HTTPONLY`, dan `RuntimeError` jika `SECRET_KEY` tidak aman. |
| **Validasi Input, SQL & File** | Validasi skema klien menggunakan Zod; sanitasi teks dengan `escapeHtml()` sebelum disisipkan ke HTML popup Leaflet; `resolveSafeRedirect()` menolak *open redirect* (`//`, `/\`, host luar). | Parameterized query Django ORM (tanpa raw SQL ditemukan); batas unggahan CSV `10 MB` dengan validasi UTF-8; sanitasi *CSV formula injection* (prefix apostrof untuk `=`, `+`, `-`, `@`, `\t`, `\r`) pada ekspor CSV IoT. |
| **Audit & Penanganan Error** | Parsing error terstruktur di `apiClient` tanpa menyebarkan jejak teknis mentah ke pengguna. | Logger JSON terstruktur ke `stdout` dengan kanal khusus `security.audit` untuk kegagalan login (mencatat `username` dan IP `X-Forwarded-For`/`REMOTE_ADDR`); penanganan exception mengembalikan pesan generik. |

### 8.2 Celah Keamanan & Anomali Kode Teridentifikasi (**`"perlu verifikasi"`**)

1. **Tradeoff Token di `localStorage` & `refreshToken()` Belum Aktif (`"perlu verifikasi"`)**: Token autentikasi disimpan di `localStorage` sehingga rentan dicuri jika terjadi celah XSS (dibandingkan cookie `HttpOnly`). Selain itu, `authService.refreshToken()` belum dirangkai ke interceptor HTTP `401` di `apiClient`, sehingga sesi yang kedaluwarsa langsung memaksa pengguna login ulang.
2. **`hasMenuPermission()` Bersifat UI-Only (`"perlu verifikasi"`)**: Pemfilteran menu berbasis izin RBAC (`can_view`) hanya dijalankan pada rendering sidebar admin/staf. `ProtectedRoute` hanya mengecek `allowedRoles` dan belum memeriksa izin granular menu atau tombol aksi (`can_create`/`can_edit`/`can_delete`). Di sisi lain, `OwnerLayout` mengalihkan peran `admin` ke `/admin` padahal definisi rute di `App.tsx` mengizinkan `admin` mengakses `/owner`.
3. **CSP `connect-src` Hardcoded di `nginx.conf` (`"perlu verifikasi"`)**: Header `Content-Security-Policy` di `nginx.conf` mengunci `connect-src` ke `https://api.fishpro.id` dan `wss://api.fishpro.id`. Jika deployment memakai domain API berbeda melalui `VITE_API_BASE_URL`, konfigurasi Nginx harus ikut disesuaikan.
4. **Cache & Event Bus In-Memory Single-Process (`"perlu verifikasi"`)**: `fco_project/settings.py` tidak mendefinisikan backend `CACHES`, sehingga brute-force lockout login dan kode OTP reset password memakai `LocMemCache` per-proses. Hal serupa berlaku pada `ScaleEventBus` untuk endpoint SSE `/api/iot/stream/` (yang juga belum memakai decorator DRF throttle). Jika Daphne dijalankan multi-worker, state lockout, OTP, dan SSE tidak akan tersinkron antar-worker.
5. **Anomali Kode Lintas Model/Serializer (`"perlu verifikasi"`)**:
   - `catches/dashboard_views.py:613` mengakses `q.used_quota` pada model `Quota`, padahal model hanya mendefinisikan `quota` dan `remaining_quota` (berpotensi `AttributeError` jika ada kuota aktif tahun 2026).
   - `owners/serializers.py:46` memetakan `owner_name` dengan `source='owner.name'`, sedangkan model `Owner` menggunakan atribut `full_name`.
   - `owners/application/owner_service.py:145` mengakses `owner.is_active` yang tidak ada pada model `Owner`.
   - `catches/dashboard_views.py` mengunci filter `year=2026` secara statis di beberapa endpoint ringkasan dashboard.
   - `admin_module/views.py:467` membatasi `register_regulator` hanya untuk `request.user.role == 'admin'`, sehingga akun `superadmin` ditolak `403`.
   - Pencatatan transaksi blockchain berpotensi terjadi ganda saat pembuatan tangkapan melalui `FishCatchWithDetailsSerializer.create()` atau `save_catch_from_scale()` karena signal `post_save` pada `CatchDetail` (`blockchain/signals.py`) berjalan bersamaan dengan pemanggilan eksplisit `BlockchainApplicationService.record_catch_transaction()`.
