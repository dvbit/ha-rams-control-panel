# Dieter Rams Control Panel

Una serie di custom card Lovelace per Home Assistant **prive di
dipendenze**, più un tema abbinato, che riproducono controllo per
controllo il pannello skeuomorfico in stile Braun mostrato nell'immagine
di riferimento (pulsante quadrato preset, manopola rotativa di livello,
spia rotonda, selettore rotativo, leva selettrice, interruttore a slitta,
pulsante momentaneo), in stile Dieter Rams — "il minor design possibile":
scocca color crema neutra, un solo colore d'accento funzionale, nessuna
decorazione oltre a ciò che serve a un controllo fisico.

Ogni card è un Web Component autonomo e indipendente — nessun
`button-card`, nessun `card-mod`, nessun build step. Puoi inserire
singolarmente ognuna in qualsiasi dashboard/vista esistente e comporre il
layout che preferisci.

⚠️ **Leggi tutta la sezione "Installazione" prima di iniziare.** HACS può
installare automaticamente sia il *tema* che le *card*, ma sono due
**categorie separate** (Theme vs. Plugin) — lo stesso repository va
aggiunto due volte in HACS per ottenere entrambi. Non può installare una
*dashboard*; quel passaggio resta sempre manuale.

## Requisiti

- Home Assistant **2024.1.0** o superiore (`hacs.json` → `homeassistant`).
- [HACS](https://hacs.xyz/), opzionale ma consigliato, per installare e
  aggiornare automaticamente tema e card.
- **Nessun'altra dipendenza frontend.** `rams-cards.js` è puro Custom
  Elements v1 + Shadow DOM — vedi
  <https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card/>.

## Installazione

### 1. Card (`rams-cards.js`) — via repository custom HACS, categoria Plugin

⚠️ I repository custom di HACS si aggiungono per **root del repository
GitHub**, non per sottocartella. Se questa cartella `rams_control_panel/`
vive dentro un repository di configurazione più grande (come in questo
caso), pubblica prima il contenuto di questa cartella come root di un
repository GitHub dedicato, poi in HACS: *Frontend* → ⋮ → *Repository
personalizzati* → aggiungi quell'URL, categoria **Plugin** → Installa.
Questo registra automaticamente `rams-cards.js` come risorsa Lovelace.

Se preferisci saltare HACS, registrala a mano — stesso risultato:
**Impostazioni → Dashboard → ⋮ → Risorse → Aggiungi risorsa**, URL verso
dove hai copiato `rams-cards.js` (es. `/local/rams-cards.js` se messo in
`config/www/`), tipo **Modulo JavaScript**.

### 2. Tema — via repository custom HACS, categoria Theme

Aggiungi di nuovo lo **stesso** URL del repository in HACS, questa volta
con categoria **Theme** → Installa. Questo copia
`themes/rams_control_panel.yaml` in `config/themes/`. (Oppure copia il
file a mano — stesso risultato, un solo file.)

In entrambi i casi, completa impostando in `configuration.yaml`:

```yaml
frontend:
  themes: !include_dir_merge_named themes
```

poi seleziona **Rams Control Panel** dal profilo utente → Tema.

### 3. Dashboard — manuale (una tantum, opzionale)

HACS non installa mai le dashboard. `dashboards/rams_control_panel.yaml`
è solo un **esempio di composizione** — dato che ogni card funziona in
autonomia, puoi tranquillamente aggiungere singole voci
`custom:rams-*-card` a una dashboard esistente tramite l'editor visuale
(compaiono lì una volta registrata la risorsa) e saltare del tutto questo
passaggio.

Se invece vuoi il layout d'esempio già pronto:

1. (Helper demo opzionali) Copia `packages/rams_control_panel.yaml` in
   `config/packages/` e abilita i package una volta sola in
   `configuration.yaml`:
   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   ```
   Documentazione: <https://www.home-assistant.io/docs/configuration/packages/>
   Queste entità `input_select`/`input_number`/`input_boolean`/`script`
   sono solo placeholder demo per far funzionare subito la dashboard
   d'esempio — non servono se colleghi le card a tue entità reali.
2. Copia `dashboards/rams_control_panel.yaml` in `config/dashboards/` e
   registrala come dashboard in modalità YAML in `configuration.yaml`:
   ```yaml
   lovelace:
     dashboards:
       rams-control-panel:
         mode: yaml
         title: Rams Control Panel
         icon: mdi:tune-variant
         filename: dashboards/rams_control_panel.yaml
   ```
   Documentazione: <https://www.home-assistant.io/dashboards/dashboards-yaml/>
3. Riavvia Home Assistant (sia i package che le nuove dashboard YAML
   richiedono un riavvio, oppure **Strumenti sviluppatore → YAML →
   Verifica configurazione/Riavvia**).

## Configurazione — riferimento card

Ogni card richiede solo `entity:`; tutto il resto ha un default sensato ed
è sovrascrivibile. Tutte le chiamate di servizio predefinite usano servizi
core documentati di HA (`homeassistant.toggle`,
`input_select.select_option/select_next`, `input_number.set_value`,
`light.turn_on`, `script.turn_on`, `scene.turn_on`, `button.press`).

| Tipo card | Widget (immagine) | Adatta a dominio | Opzioni principali |
|---|---|---|---|
| `custom:rams-select-button-card` | pulsante quadrato preset (mettine N affiancati per l'array) | `input_select` | `option` (obbligatoria), `active_state`, `service`, `service_data` |
| `custom:rams-knob-card` | manopola rotativa di livello | `input_number`, `light` | `min`, `max`, `step`, `attribute` (es. `brightness`), `service`, `service_data_key` |
| `custom:rams-indicator-card` | spia rotonda on/off | `switch`, `light`, `binary_sensor`, `input_boolean` | `color`, `toggle: false` per sensori di sola lettura |
| `custom:rams-rotary-select-card` | selettore rotativo UV·0·IR | `input_select` | `options` (sovrascrive la lista auto-rilevata), `service`, `service_data` |
| `custom:rams-lever-select-card` | leva 45/33/16 | `input_select` | `options`, `service`, `service_data` |
| `custom:rams-slide-switch-card` | interruttore a slitta 0/1 | `switch`, `light`, `input_boolean` | — |
| `custom:rams-action-button-card` | pulsante rosso rotondo/rettangolare | `script`, `scene`, `button` | `shape: round\|rect`, `service`, `service_data` |

La manopola supporta il **trascinamento rotativo** (pointer events) e lo
**step da tastiera** con le frecce quando è a fuoco; ogni card è
utilizzabile da tastiera (Invio/Spazio).

## Esempio d'uso

Ricollega la manopola alla luminosità di un dimmer reale — nessun
template da modificare, basta puntarla sull'entità e indicare quale
attributo leggere:

```yaml
- type: custom:rams-knob-card
  entity: light.soggiorno
  attribute: brightness   # legge 0–255, mostra/pilota come 0–100%
```

Componi quattro pulsanti preset per la modalità sonora di un media
player, ovunque in qualsiasi dashboard:

```yaml
- type: horizontal-stack
  cards:
    - type: custom:rams-select-button-card
      entity: input_select.soggiorno_scena
      option: "Film"
    - type: custom:rams-select-button-card
      entity: input_select.soggiorno_scena
      option: "Musica"
```

## Specifica

Richieste originali, verbatim, usate come punto di partenza per questo
pacchetto (il secondo messaggio ha cambiato l'approccio tecnico da
template button-card/card-mod a custom card autonome prive di
dipendenze):

> crea una serie di card lovelace che riproducano i widget raffigurati qui
> https://cdn.dribbble.com/userupload/19061845/file/original-947fcac320622a79776ef66ef2f448cd.png?resize=752x&vertical=center
> crea anche un tema . tutto secondo i canoni stilistici di dieter rams aed
> installabile in un unica soluzione

> io voglio delle custom cards prive di dipendenze da usare singolarmente
> per comporre dashboard in modo flessibile
