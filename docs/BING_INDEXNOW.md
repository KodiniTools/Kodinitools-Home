# Bing-Verifizierung und IndexNow

Ziel: kodinitools.com in den Bing Webmaster Tools bestätigen und geänderte Seiten
per IndexNow schneller an Bing (auch Yandex, Seznam, Naver) melden. Google nutzt
IndexNow nicht; Sitemap, robots.txt und Search Console bleiben unverändert.

## Dateien im Webroot (aus `public/`, landen per Build + `deploy.sh` im Webroot)

| Datei | Zweck |
| --- | --- |
| `public/BingSiteAuth.xml` | Bing-Verifizierung, erreichbar unter `https://kodinitools.com/BingSiteAuth.xml` |
| `public/dd7f7a9a4b7ad04b4b972101b84388b9.txt` | IndexNow-Schlüssel (öffentlich, kein Geheimnis), Wert = Dateiname ohne `.txt` |

Beide Dateien nicht löschen: Bing prüft die Verifizierung regelmäßig erneut.

## Einmalig auf dem Server

```bash
cd /opt/kodini/repo
sudo -u www-data ./deploy.sh                # oder im Admin „Veröffentlichen“
curl -s https://kodinitools.com/BingSiteAuth.xml
curl -s https://kodinitools.com/dd7f7a9a4b7ad04b4b972101b84388b9.txt
```

Beide Aufrufe müssen den Dateiinhalt zeigen (nicht die Startseite oder 404).
Danach in den Bing Webmaster Tools auf **Verifizieren** klicken.

## Geänderte URLs melden (manuell, läuft nie automatisch)

Nach einem Deploy im Repo-Ordner auf dem Server (braucht `dist/` vom Deploy):

```bash
cd /opt/kodini/repo
sudo -u www-data env HOME=/opt/kodini/.build-home npm run indexnow -- --dry-run   # zeigt nur, was gesendet würde
sudo -u www-data env HOME=/opt/kodini/.build-home npm run indexnow                # sendet die geänderten URLs
```

- Der **erste** Lauf meldet alle URLs der Sitemap (rund 190).
- Danach nur Seiten, deren gebautes HTML sich geändert hat. Grundlage ist
  `.kodini-deploy/indexnow-state.json` (nicht im Git), gespeichert nur nach
  HTTP 200/202. Bei einem Fehler bleibt der Stand, der nächste Lauf versucht es erneut.
- Tool-Apps außerhalb des Astro-Builds (z. B. `/audiokonverter/`, alle `?lang=en`)
  werden nur beim ersten Lauf gemeldet. Nach einer Änderung an einem Tool gezielt:
  `npm run indexnow -- --url https://kodinitools.com/audiokonverter/`
- `--all` meldet alle URLs erneut. Bitte sparsam nutzen (nur echte Änderungen melden).

Antworten: 200/202 = OK; 403 = Schlüsseldatei nicht erreichbar; 422 = URL passt
nicht zum Host; 429 = zu viele Anfragen.

## Sitemap `lastmod`

`lastmod` steht nur bei Blog-Artikeln und stammt aus echten Daten: `modified` im
Frontmatter (als `article:modified_time`), sonst `published`. Es wird nie das
Build-Datum eingetragen. Wer einen Artikel inhaltlich überarbeitet, setzt
`modified: "JJJJ-MM-TT"` im Frontmatter.
