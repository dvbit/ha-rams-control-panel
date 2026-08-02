/**
 * Dieter Rams Control Panel — dependency-free Lovelace custom cards.
 *
 * Zero runtime dependencies: plain Web Components (Custom Elements v1 +
 * Shadow DOM), no lit/button-card/card-mod. Each card is fully independent
 * and can be dropped into any dashboard/view individually.
 *
 * Custom card development reference (official HA docs):
 * https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card/
 *
 * Card types registered here:
 *   custom:rams-select-button-card  — single square preset button
 *   custom:rams-knob-card           — continuous rotary knob
 *   custom:rams-indicator-card      — round on/off indicator light
 *   custom:rams-rotary-select-card  — small rotary dial, N discrete options
 *   custom:rams-lever-select-card   — linear lever, N discrete options
 *   custom:rams-slide-switch-card   — vertical 0/1 slide switch
 *   custom:rams-action-button-card  — momentary push button (round/rect)
 *
 * All services called are documented HA core services:
 * homeassistant.toggle, input_select.select_option, input_select.select_next,
 * input_number.set_value, light.turn_on, script.turn_on, scene.turn_on,
 * button.press. https://www.home-assistant.io/docs/scripts/service-calls/
 */
(() => {
  "use strict";

  const PALETTE = {
    metalLight: "#F7F5EF",
    metalMid: "#E4E0D3",
    metalDark: "#C7C2B2",
    graphite: "#2B2B28",
    graphiteDark: "#201F1C",
    green: "#5C6E52",
    greenDark: "#3F4A38",
    red: "#C6472C",
    redDark: "#96331E",
  };

  /** Shared base class: hass/config plumbing + shadow DOM helpers. */
  class RamsCardBase extends HTMLElement {
    setConfig(config) {
      if (!config || !config.entity) {
        throw new Error(`${this.constructor.cardType}: "entity" è obbligatorio nella configurazione.`);
      }
      this._config = config;
      this._built = false;
    }

    set hass(hass) {
      const prevState = this._stateObj;
      this._hass = hass;
      if (!this._built) {
        this._buildShell();
        this._attachInteraction();
        this._built = true;
      }
      const nextState = this._stateObj;
      if (!prevState || !nextState || prevState.state !== nextState.state ||
          JSON.stringify(prevState.attributes) !== JSON.stringify(nextState.attributes)) {
        this._render();
      }
    }

    get hass() {
      return this._hass;
    }

    get _stateObj() {
      return this._hass && this._config ? this._hass.states[this._config.entity] : undefined;
    }

    getCardSize() {
      return 1;
    }

    static getStubConfig() {
      return { entity: "" };
    }

    _shadow() {
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      return this.shadowRoot;
    }

    _callService(domain, service, data) {
      if (!this._hass) return;
      this._hass.callService(domain, service, data);
    }

    // Subclasses implement:
    //   _buildShell()       — set innerHTML once (structure + <style>)
    //   _attachInteraction() — wire up event listeners once
    //   _render()            — update visual state on every hass change
  }

  /* ------------------------------------------------------------------ */
  /* 1. rams-select-button-card — single square preset button           */
  /* ------------------------------------------------------------------ */
  class RamsSelectButtonCard extends RamsCardBase {
    setConfig(config) {
      if (!config || config.option === undefined) {
        throw new Error('rams-select-button-card: specifica "option" nella configurazione.');
      }
      super.setConfig(config);
    }

    _buildShell() {
      const root = this._shadow();
      root.innerHTML = `
        <style>
          :host { display: inline-flex; padding: 6px; }
          .btn {
            width: 56px; height: 56px; border-radius: 6px; cursor: pointer;
            background: linear-gradient(180deg, ${PALETTE.metalLight} 0%, ${PALETTE.metalMid} 100%);
            box-shadow: inset 0 1px 0 rgba(255,255,255,0.7),
                        inset 0 -2px 2px rgba(43,43,40,0.12),
                        0 2px 3px rgba(43,43,40,0.28);
            position: relative; outline: none;
          }
          .btn:focus-visible { box-shadow: 0 0 0 2px var(--accent-color, ${PALETTE.red}); }
          .btn.active {
            box-shadow: inset 0 1px 3px rgba(43,43,40,0.35), 0 1px 1px rgba(43,43,40,0.2);
          }
          .dot {
            position: absolute; top: 8px; left: 50%; transform: translateX(-50%);
            width: 8px; height: 8px; border-radius: 50%; background: transparent;
          }
          .dot.on {
            background: var(--accent-color, ${PALETTE.red});
            box-shadow: 0 0 4px var(--accent-color, ${PALETTE.red});
          }
        </style>
        <div class="btn" tabindex="0" role="button">
          <div class="dot"></div>
        </div>`;
    }

    _attachInteraction() {
      const btn = this._shadow().querySelector(".btn");
      const onTap = () => this._select();
      btn.addEventListener("click", onTap);
      btn.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); onTap(); }
      });
    }

    _select() {
      const s = this._stateObj;
      if (!s) return;
      if (this._config.service) {
        const [domain, service] = this._config.service.split(".");
        this._callService(domain, service, Object.assign(
          { entity_id: s.entity_id }, this._config.service_data || { option: this._config.option }));
        return;
      }
      const domain = s.entity_id.split(".")[0];
      if (domain === "input_select") {
        this._callService("input_select", "select_option", { entity_id: s.entity_id, option: this._config.option });
      }
    }

    _render() {
      const s = this._stateObj;
      const active = s && String(s.state) === String(this._config.active_state ?? this._config.option);
      const root = this._shadow();
      root.querySelector(".btn").classList.toggle("active", !!active);
      root.querySelector(".dot").classList.toggle("on", !!active);
    }
  }
  RamsSelectButtonCard.cardType = "rams-select-button-card";

  /* ------------------------------------------------------------------ */
  /* 2. rams-knob-card — continuous rotary knob (drag + keyboard)       */
  /* ------------------------------------------------------------------ */
  class RamsKnobCard extends RamsCardBase {
    _buildShell() {
      const root = this._shadow();
      root.innerHTML = `
        <style>
          :host { display: inline-flex; padding: 6px; }
          .knob {
            width: 84px; height: 84px; border-radius: 50%; position: relative;
            cursor: grab; touch-action: none; outline: none;
            background: radial-gradient(circle at 40% 35%, #DAD6CC 0%, #B9B4A6 55%, #96917F 100%);
            box-shadow: inset 0 1px 2px rgba(255,255,255,0.6),
                        inset 0 -3px 4px rgba(43,43,40,0.25),
                        0 2px 4px rgba(43,43,40,0.35);
          }
          .knob:focus-visible { box-shadow: 0 0 0 2px var(--accent-color, ${PALETTE.red}); }
          .pointer {
            position: absolute; top: 6px; left: 50%; width: 3px; height: 14px;
            border-radius: 2px; background: ${PALETTE.graphite};
            transform-origin: 50% 36px; transform: translateX(-50%) rotate(-135deg);
          }
        </style>
        <div class="knob" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100">
          <div class="pointer"></div>
        </div>`;
    }

    _attachInteraction() {
      const knob = this._shadow().querySelector(".knob");
      let dragging = false;

      const angleToValue = (clientX, clientY) => {
        const rect = knob.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const rawDeg = Math.atan2(clientY - cy, clientX - cx) * (180 / Math.PI);
        let fromTop = rawDeg + 90;
        if (fromTop > 180) fromTop -= 360;
        if (fromTop < -180) fromTop += 360;
        const clamped = Math.max(-135, Math.min(135, fromTop));
        const [min, max] = this._getRange();
        return min + ((clamped + 135) / 270) * (max - min);
      };

      const onMove = (ev) => {
        if (!dragging) return;
        const value = angleToValue(ev.clientX, ev.clientY);
        this._paintValue(value);
        this._pendingValue = value;
      };
      const onUp = () => {
        if (!dragging) return;
        dragging = false;
        this._dragging = false;
        knob.style.cursor = "grab";
        if (this._pendingValue !== undefined) this._setValue(this._pendingValue);
      };

      knob.addEventListener("pointerdown", (ev) => {
        dragging = true;
        this._dragging = true;
        knob.style.cursor = "grabbing";
        knob.setPointerCapture(ev.pointerId);
        onMove(ev);
      });
      knob.addEventListener("pointermove", onMove);
      knob.addEventListener("pointerup", onUp);
      knob.addEventListener("pointercancel", onUp);

      knob.addEventListener("keydown", (ev) => {
        const [min, max] = this._getRange();
        const step = this._config.step || (max - min) / 20 || 1;
        let value = this._getValue();
        if (ev.key === "ArrowUp" || ev.key === "ArrowRight") value = Math.min(max, value + step);
        else if (ev.key === "ArrowDown" || ev.key === "ArrowLeft") value = Math.max(min, value - step);
        else return;
        ev.preventDefault();
        this._paintValue(value);
        this._setValue(value);
      });
    }

    _getRange() {
      const cfg = this._config;
      const s = this._stateObj;
      if (cfg.min !== undefined && cfg.max !== undefined) return [cfg.min, cfg.max];
      if (cfg.attribute === "brightness") return [0, 100];
      if (s && s.attributes && s.attributes.min !== undefined && s.attributes.max !== undefined) {
        return [Number(s.attributes.min), Number(s.attributes.max)];
      }
      return [0, 100];
    }

    _getValue() {
      const s = this._stateObj;
      if (!s) return 0;
      if (this._config.attribute === "brightness") {
        return s.state === "on" ? Math.round(((s.attributes.brightness || 0) / 255) * 100) : 0;
      }
      if (this._config.attribute) {
        return Number(s.attributes[this._config.attribute]) || 0;
      }
      return Number(s.state) || 0;
    }

    _setValue(value) {
      const s = this._stateObj;
      if (!s || !this._hass) return;
      const cfg = this._config;
      if (cfg.service) {
        const [domain, service] = cfg.service.split(".");
        const data = Object.assign({ entity_id: s.entity_id }, cfg.service_data || {});
        data[cfg.service_data_key || "value"] = value;
        this._callService(domain, service, data);
        return;
      }
      if (cfg.attribute === "brightness") {
        this._callService("light", "turn_on", { entity_id: s.entity_id, brightness_pct: Math.round(value) });
        return;
      }
      const domain = s.entity_id.split(".")[0];
      if (domain === "input_number") {
        this._callService("input_number", "set_value", { entity_id: s.entity_id, value });
      }
      // Unknown domain with no explicit service configured: visual-only, no service call.
    }

    _paintValue(value) {
      const [min, max] = this._getRange();
      const ratio = max === min ? 0 : (value - min) / (max - min);
      const deg = -135 + Math.max(0, Math.min(1, ratio)) * 270;
      const root = this._shadow();
      root.querySelector(".pointer").style.transform = `translateX(-50%) rotate(${deg}deg)`;
      const knob = root.querySelector(".knob");
      knob.setAttribute("aria-valuenow", Math.round(value));
    }

    _render() {
      if (this._dragging) return;
      this._paintValue(this._getValue());
    }
  }
  RamsKnobCard.cardType = "rams-knob-card";

  /* ------------------------------------------------------------------ */
  /* 3. rams-indicator-card — round on/off indicator light              */
  /* ------------------------------------------------------------------ */
  class RamsIndicatorCard extends RamsCardBase {
    _buildShell() {
      const root = this._shadow();
      root.innerHTML = `
        <style>
          :host { display: inline-flex; padding: 6px; }
          .light {
            width: 40px; height: 40px; border-radius: 50%; cursor: pointer; outline: none;
            box-shadow: inset 0 1px 1px rgba(255,255,255,0.5), 0 2px 2px rgba(43,43,40,0.3);
          }
          .light:focus-visible { box-shadow: 0 0 0 2px var(--accent-color, ${PALETTE.red}); }
        </style>
        <div class="light" tabindex="0" role="button"></div>`;
    }

    _attachInteraction() {
      const light = this._shadow().querySelector(".light");
      const onTap = () => {
        if (this._config.toggle === false) return;
        const s = this._stateObj;
        if (!s || !this._hass) return;
        this._callService("homeassistant", "toggle", { entity_id: s.entity_id });
      };
      light.addEventListener("click", onTap);
      light.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); onTap(); }
      });
    }

    _render() {
      const s = this._stateObj;
      const on = s && s.state === "on";
      const color = this._config.color || PALETTE.green;
      const light = this._shadow().querySelector(".light");
      light.style.background = on
        ? `radial-gradient(circle at 35% 30%, ${color} 0%, ${PALETTE.greenDark} 100%)`
        : `radial-gradient(circle at 35% 30%, ${PALETTE.metalLight} 0%, ${PALETTE.metalDark} 100%)`;
    }
  }
  RamsIndicatorCard.cardType = "rams-indicator-card";

  /* ------------------------------------------------------------------ */
  /* 4. rams-rotary-select-card — small rotary dial, N options          */
  /* ------------------------------------------------------------------ */
  class RamsRotarySelectCard extends RamsCardBase {
    _buildShell() {
      const root = this._shadow();
      root.innerHTML = `
        <style>
          :host { display: inline-flex; padding: 6px; }
          .dial {
            width: 64px; height: 64px; border-radius: 50%; cursor: pointer; position: relative; outline: none;
            background: linear-gradient(180deg, ${PALETTE.metalLight} 0%, ${PALETTE.metalMid} 100%);
            box-shadow: inset 0 1px 2px rgba(255,255,255,0.6),
                        inset 0 -2px 3px rgba(43,43,40,0.18),
                        0 2px 3px rgba(43,43,40,0.3);
          }
          .dial:focus-visible { box-shadow: 0 0 0 2px var(--accent-color, ${PALETTE.red}); }
          .pointer {
            position: absolute; top: 8px; left: 50%; width: 2px; height: 12px;
            background: var(--accent-color, ${PALETTE.red});
            transform-origin: 50% 24px; transform: translateX(-50%) rotate(0deg);
          }
        </style>
        <div class="dial" tabindex="0" role="button">
          <div class="pointer"></div>
        </div>`;
    }

    _attachInteraction() {
      const dial = this._shadow().querySelector(".dial");
      const onTap = () => this._advance();
      dial.addEventListener("click", onTap);
      dial.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); onTap(); }
      });
    }

    _options() {
      const s = this._stateObj;
      return this._config.options || (s && s.attributes && s.attributes.options) || [];
    }

    _advance() {
      const s = this._stateObj;
      if (!s || !this._hass) return;
      if (this._config.service) {
        const [domain, service] = this._config.service.split(".");
        this._callService(domain, service, Object.assign({ entity_id: s.entity_id }, this._config.service_data || {}));
        return;
      }
      const domain = s.entity_id.split(".")[0];
      if (domain === "input_select") {
        this._callService("input_select", "select_next", { entity_id: s.entity_id, cycle: true });
      }
    }

    _render() {
      const s = this._stateObj;
      const options = this._options();
      const idx = s ? options.indexOf(s.state) : -1;
      const count = options.length || 1;
      const deg = count > 1 ? -45 + Math.max(0, idx) * (90 / (count - 1)) : 0;
      this._shadow().querySelector(".pointer").style.transform = `translateX(-50%) rotate(${deg}deg)`;
    }
  }
  RamsRotarySelectCard.cardType = "rams-rotary-select-card";

  /* ------------------------------------------------------------------ */
  /* 5. rams-lever-select-card — linear lever, N options                */
  /* ------------------------------------------------------------------ */
  class RamsLeverSelectCard extends RamsCardBase {
    _buildShell() {
      const root = this._shadow();
      root.innerHTML = `
        <style>
          :host { display: inline-flex; padding: 6px; }
          .track {
            width: 40px; height: 72px; border-radius: 4px; cursor: pointer; position: relative; outline: none;
            background: linear-gradient(90deg, ${PALETTE.metalDark} 0%, ${PALETTE.metalMid} 100%);
            box-shadow: inset 0 1px 1px rgba(255,255,255,0.5), 0 2px 3px rgba(43,43,40,0.3);
          }
          .track:focus-visible { box-shadow: 0 0 0 2px var(--accent-color, ${PALETTE.red}); }
          .knob {
            position: absolute; left: 4px; width: 32px; height: 20px; border-radius: 3px;
            background: linear-gradient(180deg, ${PALETTE.graphiteDark} 0%, #14130f 100%);
            box-shadow: 0 1px 2px rgba(0,0,0,0.4);
            top: 26px; transition: top 0.1s ease-out;
          }
        </style>
        <div class="track" tabindex="0" role="button">
          <div class="knob"></div>
        </div>`;
    }

    _attachInteraction() {
      const track = this._shadow().querySelector(".track");
      const onTap = () => this._advance();
      track.addEventListener("click", onTap);
      track.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); onTap(); }
      });
    }

    _options() {
      const s = this._stateObj;
      return this._config.options || (s && s.attributes && s.attributes.options) || [];
    }

    _advance() {
      const s = this._stateObj;
      if (!s || !this._hass) return;
      if (this._config.service) {
        const [domain, service] = this._config.service.split(".");
        this._callService(domain, service, Object.assign({ entity_id: s.entity_id }, this._config.service_data || {}));
        return;
      }
      const domain = s.entity_id.split(".")[0];
      if (domain === "input_select") {
        this._callService("input_select", "select_next", { entity_id: s.entity_id, cycle: true });
      }
    }

    _render() {
      const s = this._stateObj;
      const options = this._options();
      const idx = Math.max(0, s ? options.indexOf(s.state) : 0);
      const count = options.length || 1;
      const trackHeight = 72, knobHeight = 20, margin = 4;
      const usable = trackHeight - knobHeight - margin * 2;
      const top = count > 1 ? margin + (idx / (count - 1)) * usable : margin + usable / 2;
      this._shadow().querySelector(".knob").style.top = `${top}px`;
    }
  }
  RamsLeverSelectCard.cardType = "rams-lever-select-card";

  /* ------------------------------------------------------------------ */
  /* 6. rams-slide-switch-card — vertical 0/1 slide switch              */
  /* ------------------------------------------------------------------ */
  class RamsSlideSwitchCard extends RamsCardBase {
    _buildShell() {
      const root = this._shadow();
      root.innerHTML = `
        <style>
          :host { display: inline-flex; padding: 6px; }
          .track {
            width: 28px; height: 64px; border-radius: 4px; cursor: pointer; position: relative; outline: none;
            background: linear-gradient(90deg, ${PALETTE.metalDark} 0%, ${PALETTE.metalMid} 100%);
            box-shadow: inset 0 1px 1px rgba(255,255,255,0.5), 0 2px 3px rgba(43,43,40,0.3);
          }
          .track:focus-visible { box-shadow: 0 0 0 2px var(--accent-color, ${PALETTE.red}); }
          .knob {
            position: absolute; left: 3px; width: 22px; height: 22px; border-radius: 3px;
            background: linear-gradient(180deg, ${PALETTE.graphiteDark} 0%, #14130f 100%);
            box-shadow: 0 1px 2px rgba(0,0,0,0.4);
            top: 38px; transition: top 0.12s ease-out;
          }
        </style>
        <div class="track" tabindex="0" role="button">
          <div class="knob"></div>
        </div>`;
    }

    _attachInteraction() {
      const track = this._shadow().querySelector(".track");
      const onTap = () => {
        const s = this._stateObj;
        if (!s || !this._hass) return;
        this._callService("homeassistant", "toggle", { entity_id: s.entity_id });
      };
      track.addEventListener("click", onTap);
      track.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); onTap(); }
      });
    }

    _render() {
      const s = this._stateObj;
      const on = s && s.state === "on";
      this._shadow().querySelector(".knob").style.top = on ? "4px" : "38px";
    }
  }
  RamsSlideSwitchCard.cardType = "rams-slide-switch-card";

  /* ------------------------------------------------------------------ */
  /* 7. rams-action-button-card — momentary push button (round/rect)    */
  /* ------------------------------------------------------------------ */
  class RamsActionButtonCard extends RamsCardBase {
    _buildShell() {
      const rect = this._config.shape === "rect";
      const root = this._shadow();
      root.innerHTML = `
        <style>
          :host { display: inline-flex; padding: 6px; }
          .btn {
            cursor: pointer; outline: none;
            width: ${rect ? "44px" : "44px"}; height: ${rect ? "30px" : "44px"};
            border-radius: ${rect ? "4px" : "50%"};
            background: ${rect
              ? `linear-gradient(180deg, ${PALETTE.red} 0%, ${PALETTE.redDark} 100%)`
              : `radial-gradient(circle at 35% 30%, ${PALETTE.red} 0%, ${PALETTE.redDark} 100%)`};
            box-shadow: inset 0 1px 1px rgba(255,255,255,0.4), 0 2px 3px rgba(43,43,40,0.35);
          }
          .btn:focus-visible { box-shadow: 0 0 0 2px ${PALETTE.graphite}; }
          .btn:active { box-shadow: inset 0 1px 3px rgba(0,0,0,0.5); }
        </style>
        <div class="btn" tabindex="0" role="button"></div>`;
    }

    _attachInteraction() {
      const btn = this._shadow().querySelector(".btn");
      const onTap = () => this._press();
      btn.addEventListener("click", onTap);
      btn.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); onTap(); }
      });
    }

    _press() {
      const s = this._stateObj;
      if (!s || !this._hass) return;
      if (this._config.service) {
        const [domain, service] = this._config.service.split(".");
        this._callService(domain, service, Object.assign({ entity_id: s.entity_id }, this._config.service_data || {}));
        return;
      }
      const domain = s.entity_id.split(".")[0];
      if (domain === "script") this._callService("script", "turn_on", { entity_id: s.entity_id });
      else if (domain === "scene") this._callService("scene", "turn_on", { entity_id: s.entity_id });
      else if (domain === "button") this._callService("button", "press", { entity_id: s.entity_id });
    }

    _render() {
      // Momentary button: no persistent visual state to reflect.
    }
  }
  RamsActionButtonCard.cardType = "rams-action-button-card";

  /* ------------------------------------------------------------------ */
  /* Registration                                                       */
  /* ------------------------------------------------------------------ */
  const CARDS = [
    [RamsSelectButtonCard, "Rams Select Button", "Pulsante quadrato singolo, seleziona un'opzione (input_select)."],
    [RamsKnobCard, "Rams Knob", "Manopola rotativa continua (drag o frecce da tastiera)."],
    [RamsIndicatorCard, "Rams Indicator", "Spia rotonda on/off."],
    [RamsRotarySelectCard, "Rams Rotary Select", "Selettore rotativo a più posizioni."],
    [RamsLeverSelectCard, "Rams Lever Select", "Leva selettrice a più posizioni."],
    [RamsSlideSwitchCard, "Rams Slide Switch", "Interruttore a slitta 0/1."],
    [RamsActionButtonCard, "Rams Action Button", "Pulsante momentaneo rotondo o rettangolare."],
  ];

  window.customCards = window.customCards || [];

  for (const [CardClass, name, description] of CARDS) {
    if (!customElements.get(CardClass.cardType)) {
      customElements.define(CardClass.cardType, CardClass);
    }
    window.customCards.push({
      type: CardClass.cardType,
      name,
      description,
      preview: false,
    });
  }
})();
