# AvtoAl.az — GitHub + Cloudflare Pages + D1 Yayımlama Bələdçisi

Sayt **Cloudflare Pages** (React/Vite ön hissə) + **Cloudflare Pages Functions** (`functions/api/[[path]].js`) + **Cloudflare D1** (SQLite baza) üçün tam hazırdır.

## 1. Kodu GitHub-a yükləyin
```bash
git init
git add .
git commit -m "AvtoAl.az initial commit"
git branch -M main
git remote add origin https://github.com/<ISTIFADECI_ADINIZ>/avtoal-az.git
git push -u origin main
```

## 2. Cloudflare-də D1 Verilənlər Bazasını Yaradın
1. **Cloudflare Dashboard → Storage & Databases → D1 SQL Database → Create** bölməsinə daxil olun.
2. Adını `avtoal-db` qoyun və yaradın.
3. Terminalda (və ya Cloudflare Dashboard → D1 → Console bölməsində) `schema.sql` faylını işə salın:
   ```bash
   npx wrangler d1 execute avtoal-db --file=schema.sql --remote
   ```
   *(Bu əmr cədvəlləri yaradacaq və ilk 10 nümunə elanı + sorğuları bazaya yazacaq.)*

## 3. Cloudflare Pages-i GitHub-a Bağlayın (Avtomatik Yayımlama)
1. **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. GitHub hesabınızdan `avtoal-az` reposunu seçin.
3. Qurulum parametrlərini belə yazın:
   * **Build command:** `npm run build`
   * **Build output directory:** `dist`
4. **Deploy** düyməsini sıxın.
5. İlk deploy bitdikdən sonra **Settings → Functions → D1 database bindings** bölməsinə girin:
   * **Variable name:** `DB`
   * **D1 database:** `avtoal-db`
   * **Save** edin və sonuncu deploy-u **Retry deployment** edin.

Bundan sonra GitHub-a hər `git push` etdiyinizdə sayt avtomatik olaraq yenidən qurulub yayımlanacaq!
