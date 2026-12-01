# Englische SSI-Partials (Navigation, Footer)

Die Tool-Seiten binden Navigation und Footer per SSI ein:

```html
<!--#include virtual="/partials/nav.html" -->
<!--#include virtual="/partials/footer.html" -->
```

Bis Dezember 2026 gab es die Partials nur auf Deutsch. Unter `?lang=en` stand im ausgelieferten
HTML deshalb eine deutsche Navigation, die erst JavaScript übersetzte. Crawler ohne JavaScript
sahen gemischte Seiten, und alle Links zeigten auf die deutschen Fassungen.

## So funktioniert es jetzt

1. **Quelle** der Einträge (Tools, Hauptpunkte, Texte DE/EN, Links) ist
   `src/content/navigation.ts`. Daraus entstehen die Navigation dieser Website
   (`GlobalNav.astro`) und die markierten Abschnitte in `public/partials/nav.html`
   (`NAV-LINKS:START … END` und `NAV_TRANSLATIONS`). Styles, Marke, Schalter und Script von
   `nav.html` sowie `footer.html` (mit `FOOTER_TRANSLATIONS`) bleiben handgepflegt.

   **Neues Tool eintragen:** in `src/content/navigation.ts` ergänzen, dann `npm run nav`
   (schreibt `public/partials/nav.html`) und beide Dateien einchecken. Der Build erzeugt
   `dist/partials/nav.html` ohnehin frisch aus den Daten; `tests/unit/navigation.spec.ts`
   meldet eine abweichende eingecheckte Datei.

2. **Build:** `partials-en-integration.ts` erzeugt daraus `dist/partials/nav.en.html` und
   `footer.en.html`. Texte, aria-labels und Links sind dort englisch (`/en/…` oder `?lang=en`),
   und `DEFAULT_LANG` im Script ist `'en'`. Fehlt eine englische Übersetzung, bricht der Build ab.
   Die `*.en.html` nie von Hand bearbeiten.
3. **nginx** liefert bei `?lang=en` statt `/partials/nav.html` die Datei `/partials/nav.en.html`
   aus (dasselbe für den Footer). Die Tool-Repos müssen dafür nichts ändern. Fehlt die
   `.en.html`, fällt nginx auf die deutsche Datei zurück.
4. **Zur Laufzeit** hat eine gespeicherte Sprache (`localStorage.locale`) weiter Vorrang. Ohne
   gespeicherte Sprache (zum Beispiel bei Crawlern) gilt die Sprache des Partials.

## nginx einrichten (einmalig)

SSI-Unteranfragen bekommen die Query der Seite (`?lang=en`) nicht mit. Deshalb merkt sich die
Hauptanfrage die Sprache in einer Variablen, und die Unteranfrage liest diesen Wert. Getestet
lokal mit nginx 1.24, auch für `index $tool_index` und `try_files $x_en_html …`.

```bash
F=/etc/nginx/sites-available/kodinitools.com

# 0) Vorher prüfen: Gibt es schon eine eigene location für /partials/?
#    Treffer mit "^~" oder "= /partials/…" bitte melden, sonst ist alles gut.
grep -n 'partials' "$F"

# 1) Sicherung
cp "$F" /root/kodinitools.com.bak-$(date +%F-%H%M)

# 2) map (http-Kontext, ganz oben) – idempotent
grep -q 'kt_partial_lang' "$F" || sed -i '1i # SSI-Partials je Sprache: ?lang=en -> /partials/*.en.html (Kodinitools-Home docs/SSI_PARTIALS_EN.md)\nmap $arg_lang $kt_partial_lang { en ".en"; default ""; }' "$F"

# 3) In jedem server-Block für kodinitools.com: Sprache merken + Partial wählen – idempotent
grep -q 'kt_partial_lang_main' "$F" || sed -i '/^\s*server_name[^;]*\bkodinitools\.com/a\    # Sprache der Hauptanfrage merken; SSI-Unteranfragen sehen ?lang=en sonst nicht\n    set $kt_partial_lang_main $kt_partial_lang;\n    location ~ ^/partials/(nav|footer)\\.html$ { try_files /partials/$1$kt_partial_lang.html $uri =404; }' "$F"

# 4) Kontrolle und Neuladen
diff /root/kodinitools.com.bak-* "$F" | tail -20
nginx -t && systemctl reload nginx && sleep 2

# 5) Prüfen: erst 1+, dann 0 (EN-Seite), DE-Seite umgekehrt
curl -s 'https://kodinitools.com/mp3konverter/?lang=en' | grep -c '>Audio Cutter</a>'
curl -s 'https://kodinitools.com/mp3konverter/?lang=en' | grep -c '>Audio-Schneider</a>'
curl -s 'https://kodinitools.com/mp3konverter/' | grep -c '>Audio-Schneider</a>'
```

Voraussetzung für Schritt 5: Der Website-Deploy mit `partials/nav.en.html` ist gelaufen
(`curl -sI https://kodinitools.com/partials/nav.en.html` liefert 200).

**Rückbau:** Sicherung aus `/root/` zurückkopieren, `nginx -t && systemctl reload nginx`.
