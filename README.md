# NirWABot (zapo-js + @itsliaaa/starforge)

Bot WhatsApp ESM minimalis yang ditulis ulang dari nol menggunakan `zapo-js`, `@itsliaaa/starforge`, `@zapo-js/store-sqlite`, `better-sqlite3`, dan `sharp`.

## Instalasi

```bash
cp .env.example .env
npm install
npm start
```

Isi `OWNER_JIDS` di `.env` (pisahkan dengan koma jika lebih dari satu), dan isi `BOT_PHONE` jika ingin login menggunakan pairing code. Kosongkan `BOT_PHONE` untuk login menggunakan QR code di terminal.
