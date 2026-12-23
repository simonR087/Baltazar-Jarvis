# Baltazar

Holografická dílna v prohlížeči. Obsluhuje ji komorník Baltazar, na plošině stojí Golem a toustovač něco chystá. Inspirace je zřejmá (Tony Stark a jeho počítač), postavy, tvary, texty, hudba i zvuky jsou ale vlastní.

## Spuštění

Je to statická stránka bez sestavování. Na GitHub Pages stačí zapnout větev, doma:

```
python3 -m http.server 8000
```

a otevřít `http://localhost:8000`. Přímo z disku (`file://`) moduly v prohlížeči nejdou.

## Co zkusit

| Povel | Co se stane |
| --- | --- |
| Ukaž Golema, tokamak, Keplerův vesmír, zeměkouli, teserakt, město | hologram na plošině |
| Ukaž černou díru, Hoď tam toustovač | gravitační čočka počítaná paprsek po paprsku |
| Postav sněhuláka, Postav cokoli | hologram na přání; 24 věcí umí sám, ostatní navrhne AI, je-li připojená |
| Napiš Ahoj Praho | nápis z částic |
| Chci kreslit | kreslení světlem do vzduchu, s kaleidoskopem |
| Střelnice | minuta proti cvičným toustovačům, na kafe se nestřílí |
| Laserová harfa | paprsky hrají, naučí i čtyři písničky |
| Vypni gravitaci | dílna se rozletí a zase spadne |
| Štědrý večer, Ať sněží | stromeček, sníh a Golem v čepici |
| Dej mi hádanku, Předpověz budoucnost, Zapiš si…, Vyfoť hologram, Úspěchy | drobnosti |
| Rozlož to, Slož to | díly od sebe a zpátky |
| Zbrojnice, Dej Golemovi rohy, Navrhni oblek pro houbaře | obleky na míru: díly, barvy, vzory, nápisy; návrh umí i AI |
| Hangár, Vezmi si Krakonoše | prohlídka všech obleků |
| Aréna | sedm soubojů, poslední je toustovač |
| Nárazové zkoušky | kovadlina, piano, meteorit nebo gumové kuře |
| Nástup legie | obleky vyletí z kójí a nastoupí |
| Oblékni zbroj, z kufru, jako nano, Přileť z nebe | čtyři způsoby oblékání |
| Vystřel, Rentgen, Zatancuj | Golem předvádí |
| Leť | hra: noční Praha a létající toustovače |
| Nasaď mi helmu | helma na vaší hlavě přes kameru, otevřená pusa zvedne hledí |
| Let tělem | let nad Prahou řízený postojem před kamerou: rozpažené ruce jsou křídla, náklon zatáčí, zvednutá dlaň střílí, obě dlaně odpálí rakety, předpažení je turbo, ruce do X vrátí do dílny |
| Souboj na těle | soupeř stojí u vás v pokoji: uhýbá se tělem, ruce před obličejem jsou štít, zvednutá ruka pálí, zblízka platí pěsti; čtyři soupeři včetně Lorda Topinkovače |
| Souboj dvou hráčů | dva lidé vedle sebe před jednou kamerou, každý ve svém obleku, na dvě vítězná kola: zvednutá ruka střílí, ruce před obličejem jsou štít, dlaně u hrudi paprsek, obě ruce nahoru salva topinek |
| Zbrojnice na sobě | v režimu obleku rozpažte (nebo řekněte „zbrojnice“): díly, barvy a vzory vybíráte rukou a mění se rovnou na vás; hlasem třeba „dej mi křídla“ |
| Ranní hlášení | na „Dobré ráno“ datum, jmeniny, nejbližší volno, počasí (jen na GitHub Pages), poznámky a rada na den |
| Oblek na mě | celá zbroj na vašem těle přes kameru: zvednutá ruka pálí, zvednutá pěst odpálí rakety, obě dlaně u hrudi pustí paprsek, obě ruce nahoru přepnou oblek, ruce v bok fotí, zkřížené do X vrátí do dílny; „další oblek“, „vyfoť“, „skryj pokoj“ |
| Zapni ovládání rukama | hlavní panel se přerovná do velkých dlaždic: namířit a chvíli podržet, nebo štípnout; nad dlaždicemi štípnutí otáčí hologram |
| Zapni kameru | pracovna: živý obraz a okna, která berete rukama; hodiny, časovač, poznámky, kalendář, kalkulačka, tabule, hudba, rozhovor, lupa s termovizí, hologramy, počasí, obrázek, radar |
| Otevři kalkulačku, Okno o Karlu IV., Srovnej okna, Zavři všechno | povely v pracovně |
| Posvícení, Vzpoura, Jarní úklid, Autodestrukce, Abrakadabra | protokoly |

Ovládat jde hlasem, psaním, myší i dotykem. Mluvení funguje v prohlížečích s rozpoznáváním řeči (Chrome, Edge, Safari).

Obraz z kamery se zpracovává jen v zařízení. Okno s počasím si data stahuje z Open-Meteo a okna o tématech z české Wikipedie, jen když je otevřete; uvnitř artefaktu na claude.ai ven nemůžou, tam témata píše Claude. Volitelný klíč k AI (Anthropic nebo Google) se ukládá jen v prohlížeči a posílá se jen svému poskytovateli; bez klíče Baltazar odpovídá z vlastní zásoby.

## Kde co je

- `js/main.js` řízení a protokoly, `js/hud.js` rozhraní, `js/brain.js` porozumění povelům, `js/lines.js` všechny hlášky
- `js/world.js`, `js/stage.js`, `js/subjects.js`, `js/holo.js`, `js/gfx.js` dílna, hologramy a vykreslování
- `js/subjects2.js` černá díra a Vánoce, `js/build.js` hologramy na přání a nápisy
- `js/draw.js`, `js/harp.js`, `js/range.js` kreslení, harfa a střelnice; `js/gravity.js` stav beztíže; `js/awards.js` úspěchy
- `js/suit.js`, `js/armor.js` Golem; jeho tvar počítá `tools/build_suit.py`
- `js/outfit.js` díly, vzory a hotové obleky, `js/closet.js` skříň; `js/armory.js`, `js/hangar.js`, `js/arena.js`, `js/crash.js`, `js/legion.js` režimy s obleky; `js/suitup.js` oblékání a zbraně, `js/debris.js` ulomené díly
- `js/flight.js`, `js/city.js` let; `js/mirror.js` helma, `js/tryon.js` oblek na těle a střelba dlaněmi, `js/hands.js` ruce a kurzor, `js/handmenu.js` ruční menu, `js/desk.js` pracovna, `js/windows.js` obsah oken, `js/vision.js` kamera
- `js/voice.js`, `js/tts.worker.js`, `js/g2p.js`, `js/psola.js` český hlas přímo v prohlížeči; `js/audio.js` hudba a zvuky

Po změně textů v `js/lines.js` se nové repliky namluví příkazem `python3 tools/render_lines.py cs_CZ-jirka-medium.onnx`. Bez toho je Baltazar řekne taky, jen si je vyrobí až za běhu.

## Cizí díla

three.js a ONNX Runtime Web (MIT), MediaPipe Tasks i s modely a Anthropic SDK (Apache 2.0), písmo Saira (OFL 1.1), obrysy pevnin Natural Earth přes world-atlas (volné dílo, ISC), hlas Piper „jirka“ (nahrávky CC0, model dotrénovaný z anglického hlasu lessac). Plná znění licencí jsou v `lib/LICENSES.txt` a `lib/mediapipe/LICENSE`.
