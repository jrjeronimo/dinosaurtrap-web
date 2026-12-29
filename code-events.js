// Gerado automaticamente por scripts/stage5/build_html5.mjs — não editar manualmente.
window.gdjs = window.gdjs || {};
window.gdjs._dinoTrapCodeEvents = window.gdjs._dinoTrapCodeEvents || {};

// === scripts/stage1/00_difficulty_and_i18n.js ===
window.gdjs._dinoTrapCodeEvents["stage1_00_difficulty_and_i18n"] = function(runtimeScene) {
/**
 * DINOSAUR TRAP — Etapa D1 (Bloco JS 0/2)
 * Onde colar: Cenas "MainMenu", "Gameplay" e "EndScreen" -> Evento "At the beginning of the scene" (antes dos demais scripts)
 * Objetivo:
 *  - Carregar catálogo de localização (config/i18n/pt-BR.json) e configurações de dificuldade (config/difficulties/*.json)
 *  - Expor DT.t(key, params) com fallback seguro e zero alocações no loop de gameplay
 *  - Gerenciar persistência segura em localStorage ("dinosaur_trap_difficulty", padrão "very_easy")
 *  - Expor helpers de seleção (MainMenu) e snapshot imutável por partida (ActiveMatchDifficultyId)
 */
(function initDifficultyAndI18n(runtimeScene) {
  const STORAGE_KEY = "dinosaur_trap_difficulty";
  const DEFAULT_DIFFICULTY_ID = "very_easy";

  if (!gdjs._dinoTrap) {
    gdjs._dinoTrap = {};
  }
  const DT = gdjs._dinoTrap;

  const game = runtimeScene.getGame();
  const jsonManager = typeof game.getJsonManager === "function" ? game.getJsonManager() : null;

  function loadJsonResource(resourceName) {
    if (!jsonManager || typeof jsonManager.getLoadedJson !== "function") {
      return null;
    }
    return jsonManager.getLoadedJson(resourceName);
  }

  // 1. Carrega catálogo i18n uma única vez por sessão
  if (!DT.I18N) {
    const rawI18n = loadJsonResource("config/i18n/pt-BR.json");
    DT.I18N = rawI18n && typeof rawI18n === "object" ? Object.freeze(rawI18n) : {};
  }

  // 2. Carrega índice e configurações das dificuldades
  if (!DT.DIFFICULTIES || !DT.DIFFICULTY_ORDER) {
    const indexData = loadJsonResource("config/difficulties/index.json");
    const order = indexData && Array.isArray(indexData.order) && indexData.order.length > 0
      ? indexData.order.slice()
      : ["very_easy", "easy", "normal", "hard", "impossible"];

    const map = Object.create(null);
    for (let i = 0; i < order.length; i++) {
      const id = order[i];
      const cfg = loadJsonResource("config/difficulties/" + id + ".json");
      if (cfg && typeof cfg === "object" && cfg.id === id) {
        map[id] = Object.freeze(cfg);
      }
    }

    DT.DEFAULT_DIFFICULTY_ID = (indexData && typeof indexData.defaultId === "string" && map[indexData.defaultId])
      ? indexData.defaultId
      : DEFAULT_DIFFICULTY_ID;
    DT.DIFFICULTY_ORDER = Object.freeze(order);
    DT.DIFFICULTIES = Object.freeze(map);
  }

  // 3. Helper de tradução com interpolação leve {chave}
  if (typeof DT.t !== "function") {
    DT.t = function translate(key, params) {
      const dict = DT.I18N || {};
      const template = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : key;
      if (!params || typeof template !== "string") {
        return String(template);
      }
      let out = template;
      const keys = Object.keys(params);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        out = out.split("{" + k + "}").join(String(params[k]));
      }
      return out;
    };
  }

  // 4. Persistência segura em localStorage (com fallback em memória)
  DT._memoryDifficultyId = DT._memoryDifficultyId || DT.DEFAULT_DIFFICULTY_ID;

  function readStoredDifficultyId() {
    try {
      if (window.localStorage) {
        const val = window.localStorage.getItem(STORAGE_KEY);
        if (val && DT.DIFFICULTIES[val]) {
          return val;
        }
      }
    } catch (_err) {
      // Fallback silencioso para navegadores com storage bloqueado
    }
    return DT.DIFFICULTIES[DT._memoryDifficultyId] ? DT._memoryDifficultyId : DT.DEFAULT_DIFFICULTY_ID;
  }

  function writeStoredDifficultyId(id) {
    DT._memoryDifficultyId = id;
    try {
      if (window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, id);
      }
    } catch (_err) {
      // Ignora erro de cota/privacidade em storage
    }
  }

  DT.getDifficultyConfig = function getDifficultyConfig(id) {
    if (id && DT.DIFFICULTIES[id]) {
      return DT.DIFFICULTIES[id];
    }
    return DT.DIFFICULTIES[DT.DEFAULT_DIFFICULTY_ID] || null;
  };

  DT.setSelectedDifficulty = function setSelectedDifficulty(scene, id) {
    const validId = DT.DIFFICULTIES[id] ? id : DT.DEFAULT_DIFFICULTY_ID;
    const gVars = scene.getGame().getVariables();
    gVars.get("SelectedDifficultyId").setString(validId);
    writeStoredDifficultyId(validId);
    return validId;
  };

  DT.stepDifficulty = function stepDifficulty(scene, delta) {
    const order = DT.DIFFICULTY_ORDER;
    const gVars = scene.getGame().getVariables();
    const current = gVars.get("SelectedDifficultyId").getAsString();
    let idx = order.indexOf(current);
    if (idx < 0) {
      idx = order.indexOf(DT.DEFAULT_DIFFICULTY_ID);
      if (idx < 0) {
        idx = 0;
      }
    }
    const len = order.length;
    const nextIdx = ((idx + delta) % len + len) % len;
    return DT.setSelectedDifficulty(scene, order[nextIdx]);
  };

  DT.lockActiveDifficulty = function lockActiveDifficulty(scene) {
    const gVars = scene.getGame().getVariables();
    const selected = gVars.get("SelectedDifficultyId").getAsString();
    const validId = DT.DIFFICULTIES[selected] ? selected : DT.DEFAULT_DIFFICULTY_ID;
    gVars.get("ActiveMatchDifficultyId").setString(validId);
    DT.activeDifficulty = DT.getDifficultyConfig(validId);
    return DT.activeDifficulty;
  };

  DT.getActiveDifficulty = function getActiveDifficulty(scene) {
    if (DT.activeDifficulty && DT.activeDifficulty.id) {
      return DT.activeDifficulty;
    }
    const gVars = scene.getGame().getVariables();
    const activeId = gVars.get("ActiveMatchDifficultyId").getAsString();
    const selectedId = gVars.get("SelectedDifficultyId").getAsString();
    const resolvedId = DT.DIFFICULTIES[activeId]
      ? activeId
      : (DT.DIFFICULTIES[selectedId] ? selectedId : readStoredDifficultyId());
    DT.activeDifficulty = DT.getDifficultyConfig(resolvedId);
    return DT.activeDifficulty;
  };

  DT.updateMainMenuDifficultyUi = function updateMainMenuDifficultyUi(scene) {
    const gVars = scene.getGame().getVariables();
    const selectedId = gVars.get("SelectedDifficultyId").getAsString();
    const cfg = DT.getDifficultyConfig(selectedId);
    if (!cfg) {
      return;
    }

    const titleObjs = scene.getObjects("TxtTitle");
    if (titleObjs.length > 0) {
      titleObjs[0].setString(DT.t("menu.title"));
    }

    const subObjs = scene.getObjects("TxtSubtitle");
    if (subObjs.length > 0) {
      subObjs[0].setString(DT.t("menu.subtitle", { target: cfg.match.targetCaptures }));
    }

    const playObjs = scene.getObjects("BtnPlay");
    if (playObjs.length > 0) {
      playObjs[0].setString(DT.t("menu.play"));
    }

    const ctrlObjs = scene.getObjects("TxtControls");
    if (ctrlObjs.length > 0) {
      ctrlObjs[0].setString(DT.t("menu.controls"));
    }

    const lblObjs = scene.getObjects("TxtDiffLabel");
    if (lblObjs.length > 0) {
      lblObjs[0].setString(DT.t("menu.difficulty_label"));
    }

    const valObjs = scene.getObjects("TxtDiffValue");
    if (valObjs.length > 0) {
      valObjs[0].setString(DT.t(cfg.nameKey));
      if (cfg.accentColor && typeof valObjs[0].setColor === "function") {
        valObjs[0].setColor(cfg.accentColor);
      }
    }

    const sumObjs = scene.getObjects("TxtDiffSummary");
    if (sumObjs.length > 0) {
      sumObjs[0].setString(DT.t(cfg.descriptionKey));
    }
  };

  // Sincroniza SelectedDifficultyId inicial na primeira carga
  const globalVars = game.getVariables();
  const initialId = readStoredDifficultyId();
  if (!DT._difficultyBootstrapped) {
    DT._difficultyBootstrapped = true;
    globalVars.get("SelectedDifficultyId").setString(initialId);
    globalVars.get("ActiveMatchDifficultyId").setString(initialId);
  }
})(runtimeScene);

};

// === scripts/stage1/01_mainmenu_bootstrap.js ===
window.gdjs._dinoTrapCodeEvents["stage1_01_mainmenu_bootstrap"] = function(runtimeScene) {
/**
 * DINOSAUR TRAP — Etapa 1 (Bloco JS 1/2)
 * Onde colar: Cena "MainMenu" -> Evento "At the beginning of the scene" (JavaScript Code Event)
 * Objetivo:
 *  - Criar namespace centralizado gdjs._dinoTrap com constantes arquiteturais
 *  - Detectar dispositivo Touch automaticamente (Desktop vs Mobile Browser)
 *  - Aplicar proteções de navegador mobile (touch-action: none, bloqueio de zoom/scroll/seleção)
 *  - Garantir desbloqueio de Web Audio no primeiro gesto do usuário (política de Autoplay)
 */
(function initDinosaurTrapBootstrap(runtimeScene) {
  const game = runtimeScene.getGame();
  const globalVars = game.getVariables();

  // 1. Namespace centralizado compartilhado entre todas as cenas e etapas
  if (!gdjs._dinoTrap) {
    gdjs._dinoTrap = {};
  }
  const DT = gdjs._dinoTrap;

  // Configurações mestras do jogo (fonte única de verdade para Etapas 1 a 5)
  DT.CONFIG = {
    VIEWPORT_W: 1280,
    VIEWPORT_H: 720,
    WORLD_W: 3840,
    WORLD_H: 720,
    PLAYFIELD_MIN_X: 48,
    PLAYFIELD_MAX_X: 3792,
    PLAYFIELD_MIN_Y: 360,
    PLAYFIELD_MAX_Y: 680,
    CAMERA_MIN_X: 640,
    CAMERA_MAX_X: 3200,
    CAMERA_Y: 360,
    CAMERA_LERP_SPEED: 7.5,

    // Regras de partida (Core Loop)
    MATCH_DURATION_SEC: 300, // 05:00
    TARGET_CAPTURES: 50,
    WAVE_2_START_REMAINING: 210, // 03:30
    WAVE_3_START_REMAINING: 90,  // 01:30

    // Parâmetros de balanceamento acordados
    POLICE_SPEED_X: 340,
    POLICE_SPEED_Y: 230,
    POLICE_DUCK_SPEED_MULT: 0.40,
    POLICE_JUMP_VELOCITY: 640,
    GRAVITY_Z: 1750,
    CAGE_COOLDOWN_SEC: 0.85,
    CAGE_OFFSET_X: 112,
    CAGE_CAPTURE_RADIUS_X: 82,
    CAGE_CAPTURE_RADIUS_Y: 44,
    CAGE_HOLD_DURATION_SEC: 1.2,
    STUN_DURATION_SEC: 1.25,
    POST_STUN_IFRAMES_SEC: 1.0,
    VISION_DURATION_SEC: 4.0,
    VISION_COOLDOWN_SEC: 10.0
  };

  // Helper global de Delta Time em segundos com clamp anti-spike (tab switch / lag)
  DT.getDt = function getDt(scene) {
    const ms = scene.getElapsedTime();
    return Math.min(Math.max(ms / 1000, 0), 0.05);
  };

  // 2. Detecção automática de suporte a toque (Mobile Browser / Tablet)
  const hasTouchSupport = Boolean(
    ("ontouchstart" in window) ||
    (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
    (window.matchMedia && window.matchMedia("(pointer: coarse)").matches)
  );

  globalVars.get("IsTouchDevice").setBoolean(hasTouchSupport);

  // Só sobrescreve TouchControlsEnabled se o jogador não tiver alternado manualmente na pausa
  const manualOverride = globalVars.get("TouchManualOverride").getAsBoolean();
  if (!manualOverride) {
    globalVars.get("TouchControlsEnabled").setBoolean(hasTouchSupport);
  }

  // 3. Hardening de viewport mobile (executa uma única vez por sessão do navegador)
  if (!DT._browserHardened) {
    DT._browserHardened = true;

    const applyNoScrollStyles = (el) => {
      if (!el || !el.style) return;
      el.style.touchAction = "none";
      el.style.userSelect = "none";
      el.style.webkitUserSelect = "none";
      el.style.webkitTouchCallout = "none";
      el.style.overscrollBehavior = "none";
    };

    applyNoScrollStyles(document.documentElement);
    applyNoScrollStyles(document.body);

    const renderer = game.getRenderer();
    const canvas = renderer && typeof renderer.getCanvas === "function"
      ? renderer.getCanvas()
      : document.querySelector("canvas");
    applyNoScrollStyles(canvas);

    // Impede menu de contexto em toque longo e gestos de pinça no iOS Safari
    window.addEventListener("contextmenu", (e) => e.preventDefault(), { passive: false });
    window.addEventListener("gesturestart", (e) => e.preventDefault(), { passive: false });
    window.addEventListener("gesturechange", (e) => e.preventDefault(), { passive: false });

    // Previne scroll acidental pelas setas/Espaço no navegador Desktop
    window.addEventListener("keydown", (e) => {
      const blocked = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", " "];
      if (blocked.includes(e.key) || blocked.includes(e.code)) {
        e.preventDefault();
      }
    }, { passive: false });
  }

  // 4. Desbloqueio de Web Audio no primeiro gesto do usuário (Autoplay Policy)
  if (!DT._audioUnlockBound) {
    DT._audioUnlockBound = true;

    const unlockAudio = () => {
      try {
        // Howler.js usado internamente pelo GDevelop 5 (GDJS)
        if (window.Howler && window.Howler.ctx && window.Howler.ctx.state === "suspended") {
          window.Howler.ctx.resume().catch(() => {});
        }
        // Fallback genérico de AudioContext para garantir desbloqueio em iOS/Safari
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          if (!DT._fallbackAudioCtx) {
            DT._fallbackAudioCtx = new AudioCtx();
          }
          if (DT._fallbackAudioCtx.state === "suspended") {
            DT._fallbackAudioCtx.resume().catch(() => {});
          }
        }
      } catch (_err) {
        // Silencioso para não interromper o jogo em navegadores restritos
      }

      globalVars.get("AudioUnlocked").setBoolean(true);
      window.removeEventListener("pointerdown", unlockAudio, true);
      window.removeEventListener("touchstart", unlockAudio, true);
      window.removeEventListener("keydown", unlockAudio, true);
    };

    window.addEventListener("pointerdown", unlockAudio, { capture: true, passive: true });
    window.addEventListener("touchstart", unlockAudio, { capture: true, passive: true });
    window.addEventListener("keydown", unlockAudio, { capture: true, passive: true });
  }

  // Expõe função reutilizável para cenas iniciadas direto via Preview do Editor
  DT.ensureBootstrap = initDinosaurTrapBootstrap;

  if (typeof DT.updateMainMenuDifficultyUi === "function") {
    DT.updateMainMenuDifficultyUi(runtimeScene);
  }
})(runtimeScene);

};

// === scripts/stage1/02_gameplay_init.js ===
window.gdjs._dinoTrapCodeEvents["stage1_02_gameplay_init"] = function(runtimeScene) {
/**
 * DINOSAUR TRAP — Etapa 1 (Bloco JS 2/2)
 * Onde colar: Cena "Gameplay" -> Evento "At the beginning of the scene" (JavaScript Code Event)
 * Objetivo:
 *  - Garantir bootstrap mesmo se a cena Gameplay for aberta direto no Preview do GDevelop
 *  - Resetar estado da partida (cronômetro 05:00, placar 0/50, onda 1, pausa e VISÃO)
 *  - Alinhar câmeras das camadas (Background/Playfield vs HUD/TouchControls/PauseMenu)
 *  - Sincronizar visibilidade da camada TouchControls conforme detecção ou override manual
 */
(function initGameplayArchitecture(runtimeScene) {
  const game = runtimeScene.getGame();
  const globalVars = game.getVariables();
  const sceneVars = runtimeScene.getVariables();

  // Safeguard: garante configurações caso Gameplay seja executada direto pelo Preview
  if (!gdjs._dinoTrap || !gdjs._dinoTrap.CONFIG) {
    gdjs._dinoTrap = gdjs._dinoTrap || {};
    gdjs._dinoTrap.CONFIG = {
      VIEWPORT_W: 1280,
      VIEWPORT_H: 720,
      WORLD_W: 3840,
      WORLD_H: 720,
      PLAYFIELD_MIN_X: 48,
      PLAYFIELD_MAX_X: 3792,
      PLAYFIELD_MIN_Y: 360,
      PLAYFIELD_MAX_Y: 680,
      CAMERA_MIN_X: 640,
      CAMERA_MAX_X: 3200,
      CAMERA_Y: 360,
      CAMERA_LERP_SPEED: 7.5,
      MATCH_DURATION_SEC: 300,
      TARGET_CAPTURES: 50,
      WAVE_2_START_REMAINING: 210,
      WAVE_3_START_REMAINING: 90,
      POLICE_SPEED_X: 340,
      POLICE_SPEED_Y: 230,
      POLICE_DUCK_SPEED_MULT: 0.40,
      POLICE_JUMP_VELOCITY: 640,
      GRAVITY_Z: 1750,
      CAGE_COOLDOWN_SEC: 0.85,
      CAGE_OFFSET_X: 112,
      CAGE_CAPTURE_RADIUS_X: 82,
      CAGE_CAPTURE_RADIUS_Y: 44,
      CAGE_HOLD_DURATION_SEC: 1.2,
      STUN_DURATION_SEC: 1.25,
      POST_STUN_IFRAMES_SEC: 1.0,
      VISION_DURATION_SEC: 4.0,
      VISION_COOLDOWN_SEC: 10.0
    };
    gdjs._dinoTrap.getDt = function getDt(scene) {
      return Math.min(Math.max(scene.getElapsedTime() / 1000, 0), 0.05);
    };

    const hasTouch = Boolean(
      ("ontouchstart" in window) ||
      (navigator.maxTouchPoints && navigator.maxTouchPoints > 0)
    );
    globalVars.get("IsTouchDevice").setBoolean(hasTouch);
    if (!globalVars.get("TouchManualOverride").getAsBoolean()) {
      globalVars.get("TouchControlsEnabled").setBoolean(hasTouch);
    }
  }

  const DT = gdjs._dinoTrap;
  const CFG = DT.CONFIG;

  // Aplica configuração da dificuldade ativa na partida (congelada até sair ao MainMenu)
  const activeDiff = typeof DT.lockActiveDifficulty === "function"
    ? DT.lockActiveDifficulty(runtimeScene)
    : null;
  if (activeDiff) {
    CFG.MATCH_DURATION_SEC = activeDiff.match.durationSec;
    CFG.TARGET_CAPTURES = activeDiff.match.targetCaptures;
    CFG.WORLD_W = activeDiff.match.worldWidth;
    CFG.PLAYFIELD_MIN_X = activeDiff.match.playfieldMinX;
    CFG.PLAYFIELD_MAX_X = activeDiff.match.playfieldMaxX;
    CFG.CAMERA_MIN_X = activeDiff.match.cameraMinX;
    CFG.CAMERA_MAX_X = activeDiff.match.cameraMaxX;
    CFG.POLICE_JUMP_VELOCITY = activeDiff.player.jumpVelocity;
    CFG.STUN_DURATION_SEC = activeDiff.player.stunDurationSec;
    CFG.POST_STUN_IFRAMES_SEC = activeDiff.player.postStunIFramesSec;
  }

  DT.activeMatchBounds = {
    worldWidth: CFG.WORLD_W,
    minX: CFG.PLAYFIELD_MIN_X,
    maxX: CFG.PLAYFIELD_MAX_X,
    camMinX: CFG.CAMERA_MIN_X,
    camMaxX: CFG.CAMERA_MAX_X
  };

  // 1. Reset limpo das variáveis de cena da partida
  sceneVars.get("MatchTimer").setNumber(CFG.MATCH_DURATION_SEC);
  sceneVars.get("CapturedCount").setNumber(0);
  sceneVars.get("TargetCaptures").setNumber(CFG.TARGET_CAPTURES);
  sceneVars.get("CurrentWave").setNumber(1);
  sceneVars.get("MatchState").setString("PLAYING"); // PLAYING | VICTORY | DEFEAT
  sceneVars.get("IsPaused").setBoolean(false);
  sceneVars.get("VisionActive").setBoolean(false);
  sceneVars.get("VisionTimer").setNumber(0);
  sceneVars.get("VisionCooldown").setNumber(0);
  sceneVars.get("WhistlePlayed").setBoolean(false);
  sceneVars.get("DefeatReason").setString("");

  if (activeDiff && activeDiff.resources) {
    const resCfg = activeDiff.resources;
    sceneVars.get("LivesRemaining").setNumber(resCfg.livesEnabled ? resCfg.initialLives : -1);
    sceneVars.get("MaxLives").setNumber(resCfg.livesEnabled ? resCfg.maxLives : -1);
    sceneVars.get("CagesRemaining").setNumber(resCfg.cagesEnabled ? resCfg.initialCages : -1);
  } else {
    sceneVars.get("LivesRemaining").setNumber(-1);
    sceneVars.get("MaxLives").setNumber(-1);
    sceneVars.get("CagesRemaining").setNumber(-1);
  }

  // Estado interno da cena (será expandido nas Etapas 2, 3 e 4)
  DT.sceneState = {
    cameraX: CFG.CAMERA_MIN_X,
    cameraY: CFG.CAMERA_Y,
    initialized: true
  };

  // 2. Posicionamento inicial consistente das câmeras
  const worldLayers = ["Background", "Playfield"];
  for (const layerName of worldLayers) {
    if (runtimeScene.hasLayer(layerName)) {
      const layer = runtimeScene.getLayer(layerName);
      layer.setCameraX(CFG.CAMERA_MIN_X);
      layer.setCameraY(CFG.CAMERA_Y);
    }
  }

  const fixedUiLayers = ["HUD", "TouchControls", "PauseMenu"];
  for (const layerName of fixedUiLayers) {
    if (runtimeScene.hasLayer(layerName)) {
      const layer = runtimeScene.getLayer(layerName);
      layer.setCameraX(CFG.VIEWPORT_W / 2);
      layer.setCameraY(CFG.VIEWPORT_H / 2);
    }
  }

  // 3. Helper de sincronização da camada TouchControls e PauseMenu
  DT.syncUiLayers = function syncUiLayers(scene) {
    const gVars = scene.getGame().getVariables();
    const sVars = scene.getVariables();
    const showTouch = gVars.get("TouchControlsEnabled").getAsBoolean();
    const isPaused = sVars.get("IsPaused").getAsBoolean();

    if (scene.hasLayer("TouchControls")) {
      scene.getLayer("TouchControls").show(showTouch && !isPaused);
    }
    if (scene.hasLayer("PauseMenu")) {
      scene.getLayer("PauseMenu").show(isPaused);
    }
  };

  // Helper de alternância manual do overlay Touch (usado no botão do Menu de Pausa)
  DT.toggleTouchOverlay = function toggleTouchOverlay(scene) {
    const gVars = scene.getGame().getVariables();
    const current = gVars.get("TouchControlsEnabled").getAsBoolean();
    gVars.get("TouchManualOverride").setBoolean(true);
    gVars.get("TouchControlsEnabled").setBoolean(!current);
    DT.syncUiLayers(scene);
  };

  // Aplica estado inicial de visibilidade das camadas
  DT.syncUiLayers(runtimeScene);

  // 4. Localização i18n e exibição somente leitura da dificuldade no PauseMenu
  if (typeof DT.t === "function") {
    const pauseTitle = runtimeScene.getObjects("TxtPauseTitle");
    if (pauseTitle.length > 0) {
      pauseTitle[0].setString(DT.t("pause.title"));
    }
    const btnResume = runtimeScene.getObjects("BtnResume");
    if (btnResume.length > 0) {
      btnResume[0].setString(DT.t("pause.resume"));
    }
    const btnWhistle = runtimeScene.getObjects("BtnTestWhistle");
    if (btnWhistle.length > 0) {
      btnWhistle[0].setString(DT.t("pause.test_whistle"));
    }
    const btnRestart = runtimeScene.getObjects("BtnPauseRestart");
    if (btnRestart.length > 0) {
      btnRestart[0].setString(DT.t("pause.restart"));
    }
    const btnMenu = runtimeScene.getObjects("BtnPauseMenu");
    if (btnMenu.length > 0) {
      btnMenu[0].setString(DT.t("pause.main_menu"));
    }
    const pauseDiff = runtimeScene.getObjects("TxtPauseDifficulty");
    if (pauseDiff.length > 0 && activeDiff) {
      pauseDiff[0].setString(DT.t("pause.difficulty_locked", {
        level: DT.t(activeDiff.nameKey)
      }));
    }
    const hudDiff = runtimeScene.getObjects("TxtHudDifficulty");
    if (hudDiff.length > 0 && activeDiff) {
      hudDiff[0].setString(DT.t(activeDiff.nameKey));
      if (activeDiff.accentColor && typeof hudDiff[0].setColor === "function") {
        hudDiff[0].setColor(activeDiff.accentColor);
      }
    }
  }

  const showResHud = Boolean(activeDiff && activeDiff.resources && activeDiff.resources.showResourceHud);
  const livesObjs = runtimeScene.getObjects("TxtLives");
  if (livesObjs.length > 0) {
    livesObjs[0].hide(!showResHud);
  }
  const cagesObjs = runtimeScene.getObjects("TxtCages");
  if (cagesObjs.length > 0) {
    cagesObjs[0].hide(!showResHud);
  }
})(runtimeScene);

};

// === scripts/stage2/01_input_layer.js ===
window.gdjs._dinoTrapCodeEvents["stage2_01_input_layer"] = function(runtimeScene) {
/**
 * DINOSAUR TRAP — Etapa 2 (Bloco JS 1/2)
 * Onde colar: Cena "Gameplay" -> Evento sem condição (a cada frame, antes do FSM do policial)
 * Objetivo:
 *  - Manter estrutura pré-alocada gdjs._dinoTrap.INPUT (zero alocações por frame)
 *  - Unificar entrada de Teclado (Desktop) + MultitouchJoystick e 4 botões em losango (Mobile)
 *  - Garantir multi-touch simultâneo (polegar esquerdo no joystick + direito nos botões de ação)
 *  - Gerar edge triggers limpos (jumpPressed, policePressed, visionPressed, pausePressed)
 */
(function updateUnifiedInputLayer(runtimeScene) {
  if (!gdjs._dinoTrap || !gdjs._dinoTrap.CONFIG) {
    return;
  }

  const DT = gdjs._dinoTrap;
  const game = runtimeScene.getGame();
  const inputMgr = game.getInputManager();
  const globalVars = game.getVariables();
  const sceneVars = runtimeScene.getVariables();

  // Pré-aloca estrutura de entrada uma única vez
  if (!DT.INPUT) {
    DT.INPUT = {
      moveX: 0,
      moveY: 0,
      jumpHeld: false,
      jumpPressed: false,
      duckHeld: false,
      policeHeld: false,
      policePressed: false,
      visionHeld: false,
      visionPressed: false,
      pauseHeld: false,
      pausePressed: false,
      _prevJump: false,
      _prevPolice: false,
      _prevVision: false,
      _prevPause: false,
      _coords: [0, 0]
    };
  }

  const inp = DT.INPUT;
  const isPaused = sceneVars.get("IsPaused").getAsBoolean();
  const matchState = sceneVars.get("MatchState").getAsString();
  const touchEnabled = globalVars.get("TouchControlsEnabled").getAsBoolean();

  // Pausa (Esc = 27, P = 80) é lida mesmo quando pausado para permitir retomar
  const pauseDown = inputMgr.isKeyPressed(27) || inputMgr.isKeyPressed(80);
  inp.pausePressed = pauseDown && !inp._prevPause;
  inp.pauseHeld = pauseDown;
  inp._prevPause = pauseDown;

  // Congela inputs de gameplay fora do estado PLAYING ou em pausa
  if (isPaused || matchState !== "PLAYING") {
    inp.moveX = 0;
    inp.moveY = 0;
    inp.jumpHeld = false;
    inp.jumpPressed = false;
    inp.duckHeld = false;
    inp.policeHeld = false;
    inp.policePressed = false;
    inp.visionHeld = false;
    inp.visionPressed = false;
    inp._prevJump = false;
    inp._prevPolice = false;
    inp._prevVision = false;
    return;
  }

  // 1. Leitura de Teclado (Desktop)
  let mx = 0;
  let my = 0;
  if (inputMgr.isKeyPressed(37) || inputMgr.isKeyPressed(65)) {
    mx -= 1;
  }
  if (inputMgr.isKeyPressed(39) || inputMgr.isKeyPressed(68)) {
    mx += 1;
  }
  if (inputMgr.isKeyPressed(38) || inputMgr.isKeyPressed(87)) {
    my -= 1;
  }
  if (inputMgr.isKeyPressed(40) || inputMgr.isKeyPressed(83)) {
    my += 1;
  }

  let jumpDown = inputMgr.isKeyPressed(32); // Space
  let duckDown = inputMgr.isKeyPressed(16) || inputMgr.isKeyPressed(67); // Shift / C
  let policeDown = inputMgr.isKeyPressed(74) || inputMgr.isKeyPressed(13); // J / Enter
  let visionDown = inputMgr.isKeyPressed(69) || inputMgr.isKeyPressed(86); // E / V

  // Clique esquerdo do mouse dispara POLICE no Desktop quando fora de botões de UI
  if (!touchEnabled && inputMgr.isMouseButtonPressed(0)) {
    const hudLayer = runtimeScene.hasLayer("HUD") ? runtimeScene.getLayer("HUD") : null;
    const rawMouseX = inputMgr.getCursorX("", 0);
    const rawMouseY = inputMgr.getCursorY("", 0);
    let hitHudButton = false;

    if (hudLayer) {
      const coords = hudLayer.convertCoords(rawMouseX, rawMouseY, 0, inp._coords);
      const hx = coords[0];
      const hy = coords[1];
      const pauseBtns = runtimeScene.getObjects("BtnPause");
      for (let i = 0; i < pauseBtns.length; i++) {
        const b = pauseBtns[i];
        if (!b.isHidden() && hx >= b.getX() && hx <= b.getX() + b.getWidth() && hy >= b.getY() && hy <= b.getY() + b.getHeight()) {
          hitHudButton = true;
          break;
        }
      }
    }

    if (!hitHudButton) {
      policeDown = true;
    }
  }

  // 2. Leitura de TouchControls (Mobile multi-touch)
  if (touchEnabled && runtimeScene.hasLayer("TouchControls")) {
    const touchLayer = runtimeScene.getLayer("TouchControls");

    // 2a. Joystick flutuante (extensão MultitouchJoystick)
    const joysticks = runtimeScene.getObjects("TouchJoystick");
    if (joysticks.length > 0) {
      const joy = joysticks[0];
      const joyBeh = typeof joy.getBehavior === "function" ? joy.getBehavior("MultitouchJoystick") : null;
      if (joyBeh && typeof joyBeh.getForce === "function" && typeof joyBeh.getAngle === "function") {
        const force = joyBeh.getForce();
        if (force > 0.08) {
          const rad = joyBeh.getAngle() * (Math.PI / 180);
          mx += Math.cos(rad) * force;
          my += Math.sin(rad) * force;
        }
      } else if (typeof joy.getAxisX === "function" && typeof joy.getAxisY === "function") {
        mx += joy.getAxisX();
        my += joy.getAxisY();
      }
    }

    // 2b. Botões do losango direito (leitura multi-touch por ID independente do joystick)
    const btnJumpArr = runtimeScene.getObjects("BtnJump");
    const btnDuckArr = runtimeScene.getObjects("BtnDuck");
    const btnVisionArr = runtimeScene.getObjects("BtnVision");
    const btnPoliceArr = runtimeScene.getObjects("BtnPolice");

    const btnJump = btnJumpArr.length > 0 ? btnJumpArr[0] : null;
    const btnDuck = btnDuckArr.length > 0 ? btnDuckArr[0] : null;
    const btnVision = btnVisionArr.length > 0 ? btnVisionArr[0] : null;
    const btnPolice = btnPoliceArr.length > 0 ? btnPoliceArr[0] : null;

    const touchIds = typeof inputMgr.getAllTouchIdentifiers === "function"
      ? inputMgr.getAllTouchIdentifiers()
      : null;

    if (touchIds && touchIds.length > 0) {
      for (let i = 0; i < touchIds.length; i++) {
        const tid = touchIds[i];
        const rawTx = inputMgr.getTouchX(tid);
        const rawTy = inputMgr.getTouchY(tid);
        const tc = touchLayer.convertCoords(rawTx, rawTy, 0, inp._coords);
        const tx = tc[0];
        const ty = tc[1];

        if (btnJump && !btnJump.isHidden() && tx >= btnJump.getX() && tx <= btnJump.getX() + btnJump.getWidth() && ty >= btnJump.getY() && ty <= btnJump.getY() + btnJump.getHeight()) {
          jumpDown = true;
        }
        if (btnDuck && !btnDuck.isHidden() && tx >= btnDuck.getX() && tx <= btnDuck.getX() + btnDuck.getWidth() && ty >= btnDuck.getY() && ty <= btnDuck.getY() + btnDuck.getHeight()) {
          duckDown = true;
        }
        if (btnVision && !btnVision.isHidden() && tx >= btnVision.getX() && tx <= btnVision.getX() + btnVision.getWidth() && ty >= btnVision.getY() && ty <= btnVision.getY() + btnVision.getHeight()) {
          visionDown = true;
        }
        if (btnPolice && !btnPolice.isHidden() && tx >= btnPolice.getX() && tx <= btnPolice.getX() + btnPolice.getWidth() && ty >= btnPolice.getY() && ty <= btnPolice.getY() + btnPolice.getHeight()) {
          policeDown = true;
        }
      }
    } else if (inputMgr.isMouseButtonPressed(0)) {
      // Fallback de teste no Desktop com TouchControls ligado manualmente pelo menu de pausa
      const rawMx = inputMgr.getCursorX("", 0);
      const rawMy = inputMgr.getCursorY("", 0);
      const mc = touchLayer.convertCoords(rawMx, rawMy, 0, inp._coords);
      const tx = mc[0];
      const ty = mc[1];

      if (btnJump && !btnJump.isHidden() && tx >= btnJump.getX() && tx <= btnJump.getX() + btnJump.getWidth() && ty >= btnJump.getY() && ty <= btnJump.getY() + btnJump.getHeight()) {
        jumpDown = true;
      }
      if (btnDuck && !btnDuck.isHidden() && tx >= btnDuck.getX() && tx <= btnDuck.getX() + btnDuck.getWidth() && ty >= btnDuck.getY() && ty <= btnDuck.getY() + btnDuck.getHeight()) {
        duckDown = true;
      }
      if (btnVision && !btnVision.isHidden() && tx >= btnVision.getX() && tx <= btnVision.getX() + btnVision.getWidth() && ty >= btnVision.getY() && ty <= btnVision.getY() + btnVision.getHeight()) {
        visionDown = true;
      }
      if (btnPolice && !btnPolice.isHidden() && tx >= btnPolice.getX() && tx <= btnPolice.getX() + btnPolice.getWidth() && ty >= btnPolice.getY() && ty <= btnPolice.getY() + btnPolice.getHeight()) {
        policeDown = true;
      }
    }
  }

  // 3. Normalização do vetor de movimento (diagonais não excedem velocidade base)
  const magSq = mx * mx + my * my;
  if (magSq > 1.0) {
    const invMag = 1.0 / Math.sqrt(magSq);
    mx *= invMag;
    my *= invMag;
  }

  inp.moveX = mx;
  inp.moveY = my;
  inp.jumpPressed = jumpDown && !inp._prevJump;
  inp.jumpHeld = jumpDown;
  inp.duckHeld = duckDown;
  inp.policePressed = policeDown && !inp._prevPolice;
  inp.policeHeld = policeDown;
  inp.visionPressed = visionDown && !inp._prevVision;
  inp.visionHeld = visionDown;

  inp._prevJump = jumpDown;
  inp._prevPolice = policeDown;
  inp._prevVision = visionDown;
})(runtimeScene);

};

// === scripts/stage2/02_police_fsm_and_z.js ===
window.gdjs._dinoTrapCodeEvents["stage2_02_police_fsm_and_z"] = function(runtimeScene) {
/**
 * DINOSAUR TRAP — Etapa 2 (Bloco JS 2/2)
 * Onde colar: Cena "Gameplay" -> Evento sem condição (a cada frame, após 01_input_layer.js)
 * Objetivo:
 *  - Executar FSM do Policial ("IDLE", "MOVE", "JUMP", "DUCK", "CAPTURE", "STUNNED")
 *  - Simular Eixo Z com gravidade, sombra projetada no chão e hitbox vertical (zMin..zMax)
 *  - Permitir arremesso de gaiola (POLICE) no chão ou no ar com cooldown 0,85s e flip X
 *  - Expor applyPoliceStun(knockbackDirX) com 1,25s de stun + 1,0s de i-frames
 *  - Suavizar câmera horizontal em X (clamp [640, 3200]) sincronizando Background e Playfield
 */
(function updatePoliceFsmAndAxisZ(runtimeScene) {
  if (!gdjs._dinoTrap || !gdjs._dinoTrap.CONFIG || !gdjs._dinoTrap.INPUT) {
    return;
  }

  const DT = gdjs._dinoTrap;
  const CFG = DT.CONFIG;
  const inp = DT.INPUT;
  const sceneVars = runtimeScene.getVariables();

  // Inicializa ou reseta estado do policial ao iniciar nova partida na cena Gameplay
  if (!DT.player) {
    DT.player = {
      state: "IDLE",
      groundX: 280,
      groundY: 540,
      z: 0,
      vz: 0,
      zMin: 0,
      zMax: 86,
      facing: 1,
      cageCooldown: 0,
      captureAnimTimer: 0,
      stunTimer: 0,
      knockbackVx: 0,
      iFramesTimer: 0,
      blinkAccum: 0,
      previewCageActive: false,
      previewCageTimer: 0,
      previewCageStartX: 0,
      previewCageStartY: 0,
      previewCageTargetX: 0,
      previewCageTargetY: 0
    };
  }

  if (!DT.sceneState) {
    DT.sceneState = {
      cameraX: CFG.CAMERA_MIN_X,
      cameraY: CFG.CAMERA_Y,
      initialized: true
    };
  }

  if (!DT.sceneState.playerInitialized) {
    const pInit = DT.player;
    pInit.state = "IDLE";
    pInit.groundX = 280;
    pInit.groundY = 540;
    pInit.z = 0;
    pInit.vz = 0;
    pInit.zMin = 0;
    pInit.zMax = 86;
    pInit.facing = 1;
    pInit.cageCooldown = 0;
    pInit.captureAnimTimer = 0;
    pInit.stunTimer = 0;
    pInit.knockbackVx = 0;
    pInit.iFramesTimer = 0;
    pInit.blinkAccum = 0;
    pInit.previewCageActive = false;
    pInit.previewCageTimer = 0;
    DT.sceneState.cameraX = CFG.CAMERA_MIN_X;
    DT.sceneState.cameraY = CFG.CAMERA_Y;
    DT.sceneState.playerInitialized = true;
  }

  // Helper global para ataques de dinossauros (Etapa 3) e validação de stun
  if (!DT.applyPoliceStun) {
    DT.applyPoliceStun = function applyPoliceStun(scene, knockbackDirX) {
      const pl = gdjs._dinoTrap.player;
      const cfg = gdjs._dinoTrap.CONFIG;
      if (!pl || pl.iFramesTimer > 0 || pl.state === "STUNNED") {
        return false;
      }
      const activeDiff = typeof gdjs._dinoTrap.getActiveDifficulty === "function"
        ? gdjs._dinoTrap.getActiveDifficulty(scene)
        : null;
      const stunDur = (activeDiff && activeDiff.player)
        ? activeDiff.player.stunDurationSec
        : cfg.STUN_DURATION_SEC;

      const dir = knockbackDirX >= 0 ? 1 : -1;
      pl.state = "STUNNED";
      pl.stunTimer = stunDur;
      pl.knockbackVx = dir * 280;
      if (pl.z <= 0) {
        pl.z = 1;
        pl.vz = 230;
      }

      if (activeDiff && activeDiff.resources && activeDiff.resources.livesEnabled) {
        const sVars = scene.getVariables();
        const dmg = activeDiff.player && activeDiff.player.damagePerHit > 0
          ? activeDiff.player.damagePerHit
          : 1;
        const curLives = sVars.get("LivesRemaining").getAsNumber();
        sVars.get("LivesRemaining").setNumber(Math.max(0, curLives - dmg));
      }

      const sm = scene.getSoundManager();
      if (sm && typeof sm.playSound === "function") {
        sm.playSound("sfx_stun.wav", false, 85, 1);
      }
      return true;
    };
  }

  const isPaused = sceneVars.get("IsPaused").getAsBoolean();
  const matchState = sceneVars.get("MatchState").getAsString();
  if (isPaused || matchState !== "PLAYING") {
    return;
  }

  const dt = DT.getDt(runtimeScene);
  const p = DT.player;
  const soundMgr = runtimeScene.getSoundManager();

  // 1. Atualização de cooldowns e temporizadores
  if (p.cageCooldown > 0) {
    p.cageCooldown = Math.max(0, p.cageCooldown - dt);
  }
  if (p.captureAnimTimer > 0) {
    p.captureAnimTimer = Math.max(0, p.captureAnimTimer - dt);
  }
  if (p.iFramesTimer > 0) {
    p.iFramesTimer = Math.max(0, p.iFramesTimer - dt);
    p.blinkAccum += dt;
  } else {
    p.blinkAccum = 0;
  }

  // 2. Transições e dinâmica da FSM
  if (p.state === "STUNNED") {
    p.groundX += p.knockbackVx * dt;
    const damp = Math.max(0, 1 - 5.5 * dt);
    p.knockbackVx *= damp;

    if (p.groundX < CFG.PLAYFIELD_MIN_X) {
      p.groundX = CFG.PLAYFIELD_MIN_X;
    } else if (p.groundX > CFG.PLAYFIELD_MAX_X) {
      p.groundX = CFG.PLAYFIELD_MAX_X;
    }

    if (p.z > 0 || p.vz > 0) {
      p.vz -= CFG.GRAVITY_Z * dt;
      p.z += p.vz * dt;
      if (p.z <= 0) {
        p.z = 0;
        p.vz = 0;
      }
    }

    p.stunTimer -= dt;
    if (p.stunTimer <= 0) {
      p.stunTimer = 0;
      p.knockbackVx = 0;
      p.iFramesTimer = CFG.POST_STUN_IFRAMES_SEC;
      p.state = p.z > 0 ? "JUMP" : "IDLE";
    }
    p.zMin = p.z;
    p.zMax = p.z + 86;
  } else {
    // Direção de olhar (flip Esquerda/Direita acompanha apenas eixo X)
    if (inp.moveX > 0.05) {
      p.facing = 1;
    } else if (inp.moveX < -0.05) {
      p.facing = -1;
    }

    const isDucking = inp.duckHeld && p.z <= 0;
    const speedMult = isDucking ? CFG.POLICE_DUCK_SPEED_MULT : 1.0;

    p.groundX += inp.moveX * CFG.POLICE_SPEED_X * speedMult * dt;
    p.groundY += inp.moveY * CFG.POLICE_SPEED_Y * speedMult * dt;

    if (p.groundX < CFG.PLAYFIELD_MIN_X) {
      p.groundX = CFG.PLAYFIELD_MIN_X;
    } else if (p.groundX > CFG.PLAYFIELD_MAX_X) {
      p.groundX = CFG.PLAYFIELD_MAX_X;
    }
    if (p.groundY < CFG.PLAYFIELD_MIN_Y) {
      p.groundY = CFG.PLAYFIELD_MIN_Y;
    } else if (p.groundY > CFG.PLAYFIELD_MAX_Y) {
      p.groundY = CFG.PLAYFIELD_MAX_Y;
    }

    // Salto (JUMP)
    if (inp.jumpPressed && p.z <= 0) {
      p.vz = CFG.POLICE_JUMP_VELOCITY;
      p.z = 0.01;
      if (soundMgr && typeof soundMgr.playSound === "function") {
        soundMgr.playSound("sfx_jump.wav", false, 80, 1);
      }
    }

    // Disparo da Gaiola (POLICE) — permitido no chão e no ar
    const activeDiff = typeof DT.getActiveDifficulty === "function"
      ? DT.getActiveDifficulty(runtimeScene)
      : null;
    const cagesEnabled = Boolean(activeDiff && activeDiff.resources && activeDiff.resources.cagesEnabled);
    const cagesRemaining = cagesEnabled ? sceneVars.get("CagesRemaining").getAsNumber() : 1;

    if (inp.policePressed && p.cageCooldown <= 0 && (!cagesEnabled || cagesRemaining > 0)) {
      if (cagesEnabled) {
        sceneVars.get("CagesRemaining").setNumber(Math.max(0, cagesRemaining - 1));
      }
      p.cageCooldown = CFG.CAGE_COOLDOWN_SEC;
      p.captureAnimTimer = 0.2;

      let targetX = p.groundX + p.facing * CFG.CAGE_OFFSET_X;
      if (targetX < CFG.PLAYFIELD_MIN_X) {
        targetX = CFG.PLAYFIELD_MIN_X;
      } else if (targetX > CFG.PLAYFIELD_MAX_X) {
        targetX = CFG.PLAYFIELD_MAX_X;
      }
      const targetY = p.groundY;

      if (typeof DT.spawnCage === "function") {
        DT.spawnCage(runtimeScene, p.groundX, p.groundY, p.z + 40, targetX, targetY, p.facing);
      } else {
        // Stub visual da Etapa 2 caso Etapa 3 ainda não esteja acoplada
        p.previewCageActive = true;
        p.previewCageTimer = 0;
        p.previewCageStartX = p.groundX;
        p.previewCageStartY = p.groundY;
        p.previewCageTargetX = targetX;
        p.previewCageTargetY = targetY;
      }

      if (soundMgr && typeof soundMgr.playSound === "function") {
        soundMgr.playSound("sfx_cage_throw.wav", false, 85, 1);
      }
    }

    // Física do Eixo Z
    if (p.z > 0 || p.vz > 0) {
      p.vz -= CFG.GRAVITY_Z * dt;
      p.z += p.vz * dt;
      if (p.z <= 0) {
        p.z = 0;
        p.vz = 0;
      }
    }

    // Resolução de estado da FSM
    if (p.z > 0) {
      p.state = "JUMP";
    } else if (p.captureAnimTimer > 0) {
      p.state = "CAPTURE";
    } else if (inp.duckHeld) {
      p.state = "DUCK";
    } else if (Math.abs(inp.moveX) > 0.05 || Math.abs(inp.moveY) > 0.05) {
      p.state = "MOVE";
    } else {
      p.state = "IDLE";
    }

    // Hitbox virtual no eixo Z
    p.zMin = p.z;
    p.zMax = p.z + (p.state === "DUCK" ? 46 : 86);
  }

  // 3. Atualização do stub CagePreview (somente se CagePool não estiver ativo)
  if (p.previewCageActive && typeof DT.spawnCage !== "function") {
    const previews = runtimeScene.getObjects("CagePreview");
    p.previewCageTimer += dt;
    const flightDur = 0.28;
    const holdDur = 0.45;
    if (previews.length > 0) {
      const cg = previews[0];
      if (p.previewCageTimer <= flightDur) {
        const u = p.previewCageTimer / flightDur;
        const cx = p.previewCageStartX + (p.previewCageTargetX - p.previewCageStartX) * u;
        const cy = p.previewCageStartY + (p.previewCageTargetY - p.previewCageStartY) * u;
        const cz = 4 * 90 * u * (1 - u);
        cg.hide(false);
        cg.setPosition(cx, cy - cz);
        cg.setZOrder(Math.round(cy) + 2);
      } else if (p.previewCageTimer <= flightDur + holdDur) {
        cg.hide(false);
        cg.setPosition(p.previewCageTargetX, p.previewCageTargetY);
        cg.setZOrder(Math.round(p.previewCageTargetY) + 2);
      } else {
        cg.hide(true);
        p.previewCageActive = false;
      }
    } else if (p.previewCageTimer > flightDur + holdDur) {
      p.previewCageActive = false;
    }
  }

  // 4. Sincronização visual de Police e PoliceShadow
  const policeArr = runtimeScene.getObjects("Police");
  if (policeArr.length > 0) {
    const policeObj = policeArr[0];
    policeObj.setPosition(p.groundX, p.groundY - p.z);
    policeObj.setZOrder(Math.round(p.groundY) + 1);

    if (typeof policeObj.flipX === "function") {
      policeObj.flipX(p.facing < 0);
    }

    if (typeof policeObj.setAnimationName === "function") {
      if (p.state === "STUNNED") {
        policeObj.setAnimationName("Stun");
      } else if (p.state === "DUCK") {
        policeObj.setAnimationName("Duck");
      } else {
        policeObj.setAnimationName("Idle");
      }
    }

    if (typeof policeObj.setOpacity === "function") {
      if (p.iFramesTimer > 0) {
        const blinkOn = Math.floor(p.blinkAccum / 0.07) % 2 === 0;
        policeObj.setOpacity(blinkOn ? 110 : 255);
      } else {
        policeObj.setOpacity(255);
      }
    }

    if (typeof policeObj.setColor === "function") {
      if (p.state === "STUNNED") {
        policeObj.setColor("255;165;165");
      } else if (p.captureAnimTimer > 0) {
        policeObj.setColor("225;242;255");
      } else {
        policeObj.setColor("255;255;255");
      }
    }
  }

  const shadowArr = runtimeScene.getObjects("PoliceShadow");
  if (shadowArr.length > 0) {
    const sh = shadowArr[0];
    sh.setPosition(p.groundX, p.groundY);
    sh.setZOrder(Math.round(p.groundY) - 1);
    const shScale = Math.max(0.42, 1.0 - p.z / 260);
    if (typeof sh.setScaleX === "function" && typeof sh.setScaleY === "function") {
      sh.setScaleX(shScale);
      sh.setScaleY(shScale);
    }
    if (typeof sh.setOpacity === "function") {
      sh.setOpacity(Math.round(Math.max(70, 215 - p.z * 0.65)));
    }
  }

  // 5. Câmera X suave sincronizada em Background e Playfield
  let desiredCamX = p.groundX;
  if (desiredCamX < CFG.CAMERA_MIN_X) {
    desiredCamX = CFG.CAMERA_MIN_X;
  } else if (desiredCamX > CFG.CAMERA_MAX_X) {
    desiredCamX = CFG.CAMERA_MAX_X;
  }

  const lerpAlpha = Math.min(1, CFG.CAMERA_LERP_SPEED * dt);
  DT.sceneState.cameraX += (desiredCamX - DT.sceneState.cameraX) * lerpAlpha;

  if (runtimeScene.hasLayer("Background")) {
    const bgLayer = runtimeScene.getLayer("Background");
    bgLayer.setCameraX(DT.sceneState.cameraX);
    bgLayer.setCameraY(CFG.CAMERA_Y);
  }
  if (runtimeScene.hasLayer("Playfield")) {
    const pfLayer = runtimeScene.getLayer("Playfield");
    pfLayer.setCameraX(DT.sceneState.cameraX);
    pfLayer.setCameraY(CFG.CAMERA_Y);
  }
})(runtimeScene);

};

// === scripts/stage3/01_object_pools.js ===
window.gdjs._dinoTrapCodeEvents["stage3_01_object_pools"] = function(runtimeScene) {
/**
 * DINOSAUR TRAP — Etapa 3 (Bloco JS 1/3)
 * Onde colar: Cena "Gameplay" -> Evento "At the beginning of the scene" (após 02_gameplay_init.js)
 * Objetivo:
 *  - Pré-alocar DinoPool (20 slots: Dino + DinoShadow) e CagePool (6 slots: CageDome + CageShadow)
 *  - Eliminar criação/destruição de entidades durante a partida (zero pressão de GC)
 *  - Expor helpers sem alocação: acquireDino, releaseDino, spawnCage, releaseCage, countActiveDinos
 */
(function initObjectPools(runtimeScene) {
  if (!gdjs._dinoTrap || !gdjs._dinoTrap.CONFIG) {
    return;
  }

  const DT = gdjs._dinoTrap;
  const CFG = DT.CONFIG;

  const DINO_POOL_SIZE = 20;
  const CAGE_POOL_SIZE = 6;
  const PARK_X = -2000;
  const PARK_Y = -2000;

  // 1. Pré-alocação do DinoPool
  const dinoSlots = new Array(DINO_POOL_SIZE);
  for (let i = 0; i < DINO_POOL_SIZE; i++) {
    const sprite = runtimeScene.createObject("Dino");
    const shadow = runtimeScene.createObject("DinoShadow");

    if (sprite) {
      sprite.setLayer("Playfield");
      sprite.setPosition(PARK_X, PARK_Y);
      sprite.hide(true);
    }
    if (shadow) {
      shadow.setLayer("Playfield");
      shadow.setPosition(PARK_X, PARK_Y);
      shadow.hide(true);
    }

    dinoSlots[i] = {
      active: false,
      sprite: sprite,
      shadow: shadow,
      variant: "BASIC",
      state: "DESPAWN",
      groundX: PARK_X,
      groundY: PARK_Y,
      z: 0,
      vz: 0,
      vx: 0,
      vy: 0,
      facing: -1,
      stateTimer: 0,
      attackCooldown: 0,
      attackHitApplied: false,
      trappedByCageIndex: -1,
      trappedOffsetX: 0,
      trappedOffsetY: 0,
      roamTargetX: 600,
      roamTargetY: 520,
      waveSpeedMult: 1.0,
      blinkAccum: 0
    };
  }

  // 2. Pré-alocação do CagePool
  const cageSlots = new Array(CAGE_POOL_SIZE);
  for (let i = 0; i < CAGE_POOL_SIZE; i++) {
    const sprite = runtimeScene.createObject("CageDome");
    const shadow = runtimeScene.createObject("CageShadow");

    if (sprite) {
      sprite.setLayer("Playfield");
      sprite.setPosition(PARK_X, PARK_Y);
      sprite.hide(true);
    }
    if (shadow) {
      shadow.setLayer("Playfield");
      shadow.setPosition(PARK_X, PARK_Y);
      shadow.hide(true);
    }

    cageSlots[i] = {
      active: false,
      sprite: sprite,
      shadow: shadow,
      phase: "IDLE",
      startX: PARK_X,
      startY: PARK_Y,
      startZ: 0,
      targetX: PARK_X,
      targetY: PARK_Y,
      groundX: PARK_X,
      groundY: PARK_Y,
      z: 0,
      timer: 0,
      flightDuration: 0.28,
      holdDuration: CFG.CAGE_HOLD_DURATION_SEC,
      missDuration: 0.45,
      capturedCount: 0
    };
  }

  const flyingWarnings = new Array(2);
  for (let i = 0; i < 2; i++) {
    const fw = runtimeScene.createObject("FlyingWarning");
    if (fw) {
      fw.setLayer("HUD");
      fw.setPosition(PARK_X, PARK_Y);
      fw.hide(true);
    }
    flyingWarnings[i] = fw;
  }

  DT.POOL = {
    dinos: dinoSlots,
    dinoCapacity: DINO_POOL_SIZE,
    cages: cageSlots,
    cageCapacity: CAGE_POOL_SIZE,
    flyingWarnings: flyingWarnings
  };

  // 3. Helpers sem alocação por frame
  DT.releaseDino = function releaseDino(index) {
    const pool = gdjs._dinoTrap.POOL;
    if (!pool || index < 0 || index >= pool.dinoCapacity) {
      return;
    }
    const slot = pool.dinos[index];
    slot.active = false;
    slot.state = "DESPAWN";
    slot.groundX = PARK_X;
    slot.groundY = PARK_Y;
    slot.z = 0;
    slot.vz = 0;
    slot.vx = 0;
    slot.vy = 0;
    slot.trappedByCageIndex = -1;
    slot.attackHitApplied = false;
    if (slot.sprite) {
      slot.sprite.setPosition(PARK_X, PARK_Y);
      slot.sprite.hide(true);
      if (typeof slot.sprite.setOpacity === "function") {
        slot.sprite.setOpacity(255);
      }
      if (typeof slot.sprite.setColor === "function") {
        slot.sprite.setColor("255;255;255");
      }
      if (typeof slot.sprite.setScaleX === "function" && typeof slot.sprite.setScaleY === "function") {
        slot.sprite.setScaleX(1);
        slot.sprite.setScaleY(1);
      }
    }
    if (slot.shadow) {
      slot.shadow.setPosition(PARK_X, PARK_Y);
      slot.shadow.hide(true);
    }
  };

  DT.acquireDino = function acquireDino(variant, x, y, facing, waveSpeedMult) {
    const pool = gdjs._dinoTrap.POOL;
    const cfg = gdjs._dinoTrap.CONFIG;
    if (!pool) {
      return -1;
    }

    for (let i = 0; i < pool.dinoCapacity; i++) {
      const slot = pool.dinos[i];
      if (!slot.active) {
        slot.active = true;
        slot.variant = variant;
        slot.attackCooldown = 1.1;
        slot.attackHitApplied = false;
        slot.trappedByCageIndex = -1;
        slot.trappedOffsetX = 0;
        slot.trappedOffsetY = 0;
        slot.waveSpeedMult = waveSpeedMult > 0 ? waveSpeedMult : 1.0;
        slot.blinkAccum = 0;

        if (variant === "FLYING") {
          const activeDiff = typeof gdjs._dinoTrap.getActiveDifficulty === "function"
            ? gdjs._dinoTrap.getActiveDifficulty(runtimeScene)
            : null;
          const flyCfg = activeDiff && activeDiff.flyingDino ? activeDiff.flyingDino : null;
          const showWarn = flyCfg ? Boolean(flyCfg.showWarning) : true;
          const teleSec = flyCfg ? (flyCfg.telegraphSec || 0.65) : 0.65;
          const camX = gdjs._dinoTrap.sceneState ? gdjs._dinoTrap.sceneState.cameraX : cfg.CAMERA_MIN_X;
          const player = gdjs._dinoTrap.player;
          const dir = Math.random() < 0.5 ? 1 : -1;
          const edgeOffset = cfg.VIEWPORT_W * 0.5 + 50;
          let spawnX = dir > 0 ? (camX - edgeOffset) : (camX + edgeOffset);
          if (spawnX < cfg.PLAYFIELD_MIN_X - 40) {
            spawnX = cfg.PLAYFIELD_MIN_X - 40;
          } else if (spawnX > cfg.PLAYFIELD_MAX_X + 40) {
            spawnX = cfg.PLAYFIELD_MAX_X + 40;
          }
          let laneY = player ? player.groundY : y;
          if (laneY < cfg.PLAYFIELD_MIN_Y + 12) {
            laneY = cfg.PLAYFIELD_MIN_Y + 12;
          } else if (laneY > cfg.PLAYFIELD_MAX_Y - 12) {
            laneY = cfg.PLAYFIELD_MAX_Y - 12;
          }

          slot.facing = dir;
          slot.groundX = spawnX;
          slot.groundY = laneY;
          slot.z = 22;
          slot.vz = 0;
          slot.vx = 0;
          slot.vy = 0;
          slot.state = showWarn ? "TELEGRAPH" : "ATTACK";
          slot.stateTimer = showWarn ? teleSec : 0;

          if (!showWarn) {
            const sm = runtimeScene.getSoundManager();
            if (sm && typeof sm.playSound === "function") {
              sm.playSound("sfx_flying_swoop.wav", false, 85, 1);
            }
          }

          if (slot.sprite) {
            slot.sprite.hide(false);
            slot.sprite.setPosition(slot.groundX, slot.groundY - slot.z);
            if (typeof slot.sprite.setOpacity === "function") {
              slot.sprite.setOpacity(255);
            }
            if (typeof slot.sprite.setColor === "function") {
              slot.sprite.setColor("255;255;255");
            }
            if (typeof slot.sprite.setScaleX === "function" && typeof slot.sprite.setScaleY === "function") {
              slot.sprite.setScaleX(1);
              slot.sprite.setScaleY(1);
            }
            if (typeof slot.sprite.flipX === "function") {
              slot.sprite.flipX(slot.facing < 0);
            }
            if (typeof slot.sprite.setAnimationName === "function") {
              slot.sprite.setAnimationName("Flying");
            }
          }
          if (slot.shadow) {
            slot.shadow.hide(false);
            slot.shadow.setPosition(slot.groundX, slot.groundY);
          }
          return i;
        }

        slot.state = "SPAWN";
        slot.groundX = x;
        slot.groundY = y;
        slot.z = 26;
        slot.vz = 140;
        slot.vx = 0;
        slot.vy = 0;
        slot.facing = facing >= 0 ? 1 : -1;
        slot.stateTimer = 0.42;

        // Define destino inicial de patrulha dentro do corredor
        let rx = x + (Math.random() * 520 - 260);
        if (rx < cfg.PLAYFIELD_MIN_X + 40) {
          rx = cfg.PLAYFIELD_MIN_X + 40;
        } else if (rx > cfg.PLAYFIELD_MAX_X - 40) {
          rx = cfg.PLAYFIELD_MAX_X - 40;
        }
        let ry = cfg.PLAYFIELD_MIN_Y + 20 + Math.random() * (cfg.PLAYFIELD_MAX_Y - cfg.PLAYFIELD_MIN_Y - 40);
        slot.roamTargetX = rx;
        slot.roamTargetY = ry;

        if (slot.sprite) {
          slot.sprite.hide(false);
          slot.sprite.setPosition(x, y - slot.z);
          if (typeof slot.sprite.setOpacity === "function") {
            slot.sprite.setOpacity(60);
          }
          if (typeof slot.sprite.setColor === "function") {
            slot.sprite.setColor("255;255;255");
          }
          if (typeof slot.sprite.setScaleX === "function" && typeof slot.sprite.setScaleY === "function") {
            slot.sprite.setScaleX(1);
            slot.sprite.setScaleY(1);
          }
          if (typeof slot.sprite.flipX === "function") {
            slot.sprite.flipX(slot.facing < 0);
          }
          if (typeof slot.sprite.setAnimationName === "function") {
            if (variant === "LOW_ATTACK") {
              slot.sprite.setAnimationName("Low");
            } else if (variant === "HIGH_ATTACK") {
              slot.sprite.setAnimationName("High");
            } else {
              slot.sprite.setAnimationName("Basic");
            }
          }
        }
        if (slot.shadow) {
          slot.shadow.hide(false);
          slot.shadow.setPosition(x, y);
        }
        return i;
      }
    }
    return -1;
  };

  DT.releaseCage = function releaseCage(index) {
    const pool = gdjs._dinoTrap.POOL;
    if (!pool || index < 0 || index >= pool.cageCapacity) {
      return;
    }
    const cage = pool.cages[index];
    cage.active = false;
    cage.phase = "IDLE";
    cage.timer = 0;
    cage.capturedCount = 0;
    cage.groundX = PARK_X;
    cage.groundY = PARK_Y;
    cage.z = 0;
    if (cage.sprite) {
      cage.sprite.setPosition(PARK_X, PARK_Y);
      cage.sprite.hide(true);
      if (typeof cage.sprite.setOpacity === "function") {
        cage.sprite.setOpacity(255);
      }
      if (typeof cage.sprite.setScaleX === "function" && typeof cage.sprite.setScaleY === "function") {
        cage.sprite.setScaleX(1);
        cage.sprite.setScaleY(1);
      }
    }
    if (cage.shadow) {
      cage.shadow.setPosition(PARK_X, PARK_Y);
      cage.shadow.hide(true);
    }
  };

  DT.spawnCage = function spawnCage(_scene, startX, startY, startZ, targetX, targetY, _facing) {
    const pool = gdjs._dinoTrap.POOL;
    if (!pool) {
      return -1;
    }

    let chosen = -1;
    for (let i = 0; i < pool.cageCapacity; i++) {
      if (!pool.cages[i].active) {
        chosen = i;
        break;
      }
    }

    // Se todas estiverem ocupadas, recicla uma gaiola em fase MISS
    if (chosen === -1) {
      for (let i = 0; i < pool.cageCapacity; i++) {
        if (pool.cages[i].phase === "MISS") {
          DT.releaseCage(i);
          chosen = i;
          break;
        }
      }
    }

    if (chosen === -1) {
      return -1;
    }

    const c = pool.cages[chosen];
    c.active = true;
    c.phase = "FLIGHT";
    c.startX = startX;
    c.startY = startY;
    c.startZ = startZ;
    c.targetX = targetX;
    c.targetY = targetY;
    c.groundX = startX;
    c.groundY = startY;
    c.z = startZ;
    c.timer = 0;
    c.capturedCount = 0;

    if (c.sprite) {
      c.sprite.hide(false);
      c.sprite.setPosition(startX, startY - startZ);
      if (typeof c.sprite.setOpacity === "function") {
        c.sprite.setOpacity(255);
      }
      if (typeof c.sprite.setScaleX === "function" && typeof c.sprite.setScaleY === "function") {
        c.sprite.setScaleX(0.75);
        c.sprite.setScaleY(0.75);
      }
    }
    if (c.shadow) {
      c.shadow.hide(false);
      c.shadow.setPosition(startX, startY);
    }
    return chosen;
  };

  DT.countActiveDinos = function countActiveDinos() {
    const pool = gdjs._dinoTrap.POOL;
    if (!pool) {
      return 0;
    }
    let count = 0;
    for (let i = 0; i < pool.dinoCapacity; i++) {
      const d = pool.dinos[i];
      if (d.active && d.state !== "TRAPPED" && d.state !== "DESPAWN") {
        count += 1;
      }
    }
    return count;
  };

  DT.countActiveFlyingDinos = function countActiveFlyingDinos() {
    const pool = gdjs._dinoTrap.POOL;
    if (!pool) {
      return 0;
    }
    let count = 0;
    for (let i = 0; i < pool.dinoCapacity; i++) {
      const d = pool.dinos[i];
      if (d.active && d.variant === "FLYING" && d.state !== "TRAPPED" && d.state !== "DESPAWN") {
        count += 1;
      }
    }
    return count;
  };

  DT.hasCageInFlight = function hasCageInFlight() {
    const pool = gdjs._dinoTrap.POOL;
    if (!pool) {
      return false;
    }
    for (let i = 0; i < pool.cageCapacity; i++) {
      const c = pool.cages[i];
      if (c.active && c.phase === "FLIGHT") {
        return true;
      }
    }
    return false;
  };

  if (typeof DT.hasPendingCagePowerup !== "function") {
    DT.hasPendingCagePowerup = function hasPendingCagePowerup() {
      return false;
    };
  }
})(runtimeScene);

};

// === scripts/stage3/02_dino_fsm_and_collision.js ===
window.gdjs._dinoTrapCodeEvents["stage3_02_dino_fsm_and_collision"] = function(runtimeScene) {
/**
 * DINOSAUR TRAP — Etapa 3 (Bloco JS 2/3)
 * Onde colar: Cena "Gameplay" -> Evento sem condição (a cada frame, após 02_police_fsm_and_z.js)
 * Objetivo:
 *  - Atualizar trajetória em arco, impacto, captura múltipla e reciclagem do CagePool
 *  - Executar FSM e IA das 3 variantes de dinossauros (BASIC, LOW_ATTACK, HIGH_ATTACK)
 *  - Resolver colisão 2.5D (X, Y, Z): JUMP esquiva LOW_ATTACK, DUCK esquiva HIGH_ATTACK
 *  - Garantir que apenas o estado ATTACK paralisa o policial (contato passivo não dá stun)
 */
(function updateDinosAndCages25D(runtimeScene) {
  if (!gdjs._dinoTrap || !gdjs._dinoTrap.POOL || !gdjs._dinoTrap.player) {
    return;
  }

  const DT = gdjs._dinoTrap;
  const CFG = DT.CONFIG;
  const pool = DT.POOL;
  const player = DT.player;
  const sceneVars = runtimeScene.getVariables();

  const isPaused = sceneVars.get("IsPaused").getAsBoolean();
  const matchState = sceneVars.get("MatchState").getAsString();
  if (isPaused || matchState !== "PLAYING") {
    return;
  }

  const dt = DT.getDt(runtimeScene);
  const soundMgr = runtimeScene.getSoundManager();
  const dinos = pool.dinos;
  const dinoCap = pool.dinoCapacity;
  const cages = pool.cages;
  const cageCap = pool.cageCapacity;

  const invRxSq = 1.0 / (CFG.CAGE_CAPTURE_RADIUS_X * CFG.CAGE_CAPTURE_RADIUS_X);
  const invRySq = 1.0 / (CFG.CAGE_CAPTURE_RADIUS_Y * CFG.CAGE_CAPTURE_RADIUS_Y);

  // =========================================================================
  // 1. Atualização do CagePool (voo em arco Z -> captura múltipla -> retenção)
  // =========================================================================
  for (let i = 0; i < cageCap; i++) {
    const c = cages[i];
    if (!c.active) {
      continue;
    }

    c.timer += dt;

    if (c.phase === "FLIGHT") {
      const u = Math.min(1.0, c.timer / c.flightDuration);
      c.groundX = c.startX + (c.targetX - c.startX) * u;
      c.groundY = c.startY + (c.targetY - c.startY) * u;
      // Arco parabólico alto que cai em cúpula sobre o alvo
      const linearZ = c.startZ * (1.0 - u);
      const arcZ = 4.0 * 115.0 * u * (1.0 - u);
      c.z = linearZ + arcZ;

      if (c.sprite) {
        c.sprite.setPosition(c.groundX, c.groundY - c.z);
        c.sprite.setZOrder(Math.round(c.groundY) + 4);
        const sc = 0.78 + 0.24 * u;
        if (typeof c.sprite.setScaleX === "function" && typeof c.sprite.setScaleY === "function") {
          c.sprite.setScaleX(sc);
          c.sprite.setScaleY(sc);
        }
      }
      if (c.shadow) {
        c.shadow.setPosition(c.groundX, c.groundY);
        c.shadow.setZOrder(Math.round(c.groundY) - 2);
        const sScale = Math.max(0.45, 1.05 - c.z / 260);
        if (typeof c.shadow.setScaleX === "function" && typeof c.shadow.setScaleY === "function") {
          c.shadow.setScaleX(sScale);
          c.shadow.setScaleY(sScale);
        }
      }

      // Impacto no solo: verifica captura múltipla em elipse 2.5D
      if (u >= 1.0) {
        c.z = 0;
        c.timer = 0;
        let caughtNow = 0;

        for (let j = 0; j < dinoCap; j++) {
          const d = dinos[j];
          if (!d.active || d.state === "TRAPPED" || d.state === "DESPAWN") {
            continue;
          }
          const dx = d.groundX - c.groundX;
          const dy = d.groundY - c.groundY;
          const ellipDist = dx * dx * invRxSq + dy * dy * invRySq;
          if (ellipDist <= 1.0 && d.z <= 72) {
            d.state = "TRAPPED";
            d.trappedByCageIndex = i;
            d.trappedOffsetX = dx * 0.28;
            d.trappedOffsetY = dy * 0.25;
            d.z = 0;
            d.vz = 0;
            d.vx = 0;
            d.vy = 0;
            d.attackHitApplied = true;
            caughtNow += 1;
          }
        }

        if (caughtNow > 0) {
          c.phase = "HOLD";
          c.capturedCount = caughtNow;

          const curCap = sceneVars.get("CapturedCount").getAsNumber();
          sceneVars.get("CapturedCount").setNumber(curCap + caughtNow);

          if (soundMgr && typeof soundMgr.playSound === "function") {
            soundMgr.playSound("sfx_capture.wav", false, 90, 1);
          }

          if (typeof DT.onDinoCapturedPowerupCheck === "function") {
            const activeDiff = typeof DT.getActiveDifficulty === "function"
              ? DT.getActiveDifficulty(runtimeScene)
              : null;
            const cagesEnabled = Boolean(activeDiff && activeDiff.resources && activeDiff.resources.cagesEnabled);
            const isLastCage = cagesEnabled &&
              sceneVars.get("CagesRemaining").getAsNumber() <= 0 &&
              !(typeof DT.hasCageInFlight === "function" && DT.hasCageInFlight());
            DT.onDinoCapturedPowerupCheck(runtimeScene, c.groundX, c.groundY, isLastCage);
          }
        } else {
          c.phase = "MISS";
          c.capturedCount = 0;
        }
      }
    } else if (c.phase === "HOLD") {
      // Cúpula retendo dinossauros com leve vibração durante 1,2s
      const shake = Math.sin(c.timer * 42.0) * 3.0 * Math.max(0, 1.0 - c.timer / c.holdDuration);
      if (c.sprite) {
        c.sprite.setPosition(c.groundX + shake, c.groundY);
        c.sprite.setZOrder(Math.round(c.groundY) + 4);
        const fade = c.timer > c.holdDuration - 0.28
          ? Math.max(0, Math.round(255 * ((c.holdDuration - c.timer) / 0.28)))
          : 255;
        if (typeof c.sprite.setOpacity === "function") {
          c.sprite.setOpacity(fade);
        }
      }
      if (c.shadow) {
        c.shadow.setPosition(c.groundX, c.groundY);
        c.shadow.setZOrder(Math.round(c.groundY) - 2);
      }

      if (c.timer >= c.holdDuration) {
        for (let j = 0; j < dinoCap; j++) {
          if (dinos[j].active && dinos[j].trappedByCageIndex === i) {
            DT.releaseDino(j);
          }
        }
        DT.releaseCage(i);
      }
    } else if (c.phase === "MISS") {
      // Sem captura: desaparece rapidamente em 0,45s
      const alpha = Math.max(0, Math.round(210 * (1.0 - c.timer / c.missDuration)));
      if (c.sprite) {
        c.sprite.setPosition(c.groundX, c.groundY);
        c.sprite.setZOrder(Math.round(c.groundY) + 3);
        if (typeof c.sprite.setOpacity === "function") {
          c.sprite.setOpacity(alpha);
        }
      }
      if (c.shadow) {
        c.shadow.setPosition(c.groundX, c.groundY);
        c.shadow.setZOrder(Math.round(c.groundY) - 2);
      }
      if (c.timer >= c.missDuration) {
        DT.releaseCage(i);
      }
    }
  }

  // =========================================================================
  // 2. Atualização da FSM dos Dinossauros e Colisão 2.5D (X, Y, Z)
  // =========================================================================
  let flyingWarnUsed = 0;
  const flyingWarnings = DT.POOL.flyingWarnings || null;
  const activeDiff = typeof DT.getActiveDifficulty === "function"
    ? DT.getActiveDifficulty(runtimeScene)
    : null;
  const flyCfg = activeDiff && activeDiff.flyingDino ? activeDiff.flyingDino : null;

  for (let i = 0; i < dinoCap; i++) {
    const d = dinos[i];
    if (!d.active) {
      continue;
    }

    if (d.attackCooldown > 0) {
      d.attackCooldown = Math.max(0, d.attackCooldown - dt);
    }

    if (d.state === "SPAWN") {
      d.stateTimer -= dt;
      if (d.z > 0 || d.vz > 0) {
        d.vz -= CFG.GRAVITY_Z * 0.75 * dt;
        d.z += d.vz * dt;
        if (d.z < 0) {
          d.z = 0;
          d.vz = 0;
        }
      }
      const alpha = Math.min(255, Math.round(60 + (1.0 - Math.max(0, d.stateTimer) / 0.42) * 195));
      if (d.sprite && typeof d.sprite.setOpacity === "function") {
        d.sprite.setOpacity(alpha);
      }
      if (d.stateTimer <= 0) {
        d.state = "ROAM";
        d.z = 0;
        d.vz = 0;
        if (d.sprite && typeof d.sprite.setOpacity === "function") {
          d.sprite.setOpacity(255);
        }
      }
    } else if (d.state === "ROAM") {
      const dxPlayer = player.groundX - d.groundX;
      const dyPlayer = player.groundY - d.groundY;
      const absDxPlayer = Math.abs(dxPlayer);
      const absDyPlayer = Math.abs(dyPlayer);

      if (d.variant === "BASIC") {
        const baseSpeed = 115 * d.waveSpeedMult;
        if (absDxPlayer < 210 && absDyPlayer < 88) {
          // Foge suavemente do policial sem atacar
          const fleeX = dxPlayer >= 0 ? -1 : 1;
          const fleeY = dyPlayer >= 0 ? -0.45 : 0.45;
          d.groundX += fleeX * baseSpeed * 1.25 * dt;
          d.groundY += fleeY * baseSpeed * 0.8 * dt;
          d.facing = fleeX;
        } else {
          const toX = d.roamTargetX - d.groundX;
          const toY = d.roamTargetY - d.groundY;
          const distSq = toX * toX + toY * toY;
          if (distSq < 900) {
            let nx = d.groundX + (Math.random() * 680 - 340);
            if (nx < CFG.PLAYFIELD_MIN_X + 50) {
              nx = CFG.PLAYFIELD_MIN_X + 120;
            } else if (nx > CFG.PLAYFIELD_MAX_X - 50) {
              nx = CFG.PLAYFIELD_MAX_X - 120;
            }
            const ny = CFG.PLAYFIELD_MIN_Y + 24 + Math.random() * (CFG.PLAYFIELD_MAX_Y - CFG.PLAYFIELD_MIN_Y - 48);
            d.roamTargetX = nx;
            d.roamTargetY = ny;
          } else {
            const invD = 1.0 / Math.sqrt(distSq);
            d.groundX += toX * invD * baseSpeed * dt;
            d.groundY += toY * invD * baseSpeed * 0.72 * dt;
            if (Math.abs(toX) > 4) {
              d.facing = toX >= 0 ? 1 : -1;
            }
          }
        }
      } else if (d.variant === "LOW_ATTACK") {
        const baseSpeed = 148 * d.waveSpeedMult;
        if (absDxPlayer < 560) {
          // Alinha na faixa Y do policial e posiciona-se para investida rasteira
          d.facing = dxPlayer >= 0 ? 1 : -1;
          const desiredDist = 175;
          let moveDirX = 0;
          if (absDxPlayer > desiredDist + 28) {
            moveDirX = d.facing;
          } else if (absDxPlayer < 95) {
            moveDirX = -d.facing * 0.6;
          }
          const moveDirY = absDyPlayer > 14 ? (dyPlayer >= 0 ? 1 : -1) : 0;
          d.groundX += moveDirX * baseSpeed * dt;
          d.groundY += moveDirY * baseSpeed * 0.78 * dt;

          if (d.attackCooldown <= 0 && absDxPlayer <= 285 && absDxPlayer >= 60 && absDyPlayer <= 42) {
            d.state = "TELEGRAPH";
            d.stateTimer = 0.45;
            d.blinkAccum = 0;
            d.attackHitApplied = false;
          }
        } else {
          const toX = d.roamTargetX - d.groundX;
          const toY = d.roamTargetY - d.groundY;
          const distSq = toX * toX + toY * toY;
          if (distSq < 900) {
            d.roamTargetX = Math.max(CFG.PLAYFIELD_MIN_X + 60, Math.min(CFG.PLAYFIELD_MAX_X - 60, player.groundX + (Math.random() * 700 - 350)));
            d.roamTargetY = CFG.PLAYFIELD_MIN_Y + 24 + Math.random() * (CFG.PLAYFIELD_MAX_Y - CFG.PLAYFIELD_MIN_Y - 48);
          } else {
            const invD = 1.0 / Math.sqrt(distSq);
            d.groundX += toX * invD * baseSpeed * 0.85 * dt;
            d.groundY += toY * invD * baseSpeed * 0.65 * dt;
            d.facing = toX >= 0 ? 1 : -1;
          }
        }
      } else {
        // HIGH_ATTACK
        const baseSpeed = 132 * d.waveSpeedMult;
        if (absDxPlayer < 520) {
          d.facing = dxPlayer >= 0 ? 1 : -1;
          const moveDirX = absDxPlayer > 125 ? d.facing : 0;
          const moveDirY = absDyPlayer > 16 ? (dyPlayer >= 0 ? 1 : -1) : 0;
          d.groundX += moveDirX * baseSpeed * dt;
          d.groundY += moveDirY * baseSpeed * 0.75 * dt;

          if (d.attackCooldown <= 0 && absDxPlayer <= 215 && absDyPlayer <= 46) {
            d.state = "TELEGRAPH";
            d.stateTimer = 0.50;
            d.blinkAccum = 0;
            d.attackHitApplied = false;
          }
        } else {
          const toX = d.roamTargetX - d.groundX;
          const toY = d.roamTargetY - d.groundY;
          const distSq = toX * toX + toY * toY;
          if (distSq < 900) {
            d.roamTargetX = Math.max(CFG.PLAYFIELD_MIN_X + 60, Math.min(CFG.PLAYFIELD_MAX_X - 60, player.groundX + (Math.random() * 640 - 320)));
            d.roamTargetY = CFG.PLAYFIELD_MIN_Y + 24 + Math.random() * (CFG.PLAYFIELD_MAX_Y - CFG.PLAYFIELD_MIN_Y - 48);
          } else {
            const invD = 1.0 / Math.sqrt(distSq);
            d.groundX += toX * invD * baseSpeed * 0.82 * dt;
            d.groundY += toY * invD * baseSpeed * 0.62 * dt;
            d.facing = toX >= 0 ? 1 : -1;
          }
        }
      }
    } else if (d.state === "TELEGRAPH") {
      d.stateTimer -= dt;
      d.blinkAccum += dt;
      if (d.variant === "FLYING") {
        d.z = 22;
        if (flyingWarnings && flyingWarnUsed < flyingWarnings.length) {
          const fw = flyingWarnings[flyingWarnUsed];
          flyingWarnUsed += 1;
          if (fw) {
            fw.hide(false);
            fw.setPosition(d.facing > 0 ? 42 : 1238, d.groundY);
            const pulse = 1.0 + 0.25 * Math.sin(d.blinkAccum * 20.0);
            if (typeof fw.setScaleX === "function" && typeof fw.setScaleY === "function") {
              fw.setScaleX(pulse);
              fw.setScaleY(pulse);
            }
          }
        }
        if (d.stateTimer <= 0) {
          d.state = "ATTACK";
          d.attackHitApplied = false;
          d.stateTimer = 0;
          if (soundMgr && typeof soundMgr.playSound === "function") {
            soundMgr.playSound("sfx_flying_swoop.wav", false, 85, 1);
          }
        }
      } else {
        // Leve recuo visual anunciando a direção do ataque
        d.groundX -= d.facing * 45 * dt;
        if (d.variant === "HIGH_ATTACK") {
          d.z = 8;
        } else {
          d.z = 0;
        }

        if (d.stateTimer <= 0) {
          d.state = "ATTACK";
          d.attackHitApplied = false;
          d.z = 0;
          d.stateTimer = d.variant === "LOW_ATTACK" ? 0.42 : 0.36;
        }
      }
    } else if (d.state === "ATTACK") {
      if (d.variant === "FLYING") {
        d.stateTimer += dt;
        const speedX = flyCfg ? (flyCfg.speedX || 470) : 470;
        d.groundX += d.facing * speedX * dt;
        d.z = 22 + Math.sin(d.stateTimer * 18.0) * 4.0;

        const swoopZMin = flyCfg ? flyCfg.swoopZMin : 10;
        const swoopZMax = flyCfg ? flyCfg.swoopZMax : 34;

        if (!d.attackHitApplied && player.iFramesTimer <= 0 && player.state !== "STUNNED") {
          const dx = Math.abs(d.groundX - player.groundX);
          const dy = Math.abs(d.groundY - player.groundY);
          const zOverlap = player.zMin <= swoopZMax && player.zMax >= swoopZMin;

          if (dx <= 54 && dy <= 30 && zOverlap) {
            d.attackHitApplied = true;
            if (typeof DT.applyPoliceStun === "function") {
              DT.applyPoliceStun(runtimeScene, d.facing);
            }
          }
        }

        if (d.groundX < CFG.PLAYFIELD_MIN_X - 80 || d.groundX > CFG.PLAYFIELD_MAX_X + 80) {
          DT.releaseDino(i);
          continue;
        }
      } else {
        d.stateTimer -= dt;

        let hitRadiusX = 56;
        let hitRadiusY = 30;
        let attackZMin = 0;
        let attackZMax = 34;

        if (d.variant === "LOW_ATTACK") {
          d.groundX += d.facing * 490 * d.waveSpeedMult * dt;
          hitRadiusX = 56;
          hitRadiusY = 30;
          attackZMin = 0;
          attackZMax = 34; // Esquiva: JUMP (player.z > 34)
        } else {
          d.groundX += d.facing * 260 * d.waveSpeedMult * dt;
          hitRadiusX = 64;
          hitRadiusY = 32;
          attackZMin = 50;
          attackZMax = 96; // Esquiva: DUCK (player.zMax <= 46)
        }

        // Colisão 2.5D (X, Y e intervalo Z) somente durante estado ATTACK
        if (!d.attackHitApplied && player.iFramesTimer <= 0 && player.state !== "STUNNED") {
          const dx = Math.abs(d.groundX - player.groundX);
          const dy = Math.abs(d.groundY - player.groundY);
          const zOverlap = player.zMin <= attackZMax && player.zMax >= attackZMin;

          if (dx <= hitRadiusX && dy <= hitRadiusY && zOverlap) {
            d.attackHitApplied = true;
            if (typeof DT.applyPoliceStun === "function") {
              DT.applyPoliceStun(runtimeScene, d.facing);
            }
          }
        }

        if (d.stateTimer <= 0) {
          d.state = "ROAM";
          d.attackCooldown = d.waveSpeedMult > 1.1 ? 1.55 : 2.05;
        }
      }
    } else if (d.state === "TRAPPED") {
      const cIdx = d.trappedByCageIndex;
      if (cIdx >= 0 && cIdx < cageCap && cages[cIdx].active) {
        const cage = cages[cIdx];
        const wiggle = Math.sin(cage.timer * 32.0 + i) * 4.0;
        d.groundX = cage.groundX + d.trappedOffsetX + wiggle;
        d.groundY = cage.groundY + d.trappedOffsetY;
        d.z = 0;
      } else {
        DT.releaseDino(i);
        continue;
      }
    }

    // Clamp dentro da faixa caminhável (voadores atravessam as bordas livremente)
    if (d.state !== "TRAPPED" && d.variant !== "FLYING") {
      if (d.groundX < CFG.PLAYFIELD_MIN_X) {
        d.groundX = CFG.PLAYFIELD_MIN_X;
      } else if (d.groundX > CFG.PLAYFIELD_MAX_X) {
        d.groundX = CFG.PLAYFIELD_MAX_X;
      }
      if (d.groundY < CFG.PLAYFIELD_MIN_Y) {
        d.groundY = CFG.PLAYFIELD_MIN_Y;
      } else if (d.groundY > CFG.PLAYFIELD_MAX_Y) {
        d.groundY = CFG.PLAYFIELD_MAX_Y;
      }
    }

    // Sincronização visual de Dino e DinoShadow
    if (d.sprite) {
      d.sprite.setPosition(d.groundX, d.groundY - d.z);
      d.sprite.setZOrder(Math.round(d.groundY) + 1);
      if (typeof d.sprite.flipX === "function") {
        d.sprite.flipX(d.facing < 0);
      }

      if (typeof d.sprite.setAnimationName === "function") {
        if (d.state === "TRAPPED") {
          d.sprite.setAnimationName("Trapped");
        } else if (d.state === "TELEGRAPH" && d.variant === "LOW_ATTACK") {
          d.sprite.setAnimationName("TelegraphLow");
        } else if (d.state === "TELEGRAPH" && d.variant === "HIGH_ATTACK") {
          d.sprite.setAnimationName("TelegraphHigh");
        } else if (d.variant === "LOW_ATTACK") {
          d.sprite.setAnimationName("Low");
        } else if (d.variant === "HIGH_ATTACK") {
          d.sprite.setAnimationName("High");
        } else if (d.variant === "FLYING") {
          d.sprite.setAnimationName("Flying");
        } else {
          d.sprite.setAnimationName("Basic");
        }
      }

      if (typeof d.sprite.setColor === "function") {
        if (d.state === "TELEGRAPH") {
          const flash = Math.floor(d.blinkAccum / 0.08) % 2 === 0;
          if (d.variant === "LOW_ATTACK") {
            d.sprite.setColor(flash ? "255;235;70" : "255;190;40");
          } else {
            d.sprite.setColor(flash ? "255;85;85" : "255;155;155");
          }
        } else if (d.state === "ATTACK") {
          d.sprite.setColor(d.variant === "LOW_ATTACK" ? "255;215;60" : "255;95;95");
        } else if (d.state === "TRAPPED") {
          d.sprite.setColor("185;225;255");
        } else {
          d.sprite.setColor("255;255;255");
        }
      }

      if (typeof d.sprite.setScaleX === "function" && typeof d.sprite.setScaleY === "function") {
        if (d.state === "TRAPPED") {
          d.sprite.setScaleX(0.82);
          d.sprite.setScaleY(0.82);
        } else if (d.state === "TELEGRAPH" && d.variant === "HIGH_ATTACK") {
          d.sprite.setScaleX(1.0);
          d.sprite.setScaleY(1.1);
        } else if (d.state === "ATTACK" && d.variant === "LOW_ATTACK") {
          d.sprite.setScaleX(1.12);
          d.sprite.setScaleY(0.86);
        } else {
          d.sprite.setScaleX(1.0);
          d.sprite.setScaleY(1.0);
        }
      }
    }

    if (d.shadow) {
      d.shadow.setPosition(d.groundX, d.groundY);
      d.shadow.setZOrder(Math.round(d.groundY) - 1);
      const sScale = Math.max(0.5, 1.0 - d.z / 220);
      if (typeof d.shadow.setScaleX === "function" && typeof d.shadow.setScaleY === "function") {
        d.shadow.setScaleX(sScale);
        d.shadow.setScaleY(sScale);
      }
    }
  }

  // Oculta avisos de voador não utilizados neste frame
  if (flyingWarnings) {
    for (let w = flyingWarnUsed; w < flyingWarnings.length; w++) {
      if (flyingWarnings[w]) {
        flyingWarnings[w].hide(true);
      }
    }
  }
})(runtimeScene);

};

// === scripts/stage3/03_wave_spawner.js ===
window.gdjs._dinoTrapCodeEvents["stage3_03_wave_spawner"] = function(runtimeScene) {
/**
 * DINOSAUR TRAP — Etapa 3 (Bloco JS 3/3)
 * Onde colar: Cena "Gameplay" -> Evento sem condição (a cada frame, após 02_dino_fsm_and_collision.js)
 * Objetivo:
 *  - Gerenciar 6 pontos de spawn escalados para o corredor ativo (3840px ou 1920px no Impossível)
 *  - Controlar progressão das 3 ondas temporais (05:00-03:30, 03:30-01:30, 01:30-00:00) via activeDifficulty.waves
 *  - Garantir política anti soft-lock (minActiveFloor por onda e pesos de variantes sem alocações por frame)
 */
(function updateWaveSpawner(runtimeScene) {
  if (!gdjs._dinoTrap || !gdjs._dinoTrap.POOL || !gdjs._dinoTrap.player) {
    return;
  }

  const DT = gdjs._dinoTrap;
  const CFG = DT.CONFIG;
  const player = DT.player;
  const sceneVars = runtimeScene.getVariables();
  DT.flyingDinoEnabled = true;

  const activeDiff = typeof DT.getActiveDifficulty === "function"
    ? DT.getActiveDifficulty(runtimeScene)
    : null;

  function rollVariantForWave(waveObj, allowFlying) {
    const w = waveObj && waveObj.weights ? waveObj.weights : null;
    if (!w) {
      return "BASIC";
    }
    const wBasic = w.BASIC || 0;
    const wLow = w.LOW_ATTACK || 0;
    const wHigh = w.HIGH_ATTACK || 0;
    const maxFlying = (activeDiff && activeDiff.id === "normal") ? 1 : 2;
    const activeFly = typeof DT.countActiveFlyingDinos === "function" ? DT.countActiveFlyingDinos() : 0;
    const wFly = (allowFlying && activeFly < maxFlying) ? (w.FLYING || 0) : 0;
    const total = wBasic + wLow + wHigh + wFly;
    if (total <= 0) {
      return "BASIC";
    }
    const r = Math.random() * total;
    if (r < wBasic) {
      return "BASIC";
    }
    if (r < wBasic + wLow) {
      return "LOW_ATTACK";
    }
    if (r < wBasic + wLow + wHigh) {
      return "HIGH_ATTACK";
    }
    return "FLYING";
  }

  // Pré-aloca estrutura do spawner uma vez por partida
  if (!DT.spawner) {
    DT.spawner = {
      points: [
        { x: 140, y: 510, activeTimer: 0, active: false },
        { x: 960, y: 450, activeTimer: 0, active: false },
        { x: 1680, y: 590, activeTimer: 0, active: false },
        { x: 2400, y: 470, activeTimer: 0, active: false },
        { x: 3040, y: 610, activeTimer: 0, active: false },
        { x: 3700, y: 520, activeTimer: 0, active: false }
      ],
      spawnTimer: 1.5,
      totalSpawned: 0,
      lastPointIndex: -1,
      initialized: false
    };
  }

  if (!DT.sceneState.spawnerInitialized) {
    const spInit = DT.spawner;
    spInit.spawnTimer = 1.6;
    spInit.totalSpawned = 0;
    spInit.lastPointIndex = -1;

    const minSpawnX = CFG.PLAYFIELD_MIN_X + 72;
    const maxSpawnX = CFG.PLAYFIELD_MAX_X - 72;
    const spanX = Math.max(200, maxSpawnX - minSpawnX);
    const numPtsInit = spInit.points.length;
    for (let i = 0; i < numPtsInit; i++) {
      spInit.points[i].x = Math.round(minSpawnX + (spanX * i) / (numPtsInit - 1));
      spInit.points[i].activeTimer = 0;
      spInit.points[i].active = false;
    }

    // Popula 4 dinossauros iniciais dentro do corredor ativo
    const wave1Obj = activeDiff && activeDiff.waves && activeDiff.waves[0] ? activeDiff.waves[0] : null;
    const initSpeed = wave1Obj ? wave1Obj.speedMult : 1.0;
    const allowFlyInit = Boolean(DT.flyingDinoEnabled && activeDiff && activeDiff.flyingDino && activeDiff.flyingDino.enabled && activeDiff.flyingDino.startWave <= 1);

    const x0 = Math.round(minSpawnX + spanX * 0.19);
    const x1 = Math.round(minSpawnX + spanX * 0.34);
    const x2 = Math.round(minSpawnX + spanX * 0.58);
    const x3 = Math.round(minSpawnX + spanX * 0.85);

    DT.acquireDino(rollVariantForWave(wave1Obj, allowFlyInit), x0, 470, -1, initSpeed);
    DT.acquireDino(rollVariantForWave(wave1Obj, allowFlyInit), x1, 595, -1, initSpeed);
    DT.acquireDino(rollVariantForWave(wave1Obj, allowFlyInit), x2, 520, -1, initSpeed);
    DT.acquireDino(rollVariantForWave(wave1Obj, allowFlyInit), x3, 460, -1, initSpeed);
    spInit.totalSpawned = 4;
    spInit.points[1].activeTimer = 6.0;
    spInit.points[1].active = true;
    spInit.points[2].activeTimer = 6.0;
    spInit.points[2].active = true;
    spInit.points[3].activeTimer = 6.0;
    spInit.points[3].active = true;

    DT.sceneState.spawnerInitialized = true;
  }

  const isPaused = sceneVars.get("IsPaused").getAsBoolean();
  const matchState = sceneVars.get("MatchState").getAsString();
  if (isPaused || matchState !== "PLAYING") {
    return;
  }

  const dt = DT.getDt(runtimeScene);
  const sp = DT.spawner;
  const pts = sp.points;
  const numPts = pts.length;

  // Atualiza temporizadores visuais dos pontos de spawn (para SpawnMarker da VISÃO)
  for (let i = 0; i < numPts; i++) {
    if (pts[i].activeTimer > 0) {
      pts[i].activeTimer = Math.max(0, pts[i].activeTimer - dt);
      pts[i].active = pts[i].activeTimer > 0;
    }
  }

  // Determina onda atual com base em MatchTimer
  const remaining = sceneVars.get("MatchTimer").getAsNumber();
  let wave = 1;
  if (remaining <= CFG.WAVE_3_START_REMAINING) {
    wave = 3;
  } else if (remaining <= CFG.WAVE_2_START_REMAINING) {
    wave = 2;
  }

  if (sceneVars.get("CurrentWave").getAsNumber() !== wave) {
    sceneVars.get("CurrentWave").setNumber(wave);
  }

  const waveObj = (activeDiff && activeDiff.waves && activeDiff.waves[wave - 1])
    ? activeDiff.waves[wave - 1]
    : null;

  let spawnInterval = 3.5;
  let maxSimultaneous = 7;
  let minActiveFloor = 4;
  let speedMult = 1.0;

  if (waveObj) {
    spawnInterval = waveObj.spawnIntervalSec;
    maxSimultaneous = waveObj.maxSimultaneous;
    minActiveFloor = waveObj.minActiveFloor || 4;
    speedMult = waveObj.speedMult;
  } else if (wave === 2) {
    spawnInterval = 2.8;
    maxSimultaneous = 11;
    minActiveFloor = 4;
    speedMult = 1.05;
  } else if (wave === 3) {
    spawnInterval = 2.0;
    maxSimultaneous = 16;
    minActiveFloor = 5;
    speedMult = 1.2;
  }

  const activeDinos = DT.countActiveDinos();

  // Garantia anti soft-lock: se houver poucos alvos ativos, acelera reposição
  if (activeDinos < minActiveFloor && sp.spawnTimer > 0.65) {
    sp.spawnTimer = 0.65;
  }

  sp.spawnTimer -= dt;
  if (sp.spawnTimer > 0) {
    return;
  }

  if (activeDinos >= maxSimultaneous) {
    sp.spawnTimer = 0.55;
    return;
  }

  // Escolhe ponto de spawn fora da proximidade imediata do policial
  let chosenIdx = Math.floor(Math.random() * numPts);
  for (let attempt = 0; attempt < numPts; attempt++) {
    const candIdx = (chosenIdx + attempt) % numPts;
    const cand = pts[candIdx];
    const distX = Math.abs(cand.x - player.groundX);
    if (distX > 220 && candIdx !== sp.lastPointIndex) {
      chosenIdx = candIdx;
      break;
    }
  }

  const pt = pts[chosenIdx];
  const spawnY = CFG.PLAYFIELD_MIN_Y + 30 + Math.random() * (CFG.PLAYFIELD_MAX_Y - CFG.PLAYFIELD_MIN_Y - 60);
  pt.y = spawnY;
  pt.activeTimer = 8.0;
  pt.active = true;
  sp.lastPointIndex = chosenIdx;

  const allowFlying = Boolean(
    DT.flyingDinoEnabled &&
    activeDiff &&
    activeDiff.flyingDino &&
    activeDiff.flyingDino.enabled &&
    wave >= activeDiff.flyingDino.startWave
  );
  const variant = rollVariantForWave(waveObj, allowFlying);

  const facing = pt.x > player.groundX ? -1 : 1;
  const slotIdx = DT.acquireDino(variant, pt.x, spawnY, facing, speedMult);
  if (slotIdx >= 0) {
    sp.totalSpawned += 1;
  }

  // Próximo spawn com pequena variação natural
  sp.spawnTimer = spawnInterval * (0.88 + Math.random() * 0.24);
})(runtimeScene);

};

// === scripts/stage3/04_powerups.js ===
window.gdjs._dinoTrapCodeEvents["stage3_04_powerups"] = function(runtimeScene) {
/**
 * DINOSAUR TRAP — Etapa D4 (Bloco JS 4/4 da Cena Gameplay)
 * Onde colar: Cena "Gameplay" -> Evento sem condição (a cada frame, após 03_wave_spawner.js e antes de 01_match_loop_and_hud.js)
 * Objetivo:
 *  - Expor motor puro de avaliação de power-up (DT.evaluatePowerupNeed) sem alocações
 *  - Gerenciar pool pré-alocado de 1 slot (PowerupItem + PowerupShadow) e toast TxtPowerupNotice
 *  - Processar coleta pós-captura, regra da última gaiola e expiração no chão
 */
(function updatePowerupsSystem(runtimeScene) {
  if (!gdjs._dinoTrap || !gdjs._dinoTrap.CONFIG || !gdjs._dinoTrap.player) {
    return;
  }

  const DT = gdjs._dinoTrap;
  const CFG = DT.CONFIG;
  const PARK_X = -2000;
  const PARK_Y = -2000;
  const sceneVars = runtimeScene.getVariables();
  const t = typeof DT.t === "function" ? DT.t : function fallbackT(k) { return k; };

  // 1. Motor puro de avaliação (sem leitura de DOM/canvas/sprites e sem alocações)
  if (typeof DT.evaluatePowerupNeed !== "function") {
    DT.evaluatePowerupNeed = function evaluatePowerupNeed(
      cfg,
      capturedCount,
      targetCaptures,
      cagesRemaining,
      livesRemaining,
      maxLives,
      cooldownRemaining,
      hasActivePowerup,
      isLastCageCapture
    ) {
      if (!cfg || !cfg.powerups || !cfg.powerups.enabled) {
        return null;
      }
      if (hasActivePowerup) {
        return null;
      }
      const pCfg = cfg.powerups;
      const ratio = targetCaptures > 0 ? capturedCount / targetCaptures : 0;
      if (ratio < pCfg.unlockCaptureRatio) {
        return null;
      }
      if (capturedCount >= targetCaptures) {
        return null;
      }

      // Caso especial da última gaiola (1 -> 0) com captura
      if (isLastCageCapture) {
        if (pCfg.lastCageCaptureRule === "GUARANTEED") {
          return "CAGE";
        }
        if (pCfg.lastCageCaptureRule === "RANDOM_50") {
          return Math.random() < 0.5 ? "CAGE" : null;
        }
        return null;
      }

      if (cooldownRemaining > 0) {
        return null;
      }

      // Prioridade 1: Gaiolas baixas
      const initialCages = cfg.resources && cfg.resources.initialCages ? cfg.resources.initialCages : 0;
      if (cfg.resources && cfg.resources.cagesEnabled && initialCages > 0) {
        const cageRatio = cagesRemaining / initialCages;
        if (cageRatio <= pCfg.cageLowRatio) {
          if (Math.random() <= pCfg.spawnChanceOnCapture) {
            return "CAGE";
          }
          return null;
        }
      }

      // Prioridade 2: Vidas (somente se gaiolas não precisarem de reposição)
      if (cfg.resources && cfg.resources.livesEnabled && maxLives > 0 && livesRemaining < maxLives) {
        const mode = pCfg.lifeTriggerMode;
        let lifeEligible = false;
        if (mode === "BELOW_MAX" || mode === "ANY_MISSING") {
          lifeEligible = true;
        } else if (mode === "CRITICAL_ONLY") {
          lifeEligible = livesRemaining <= (pCfg.lifeCriticalThreshold || 1);
        }
        if (lifeEligible && Math.random() <= pCfg.spawnChanceOnCapture) {
          return "LIFE";
        }
      }

      return null;
    };
  }

  // 2. Estado e pool pré-alocado de 1 slot
  if (!DT.powerupState) {
    DT.powerupState = {
      active: false,
      kind: "",
      x: PARK_X,
      y: PARK_Y,
      age: 0,
      lifeRemaining: 0,
      cooldownRemaining: 0,
      toastTimer: 0,
      sprite: null,
      shadow: null
    };
  }

  const ps = DT.powerupState;
  if (!DT.sceneState.powerupInitialized) {
    ps.active = false;
    ps.kind = "";
    ps.x = PARK_X;
    ps.y = PARK_Y;
    ps.age = 0;
    ps.lifeRemaining = 0;
    ps.cooldownRemaining = 0;
    ps.toastTimer = 0;

    if (!ps.sprite) {
      ps.sprite = runtimeScene.createObject("PowerupItem");
      if (ps.sprite) {
        ps.sprite.setLayer("Playfield");
      }
    }
    if (!ps.shadow) {
      ps.shadow = runtimeScene.createObject("PowerupShadow");
      if (ps.shadow) {
        ps.shadow.setLayer("Playfield");
      }
    }
    if (ps.sprite) {
      ps.sprite.setPosition(PARK_X, PARK_Y);
      ps.sprite.hide(true);
    }
    if (ps.shadow) {
      ps.shadow.setPosition(PARK_X, PARK_Y);
      ps.shadow.hide(true);
    }

    const noticeObjs = runtimeScene.getObjects("TxtPowerupNotice");
    if (noticeObjs.length > 0) {
      noticeObjs[0].hide(true);
    }
    DT.sceneState.powerupInitialized = true;
  }

  // 3. Conecta hasPendingCagePowerup (usado pela Etapa D2)
  DT.hasPendingCagePowerup = function hasPendingCagePowerup() {
    return Boolean(DT.powerupState && DT.powerupState.active && DT.powerupState.kind === "CAGE");
  };

  // 4. Gancho chamado na resolução de captura em 02_dino_fsm_and_collision.js
  DT.onDinoCapturedPowerupCheck = function onDinoCapturedPowerupCheck(scene, capX, capY, isLastCageCapture) {
    const activeDiff = typeof DT.getActiveDifficulty === "function"
      ? DT.getActiveDifficulty(scene)
      : null;
    const sVars = scene.getVariables();
    const captured = sVars.get("CapturedCount").getAsNumber();
    const target = sVars.get("TargetCaptures").getAsNumber();
    const cages = sVars.get("CagesRemaining").getAsNumber();
    const lives = sVars.get("LivesRemaining").getAsNumber();
    const maxLives = sVars.get("MaxLives").getAsNumber();

    const kind = DT.evaluatePowerupNeed(
      activeDiff,
      captured,
      target,
      cages,
      lives,
      maxLives,
      ps.cooldownRemaining,
      ps.active,
      Boolean(isLastCageCapture)
    );

    if (!kind) {
      return false;
    }

    // Clampa dentro da área visível da câmera e limites do corredor
    const camX = DT.sceneState ? DT.sceneState.cameraX : CFG.CAMERA_MIN_X;
    const halfView = CFG.VIEWPORT_W * 0.5 - 80;
    let sx = capX;
    if (sx < camX - halfView) {
      sx = camX - halfView;
    } else if (sx > camX + halfView) {
      sx = camX + halfView;
    }
    if (sx < CFG.PLAYFIELD_MIN_X + 36) {
      sx = CFG.PLAYFIELD_MIN_X + 36;
    } else if (sx > CFG.PLAYFIELD_MAX_X - 36) {
      sx = CFG.PLAYFIELD_MAX_X - 36;
    }

    let sy = capY;
    if (sy < CFG.PLAYFIELD_MIN_Y + 20) {
      sy = CFG.PLAYFIELD_MIN_Y + 20;
    } else if (sy > CFG.PLAYFIELD_MAX_Y - 20) {
      sy = CFG.PLAYFIELD_MAX_Y - 20;
    }

    ps.active = true;
    ps.kind = kind;
    ps.x = sx;
    ps.y = sy;
    ps.age = 0;
    ps.lifeRemaining = activeDiff.powerups.lifetimeSec || 10.0;

    if (ps.sprite) {
      ps.sprite.hide(false);
      ps.sprite.setPosition(sx, sy - 10);
      ps.sprite.setZOrder(Math.round(sy) + 2);
      if (typeof ps.sprite.setOpacity === "function") {
        ps.sprite.setOpacity(255);
      }
      if (typeof ps.sprite.setAnimationName === "function") {
        ps.sprite.setAnimationName(kind === "CAGE" ? "Cage" : "Life");
      }
    }
    if (ps.shadow) {
      ps.shadow.hide(false);
      ps.shadow.setPosition(sx, sy);
      ps.shadow.setZOrder(Math.round(sy) - 1);
    }

    if (isLastCageCapture && kind === "CAGE") {
      ps.toastTimer = 2.0;
      const nObjs = scene.getObjects("TxtPowerupNotice");
      if (nObjs.length > 0) {
        nObjs[0].setString(t("powerup.last_chance_cages"));
        if (typeof nObjs[0].setColor === "function") {
          nObjs[0].setColor("56;189;248");
        }
        nObjs[0].hide(false);
      }
    }
    return true;
  };

  // 5. Atualização por frame
  const isPaused = sceneVars.get("IsPaused").getAsBoolean();
  const matchState = sceneVars.get("MatchState").getAsString();
  if (isPaused || matchState !== "PLAYING") {
    return;
  }

  const dt = DT.getDt(runtimeScene);
  if (ps.cooldownRemaining > 0) {
    ps.cooldownRemaining = Math.max(0, ps.cooldownRemaining - dt);
  }

  if (ps.toastTimer > 0) {
    ps.toastTimer = Math.max(0, ps.toastTimer - dt);
    if (ps.toastTimer <= 0) {
      const noticeObjs = runtimeScene.getObjects("TxtPowerupNotice");
      if (noticeObjs.length > 0) {
        noticeObjs[0].hide(true);
      }
    }
  }

  if (!ps.active) {
    return;
  }

  ps.age += dt;
  ps.lifeRemaining -= dt;

  const activeDiff = typeof DT.getActiveDifficulty === "function"
    ? DT.getActiveDifficulty(runtimeScene)
    : null;
  const pCfg = activeDiff && activeDiff.powerups ? activeDiff.powerups : null;

  // Coleta 2D pelo policial
  const player = DT.player;
  const dx = Math.abs(player.groundX - ps.x);
  const dy = Math.abs(player.groundY - ps.y);

  if (dx <= 44 && dy <= 34) {
    let noticeText = "";
    let noticeColor = "74;222;128";

    if (ps.kind === "CAGE") {
      const addCages = pCfg ? pCfg.cageGrantAmount : 10;
      const curCages = sceneVars.get("CagesRemaining").getAsNumber();
      sceneVars.get("CagesRemaining").setNumber(curCages + addCages);
      noticeText = t("powerup.collected_cages", { amount: addCages });
      noticeColor = "56;189;248";
    } else if (ps.kind === "LIFE") {
      const addLife = pCfg ? pCfg.lifeGrantAmount : 1;
      const curLives = sceneVars.get("LivesRemaining").getAsNumber();
      const maxLives = sceneVars.get("MaxLives").getAsNumber();
      const nextLives = maxLives > 0 ? Math.min(maxLives, curLives + addLife) : curLives + addLife;
      sceneVars.get("LivesRemaining").setNumber(nextLives);
      noticeText = t("powerup.collected_life", { amount: addLife });
      noticeColor = "74;222;128";
    }

    ps.active = false;
    ps.kind = "";
    ps.cooldownRemaining = pCfg ? pCfg.minIntervalSec : 20.0;
    ps.toastTimer = 1.6;

    if (ps.sprite) {
      ps.sprite.setPosition(PARK_X, PARK_Y);
      ps.sprite.hide(true);
    }
    if (ps.shadow) {
      ps.shadow.setPosition(PARK_X, PARK_Y);
      ps.shadow.hide(true);
    }

    const soundMgr = runtimeScene.getSoundManager();
    if (soundMgr && typeof soundMgr.playSound === "function") {
      soundMgr.playSound("sfx_powerup.wav", false, 90, 1);
    }

    const noticeObjs = runtimeScene.getObjects("TxtPowerupNotice");
    if (noticeObjs.length > 0) {
      noticeObjs[0].setString(noticeText);
      if (typeof noticeObjs[0].setColor === "function") {
        noticeObjs[0].setColor(noticeColor);
      }
      noticeObjs[0].hide(false);
    }
    return;
  }

  // Expiração no chão
  if (ps.lifeRemaining <= 0) {
    ps.active = false;
    ps.kind = "";
    ps.cooldownRemaining = pCfg ? pCfg.minIntervalSec * 0.5 : 10.0;
    if (ps.sprite) {
      ps.sprite.setPosition(PARK_X, PARK_Y);
      ps.sprite.hide(true);
    }
    if (ps.shadow) {
      ps.shadow.setPosition(PARK_X, PARK_Y);
      ps.shadow.hide(true);
    }
    return;
  }

  // Animação de flutuação e piscar nos últimos 2,5s
  if (ps.sprite) {
    const hoverZ = 10 + 5 * Math.sin(ps.age * 4.5);
    ps.sprite.setPosition(ps.x, ps.y - hoverZ);
    ps.sprite.setZOrder(Math.round(ps.y) + 2);
    if (typeof ps.sprite.setOpacity === "function") {
      if (ps.lifeRemaining <= 2.5) {
        const blinkOn = Math.floor(ps.age / 0.12) % 2 === 0;
        ps.sprite.setOpacity(blinkOn ? 115 : 255);
      } else {
        ps.sprite.setOpacity(255);
      }
    }
  }
})(runtimeScene);

};

// === scripts/stage4/01_match_loop_and_hud.js ===
window.gdjs._dinoTrapCodeEvents["stage4_01_match_loop_and_hud"] = function(runtimeScene) {
/**
 * DINOSAUR TRAP — Etapa 4 (Bloco JS 1/3)
 * Onde colar: Cena "Gameplay" -> Evento sem condição (a cada frame, após 03_wave_spawner.js)
 * Objetivo:
 *  - Gerenciar cronômetro regressivo de 05:00 (300s) respeitando IsPaused
 *  - Detectar vitória imediata e derrotas (NO_LIVES, NO_CAGES aguardando voo, TIME_UP)
 *  - Disparar obrigatoriamente whistle_end.wav uma única vez antes de transitar para EndScreen
 *  - Atualizar textos do HUD (TxtTimer, TxtScore, TxtWave, TxtVisionCooldown, TxtLives, TxtCages) sem alocações por frame
 */
(function updateMatchLoopAndHud(runtimeScene) {
  if (!gdjs._dinoTrap || !gdjs._dinoTrap.CONFIG) {
    return;
  }

  const DT = gdjs._dinoTrap;
  const game = runtimeScene.getGame();
  const globalVars = game.getVariables();
  const sceneVars = runtimeScene.getVariables();
  const t = typeof DT.t === "function" ? DT.t : function fallbackT(k) { return k; };

  const activeDiff = typeof DT.getActiveDifficulty === "function"
    ? DT.getActiveDifficulty(runtimeScene)
    : null;
  const resCfg = activeDiff && activeDiff.resources ? activeDiff.resources : null;
  const livesEnabled = Boolean(resCfg && resCfg.livesEnabled);
  const cagesEnabled = Boolean(resCfg && resCfg.cagesEnabled);
  const showResourceHud = Boolean(resCfg && resCfg.showResourceHud);

  if (!DT.hudCache) {
    DT.hudCache = {
      lastTimerSec: -1,
      lastCaptured: -1,
      lastWave: -1,
      lastVisionText: "",
      lastLives: -99,
      lastMaxLives: -99,
      lastCages: -99,
      lastBannerReason: "",
      wavePulseTimer: 0,
      endTransitionTimer: 0,
      urgentBlinkAccum: 0
    };
  }

  if (!DT.sceneState.hudInitialized) {
    DT.hudCache.lastTimerSec = -1;
    DT.hudCache.lastCaptured = -1;
    DT.hudCache.lastWave = -1;
    DT.hudCache.lastVisionText = "";
    DT.hudCache.lastLives = -99;
    DT.hudCache.lastMaxLives = -99;
    DT.hudCache.lastCages = -99;
    DT.hudCache.lastBannerReason = "";
    DT.hudCache.wavePulseTimer = 0;
    DT.hudCache.endTransitionTimer = 0;
    DT.hudCache.urgentBlinkAccum = 0;
    DT.sceneState.hudInitialized = true;
  }

  const hc = DT.hudCache;
  const isPaused = sceneVars.get("IsPaused").getAsBoolean();
  let matchState = sceneVars.get("MatchState").getAsString();
  const dt = DT.getDt(runtimeScene);
  const soundMgr = runtimeScene.getSoundManager();

  // 1. Transição pós-encerramento (aguarda reprodução do apito antes da EndScreen)
  if (matchState === "VICTORY" || matchState === "DEFEAT") {
    hc.endTransitionTimer -= dt;
    if (hc.endTransitionTimer <= 0) {
      const replaceCode = (gdjs.RuntimeScene && gdjs.RuntimeScene.REPLACE_SCENE) ? gdjs.RuntimeScene.REPLACE_SCENE : 2;
      if (typeof runtimeScene.requestChange === "function") {
        runtimeScene.requestChange(replaceCode, "EndScreen");
      }
    }
    return;
  }

  // 2. Cronômetro regressivo e avaliação de vitória / derrota
  let timer = sceneVars.get("MatchTimer").getAsNumber();
  const captured = sceneVars.get("CapturedCount").getAsNumber();
  const target = sceneVars.get("TargetCaptures").getAsNumber();
  const livesRemaining = sceneVars.get("LivesRemaining").getAsNumber();
  const maxLives = sceneVars.get("MaxLives").getAsNumber();
  const cagesRemaining = sceneVars.get("CagesRemaining").getAsNumber();

  function triggerEnd(result, reason, transitionSec) {
    matchState = result;
    sceneVars.get("MatchState").setString(result);
    sceneVars.get("DefeatReason").setString(reason);
    globalVars.get("LastMatchResult").setString(result);
    globalVars.get("LastDefeatReason").setString(reason);
    globalVars.get("LastCapturedCount").setNumber(captured);
    globalVars.get("LastRemainingTime").setNumber(result === "VICTORY" ? timer : 0);

    if (!sceneVars.get("WhistlePlayed").getAsBoolean()) {
      sceneVars.get("WhistlePlayed").setBoolean(true);
      if (soundMgr && typeof soundMgr.playSound === "function") {
        soundMgr.playSound("whistle_end.wav", false, 100, 1);
      }
    }
    hc.endTransitionTimer = transitionSec;
  }

  if (!isPaused && matchState === "PLAYING") {
    timer = Math.max(0, timer - dt);
    sceneVars.get("MatchTimer").setNumber(timer);

    if (captured >= target) {
      triggerEnd("VICTORY", "", 1.4);
    } else if (livesEnabled && livesRemaining <= 0) {
      triggerEnd("DEFEAT", "NO_LIVES", 1.5);
    } else if (
      cagesEnabled &&
      cagesRemaining <= 0 &&
      !(typeof DT.hasCageInFlight === "function" && DT.hasCageInFlight()) &&
      !(typeof DT.hasPendingCagePowerup === "function" && DT.hasPendingCagePowerup())
    ) {
      triggerEnd("DEFEAT", "NO_CAGES", 1.5);
    } else if (timer <= 0) {
      triggerEnd("DEFEAT", "TIME_UP", 1.5);
    }
  }

  // 3. Atualização do HUD — TxtTimer (MM:SS)
  const displaySec = Math.ceil(timer);
  const timerObjs = runtimeScene.getObjects("TxtTimer");
  if (timerObjs.length > 0) {
    const txtTimer = timerObjs[0];
    if (displaySec !== hc.lastTimerSec) {
      hc.lastTimerSec = displaySec;
      const mins = Math.floor(displaySec / 60);
      const secs = displaySec % 60;
      const mm = mins < 10 ? "0" + mins : "" + mins;
      const ss = secs < 10 ? "0" + secs : "" + secs;
      txtTimer.setString(mm + ":" + ss);
    }

    if (timer <= 30 && matchState === "PLAYING" && !isPaused) {
      hc.urgentBlinkAccum += dt;
      const redPulse = Math.floor(hc.urgentBlinkAccum / 0.25) % 2 === 0;
      if (typeof txtTimer.setColor === "function") {
        txtTimer.setColor(redPulse ? "255;75;75" : "255;210;120");
      }
    } else if (typeof txtTimer.setColor === "function") {
      txtTimer.setColor("248;250;252");
    }
  }

  // 4. Atualização do HUD — TxtScore (00 / target)
  if (captured !== hc.lastCaptured) {
    hc.lastCaptured = captured;
    const scoreObjs = runtimeScene.getObjects("TxtScore");
    if (scoreObjs.length > 0) {
      const capStr = captured < 10 ? "0" + captured : "" + captured;
      scoreObjs[0].setString(capStr + " / " + target);
    }
  }

  // 5. Atualização do HUD — TxtLives e TxtCages (ocultos no Muito fácil)
  if (showResourceHud) {
    const livesObjs = runtimeScene.getObjects("TxtLives");
    if (livesObjs.length > 0) {
      const txtLives = livesObjs[0];
      if (livesRemaining !== hc.lastLives || maxLives !== hc.lastMaxLives) {
        hc.lastLives = livesRemaining;
        hc.lastMaxLives = maxLives;
        txtLives.setString(t("hud.lives", { current: livesRemaining, max: maxLives }));
      }
      if (typeof txtLives.setColor === "function") {
        if (livesRemaining <= 1 && matchState === "PLAYING" && !isPaused) {
          hc.urgentBlinkAccum += dt;
          const blink = Math.floor(hc.urgentBlinkAccum / 0.22) % 2 === 0;
          txtLives.setColor(blink ? "248;113;113" : "254;202;202");
        } else {
          txtLives.setColor(livesRemaining <= 1 ? "248;113;113" : "74;222;128");
        }
      }
    }

    const cagesObjs = runtimeScene.getObjects("TxtCages");
    if (cagesObjs.length > 0) {
      const txtCages = cagesObjs[0];
      if (cagesRemaining !== hc.lastCages) {
        hc.lastCages = cagesRemaining;
        txtCages.setString(t("hud.cages", { current: cagesRemaining }));
        if (typeof txtCages.setColor === "function") {
          const initialCages = resCfg && resCfg.initialCages ? resCfg.initialCages : 50;
          const lowRatio = activeDiff && activeDiff.powerups ? activeDiff.powerups.cageLowRatio : 0.20;
          const isLow = cagesRemaining <= Math.ceil(initialCages * lowRatio);
          txtCages.setColor(cagesRemaining <= 5 ? "248;113;113" : (isLow ? "250;204;21" : "56;189;248"));
        }
      }
    }
  }

  // 6. Atualização do HUD — TxtWave (ONDA 1/3 .. 3/3)
  const currentWave = sceneVars.get("CurrentWave").getAsNumber();
  const waveObjs = runtimeScene.getObjects("TxtWave");
  if (waveObjs.length > 0) {
    const txtWave = waveObjs[0];
    if (currentWave !== hc.lastWave) {
      hc.lastWave = currentWave;
      txtWave.setString(t("hud.wave", { current: currentWave }));
      hc.wavePulseTimer = 0.65;
    }
    if (hc.wavePulseTimer > 0) {
      hc.wavePulseTimer = Math.max(0, hc.wavePulseTimer - dt);
      const sc = 1.0 + 0.28 * Math.sin((hc.wavePulseTimer / 0.65) * Math.PI);
      if (typeof txtWave.setScaleX === "function" && typeof txtWave.setScaleY === "function") {
        txtWave.setScaleX(sc);
        txtWave.setScaleY(sc);
      }
    } else if (typeof txtWave.setScaleX === "function" && typeof txtWave.setScaleY === "function") {
      txtWave.setScaleX(1);
      txtWave.setScaleY(1);
    }
  }

  // 7. Atualização do HUD — TxtVisionCooldown
  const visionActive = sceneVars.get("VisionActive").getAsBoolean();
  const visionTimer = sceneVars.get("VisionTimer").getAsNumber();
  const visionCooldown = sceneVars.get("VisionCooldown").getAsNumber();
  let visionLabel = t("hud.vision_ready");
  let visionColor = "56;189;248";

  if (visionActive) {
    visionLabel = t("hud.vision_active", { time: visionTimer.toFixed(1) });
    visionColor = "125;211;252";
  } else if (visionCooldown > 0) {
    visionLabel = t("hud.vision_cooldown", { time: Math.ceil(visionCooldown) });
    visionColor = "148;163;184";
  }

  if (visionLabel !== hc.lastVisionText) {
    hc.lastVisionText = visionLabel;
    const visObjs = runtimeScene.getObjects("TxtVisionCooldown");
    if (visObjs.length > 0) {
      visObjs[0].setString(visionLabel);
      if (typeof visObjs[0].setColor === "function") {
        visObjs[0].setColor(visionColor);
      }
    }
  }

  // 8. Banner opcional de encerramento imediato durante o apito
  const bannerObjs = runtimeScene.getObjects("TxtEndBanner");
  if (bannerObjs.length > 0) {
    const banner = bannerObjs[0];
    if (matchState === "VICTORY") {
      banner.setString(t("hud.banner_victory"));
      banner.hide(false);
    } else if (matchState === "DEFEAT") {
      const reason = sceneVars.get("DefeatReason").getAsString();
      let bannerKey = "hud.banner_defeat_time";
      if (reason === "NO_LIVES") {
        bannerKey = "hud.banner_defeat_lives";
      } else if (reason === "NO_CAGES") {
        bannerKey = "hud.banner_defeat_cages";
      }
      banner.setString(t(bannerKey));
      banner.hide(false);
    } else {
      banner.hide(true);
    }
  }
})(runtimeScene);

};

// === scripts/stage4/02_vision_radar.js ===
window.gdjs._dinoTrapCodeEvents["stage4_02_vision_radar"] = function(runtimeScene) {
/**
 * DINOSAUR TRAP — Etapa 4 (Bloco JS 2/3)
 * Onde colar: Cena "Gameplay" -> Evento sem condição (a cada frame, após 01_match_loop_and_hud.js)
 * Objetivo:
 *  - Controlar habilidade VISÃO (duração 4,0s, cooldown 10,0s) acionada por E/V ou BtnVision
 *  - Gerenciar pools pré-alocados de VisionArrow (12, HUD) e SpawnMarker (6, Playfield) sem GC
 *  - Projetar setas nas bordas esquerda (X=36) / direita (X=1244) alinhadas ao Y dos dinos fora da câmera
 *  - Exibir vinheta azulada VisionVignette e marcadores pulsantes nos pontos de spawn ativos
 */
(function updateVisionRadar(runtimeScene) {
  if (!gdjs._dinoTrap || !gdjs._dinoTrap.CONFIG || !gdjs._dinoTrap.INPUT) {
    return;
  }

  const DT = gdjs._dinoTrap;
  const CFG = DT.CONFIG;
  const inp = DT.INPUT;
  const sceneVars = runtimeScene.getVariables();

  const ARROW_POOL_SIZE = 12;
  const MARKER_POOL_SIZE = 6;
  const PARK_POS = -2000;

  // 1. Pré-alocação dos pools da habilidade VISÃO (uma única vez por cena)
  if (!DT.sceneState.visionPoolsInitialized) {
    const arrows = new Array(ARROW_POOL_SIZE);
    for (let i = 0; i < ARROW_POOL_SIZE; i++) {
      const a = runtimeScene.createObject("VisionArrow");
      if (a) {
        a.setLayer("HUD");
        a.setPosition(PARK_POS, PARK_POS);
        a.hide(true);
      }
      arrows[i] = a;
    }

    const markers = new Array(MARKER_POOL_SIZE);
    for (let i = 0; i < MARKER_POOL_SIZE; i++) {
      const m = runtimeScene.createObject("SpawnMarker");
      if (m) {
        m.setLayer("Playfield");
        m.setPosition(PARK_POS, PARK_POS);
        m.hide(true);
      }
      markers[i] = m;
    }

    DT.VISION_POOLS = {
      arrows: arrows,
      arrowCap: ARROW_POOL_SIZE,
      markers: markers,
      markerCap: MARKER_POOL_SIZE,
      pulseAccum: 0
    };

    const vigArr = runtimeScene.getObjects("VisionVignette");
    if (vigArr.length > 0) {
      vigArr[0].hide(true);
    }

    DT.sceneState.visionPoolsInitialized = true;
  }

  const isPaused = sceneVars.get("IsPaused").getAsBoolean();
  const matchState = sceneVars.get("MatchState").getAsString();
  if (isPaused || matchState !== "PLAYING") {
    return;
  }

  const dt = DT.getDt(runtimeScene);
  const vp = DT.VISION_POOLS;
  const soundMgr = runtimeScene.getSoundManager();

  let visionActive = sceneVars.get("VisionActive").getAsBoolean();
  let visionTimer = sceneVars.get("VisionTimer").getAsNumber();
  let visionCooldown = sceneVars.get("VisionCooldown").getAsNumber();

  // 2. Ativação da habilidade VISÃO (E / V / BtnVision)
  if (inp.visionPressed && !visionActive && visionCooldown <= 0) {
    visionActive = true;
    visionTimer = CFG.VISION_DURATION_SEC;
    vp.pulseAccum = 0;
    sceneVars.get("VisionActive").setBoolean(true);
    sceneVars.get("VisionTimer").setNumber(visionTimer);

    if (soundMgr && typeof soundMgr.playSound === "function") {
      soundMgr.playSound("sfx_vision.wav", false, 85, 1);
    }
  }

  // 3. Atualização de timers e elementos visuais da VISÃO
  const vigArr = runtimeScene.getObjects("VisionVignette");
  const vignette = vigArr.length > 0 ? vigArr[0] : null;

  if (visionActive) {
    visionTimer -= dt;
    vp.pulseAccum += dt;

    if (visionTimer <= 0) {
      visionActive = false;
      visionTimer = 0;
      visionCooldown = CFG.VISION_COOLDOWN_SEC;
      sceneVars.get("VisionActive").setBoolean(false);
      sceneVars.get("VisionTimer").setNumber(0);
      sceneVars.get("VisionCooldown").setNumber(visionCooldown);

      if (vignette) {
        vignette.hide(true);
      }
      for (let i = 0; i < vp.arrowCap; i++) {
        if (vp.arrows[i]) {
          vp.arrows[i].hide(true);
        }
      }
      for (let i = 0; i < vp.markerCap; i++) {
        if (vp.markers[i]) {
          vp.markers[i].hide(true);
        }
      }
    } else {
      sceneVars.get("VisionTimer").setNumber(visionTimer);

      // Vinheta azulada translúcida no HUD
      if (vignette) {
        vignette.hide(false);
        const vigAlpha = Math.round(95 + 25 * Math.sin(vp.pulseAccum * 6.0));
        if (typeof vignette.setOpacity === "function") {
          vignette.setOpacity(vigAlpha);
        }
      }

      // Setas nas bordas para cada dinossauro ativo fora do viewport atual
      const camX = DT.sceneState.cameraX;
      const halfW = CFG.VIEWPORT_W * 0.5;
      const camLeft = camX - halfW + 24;
      const camRight = camX + halfW - 24;

      let arrowIdx = 0;
      if (DT.POOL && DT.POOL.dinos) {
        const dinos = DT.POOL.dinos;
        const dinoCap = DT.POOL.dinoCapacity;
        const arrowPulse = 0.92 + 0.16 * Math.sin(vp.pulseAccum * 10.0);

        for (let i = 0; i < dinoCap; i++) {
          if (arrowIdx >= vp.arrowCap) {
            break;
          }
          const d = dinos[i];
          if (!d.active || d.state === "TRAPPED" || d.state === "DESPAWN") {
            continue;
          }

          let isLeft = false;
          let isRight = false;
          if (d.groundX < camLeft) {
            isLeft = true;
          } else if (d.groundX > camRight) {
            isRight = true;
          }

          if (isLeft || isRight) {
            const arrow = vp.arrows[arrowIdx];
            if (arrow) {
              let ay = d.groundY;
              if (ay < 90) {
                ay = 90;
              } else if (ay > 660) {
                ay = 660;
              }
              arrow.hide(false);
              arrow.setPosition(isLeft ? 36 : 1244, ay);
              if (typeof arrow.setAngle === "function") {
                arrow.setAngle(isLeft ? 180 : 0);
              }
              if (typeof arrow.setScaleX === "function" && typeof arrow.setScaleY === "function") {
                arrow.setScaleX(arrowPulse);
                arrow.setScaleY(arrowPulse);
              }
              if (typeof arrow.setColor === "function") {
                if (d.variant === "FLYING") {
                  arrow.setColor("216;120;255");
                } else if (d.variant === "LOW_ATTACK") {
                  arrow.setColor("255;225;80");
                } else if (d.variant === "HIGH_ATTACK") {
                  arrow.setColor("255;105;105");
                } else {
                  arrow.setColor("90;220;255");
                }
              }
            }
            arrowIdx += 1;
          }
        }
      }

      // Oculta setas não utilizadas neste frame
      for (let i = arrowIdx; i < vp.arrowCap; i++) {
        if (vp.arrows[i]) {
          vp.arrows[i].hide(true);
        }
      }

      // Marcadores nos pontos de spawn do corredor
      if (DT.spawner && DT.spawner.points) {
        const pts = DT.spawner.points;
        const count = Math.min(pts.length, vp.markerCap);
        const pulse = 0.88 + 0.22 * Math.sin(vp.pulseAccum * 8.0);
        for (let i = 0; i < count; i++) {
          const m = vp.markers[i];
          if (!m) {
            continue;
          }
          const pt = pts[i];
          m.hide(false);
          m.setPosition(pt.x, pt.y);
          m.setZOrder(Math.round(pt.y) - 3);
          if (typeof m.setScaleX === "function" && typeof m.setScaleY === "function") {
            m.setScaleX(pt.active ? pulse * 1.15 : pulse * 0.85);
            m.setScaleY(pt.active ? pulse * 1.15 : pulse * 0.85);
          }
          if (typeof m.setOpacity === "function") {
            m.setOpacity(pt.active ? 245 : 145);
          }
        }
      }
    }
  } else {
    if (visionCooldown > 0) {
      visionCooldown = Math.max(0, visionCooldown - dt);
      sceneVars.get("VisionCooldown").setNumber(visionCooldown);
    }
    if (vignette && !vignette.isHidden()) {
      vignette.hide(true);
    }
  }

  // 4. Feedback visual de recarga no botão touch BtnVision
  const btnVisArr = runtimeScene.getObjects("BtnVision");
  if (btnVisArr.length > 0 && typeof btnVisArr[0].setOpacity === "function") {
    btnVisArr[0].setOpacity(!visionActive && visionCooldown > 0 ? 128 : 255);
  }
})(runtimeScene);

};

// === scripts/stage4/03_endscreen_presenter.js ===
window.gdjs._dinoTrapCodeEvents["stage4_03_endscreen_presenter"] = function(runtimeScene) {
/**
 * DINOSAUR TRAP — Etapa 4 (Bloco JS 3/3)
 * Onde colar: Cena "EndScreen" -> Evento "At the beginning of the scene" (JavaScript Code Event)
 * Objetivo:
 *  - Ler LastMatchResult, LastDefeatReason, LastCapturedCount e LastRemainingTime das variáveis globais
 *  - Renderizar título, motivo de derrota, estatísticas e dificuldade usando catálogo i18n
 *  - Preparar reinício limpo ao clicar em BtnRestart (Gameplay) ou BtnBackMenu (MainMenu)
 */
(function initEndScreenPresenter(runtimeScene) {
  const game = runtimeScene.getGame();
  const globalVars = game.getVariables();
  const DT = gdjs._dinoTrap || {};
  const t = typeof DT.t === "function" ? DT.t : function fallbackT(k) { return k; };

  const activeDiff = typeof DT.getActiveDifficulty === "function"
    ? DT.getActiveDifficulty(runtimeScene)
    : null;

  const result = globalVars.get("LastMatchResult").getAsString() || "DEFEAT";
  const defeatReason = globalVars.get("LastDefeatReason").getAsString() || "TIME_UP";
  const captured = globalVars.get("LastCapturedCount").getAsNumber();
  const remaining = Math.max(0, globalVars.get("LastRemainingTime").getAsNumber());
  const target = activeDiff && activeDiff.match
    ? activeDiff.match.targetCaptures
    : (DT.CONFIG ? DT.CONFIG.TARGET_CAPTURES : 50);

  const isVictory = result === "VICTORY";

  const remSec = Math.ceil(remaining);
  const mins = Math.floor(remSec / 60);
  const secs = remSec % 60;
  const mm = mins < 10 ? "0" + mins : "" + mins;
  const ss = secs < 10 ? "0" + secs : "" + secs;
  const capStr = captured < 10 ? "0" + captured : "" + captured;

  let titleKey = "endscreen.title_victory";
  let reasonLine = t("endscreen.bonus_time", { time: mm + ":" + ss });
  if (!isVictory) {
    if (defeatReason === "NO_LIVES") {
      titleKey = "endscreen.title_defeat_lives";
      reasonLine = t("endscreen.stats_reason_lives");
    } else if (defeatReason === "NO_CAGES") {
      titleKey = "endscreen.title_defeat_cages";
      reasonLine = t("endscreen.stats_reason_cages");
    } else {
      titleKey = "endscreen.title_defeat_time";
      reasonLine = t("endscreen.stats_reason_time");
    }
  }

  const titleObjs = runtimeScene.getObjects("TxtEndTitle");
  if (titleObjs.length > 0) {
    const title = titleObjs[0];
    title.setString(t(titleKey));
    if (typeof title.setColor === "function") {
      title.setColor(isVictory ? "74;222;128" : "248;113;113");
    }
  }

  const diffObjs = runtimeScene.getObjects("TxtEndDifficulty");
  if (diffObjs.length > 0 && activeDiff) {
    diffObjs[0].setString(t("endscreen.difficulty_badge", {
      level: t(activeDiff.nameKey)
    }));
    if (activeDiff.accentColor && typeof diffObjs[0].setColor === "function") {
      diffObjs[0].setColor(activeDiff.accentColor);
    }
  }

  const statsObjs = runtimeScene.getObjects("TxtEndStats");
  if (statsObjs.length > 0) {
    statsObjs[0].setString(t("endscreen.stats", {
      captured: capStr,
      target: target,
      bonusLine: reasonLine
    }));
  }

  const btnRestart = runtimeScene.getObjects("BtnRestart");
  if (btnRestart.length > 0) {
    btnRestart[0].setString(t("endscreen.restart"));
  }
  const btnBack = runtimeScene.getObjects("BtnBackMenu");
  if (btnBack.length > 0) {
    btnBack[0].setString(t("endscreen.back_menu"));
  }
})(runtimeScene);

};
