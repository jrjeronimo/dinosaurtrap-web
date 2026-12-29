/**
 * DINOSAUR TRAP — Runtime GDJS-compatível (MIT, Zero Dependências Externas)
 * Implementa a superfície da API GDJS usada pelos Code Events das Etapas 1–4:
 *  - gdjs.RuntimeGame, gdjs.RuntimeScene, gdjs.Layer, gdjs.VariablesContainer
 *  - RuntimeSpriteObject, RuntimeTextObject, RuntimeShapeObject, RuntimeJoystickObject
 *  - InputManager (Teclado + Mouse + Multi-Touch independente)
 *  - SoundManager (Web Audio API com shim window.Howler.ctx para desbloqueio iOS/Chrome)
 *  - Renderizador HTML5 Canvas2D 1280x720 (16:9 letterbox) sem alocações no hot path
 */
(function initGdjsCompatibleRuntime(globalScope) {
  "use strict";

  const gdjs = globalScope.gdjs || {};
  globalScope.gdjs = gdjs;

  // ===========================================================================
  // 1. VariablesContainer / Variable (API idêntica ao GDJS)
  // ===========================================================================
  class Variable {
    constructor(initialValue) {
      this._type = typeof initialValue;
      this._num = typeof initialValue === "number" ? initialValue : 0;
      this._str = typeof initialValue === "string" ? initialValue : "";
      this._bool = typeof initialValue === "boolean" ? initialValue : false;
    }

    getAsNumber() {
      if (this._type === "number") {
        return this._num;
      }
      if (this._type === "boolean") {
        return this._bool ? 1 : 0;
      }
      const parsed = Number(this._str);
      return Number.isNaN(parsed) ? 0 : parsed;
    }

    setNumber(val) {
      this._type = "number";
      this._num = Number(val) || 0;
    }

    getAsString() {
      if (this._type === "string") {
        return this._str;
      }
      if (this._type === "number") {
        return String(this._num);
      }
      return this._bool ? "true" : "false";
    }

    setString(val) {
      this._type = "string";
      this._str = String(val);
    }

    getAsBoolean() {
      if (this._type === "boolean") {
        return this._bool;
      }
      if (this._type === "number") {
        return this._num !== 0;
      }
      return this._str === "true" || this._str === "1";
    }

    setBoolean(val) {
      this._type = "boolean";
      this._bool = Boolean(val);
    }
  }

  class VariablesContainer {
    constructor(defs) {
      this._vars = Object.create(null);
      if (defs) {
        const keys = Object.keys(defs);
        for (let i = 0; i < keys.length; i++) {
          this._vars[keys[i]] = new Variable(defs[keys[i]]);
        }
      }
    }

    get(name) {
      if (!this._vars[name]) {
        this._vars[name] = new Variable(0);
      }
      return this._vars[name];
    }

    has(name) {
      return Boolean(this._vars[name]);
    }
  }

  // ===========================================================================
  // 2. JsonManager (compatível com gdjs.RuntimeGame.getJsonManager)
  // ===========================================================================
  class JsonManager {
    constructor() {
      this._loadedJsons = Object.create(null);
      this._loadErrors = Object.create(null);
    }

    preloadJson(name, url) {
      const self = this;
      return fetch(url, { cache: "no-store" })
        .then(function onJsonFetch(res) {
          if (!res.ok) {
            throw new Error("JSON load failed (" + res.status + "): " + url);
          }
          return res.json();
        })
        .then(function onJsonParsed(data) {
          self._loadedJsons[name] = data;
          delete self._loadErrors[name];
          return name;
        })
        .catch(function onJsonErr(err) {
          self._loadErrors[name] = err ? String(err.message || err) : "JSON load error";
          return name;
        });
    }

    isJsonLoaded(name) {
      return Object.prototype.hasOwnProperty.call(this._loadedJsons, name);
    }

    getLoadedJson(name) {
      return Object.prototype.hasOwnProperty.call(this._loadedJsons, name)
        ? this._loadedJsons[name]
        : null;
    }

    getLoadError(name) {
      return this._loadErrors[name] || null;
    }
  }

  // ===========================================================================
  // 3. SoundManager (Web Audio API + shim Howler.ctx)
  // ===========================================================================
  class SoundManager {
    constructor() {
      this._ctx = null;
      this._buffers = Object.create(null);
      this._rawArrayBuffers = Object.create(null);
      this._muted = false;
      this.playLog = [];
    }

    _ensureContext() {
      if (this._ctx) {
        return this._ctx;
      }
      const AudioCtx = globalScope.AudioContext || globalScope.webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      this._ctx = new AudioCtx();
      // Expõe shim compatível com Howler.ctx usado pelo bootstrap da Etapa 1
      if (!globalScope.Howler) {
        globalScope.Howler = { ctx: this._ctx };
      } else if (!globalScope.Howler.ctx) {
        globalScope.Howler.ctx = this._ctx;
      }
      return this._ctx;
    }

    unlock() {
      const ctx = this._ensureContext();
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(function ignoreResumeError() {});
      }
    }

    preloadSound(name, url) {
      const self = this;
      return fetch(url)
        .then(function onFetch(res) {
          if (!res.ok) {
            throw new Error("Audio load failed: " + url);
          }
          return res.arrayBuffer();
        })
        .then(function onBuf(ab) {
          self._rawArrayBuffers[name] = ab;
          return name;
        })
        .catch(function onErr() {
          return name;
        });
    }

    playSound(name, loop, volume, pitch) {
      this.playLog.push({ name: name, time: performance.now() });
      if (this.playLog.length > 64) {
        this.playLog.shift();
      }
      if (this._muted) {
        return;
      }
      const ctx = this._ensureContext();
      if (!ctx) {
        return;
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(function ignore() {});
      }

      const vol = Math.max(0, Math.min(1, (typeof volume === "number" ? volume : 100) / 100));
      const rate = typeof pitch === "number" && pitch > 0 ? pitch : 1.0;

      const startBuffer = function startBuffer(audioBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = audioBuffer;
        src.loop = Boolean(loop);
        src.playbackRate.value = rate;
        const gain = ctx.createGain();
        gain.gain.value = vol;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(0);
      };

      if (this._buffers[name]) {
        startBuffer(this._buffers[name]);
        return;
      }

      const raw = this._rawArrayBuffers[name];
      if (!raw) {
        return;
      }
      const copy = raw.slice(0);
      const self = this;
      ctx.decodeAudioData(
        copy,
        function onDecoded(decoded) {
          self._buffers[name] = decoded;
          startBuffer(decoded);
        },
        function onDecodeErr() {}
      );
    }
  }

  // ===========================================================================
  // 3. InputManager (Teclado + Mouse + Multi-Touch real por ID)
  // ===========================================================================
  class InputManager {
    constructor(canvas, gameW, gameH) {
      this._canvas = canvas;
      this._gameW = gameW;
      this._gameH = gameH;
      this._keys = Object.create(null);
      this._keysPressedThisFrame = Object.create(null);
      this._mouseX = 0;
      this._mouseY = 0;
      this._mouseButtons = [false, false, false];
      this._mouseJustPressed = false;
      this._touches = Object.create(null);
      this._touchIds = [];
      this._startedTouchIds = [];
      this._bindEvents();
    }

    _clientToCanvas(clientX, clientY, outObj) {
      const rect = this._canvas.getBoundingClientRect();
      const rw = rect.width > 0 ? rect.width : this._gameW;
      const rh = rect.height > 0 ? rect.height : this._gameH;
      outObj.x = ((clientX - rect.left) / rw) * this._gameW;
      outObj.y = ((clientY - rect.top) / rh) * this._gameH;
    }

    _syncTouchIdList() {
      this._touchIds.length = 0;
      const keys = Object.keys(this._touches);
      for (let i = 0; i < keys.length; i++) {
        this._touchIds.push(Number(keys[i]));
      }
    }

    _bindEvents() {
      const self = this;
      const tmp = { x: 0, y: 0 };

      globalScope.addEventListener("keydown", function onKeyDown(e) {
        const code = e.keyCode || e.which;
        self._keys[code] = true;
        self._keysPressedThisFrame[code] = true;
      });

      globalScope.addEventListener("keyup", function onKeyUp(e) {
        const code = e.keyCode || e.which;
        self._keys[code] = false;
      });

      globalScope.addEventListener("blur", function onBlur() {
        const keys = Object.keys(self._keys);
        for (let i = 0; i < keys.length; i++) {
          self._keys[keys[i]] = false;
        }
        self._mouseButtons[0] = false;
        self._mouseButtons[1] = false;
        self._mouseButtons[2] = false;
        self._touches = Object.create(null);
        self._touchIds.length = 0;
      });

      this._canvas.addEventListener("mousedown", function onMouseDown(e) {
        self._clientToCanvas(e.clientX, e.clientY, tmp);
        self._mouseX = tmp.x;
        self._mouseY = tmp.y;
        if (e.button >= 0 && e.button <= 2) {
          if (e.button === 0 && !self._mouseButtons[0]) {
            self._mouseJustPressed = true;
          }
          self._mouseButtons[e.button] = true;
        }
      });

      globalScope.addEventListener("mousemove", function onMouseMove(e) {
        self._clientToCanvas(e.clientX, e.clientY, tmp);
        self._mouseX = tmp.x;
        self._mouseY = tmp.y;
      });

      globalScope.addEventListener("mouseup", function onMouseUp(e) {
        if (e.button >= 0 && e.button <= 2) {
          self._mouseButtons[e.button] = false;
        }
      });

      this._canvas.addEventListener(
        "touchstart",
        function onTouchStart(e) {
          e.preventDefault();
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            self._clientToCanvas(t.clientX, t.clientY, tmp);
            self._touches[t.identifier] = { x: tmp.x, y: tmp.y };
            self._startedTouchIds.push(t.identifier);
            self._mouseX = tmp.x;
            self._mouseY = tmp.y;
          }
          self._syncTouchIdList();
        },
        { passive: false }
      );

      this._canvas.addEventListener(
        "touchmove",
        function onTouchMove(e) {
          e.preventDefault();
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            self._clientToCanvas(t.clientX, t.clientY, tmp);
            if (!self._touches[t.identifier]) {
              self._touches[t.identifier] = { x: tmp.x, y: tmp.y };
            } else {
              self._touches[t.identifier].x = tmp.x;
              self._touches[t.identifier].y = tmp.y;
            }
          }
          self._syncTouchIdList();
        },
        { passive: false }
      );

      const handleTouchEnd = function handleTouchEnd(e) {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          delete self._touches[t.identifier];
        }
        self._syncTouchIdList();
      };

      this._canvas.addEventListener("touchend", handleTouchEnd, { passive: false });
      this._canvas.addEventListener("touchcancel", handleTouchEnd, { passive: false });
    }

    isKeyPressed(keyCode) {
      return Boolean(this._keys[keyCode] || this._keysPressedThisFrame[keyCode]);
    }

    endFrame() {
      const keys = Object.keys(this._keysPressedThisFrame);
      for (let i = 0; i < keys.length; i++) {
        this._keysPressedThisFrame[keys[i]] = false;
      }
    }

    isMouseButtonPressed(button) {
      return Boolean(this._mouseButtons[button]);
    }

    consumeMouseJustPressed() {
      const val = this._mouseJustPressed;
      this._mouseJustPressed = false;
      return val;
    }

    consumeStartedTouchIds(outArr) {
      outArr.length = 0;
      for (let i = 0; i < this._startedTouchIds.length; i++) {
        outArr.push(this._startedTouchIds[i]);
      }
      this._startedTouchIds.length = 0;
      return outArr;
    }

    getCursorX(_layer, _camera) {
      return this._mouseX;
    }

    getCursorY(_layer, _camera) {
      return this._mouseY;
    }

    getAllTouchIdentifiers() {
      return this._touchIds;
    }

    getTouchX(id) {
      const t = this._touches[id];
      return t ? t.x : -9999;
    }

    getTouchY(id) {
      const t = this._touches[id];
      return t ? t.y : -9999;
    }

    clearTransientOnSceneChange() {
      this._mouseJustPressed = false;
      this._mouseButtons[0] = false;
      this._startedTouchIds.length = 0;
    }
  }

  // ===========================================================================
  // 4. Layer (câmera e conversão de coordenadas sem alocação)
  // ===========================================================================
  class Layer {
    constructor(name, width, height) {
      this._name = name;
      this._cameraX = width * 0.5;
      this._cameraY = height * 0.5;
      this._width = width;
      this._height = height;
      this._visible = true;
    }

    getName() {
      return this._name;
    }

    setCameraX(x) {
      this._cameraX = x;
    }

    setCameraY(y) {
      this._cameraY = y;
    }

    getCameraX() {
      return this._cameraX;
    }

    getCameraY() {
      return this._cameraY;
    }

    getCameraWidth() {
      return this._width;
    }

    getCameraHeight() {
      return this._height;
    }

    show(visible) {
      this._visible = Boolean(visible);
    }

    isVisible() {
      return this._visible;
    }

    convertCoords(x, y, _cameraId, result) {
      const out = result || [0, 0];
      out[0] = x + (this._cameraX - this._width * 0.5);
      out[1] = y + (this._cameraY - this._height * 0.5);
      return out;
    }
  }

  // ===========================================================================
  // 5. Runtime Objects (Sprite, TiledSprite, Text, Panel/Button, Joystick)
  // ===========================================================================
  class RuntimeObject {
    constructor(name, layerName, def) {
      this._name = name;
      this._layer = layerName || "Base layer";
      this._x = def && typeof def.x === "number" ? def.x : 0;
      this._y = def && typeof def.y === "number" ? def.y : 0;
      this._width = def && typeof def.width === "number" ? def.width : 64;
      this._height = def && typeof def.height === "number" ? def.height : 64;
      this._scaleX = 1;
      this._scaleY = 1;
      this._angle = 0;
      this._flippedX = false;
      this._opacity = def && typeof def.opacity === "number" ? def.opacity : 255;
      this._hidden = Boolean(def && def.hidden);
      this._zOrder = def && typeof def.zOrder === "number" ? def.zOrder : 0;
      this._color = (def && def.color) || "255;255;255";
      this._anchorX = def && typeof def.anchorX === "number" ? def.anchorX : 0;
      this._anchorY = def && typeof def.anchorY === "number" ? def.anchorY : 0;
      this._behaviors = Object.create(null);
      this._tag = (def && def.tag) || "";
    }

    getName() { return this._name; }
    getLayer() { return this._layer; }
    setLayer(l) { this._layer = l; }
    getX() { return this._x; }
    getY() { return this._y; }
    setX(x) { this._x = x; }
    setY(y) { this._y = y; }
    setPosition(x, y) { this._x = x; this._y = y; }
    getWidth() { return this._width * Math.abs(this._scaleX); }
    getHeight() { return this._height * Math.abs(this._scaleY); }
    setWidth(w) { this._width = w; }
    setHeight(h) { this._height = h; }
    getScaleX() { return this._scaleX; }
    getScaleY() { return this._scaleY; }
    setScale(s) { this._scaleX = s; this._scaleY = s; }
    setScaleX(sx) { this._scaleX = sx; }
    setScaleY(sy) { this._scaleY = sy; }
    getAngle() { return this._angle; }
    setAngle(deg) { this._angle = deg; }
    flipX(f) { this._flippedX = Boolean(f); }
    isFlippedX() { return this._flippedX; }
    getOpacity() { return this._opacity; }
    setOpacity(o) { this._opacity = Math.max(0, Math.min(255, o)); }
    hide(h) { this._hidden = Boolean(h); }
    isHidden() { return this._hidden; }
    getZOrder() { return this._zOrder; }
    setZOrder(z) { this._zOrder = z; }
    setColor(rgbStr) { this._color = rgbStr; }
    getColor() { return this._color; }
    getBehavior(name) { return this._behaviors[name] || null; }

    hitTestPoint(px, py) {
      if (this._hidden) {
        return false;
      }
      const w = this.getWidth();
      const h = this.getHeight();
      const left = this._x - w * this._anchorX;
      const top = this._y - h * this._anchorY;
      return px >= left && px <= left + w && py >= top && py <= top + h;
    }

    render(_ctx, _assets) {}
  }

  // Offscreen canvas único pré-alocado para tint de sprites sem alocações por frame
  let _tintCanvas = null;
  let _tintCtx = null;
  function getTintBuffer(w, h) {
    if (!_tintCanvas) {
      _tintCanvas = document.createElement("canvas");
      _tintCtx = _tintCanvas.getContext("2d");
    }
    if (_tintCanvas.width < w) {
      _tintCanvas.width = w;
    }
    if (_tintCanvas.height < h) {
      _tintCanvas.height = h;
    }
    return _tintCtx;
  }

  class RuntimeSpriteObject extends RuntimeObject {
    constructor(name, layerName, def) {
      super(name, layerName, def);
      this._animations = (def && def.animations) || Object.create(null);
      this._currentAnim = (def && def.defaultAnim) || "Default";
      this._tileRepeatX = Boolean(def && def.tileRepeatX);
      this._trimTileSeam = Boolean(def && def.trimTileSeam);
      this._customDraw = (def && def.customDraw) || null;
      this._useNaturalSize = Boolean(def && def.useNaturalSize);
    }

    setAnimationName(animName) {
      if (this._animations[animName]) {
        this._currentAnim = animName;
      }
    }

    getAnimationName() {
      return this._currentAnim;
    }

    render(ctx, assets) {
      if (this._hidden || this._opacity <= 0) {
        return;
      }

      ctx.save();
      ctx.globalAlpha = this._opacity / 255;

      if (this._customDraw) {
        this._customDraw(ctx, this, assets);
        ctx.restore();
        return;
      }

      const imgKey = this._animations[this._currentAnim];
      const img = imgKey ? assets.images[imgKey] : null;
      if (!img) {
        ctx.restore();
        return;
      }

      const drawW = this._useNaturalSize
        ? (img.naturalWidth || img.width)
        : (this._width || img.naturalWidth || img.width);
      const drawH = this._useNaturalSize
        ? (img.naturalHeight || img.height)
        : (this._height || img.naturalHeight || img.height);

      if (this._tileRepeatX) {
        const srcW = img.naturalWidth || img.width;
        const srcH = img.naturalHeight || img.height;
        const inset = this._trimTileSeam && srcW > 8 ? 2 : 0;
        const stepW = srcW - inset * 2;
        const count = Math.ceil(drawW / stepW) + 1;
        for (let i = 0; i < count; i++) {
          ctx.drawImage(
            img,
            inset,
            0,
            stepW,
            srcH,
            this._x + i * stepW,
            this._y,
            stepW + 1,
            drawH
          );
        }
        ctx.restore();
        return;
      }

      ctx.translate(this._x, this._y);
      if (this._angle !== 0) {
        ctx.rotate((this._angle * Math.PI) / 180);
      }
      const sx = this._flippedX ? -this._scaleX : this._scaleX;
      ctx.scale(sx, this._scaleY);

      const ox = -drawW * this._anchorX;
      const oy = -drawH * this._anchorY;

      // Tint isolado em buffer offscreen (tinta apenas pixels opacos do sprite, sem retângulo no fundo)
      if (this._color && this._color !== "255;255;255") {
        const parts = this._color.split(";");
        if (parts.length === 3) {
          const r = Number(parts[0]) || 255;
          const g = Number(parts[1]) || 255;
          const b = Number(parts[2]) || 255;
          const bw = Math.ceil(drawW);
          const bh = Math.ceil(drawH);
          const tctx = getTintBuffer(bw, bh);
          tctx.clearRect(0, 0, bw, bh);
          tctx.globalCompositeOperation = "source-over";
          tctx.drawImage(img, 0, 0, bw, bh);
          tctx.globalCompositeOperation = "source-atop";
          tctx.fillStyle = "rgba(" + r + "," + g + "," + b + ",0.45)";
          tctx.fillRect(0, 0, bw, bh);
          tctx.globalCompositeOperation = "source-over";
          ctx.drawImage(_tintCanvas, 0, 0, bw, bh, ox, oy, drawW, drawH);
        } else {
          ctx.drawImage(img, ox, oy, drawW, drawH);
        }
      } else {
        ctx.drawImage(img, ox, oy, drawW, drawH);
      }

      // Aviso visual adicional acima de dinos em estado de telégrafo para leitura imediata
      if (this._currentAnim === "TelegraphLow" || this._currentAnim === "TelegraphHigh") {
        const isLow = this._currentAnim === "TelegraphLow";
        ctx.scale(this._flippedX ? -1 : 1, 1);
        ctx.font = "900 18px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = isLow ? "#facc15" : "#f87171";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 4;
        const badge = isLow ? "↓ PULE!" : "↑ AGACHE!";
        ctx.strokeText(badge, 0, oy - 8);
        ctx.fillText(badge, 0, oy - 8);
      }

      ctx.restore();
    }
  }

  class RuntimeTextObject extends RuntimeObject {
    constructor(name, layerName, def) {
      super(name, layerName, def);
      this._text = (def && def.text) || "";
      this._fontSize = (def && def.fontSize) || 24;
      this._fontWeight = (def && def.fontWeight) || "700";
      this._align = (def && def.align) || "left";
      this._bgColor = (def && def.bgColor) || null;
      this._borderColor = (def && def.borderColor) || null;
      this._radius = (def && def.radius) || 10;
      this._paddingX = (def && def.paddingX) || 16;
      this._paddingY = (def && def.paddingY) || 10;
      this._lineHeight = (def && def.lineHeight) || 1.35;
      this._shadow = def && def.shadow !== undefined ? def.shadow : true;
    }

    setString(str) {
      this._text = String(str);
    }

    getString() {
      return this._text;
    }

    _rgbToCss() {
      const parts = this._color.split(";");
      if (parts.length === 3) {
        return "rgb(" + parts[0] + "," + parts[1] + "," + parts[2] + ")";
      }
      return "#f8fafc";
    }

    render(ctx) {
      if (this._hidden || this._opacity <= 0) {
        return;
      }
      ctx.save();
      ctx.globalAlpha = this._opacity / 255;

      if (this._bgColor) {
        const left = this._x - this._width * this._anchorX;
        const top = this._y - this._height * this._anchorY;
        const r = this._radius;
        ctx.beginPath();
        ctx.moveTo(left + r, top);
        ctx.lineTo(left + this._width - r, top);
        ctx.quadraticCurveTo(left + this._width, top, left + this._width, top + r);
        ctx.lineTo(left + this._width, top + this._height - r);
        ctx.quadraticCurveTo(left + this._width, top + this._height, left + this._width - r, top + this._height);
        ctx.lineTo(left + r, top + this._height);
        ctx.quadraticCurveTo(left, top + this._height, left, top + this._height - r);
        ctx.lineTo(left, top + r);
        ctx.quadraticCurveTo(left, top, left + r, top);
        ctx.closePath();
        ctx.fillStyle = this._bgColor;
        ctx.fill();
        if (this._borderColor) {
          ctx.lineWidth = 2;
          ctx.strokeStyle = this._borderColor;
          ctx.stroke();
        }
      }

      const cx = this._bgColor
        ? this._x - this._width * this._anchorX + this._width * 0.5
        : this._x;
      const cy = this._bgColor
        ? this._y - this._height * this._anchorY + this._height * 0.5
        : this._y;

      ctx.translate(cx, cy);
      ctx.scale(this._scaleX, this._scaleY);
      ctx.font = this._fontWeight + " " + this._fontSize + "px 'Segoe UI', system-ui, -apple-system, sans-serif";
      ctx.textAlign = this._bgColor ? "center" : this._align;
      ctx.textBaseline = this._bgColor ? "middle" : "top";

      const lines = this._text.split("\n");
      const stepY = this._fontSize * this._lineHeight;
      const startY = this._bgColor ? -((lines.length - 1) * stepY) * 0.5 : 0;

      for (let i = 0; i < lines.length; i++) {
        const ly = startY + i * stepY;
        if (this._shadow) {
          ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
          ctx.fillText(lines[i], 2, ly + 2);
        }
        ctx.fillStyle = this._rgbToCss();
        ctx.fillText(lines[i], 0, ly);
      }

      ctx.restore();
    }
  }

  class RuntimeJoystickObject extends RuntimeObject {
    constructor(name, layerName, def) {
      super(name, layerName, def);
      this._restX = (def && def.x) || 180;
      this._restY = (def && def.y) || 555;
      this._baseX = this._restX;
      this._baseY = this._restY;
      this._knobX = this._restX;
      this._knobY = this._restY;
      this._radius = (def && def.radius) || 68;
      this._activeTouchId = null;
      this._mouseActive = false;
      this._force = 0;
      this._angleDeg = 0;
      this._axisX = 0;
      this._axisY = 0;

      const self = this;
      this._behaviors["MultitouchJoystick"] = {
        getForce: function getForce() { return self._force; },
        getAngle: function getAngle() { return self._angleDeg; },
        isPressed: function isPressed() { return self._activeTouchId !== null || self._mouseActive; }
      };
    }

    getAxisX() { return this._axisX; }
    getAxisY() { return this._axisY; }

    update(inputMgr, touchLayer, touchEnabled, isPaused) {
      if (!touchEnabled || isPaused) {
        this._activeTouchId = null;
        this._mouseActive = false;
        this._force = 0;
        this._axisX = 0;
        this._axisY = 0;
        this._baseX = this._restX;
        this._baseY = this._restY;
        this._knobX = this._restX;
        this._knobY = this._restY;
        return;
      }

      const touchIds = inputMgr.getAllTouchIdentifiers();
      const coords = [0, 0];

      // 1. Mantém toque já vinculado ao joystick flutuante
      if (this._activeTouchId !== null) {
        let stillPresent = false;
        for (let i = 0; i < touchIds.length; i++) {
          if (touchIds[i] === this._activeTouchId) {
            stillPresent = true;
            break;
          }
        }
        if (!stillPresent) {
          this._activeTouchId = null;
          this._force = 0;
          this._axisX = 0;
          this._axisY = 0;
          this._baseX = this._restX;
          this._baseY = this._restY;
          this._knobX = this._restX;
          this._knobY = this._restY;
        }
      }

      // 2. Se livre, captura qualquer toque na metade esquerda da tela (X < 620, Y > 110)
      if (this._activeTouchId === null && touchIds.length > 0) {
        for (let i = 0; i < touchIds.length; i++) {
          const tid = touchIds[i];
          const tc = touchLayer.convertCoords(inputMgr.getTouchX(tid), inputMgr.getTouchY(tid), 0, coords);
          if (tc[0] >= 0 && tc[0] < 620 && tc[1] > 110) {
            this._activeTouchId = tid;
            this._baseX = Math.max(95, Math.min(540, tc[0]));
            this._baseY = Math.max(200, Math.min(625, tc[1]));
            break;
          }
        }
      }

      if (this._activeTouchId !== null) {
        const tc = touchLayer.convertCoords(
          inputMgr.getTouchX(this._activeTouchId),
          inputMgr.getTouchY(this._activeTouchId),
          0,
          coords
        );
        this._applyPointer(tc[0], tc[1]);
        return;
      }

      // 3. Fallback mouse para teste no Desktop quando TouchControls está ativado manualmente
      const mc = touchLayer.convertCoords(inputMgr.getCursorX("", 0), inputMgr.getCursorY("", 0), 0, coords);
      if (inputMgr.isMouseButtonPressed(0)) {
        if (!this._mouseActive && mc[0] >= 0 && mc[0] < 540 && mc[1] > 140) {
          this._mouseActive = true;
          this._baseX = Math.max(95, Math.min(460, mc[0]));
          this._baseY = Math.max(220, Math.min(625, mc[1]));
        }
        if (this._mouseActive) {
          this._applyPointer(mc[0], mc[1]);
          return;
        }
      } else {
        this._mouseActive = false;
      }

      this._force = 0;
      this._axisX = 0;
      this._axisY = 0;
      this._baseX = this._restX;
      this._baseY = this._restY;
      this._knobX = this._restX;
      this._knobY = this._restY;
    }

    _applyPointer(px, py) {
      const dx = px - this._baseX;
      const dy = py - this._baseY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const clamped = Math.min(this._radius, dist);
      const rad = Math.atan2(dy, dx);
      this._knobX = this._baseX + Math.cos(rad) * clamped;
      this._knobY = this._baseY + Math.sin(rad) * clamped;
      this._force = clamped / this._radius;
      this._angleDeg = (rad * 180) / Math.PI;
      this._axisX = Math.cos(rad) * this._force;
      this._axisY = Math.sin(rad) * this._force;
    }

    render(ctx, assets) {
      if (this._hidden) {
        return;
      }
      const baseImg = assets.images["joy_base.png"];
      const knobImg = assets.images["joy_knob.png"];
      ctx.save();
      ctx.globalAlpha = this._force > 0.05 ? 0.92 : 0.62;
      if (baseImg) {
        ctx.drawImage(baseImg, this._baseX - 80, this._baseY - 80, 160, 160);
      }
      if (knobImg) {
        ctx.drawImage(knobImg, this._knobX - 36, this._knobY - 36, 72, 72);
      }
      ctx.restore();
    }
  }

  // ===========================================================================
  // 6. RuntimeScene & RuntimeGame
  // ===========================================================================
  class RuntimeScene {
    constructor(game, sceneDef) {
      this._game = game;
      this._name = sceneDef.name;
      this._def = sceneDef;
      this._variables = new VariablesContainer(sceneDef.variables);
      this._layers = Object.create(null);
      this._layerOrder = [];
      this._objectsByName = Object.create(null);
      this._allObjects = [];
      this._elapsedMs = 16.67;
      this._pendingChange = null;
      this._renderBucket = [];

      const layers = sceneDef.layers || ["Base layer"];
      for (let i = 0; i < layers.length; i++) {
        const lname = layers[i];
        this._layers[lname] = new Layer(lname, game.width, game.height);
        this._layerOrder.push(lname);
      }

      // Instancia objetos iniciais da cena
      const initialInstances = sceneDef.initialInstances || [];
      for (let i = 0; i < initialInstances.length; i++) {
        const inst = initialInstances[i];
        const obj = this.createObject(inst.objectName, inst);
        if (obj && inst.layer) {
          obj.setLayer(inst.layer);
        }
      }
    }

    getName() { return this._name; }
    getGame() { return this._game; }
    getVariables() { return this._variables; }
    getElapsedTime() { return this._elapsedMs; }
    getSoundManager() { return this._game.getSoundManager(); }
    hasLayer(name) { return Boolean(this._layers[name]); }
    getLayer(name) { return this._layers[name] || this._layers[this._layerOrder[0]]; }

    createObject(objectName, overrideProps) {
      const proto = this._def.objectDefs ? this._def.objectDefs[objectName] : null;
      if (!proto) {
        return null;
      }
      const merged = overrideProps ? Object.assign({}, proto, overrideProps) : proto;
      let obj = null;
      if (merged.type === "text") {
        obj = new RuntimeTextObject(objectName, merged.layer || this._layerOrder[0], merged);
      } else if (merged.type === "joystick") {
        obj = new RuntimeJoystickObject(objectName, merged.layer || "TouchControls", merged);
      } else {
        obj = new RuntimeSpriteObject(objectName, merged.layer || this._layerOrder[0], merged);
      }
      if (!this._objectsByName[objectName]) {
        this._objectsByName[objectName] = [];
      }
      this._objectsByName[objectName].push(obj);
      this._allObjects.push(obj);
      return obj;
    }

    getObjects(objectName) {
      return this._objectsByName[objectName] || RuntimeScene._EMPTY;
    }

    requestChange(changeType, sceneName) {
      this._pendingChange = { changeType: changeType, sceneName: sceneName };
    }

    consumePendingChange() {
      const c = this._pendingChange;
      this._pendingChange = null;
      return c;
    }

    onStart() {
      if (typeof this._def.onStart === "function") {
        this._def.onStart(this);
      }
    }

    step(dtMs) {
      this._elapsedMs = dtMs;
      if (typeof this._def.onStep === "function") {
        this._def.onStep(this);
      }
    }

    render(ctx, assets) {
      ctx.clearRect(0, 0, this._game.width, this._game.height);
      const bucket = this._renderBucket;

      for (let li = 0; li < this._layerOrder.length; li++) {
        const layer = this._layers[this._layerOrder[li]];
        if (!layer.isVisible()) {
          continue;
        }
        const lname = layer.getName();

        bucket.length = 0;
        for (let oi = 0; oi < this._allObjects.length; oi++) {
          const o = this._allObjects[oi];
          if (o.getLayer() === lname && !o.isHidden()) {
            bucket.push(o);
          }
        }

        // Ordena por Z-order (YSort no Playfield)
        bucket.sort(RuntimeScene._compareZOrder);

        ctx.save();
        const offsetX = Math.round(this._game.width * 0.5 - layer.getCameraX());
        const offsetY = Math.round(this._game.height * 0.5 - layer.getCameraY());
        ctx.translate(offsetX, offsetY);

        for (let bi = 0; bi < bucket.length; bi++) {
          bucket[bi].render(ctx, assets);
        }

        ctx.restore();
      }
    }
  }
  RuntimeScene._EMPTY = [];
  RuntimeScene._compareZOrder = function compareZOrder(a, b) {
    return a.getZOrder() - b.getZOrder();
  };
  RuntimeScene.REPLACE_SCENE = 2;

  class RuntimeGame {
    constructor(canvas, projectData, sceneRegistry) {
      this.width = (projectData && projectData.properties && projectData.properties.windowWidth) || 1280;
      this.height = (projectData && projectData.properties && projectData.properties.windowHeight) || 720;
      this._canvas = canvas;
      this._canvas.width = this.width;
      this._canvas.height = this.height;
      this._ctx = canvas.getContext("2d", { alpha: false });
      this._projectData = projectData || {};
      this._sceneRegistry = sceneRegistry;
      this._variables = new VariablesContainer({
        IsTouchDevice: false,
        TouchControlsEnabled: false,
        TouchManualOverride: false,
        AudioUnlocked: false,
        LastMatchResult: "",
        LastDefeatReason: "",
        LastCapturedCount: 0,
        LastRemainingTime: 0,
        SelectedDifficultyId: "very_easy",
        ActiveMatchDifficultyId: "very_easy"
      });
      this._inputManager = new InputManager(canvas, this.width, this.height);
      this._soundManager = new SoundManager();
      this._jsonManager = new JsonManager();
      this._assets = { images: Object.create(null) };
      this._currentScene = null;
      this._lastFrameTime = 0;
      this._running = false;
      this._rendererFacade = {
        getCanvas: function getCanvas() { return canvas; }
      };
    }

    getVariables() { return this._variables; }
    getInputManager() { return this._inputManager; }
    getSoundManager() { return this._soundManager; }
    getJsonManager() { return this._jsonManager; }
    getRenderer() { return this._rendererFacade; }
    getCurrentScene() { return this._currentScene; }

    preloadAssets(onProgress) {
      const resources = (this._projectData.resources && this._projectData.resources.resources) || [];
      const total = resources.length;
      let loaded = 0;
      const self = this;

      const report = function report() {
        loaded += 1;
        if (typeof onProgress === "function") {
          onProgress(total > 0 ? loaded / total : 1);
        }
      };

      const promises = [];
      for (let i = 0; i < resources.length; i++) {
        const res = resources[i];
        if (res.kind === "image") {
          promises.push(
            new Promise(function loadImg(resolve) {
              const img = new Image();
              img.onload = function onImgLoad() {
                self._assets.images[res.name] = img;
                report();
                resolve();
              };
              img.onerror = function onImgErr() {
                report();
                resolve();
              };
              img.src = res.file;
            })
          );
        } else if (res.kind === "audio") {
          promises.push(
            self._soundManager.preloadSound(res.name, res.file).then(function doneAudio() {
              report();
            })
          );
        } else if (res.kind === "json") {
          promises.push(
            self._jsonManager.preloadJson(res.name, res.file).then(function doneJson() {
              report();
            })
          );
        }
      }
      return Promise.all(promises);
    }

    startScene(sceneName) {
      const def = this._sceneRegistry[sceneName];
      if (!def) {
        throw new Error("Scene not found: " + sceneName);
      }
      this._inputManager.clearTransientOnSceneChange();
      this._currentScene = new RuntimeScene(this, def);
      this._currentScene.onStart();
    }

    start(initialSceneName) {
      const self = this;
      const loadingCfg = (this._projectData.properties && this._projectData.properties.loadingScreen) || {};
      const bgHex = loadingCfg.backgroundColorHex || "#0f172a";

      const drawLoading = function drawLoading(progress) {
        const ctx = self._ctx;
        ctx.fillStyle = bgHex;
        ctx.fillRect(0, 0, self.width, self.height);

        ctx.fillStyle = "#f8fafc";
        ctx.font = "800 34px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("DINOSAUR TRAP", self.width * 0.5, self.height * 0.44);

        const barW = 420;
        const barH = 16;
        const bx = (self.width - barW) * 0.5;
        const by = self.height * 0.52;
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(bx, by, barW, barH);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(bx, by, Math.round(barW * Math.max(0, Math.min(1, progress))), barH);
      };

      drawLoading(0);

      const startVerifiedGame = function startVerifiedGame() {
        return self.preloadAssets(drawLoading).then(function afterPreload() {
          const params = new URLSearchParams(globalScope.location.search);
          const startName = params.get("scene") || initialSceneName || "MainMenu";
          self.startScene(self._sceneRegistry[startName] ? startName : "MainMenu");
          self._running = true;
          self._lastFrameTime = performance.now();

          const tick = function tick(now) {
            if (!self._running) {
              return;
            }
            const dtMs = Math.max(0, Math.min(50, now - self._lastFrameTime));
            self._lastFrameTime = now;

            if (self._currentScene) {
              self._currentScene.step(dtMs);
              self._inputManager.endFrame();
              const change = self._currentScene.consumePendingChange();
              if (change && change.sceneName) {
                self.startScene(change.sceneName);
              }
              if (self._currentScene) {
                self._currentScene.render(self._ctx, self._assets);
              }
            }
            globalScope.requestAnimationFrame(tick);
          };
          globalScope.requestAnimationFrame(tick);
        });
      };

      const integrity = globalScope.gdjs && globalScope.gdjs._dinoTrapIntegrity;
      if (integrity && typeof integrity.verifyAll === "function") {
        return integrity.verifyAll(false).then(function onIntegrity(res) {
          if (res && res.ok) {
            const keys = Object.keys(res.loadedJsonMap || {});
            for (let i = 0; i < keys.length; i++) {
              self._jsonManager._loadedJsons[keys[i]] = res.loadedJsonMap[keys[i]];
            }
            return startVerifiedGame();
          }
          self._showIntegrityBlockedOverlay();
          return null;
        });
      }

      return startVerifiedGame();
    }

    _showIntegrityBlockedOverlay() {
      const ctx = this._ctx;
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, this.width, this.height);

      const i18n = this._jsonManager.getLoadedJson("config/i18n/pt-BR.json") || {};
      const title = i18n["integrity.blocked_title"] || "Falha na verificação dos níveis";
      const msg = i18n["integrity.blocked_message"] ||
        "Os arquivos de configuração de dificuldade foram alterados ou não puderam ser validados. Recarregue a página para baixar os arquivos originais.";
      const btnLabel = i18n["integrity.reload_button"] || "↻ RECARREGAR";

      const doc = globalScope.document;
      if (!doc || !doc.body) {
        return;
      }
      let overlay = doc.getElementById("dt-integrity-overlay");
      if (!overlay) {
        overlay = doc.createElement("div");
        overlay.id = "dt-integrity-overlay";
        overlay.setAttribute("role", "alertdialog");
        overlay.style.cssText = [
          "position:fixed", "inset:0", "z-index:10000", "display:flex",
          "flex-direction:column", "align-items:center", "justify-content:center",
          "padding:24px", "background:rgba(15,23,42,0.96)", "color:#f8fafc",
          "font-family:'Segoe UI',system-ui,sans-serif", "text-align:center"
        ].join(";");

        const h2 = doc.createElement("h2");
        h2.textContent = title;
        h2.style.cssText = "margin:0 0 14px;font-size:28px;color:#f87171;";
        overlay.appendChild(h2);

        const p = doc.createElement("p");
        p.textContent = msg;
        p.style.cssText = "margin:0 0 24px;max-width:560px;font-size:16px;line-height:1.5;color:#cbd5e1;";
        overlay.appendChild(p);

        const btn = doc.createElement("button");
        btn.type = "button";
        btn.textContent = btnLabel;
        btn.style.cssText = [
          "padding:14px 28px", "font-size:18px", "font-weight:800",
          "border-radius:12px", "border:2px solid #7dd3fc", "background:#0284c7",
          "color:#ffffff", "cursor:pointer", "min-height:48px"
        ].join(";");
        btn.addEventListener("click", function onReloadClick() {
          const url = new URL(globalScope.location.href);
          url.searchParams.set("_reload", String(Date.now()));
          globalScope.location.replace(url.toString());
        });
        overlay.appendChild(btn);
        doc.body.appendChild(overlay);
      }
    }
  }

  gdjs.RuntimeScene = RuntimeScene;
  gdjs.RuntimeGame = RuntimeGame;
  gdjs.SceneChange = { REPLACE_SCENE: RuntimeScene.REPLACE_SCENE };
})(window);
