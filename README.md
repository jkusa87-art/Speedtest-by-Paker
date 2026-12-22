# Speedtest by Paker / Speedtest by Paker — sprawdzi, jak szybki jest internet

[English](README.en.md)

Test prędkości internetu z rodziny Paker.

| Funkcja | Windows / Linux | Android | Strona |
|---|:--:|:--:|:--:|
| Pobieranie, wysyłanie, opóźnienie, jitter | ✔ | ✔ | ✔ |
| Ping HTTP do wybranych serwerów | ✔ | ✔ | ✔ |
| DNS przez HTTPS (Cloudflare, Google) | ✔ | ✔ | ✔ |
| Historia i eksport CSV | ✔ | ✔ | ✔ |
| Systemowy ping i traceroute | ✔ | — | — |

## Jak mierzymy
- **Opóźnienie**: 14 zapytań o 0 bajtów, mediana (dwa pierwsze odrzucone); **jitter** to średnia różnica kolejnych pomiarów.
- **Pobieranie** i **wysyłanie**: kilka równoległych połączeń przez 5, 8 lub 15 s; pierwsza ~1,2 s (rozbieg TCP) nie wchodzi do wyniku. Prędkość w megabitach na sekundę (1 Mb = 1 000 000 bitów).
- Wynik zależy od serwera, Wi-Fi, obciążenia sieci i urządzenia; przeglądarka i WebView mierzą zwykle trochę mniej niż specjalistyczne narzędzia.

## Prywatność i zależności
- Dane pomiarowe są wymieniane tylko z publicznymi punktami Cloudflare (`speed.cloudflare.com`, `cloudflare-dns.com`, `dns.google`). Program nie wysyła niczego do autora, a wyniki zostają na urządzeniu.
- Program korzysta z nieoficjalnych, publicznych punktów końcowych Cloudflare. Mogą się zmienić lub przestać działać bez ostrzeżenia.
- Test zużywa transfer (często sto megabajtów lub więcej) – uważaj przy łączu komórkowym.
- Na komputerze polecenia `ping` i `traceroute`/`tracert` są uruchamiane bez powłoki, a adres jest sprawdzany przed uruchomieniem.

## Uruchomienie
- Komputer: `cd desktop && npm install && npm run sync && npm start`
- Strona: `./sync.sh` i otwórz `web/index.html`
- Android: `./sync.sh && cd android && gradle assembleDebug` (JDK 17 + Android SDK)
- Testy: `node tests/test.js`

## Wydanie
Wypchnij tag `vX.Y.Z` — workflow `Release` zbuduje APK, instalator Windows (`Speedtest-Windows.exe`) i AppImage.

Licencja programu: GPL v3.
