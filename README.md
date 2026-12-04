# Višejezični portfolio

Repozitorijum `website_en` je jedini izvor koda. Jedan statički paket za `nkovacevic.rs` i `nkovacevic.com`.
Sadržaj, raspored, CSS i slike preuzeti su iz srpske verzije. Engleski tekst je
prevod tog sadržaja, uključujući svih šest projekata i open source doprinos.

- `nkovacevic.rs/` podrazumevano prikazuje srpski.
- `nkovacevic.com/` podrazumevano prikazuje engleski.
- `/sr/` i `/en/` eksplicitno biraju jezik na bilo kom domenu.
- Dugme za jezik čuva trenutnu sekciju (`#projects`, `#contact`…).

## Lokalni rad

Potreban je Node.js 24 ili noviji. Nema npm paketa za instaliranje, Ruby-ja,
Grunt-a, AngularJS-a, jQuery-ja ni serverske aplikacije.

```sh
node --test
node scripts/build.mjs
python3 -m http.server 8000 --directory dist --bind 127.0.0.1
```

Otvorite <http://127.0.0.1:8000/>. Lokalni podrazumevani jezik je engleski;
<http://127.0.0.1:8000/sr/> otvara srpski. Za lokalni pregled srpskog na
početnoj putanji: `node scripts/build.mjs --domain nkovacevic.rs`.
Oba načina generišu oba jezika u istom paketu.

Menjaju se:

- `index.html`: zajednički HTML šablon sa oznakama `{{ključ}}`.
- `src/translations.json`: srpski i engleski tekstovi, sa istim ključevima.
- `style.css` i `res/`: postojeći dizajn i resursi.
- `site.js`: promena jezika uz čuvanje sekcije, kopiranje imejla i animacije.
- `locale.js`: izbor jezika prema domenu kada CDN ne radi taj izbor.

Objavljuje se **samo sadržaj direktorijuma `dist/`**, nikada izvorni šablon.
HTML je generisan za svaki jezik unapred, pa sa pravilno podešenim CDN-om
sadržaj i promena jezika rade i bez JavaScript-a. `locale.js` je rezervni
mehanizam za hosting bez izbora jezika na CDN-u; tada bez JavaScript-a
početna stranica koristi jezik izabran tokom build-a.

## S3 i CloudFront

Pripremljen paket radi sa jednim bucket-om i jednom CloudFront distribucijom.
AWS resursi, sertifikati i DNS nisu kreirani ovim izmenama.

1. Generišite paket: `node scripts/build.mjs`.
2. Kopirajte sadržaj `dist/` u koren privatnog S3 bucket-a. Koristite S3 REST
   origin i CloudFront Origin Access Control (OAC), sa potpisivanjem zahteva.
   Bucket ne mora imati uključeno static website hosting podešavanje.
3. Dodajte oba domena kao alternate domain names na distribuciju i povežite
   odgovarajući TLS sertifikat. Ako koristite `www` imena, uključite i njih.
4. Kreirajte CloudFront Function sa JavaScript runtime-om 2.0 koristeći
   `infra/cloudfront-viewer-request.js`, objavite je i povežite kao
   **viewer request** funkciju na podrazumevanom cache behavior-u.
5. Uključite HTTPS preusmeravanje i odgovarajuće DNS zapise ka distribuciji.
6. Posle promena obrišite CDN keš za `/*`, ili koristite kratak TTL. Resursi
   trenutno zadržavaju svoja imena, pa nemojte koristiti dug `immutable` keš.

Funkcija prepisuje `/` i `/index.html` u `/sr/index.html` ili `/en/index.html`
pre provere keša. Time isti keš ne meša jezike različitih domena.
Eksplicitne putanje `/sr/` i `/en/` uvek imaju prednost. `robots.txt` i
`sitemap.xml` takođe se biraju prema domenu. Slike, CSS, skripte i XSD putanje
prolaze nepromenjeni. Nepostojeće putanje se ne pretvaraju u početnu stranicu.

AWS dokumentacija: [OAC i S3 origin](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html),
[CloudFront Functions zahtevi](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/functions-event-structure.html).

## Prelazak sa starih sajtova

Ove izmene pripremljene su u zasebnoj grani. Izvorni `index.html` sada je
šablon za build; ne treba ga direktno objavljivati preko GitHub Pages.
Prvo proverite novi CDN paket, zatim promenite DNS i isključite staru GitHub
Pages objavu. Spajanje ove grane dok je Pages i dalje podešen da objavljuje
koren `master` grane izložilo bi neobrađeni šablon.

`website_en` ostaje glavni repozitorijum. `website_rs` može se obrisati posle
uspešnog prelaska oba domena na novi CDN. Dizajn, slike i srpski sadržaj iz
njega već su sačuvani ovde. Svih pet postojećih XSD šema ostaje pod istim
`xsd/diplomski-config/` putanjama u novom paketu.
Zadržani su postojeći kontakt, projekti i spoljne veze iz `_rs` sajta.

Pre promene DNS-a proverite oba host imena, oba eksplicitna jezika, slike,
kopiranje imejla i stare XSD URL-ove. Posle prebacivanja proverite i HTTPS,
CDN keš i kanonske URL-ove.

GitHub Actions proverava sintaksu, testove i build za oba podrazumevana
jezika. Ne objavljuje na AWS i ne menja domene.
