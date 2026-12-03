# Czujnik rozmiaru 40 – Zalando Lounge

Skrypt działa w Twojej przeglądarce (jesteś zalogowany), odświeża stronę buta co 8–15 s
i gdy rozmiar 40 przestanie być „zarezerwowany”, odpala dźwięk, powiadomienie
(opcjonalnie push na telefon) i próbuje sam dodać buty do koszyka.

## Uruchomienie (5 minut)

1. Zainstaluj **Tampermonkey** (Chrome / Edge / Firefox) ze sklepu z rozszerzeniami.
2. Kliknij ikonę Tampermonkey → **Utwórz nowy skrypt**.
3. Usuń cały domyślny kod i wklej zawartość pliku `zalando-lounge-watcher.user.js`. Zapisz (Ctrl+S).
4. Zaloguj się na zalando-lounge.pl i otwórz stronę produktu:
   https://www.zalando-lounge.pl/campaigns/ZZO4SSP/articles/ZZO2NJQ03-C00
5. W prawym dolnym rogu zobaczysz czarny panel „🟢 Czujnik ON – odśw. za X s”.
   Kliknięcie przełącza ON/OFF.
6. Przy pierwszym alarmie przeglądarka zapyta o zgodę na powiadomienia – zezwól.

## Ważne, żeby działało

- Karta musi zostać **otwarta** (może być w tle, ale nie uśpiona). W Chrome:
  `chrome://settings/performance` → wyłącz „Oszczędzanie pamięci” albo dodaj
  zalando-lounge.pl do wyjątków. Komputer nie może zasnąć.
- Pozwól na dźwięk dla strony (ikona kłódki przy adresie → Dźwięk → Zezwalaj).
- Przy pierwszym uruchomieniu Tampermonkey może poprosić o zgodę na łączenie z `ntfy.sh` – zezwól.

## Powiadomienie na telefon (opcjonalnie)

1. Zainstaluj aplikację **ntfy** (Android / iOS).
2. Zasubskrybuj temat o dowolnej, trudnej do odgadnięcia nazwie, np. `buty40-k7x92qp`.
3. Wpisz tę samą nazwę w skrypcie: `const NTFY_TOPIC = 'buty40-k7x92qp';`.

## Ustawienia na górze skryptu

| Stała | Znaczenie |
|---|---|
| `SIZE` | szukany rozmiar (`'40'`) |
| `MIN_SEC` / `MAX_SEC` | zakres losowego odstępu odświeżeń. Nie schodź poniżej ~5 s, bo serwis może Cię zablokować |
| `AUTO_ADD_TO_CART` | `true` = sam kliknie rozmiar i „Dodaj do koszyka”. Płatność i tak kończysz sam |
| `NTFY_TOPIC` | temat ntfy, puste = wyłączone |
| `DEBUG` | logi w konsoli (F12 → Console), przydatne przy diagnozie |

## Uwaga: skrypt jest nietestowany na żywej stronie

Nie miałem dostępu do zalando-lounge.pl, więc selektory są ogólne (szukam elementu z tekstem
„40” i sprawdzam, czy nie jest wyszarzony / „zarezerwowane”). Jeśli coś nie działa:

1. Otwórz F12 → Console i szukaj linii `[ZLW] trafienia dla rozmiaru 40: N`.
   - `0` → skrypt nie widzi przycisku rozmiaru. Kliknij prawym na rozmiar 40 → „Zbadaj”
     i prześlij mi fragment HTML tego elementu, dopasuję selektor.
   - `1+`, a alarm jest fałszywy lub nie odpala → prześlij mi HTML rozmiaru 40 w stanie
     „zarezerwowane” i w stanie dostępnym.
2. Przed prawdziwym polowaniem przetestuj na dowolnym dostępnym bucie, ustawiając `SIZE`
   na rozmiar, który jest w sprzedaży. Powinno od razu zapiszczeć i dodać do koszyka.

## Etyka i regulamin

Skrypt tylko odświeża stronę w Twojej przeglądarce w ludzkim tempie. Nie obchodzi rezerwacji
innych osób. Jeśli Zalando Lounge zablokuje konto z powodu zbyt częstych odświeżeń,
zwiększ `MIN_SEC`/`MAX_SEC`.
