# Portfolio Nikole Kovačevića

Ovo je glavni repozitorijum portfolija za [nkovacevic.rs](https://nkovacevic.rs/)
i [nkovacevic.com](https://nkovacevic.com/). Oba domena koriste isti statički
paket. Početna stranica na `.rs` prikazuje srpski, a na `.com` engleski.
Putanje `/sr/index.html` i `/en/index.html` rade na oba domena, a promena
jezika zadržava trenutnu sekciju stranice.

## Lokalni rad

Potreban je Node.js 24 ili noviji. Build nema npm zavisnosti. Za lokalni
pregled može se koristiti Python 3.

```sh
node --test
node scripts/build.mjs
python3 -m http.server 8000 --directory dist --bind 127.0.0.1
```

Otvorite [lokalni pregled](http://127.0.0.1:8000/). Početna stranica je na
engleskom, dok `/sr/index.html` otvara srpsku verziju. Komanda
`node scripts/build.mjs --domain nkovacevic.rs` postavlja srpski kao
podrazumevani jezik za lokalni pregled. Oba builda uključuju oba jezika.

| Datoteka ili direktorijum | Namena |
| --- | --- |
| `index.html` | Zajednički HTML šablon |
| `src/translations.json` | Srpski i engleski tekst sa istim ključevima |
| `style.css` i `res/` | Dizajn, slike i ostali resursi |
| `site.js` i `locale.js` | Promena jezika, kopiranje imejla, animacije i rezervni izbor jezika prema domenu |
| `xsd/diplomski-config/` | Javne XSD šeme |

## Paket za objavu

Workflow **Build deployment package** pokreće provere i generiše statički
paket pri svakom pushu, za pull requestove i pri ručnom pokretanju iz taba
**Actions**. Sa stranice uspešnog pokretanja preuzmite ZIP
`portfolio-static` iz odeljka **Artifacts**.

Raspakujte ZIP i objavite njegov sadržaj u korenu S3 bucketa. Kod lokalnog
builda objavljuje se sadržaj direktorijuma `dist/`. U oba slučaja
`index.html`, `sr/` i `en/` treba da budu u korenu objave. `dist/` je
izuzet iz Git repozitorijuma. AWS objava je zaseban korak.

## S3 i CloudFront

1. Povežite privatni S3 bucket sa CloudFront distribucijom kao S3 REST
   origin. Podesite Origin Access Control (OAC) sa potpisivanjem zahteva.
2. Dodajte oba domena kao alternate domain names i povežite TLS sertifikat
   koji ih pokriva. Ako koristite `www` imena, uključite ih u distribuciju i
   sertifikat.
3. Kreirajte i objavite CloudFront Function sa JavaScript runtime-om 2.0
   koristeći `infra/cloudfront-viewer-request.js`. Povežite je kao
   **viewer request** funkciju na podrazumevanom cache behavior-u.
4. Uključite HTTPS preusmeravanje i usmerite DNS zapise oba domena ka
   distribuciji.
5. Posle svake objave osvežite CloudFront keš za `/*` ili podesite kratak TTL,
   jer resursi zadržavaju ista imena.

CloudFront bira početnu stranicu, `robots.txt` i `sitemap.xml` prema domenu
pre provere keša. CloudFront podržava i kraće putanje `/sr/` i `/en/`.
Generisani HTML omogućava čitanje sadržaja i promenu jezika i bez
JavaScript-a. Na hostingu bez pravila za izbor jezika prema domenu,
`locale.js` služi kao rezervni mehanizam.

[AWS uputstvo za OAC i S3 origin](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html) ·
[CloudFront Functions zahtevi](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/functions-event-structure.html)
