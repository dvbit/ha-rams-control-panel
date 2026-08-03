# Dieter Rams Control Panel

A set of **dependency-free** Home Assistant Lovelace custom cards and a
matching theme that reproduce, control by control, the Braun-style
skeuomorphic panel shown in the reference image (square preset button,
rotary level knob, round indicator light, rotary selector, lever selector,
slide switch, momentary action button), styled after Dieter Rams' "as
little design as possible" principles: flat warm-neutral casing, a single
functional accent colour, no decoration beyond what a physical control
needs.

Each card is a standalone, independent Web Component — no `button-card`,
no `card-mod`, no build step. Drop any single one into any existing
dashboard/view and compose your own layout freely.

⚠️ **This repository is cards-only.** The theme lives in a **separate**
repository, [`ha-rams-control-panel-theme`](https://github.com/dvbit/ha-rams-control-panel-theme)
— HACS does not allow adding the same repository URL twice under two
different categories, so a single combined repo can't serve both. It
cannot install a *dashboard*; that step is always manual.

## Requirements

- Home Assistant **2024.1.0** or newer (`hacs.json` → `homeassistant`).
- [HACS](https://hacs.xyz/), optional but recommended, to install and
  auto-update the cards.
- **No other frontend dependency.** `rams-cards.js` is plain Custom
  Elements v1 + Shadow DOM — see
  <https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card/>.

## Installation

### 1. Cards (`rams-cards.js`) — via HACS custom repository

In HACS: ⋮ → **Custom repositories** → add this repo's URL. For the
category, pick whichever of these your HACS version shows (naming has
changed across HACS releases, this is the same thing): **Dashboard**,
**Plugin**, or **Frontend** — *not* "Integration" (that expects a
`custom_components/` folder and will fail with "Repository structure...
is not compliant"). This registers `rams-cards.js` as a Lovelace
resource automatically.

If you'd rather skip HACS, register it by hand instead — same result:
**Settings → Dashboards → ⋮ → Resources → Add Resource**, URL pointing to
wherever you copied `rams-cards.js` (e.g. `/local/rams-cards.js` if placed
in `config/www/`), type **JavaScript Module**.

### 2. Theme — separate repository

Install [`ha-rams-control-panel-theme`](https://github.com/dvbit/ha-rams-control-panel-theme)
following its own README (HACS category **Theme**, or manual copy — it's
one file). Once installed, set in `configuration.yaml`:

```yaml
frontend:
  themes: !include_dir_merge_named themes
```

then select **Rams Control Panel** under your user profile → Theme.

### 3. Dashboard — manual (one-time, optional)

HACS never installs dashboards. `dashboards/rams_control_panel.yaml` is
only an **example composition** — since every card works standalone, you
can just as well add individual `custom:rams-*-card` entries to an
existing dashboard through the UI card picker (they show up there once
the resource is registered) and skip this step entirely.

If you do want the ready-made example layout:

1. (Optional demo helpers) Copy `packages/rams_control_panel.yaml` into
   `config/packages/` and enable packages once in `configuration.yaml`:
   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   ```
   Docs: <https://www.home-assistant.io/docs/configuration/packages/>
   These `input_select`/`input_number`/`input_boolean`/`script` entities
   are demo stand-ins so the example dashboard works immediately — not
   required if you're wiring cards to your own real entities.
2. Copy `dashboards/rams_control_panel.yaml` into `config/dashboards/`
   and register it as a YAML-mode dashboard in `configuration.yaml`:
   ```yaml
   lovelace:
     dashboards:
       rams-control-panel:
         mode: yaml
         title: Rams Control Panel
         icon: mdi:tune-variant
         filename: dashboards/rams_control_panel.yaml
   ```
   Docs: <https://www.home-assistant.io/dashboards/dashboards-yaml/>
3. Restart Home Assistant (packages and new YAML dashboards both require
   a restart, or **Developer Tools → YAML → Check/Restart**).

## Configuration — card reference

Every card needs only `entity:`; everything else has a sensible default
and can be overridden. All default service calls use documented HA core
services (`homeassistant.toggle`, `input_select.select_option/select_next`,
`input_number.set_value`, `light.turn_on`, `script.turn_on`,
`scene.turn_on`, `button.press`).

| Card type | Widget (image) | Suits domain | Key options |
|---|---|---|---|
| `custom:rams-select-button-card` | square preset button (place N side by side for the array) | `input_select` | `option` (required), `active_state`, `service`, `service_data` |
| `custom:rams-knob-card` | rotary level knob | `input_number`, `light` | `min`, `max`, `step`, `attribute` (e.g. `brightness`), `service`, `service_data_key` |
| `custom:rams-indicator-card` | round on/off light | `switch`, `light`, `binary_sensor`, `input_boolean` | `color`, `toggle: false` for read-only sensors |
| `custom:rams-rotary-select-card` | UV·0·IR dial | `input_select` | `options` (override auto-detected list), `service`, `service_data` |
| `custom:rams-lever-select-card` | 45/33/16 lever | `input_select` | `options`, `service`, `service_data` |
| `custom:rams-slide-switch-card` | 0/1 slide switch | `switch`, `light`, `input_boolean` | — |
| `custom:rams-action-button-card` | red round/rect button | `script`, `scene`, `button` | `shape: round\|rect`, `service`, `service_data` |

The knob supports **drag-to-rotate** (pointer events) and **arrow-key**
stepping when focused; every card is keyboard-operable (Enter/Space).

## Examples

Every card works with just `entity:` — "Basic" below is the minimum that
runs. "Full" exercises every optional key from the reference table above,
including overriding the default service call.

### `rams-select-button-card`

Basic — one button in a 4-button preset array:

```yaml
- type: custom:rams-select-button-card
  entity: input_select.rams_programma
  option: "P1"
```

Full — repurposed to pick a media player source, comparing against a
different state string than the button's own label, calling a non-default
service:

```yaml
- type: custom:rams-select-button-card
  entity: media_player.soggiorno
  option: "Chromecast"
  active_state: "casting"
  service: media_player.select_source
  service_data:
    source: "Chromecast"
```

### `rams-knob-card`

Basic — drives an `input_number` directly (auto-detects its `min`/`max`):

```yaml
- type: custom:rams-knob-card
  entity: input_number.rams_livello
```

Full — drives a climate target temperature, with every range/step/service
key set explicitly:

```yaml
- type: custom:rams-knob-card
  entity: climate.soggiorno
  attribute: temperature
  min: 15
  max: 28
  step: 0.5
  service: climate.set_temperature
  service_data_key: temperature
```

### `rams-indicator-card`

Basic:

```yaml
- type: custom:rams-indicator-card
  entity: input_boolean.rams_stato
```

Full — read-only sensor (no tap-to-toggle), custom lit colour:

```yaml
- type: custom:rams-indicator-card
  entity: binary_sensor.soggiorno_movimento
  color: "#C6472C"
  toggle: false
```

### `rams-rotary-select-card`

Basic — options auto-detected from the `input_select`'s own `options`
attribute:

```yaml
- type: custom:rams-rotary-select-card
  entity: input_select.rams_modalita
```

Full — explicit `options` list (for dial spacing) plus a custom service
call on tap instead of the default `input_select.select_next`:

```yaml
- type: custom:rams-rotary-select-card
  entity: input_select.rams_modalita
  options: ["UV", "0", "IR"]
  service: script.turn_on
  service_data:
    entity_id: script.notifica_cambio_modalita
```

### `rams-lever-select-card`

Basic:

```yaml
- type: custom:rams-lever-select-card
  entity: input_select.rams_velocita
```

Full:

```yaml
- type: custom:rams-lever-select-card
  entity: input_select.rams_velocita
  options: ["16", "33", "45"]
  service: script.turn_on
  service_data:
    entity_id: script.notifica_cambio_velocita
```

### `rams-slide-switch-card`

Takes only `entity:` — always toggled via the generic `homeassistant.toggle`
service, so there's no extended form to show; basic and full are the same:

```yaml
- type: custom:rams-slide-switch-card
  entity: switch.presa_soggiorno
```

### `rams-action-button-card`

Basic — round button running a script:

```yaml
- type: custom:rams-action-button-card
  entity: script.rams_azione_1
```

Full — rectangular shape, activates a scene with an explicit service call
and extra service data:

```yaml
- type: custom:rams-action-button-card
  entity: scene.buonanotte
  shape: rect
  service: scene.turn_on
  service_data:
    transition: 2
```

### Composing cards

Cards are standalone — arrange several side by side with a native
`horizontal-stack`, anywhere in any dashboard:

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

## Specification

Original requests, verbatim, used as the starting point for this package
(the second message changed the technical approach from button-card/
card-mod templates to dependency-free standalone custom cards):

> crea una serie di card lovelace che riproducano i widget raffigurati qui
> https://cdn.dribbble.com/userupload/19061845/file/original-947fcac320622a79776ef66ef2f448cd.png?resize=752x&vertical=center
> crea anche un tema . tutto secondo i canoni stilistici di dieter rams aed
> installabile in un unica soluzione

> io voglio delle custom cards prive di dipendenze da usare singolarmente
> per comporre dashboard in modo flessibile

> puoi pubblicarlo in formato hacs sul mio github?

> separalo anche e caricalo in github

(This last message triggered splitting the theme into its own repository,
after discovering HACS rejects adding one repository URL twice under two
categories.)

> add a basic and full example for each card in the readme
