/**
 * DINOSAUR TRAP — Definição das Cenas, Camadas, Objetos e Event Sheets (MainMenu, Gameplay, EndScreen)
 * Conecta as cenas do editor ao runtime GDJS-compatível executando verbatim os scripts das Etapas 1–4.
 */
(function initDinosaurTrapScenes(globalScope) {
  "use strict";

  const gdjs = globalScope.gdjs;

  // Helpers compartilhados de detecção de clique / toque em botões de UI (sem alocações por frame)
  const _uiCoords = [0, 0];
  const _startedTouches = [];

  function isUiButtonTriggered(scene, layerName, objectName) {
    const objs = scene.getObjects(objectName);
    if (objs.length === 0) {
      return false;
    }
    const obj = objs[0];
    if (obj.isHidden()) {
      return false;
    }
    const inputMgr = scene.getGame().getInputManager();
    const layer = scene.getLayer(layerName);

    if (inputMgr._frameMouseClicked) {
      const mc = layer.convertCoords(inputMgr.getCursorX("", 0), inputMgr.getCursorY("", 0), 0, _uiCoords);
      if (obj.hitTestPoint(mc[0], mc[1])) {
        return true;
      }
    }

    for (let i = 0; i < _startedTouches.length; i++) {
      const tid = _startedTouches[i];
      const tc = layer.convertCoords(inputMgr.getTouchX(tid), inputMgr.getTouchY(tid), 0, _uiCoords);
      if (obj.hitTestPoint(tc[0], tc[1])) {
        return true;
      }
    }
    return false;
  }

  function snapshotUiFrameTriggers(scene) {
    const inputMgr = scene.getGame().getInputManager();
    inputMgr._frameMouseClicked = inputMgr.consumeMouseJustPressed();
    inputMgr.consumeStartedTouchIds(_startedTouches);
  }

  // Registro dos Code Events das Etapas 1–4 (carregados como funções via build HTML5)
  gdjs._dinoTrapCodeEvents = gdjs._dinoTrapCodeEvents || {};

  function runCodeEvent(name, scene) {
    const fn = gdjs._dinoTrapCodeEvents[name];
    if (typeof fn === "function") {
      fn(scene);
    }
  }

  // Desenho customizado para a vinheta azulada da habilidade VISÃO
  function drawVisionVignette(ctx) {
    const w = 1280;
    const h = 720;
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 220, w * 0.5, h * 0.5, 760);
    grad.addColorStop(0, "rgba(14, 165, 233, 0.06)");
    grad.addColorStop(0.65, "rgba(2, 132, 199, 0.24)");
    grad.addColorStop(1, "rgba(12, 74, 110, 0.72)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Moldura tática de óculos
    ctx.strokeStyle = "rgba(125, 211, 252, 0.65)";
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, w - 28, h - 28);
  }

  // Desenho customizado do painel de fundo do corredor (faixas da rua + marcações de setor)
  function drawCorridorGuides(ctx) {
    const DT = gdjs._dinoTrap;
    const worldW = (DT && DT.activeMatchBounds && DT.activeMatchBounds.worldWidth)
      ? DT.activeMatchBounds.worldWidth
      : ((DT && DT.CONFIG && DT.CONFIG.WORLD_W) ? DT.CONFIG.WORLD_W : 3840);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 362);
    ctx.lineTo(worldW, 362);
    ctx.moveTo(0, 682);
    ctx.lineTo(worldW, 682);
    ctx.stroke();

    if (worldW < 3840) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.fillRect(worldW, 0, 3840 - worldW, 720);
      ctx.strokeStyle = "rgba(239, 68, 68, 0.85)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(worldW, 340);
      ctx.lineTo(worldW, 700);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(226, 232, 240, 0.28)";
    ctx.font = "700 18px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    const tFn = DT && typeof DT.t === "function" ? DT.t : null;
    for (let x = 320; x < worldW; x += 640) {
      const idx = Math.floor(x / 640) + 1;
      const label = tFn ? tFn("world.sector_label", { index: idx }) : ("SETOR " + idx);
      ctx.fillText(label, x, 386);
    }
  }

  function drawDarkBackdrop(ctx, obj) {
    ctx.fillStyle = obj._tag === "hudbar"
      ? "rgba(15, 23, 42, 0.72)"
      : "rgba(15, 23, 42, 0.80)";
    ctx.fillRect(obj.getX(), obj.getY(), obj.getWidth(), obj.getHeight());
  }

  // ===========================================================================
  // CENA 1: MainMenu
  // ===========================================================================
  const MainMenuScene = {
    name: "MainMenu",
    layers: ["Base layer"],
    variables: {},
    objectDefs: {
      BgSky: { type: "sprite", width: 1280, height: 360, animations: { Default: "bg_sky_horizon.png" }, defaultAnim: "Default", anchorX: 0, anchorY: 0 },
      BgGround: { type: "sprite", width: 1280, height: 360, tileRepeatX: true, trimTileSeam: true, animations: { Default: "bg_ground_tile.png" }, defaultAnim: "Default", anchorX: 0, anchorY: 0 },
      MenuOverlay: { type: "sprite", width: 1280, height: 720, customDraw: drawDarkBackdrop, opacity: 195 },
      ShowcasePolice: { type: "sprite", width: 96, height: 144, animations: { Default: "police_idle.png" }, defaultAnim: "Default", anchorX: 0.5, anchorY: 1 },
      ShowcaseDinoBasic: { type: "sprite", width: 92, height: 86, animations: { Default: "dino_basic.png" }, defaultAnim: "Default", anchorX: 0.5, anchorY: 1 },
      ShowcaseDinoLow: { type: "sprite", width: 102, height: 66, animations: { Default: "dino_low.png" }, defaultAnim: "Default", anchorX: 0.5, anchorY: 1 },
      ShowcaseDinoHigh: { type: "sprite", width: 102, height: 112, animations: { Default: "dino_high.png" }, defaultAnim: "Default", anchorX: 0.5, anchorY: 1 },
      ShowcaseCage: { type: "sprite", width: 120, height: 106, animations: { Default: "cage_dome.png" }, defaultAnim: "Default", anchorX: 0.5, anchorY: 1 },
      TxtTitle: { type: "text", fontSize: 60, fontWeight: "900", align: "center", color: "250;204;21" },
      TxtSubtitle: { type: "text", fontSize: 22, fontWeight: "600", align: "center", color: "226;232;240" },
      TxtDiffLabel: { type: "text", fontSize: 15, fontWeight: "800", align: "center", color: "148;163;184" },
      BtnDiffPrev: { type: "text", width: 64, height: 52, fontSize: 24, fontWeight: "900", color: "248;250;252", bgColor: "#334155", borderColor: "#94a3b8", radius: 12, shadow: false },
      TxtDiffValue: { type: "text", fontSize: 30, fontWeight: "900", align: "center", color: "74;222;128" },
      BtnDiffNext: { type: "text", width: 64, height: 52, fontSize: 24, fontWeight: "900", color: "248;250;252", bgColor: "#334155", borderColor: "#94a3b8", radius: 12, shadow: false },
      TxtDiffSummary: { type: "text", fontSize: 17, fontWeight: "600", align: "center", color: "203;213;225" },
      TxtControls: { type: "text", fontSize: 18, fontWeight: "600", align: "center", color: "186;230;253", lineHeight: 1.55 },
      TxtAudioStatus: { type: "text", fontSize: 16, fontWeight: "700", align: "right", color: "148;163;184" },
      BtnPlay: { type: "text", width: 320, height: 70, fontSize: 30, fontWeight: "800", color: "15;23;42", bgColor: "#22c55e", borderColor: "#bbf7d0", radius: 14, shadow: false }
    },
    initialInstances: [
      { objectName: "BgSky", x: 0, y: 0, zOrder: 0 },
      { objectName: "BgGround", x: 0, y: 360, zOrder: 1 },
      { objectName: "MenuOverlay", x: 0, y: 0, zOrder: 2 },
      { objectName: "ShowcasePolice", x: 250, y: 585, zOrder: 5 },
      { objectName: "ShowcaseDinoBasic", x: 960, y: 570, zOrder: 5 },
      { objectName: "ShowcaseDinoLow", x: 1085, y: 615, zOrder: 6 },
      { objectName: "ShowcaseDinoHigh", x: 1030, y: 510, zOrder: 4 },
      { objectName: "ShowcaseCage", x: 960, y: 576, zOrder: 7, opacity: 215 },
      { objectName: "TxtTitle", x: 640, y: 54, zOrder: 10, text: "DINOSAUR TRAP" },
      { objectName: "TxtSubtitle", x: 640, y: 132, zOrder: 10, text: "Capture 50 dinossauros antes que o cronômetro de 05:00 zere!" },
      { objectName: "TxtDiffLabel", x: 640, y: 180, zOrder: 10, text: "DIFICULDADE" },
      { objectName: "BtnDiffPrev", x: 395, y: 206, zOrder: 12, text: "◀" },
      { objectName: "TxtDiffValue", x: 640, y: 216, zOrder: 10, text: "Muito fácil" },
      { objectName: "BtnDiffNext", x: 821, y: 206, zOrder: 12, text: "▶" },
      { objectName: "TxtDiffSummary", x: 640, y: 274, zOrder: 10, text: "" },
      { objectName: "BtnPlay", x: 480, y: 318, zOrder: 12, text: "▶ JOGAR" },
      { objectName: "TxtControls", x: 640, y: 422, zOrder: 10, text: "CONTROLES DESKTOP:  WASD / Setas = Mover  |  Espaço = Pular (esquiva rasteiro)\nShift / C = Agachar (esquiva alto)  |  J / Enter / Clique = Gaiola  |  E / V = Visão  |  Esc / P = Pausa\nMOBILE: Joystick flutuante à esquerda + 4 botões em losango multi-touch" },
      { objectName: "TxtAudioStatus", x: 1250, y: 24, zOrder: 15, text: "Áudio: aguardando gesto" }
    ],
    onStart: function onStartMainMenu(scene) {
      runCodeEvent("stage1_00_difficulty_and_i18n", scene);
      runCodeEvent("stage1_01_mainmenu_bootstrap", scene);
      scene._menuEnterPrev = true;
      scene._menuLeftPrev = false;
      scene._menuRightPrev = false;
    },
    onStep: function onStepMainMenu(scene) {
      snapshotUiFrameTriggers(scene);
      const game = scene.getGame();
      const globalVars = game.getVariables();
      const inputMgr = game.getInputManager();
      const DT = gdjs._dinoTrap || {};
      const t = typeof DT.t === "function" ? DT.t : function fallbackT(k) { return k; };

      const audioUnlocked = globalVars.get("AudioUnlocked").getAsBoolean();
      const audioObjs = scene.getObjects("TxtAudioStatus");
      if (audioObjs.length > 0) {
        audioObjs[0].setString(t(audioUnlocked ? "menu.audio_ok" : "menu.audio_waiting"));
        audioObjs[0].setColor(audioUnlocked ? "74;222;128" : "250;204;21");
      }

      const leftDown = inputMgr.isKeyPressed(37) || inputMgr.isKeyPressed(65);
      const rightDown = inputMgr.isKeyPressed(39) || inputMgr.isKeyPressed(68);
      const leftJustPressed = leftDown && !scene._menuLeftPrev;
      const rightJustPressed = rightDown && !scene._menuRightPrev;
      scene._menuLeftPrev = leftDown;
      scene._menuRightPrev = rightDown;

      if (isUiButtonTriggered(scene, "Base layer", "BtnDiffPrev") || leftJustPressed) {
        if (typeof DT.stepDifficulty === "function") {
          DT.stepDifficulty(scene, -1);
          DT.updateMainMenuDifficultyUi(scene);
        }
        scene.getSoundManager().playSound("sfx_ui_click.wav", false, 80, 1);
      } else if (isUiButtonTriggered(scene, "Base layer", "BtnDiffNext") || rightJustPressed) {
        if (typeof DT.stepDifficulty === "function") {
          DT.stepDifficulty(scene, 1);
          DT.updateMainMenuDifficultyUi(scene);
        }
        scene.getSoundManager().playSound("sfx_ui_click.wav", false, 80, 1);
      }

      const enterDown = inputMgr.isKeyPressed(13) || inputMgr.isKeyPressed(32);
      const enterJustPressed = enterDown && !scene._menuEnterPrev;
      scene._menuEnterPrev = enterDown;

      if (isUiButtonTriggered(scene, "Base layer", "BtnPlay") || enterJustPressed) {
        if (typeof DT.lockActiveDifficulty === "function") {
          DT.lockActiveDifficulty(scene);
        }
        game.getSoundManager().unlock();
        globalVars.get("AudioUnlocked").setBoolean(true);
        scene.getSoundManager().playSound("sfx_ui_click.wav", false, 85, 1);
        scene.requestChange(gdjs.RuntimeScene.REPLACE_SCENE, "Gameplay");
      }
    }
  };

  // ===========================================================================
  // CENA 2: Gameplay (5 camadas: Background -> Playfield -> HUD -> TouchControls -> PauseMenu)
  // ===========================================================================
  const GameplayScene = {
    name: "Gameplay",
    layers: ["Background", "Playfield", "HUD", "TouchControls", "PauseMenu"],
    variables: {
      MatchTimer: 300,
      CapturedCount: 0,
      TargetCaptures: 50,
      CurrentWave: 1,
      MatchState: "PLAYING",
      IsPaused: false,
      VisionActive: false,
      VisionTimer: 0,
      VisionCooldown: 0,
      WhistlePlayed: false,
      LivesRemaining: -1,
      MaxLives: -1,
      CagesRemaining: -1,
      DefeatReason: ""
    },
    objectDefs: {
      BgSkyWorld: { type: "sprite", layer: "Background", width: 3840, height: 360, tileRepeatX: true, animations: { Default: "bg_sky_horizon.png" }, defaultAnim: "Default", anchorX: 0, anchorY: 0 },
      BgGroundWorld: { type: "sprite", layer: "Background", width: 3840, height: 360, tileRepeatX: true, trimTileSeam: true, animations: { Default: "bg_ground_tile.png" }, defaultAnim: "Default", anchorX: 0, anchorY: 0 },
      BgCorridorGuides: { type: "sprite", layer: "Background", width: 3840, height: 720, customDraw: drawCorridorGuides },

      Police: {
        type: "sprite", layer: "Playfield", width: 64, height: 96, useNaturalSize: true, anchorX: 0.5, anchorY: 1,
        animations: { Idle: "police_idle.png", Duck: "police_duck.png", Stun: "police_stun.png" },
        defaultAnim: "Idle"
      },
      PoliceShadow: { type: "sprite", layer: "Playfield", width: 72, height: 24, anchorX: 0.5, anchorY: 0.5, animations: { Default: "shadow_ellipse.png" }, defaultAnim: "Default" },
      Dino: {
        type: "sprite", layer: "Playfield", width: 78, height: 74, useNaturalSize: true, anchorX: 0.5, anchorY: 1,
        animations: {
          Basic: "dino_basic.png",
          Low: "dino_low.png",
          High: "dino_high.png",
          Flying: "dino_flying.png",
          TelegraphLow: "dino_low.png",
          TelegraphHigh: "dino_high.png",
          Trapped: "dino_basic.png"
        },
        defaultAnim: "Basic"
      },
      DinoShadow: { type: "sprite", layer: "Playfield", width: 72, height: 24, anchorX: 0.5, anchorY: 0.5, animations: { Default: "shadow_ellipse.png" }, defaultAnim: "Default" },
      CageDome: { type: "sprite", layer: "Playfield", width: 108, height: 94, anchorX: 0.5, anchorY: 0.92, animations: { Default: "cage_dome.png" }, defaultAnim: "Default" },
      CageShadow: { type: "sprite", layer: "Playfield", width: 84, height: 26, anchorX: 0.5, anchorY: 0.5, animations: { Default: "shadow_ellipse.png" }, defaultAnim: "Default" },
      PowerupItem: {
        type: "sprite", layer: "Playfield", width: 56, height: 56, anchorX: 0.5, anchorY: 1,
        animations: { Cage: "powerup_cage.png", Life: "powerup_life.png" },
        defaultAnim: "Cage"
      },
      PowerupShadow: { type: "sprite", layer: "Playfield", width: 54, height: 18, anchorX: 0.5, anchorY: 0.5, animations: { Default: "shadow_ellipse.png" }, defaultAnim: "Default" },
      SpawnMarker: { type: "sprite", layer: "Playfield", width: 64, height: 32, anchorX: 0.5, anchorY: 0.5, animations: { Default: "spawn_marker.png" }, defaultAnim: "Default" },

      VisionVignette: { type: "sprite", layer: "HUD", width: 1280, height: 720, customDraw: drawVisionVignette, hidden: true, zOrder: 1 },
      HudTopBar: { type: "sprite", layer: "HUD", width: 1280, height: 78, customDraw: drawDarkBackdrop, tag: "hudbar", zOrder: 2 },
      TxtScore: { type: "text", layer: "HUD", fontSize: 28, fontWeight: "900", align: "left", color: "74;222;128", zOrder: 10 },
      TxtCages: { type: "text", layer: "HUD", fontSize: 17, fontWeight: "800", align: "left", color: "56;189;248", hidden: true, zOrder: 10 },
      TxtTimer: { type: "text", layer: "HUD", fontSize: 36, fontWeight: "900", align: "center", color: "248;250;252", zOrder: 10 },
      TxtLives: { type: "text", layer: "HUD", fontSize: 17, fontWeight: "800", align: "center", color: "74;222;128", hidden: true, zOrder: 10 },
      TxtWave: { type: "text", layer: "HUD", fontSize: 20, fontWeight: "800", align: "center", color: "250;204;21", zOrder: 10 },
      TxtHudDifficulty: { type: "text", layer: "HUD", fontSize: 15, fontWeight: "700", align: "center", color: "203;213;225", zOrder: 10 },
      TxtVisionCooldown: { type: "text", layer: "HUD", fontSize: 18, fontWeight: "800", align: "left", color: "56;189;248", zOrder: 10 },
      TxtHudHint: { type: "text", layer: "HUD", fontSize: 15, fontWeight: "600", align: "center", color: "203;213;225", zOrder: 10 },
      BtnPause: { type: "text", layer: "HUD", width: 124, height: 46, fontSize: 18, fontWeight: "800", color: "248;250;252", bgColor: "#334155", borderColor: "#64748b", radius: 10, shadow: false, zOrder: 12 },
      VisionArrow: { type: "sprite", layer: "HUD", width: 48, height: 48, anchorX: 0.5, anchorY: 0.5, animations: { Default: "vision_arrow.png" }, defaultAnim: "Default", zOrder: 15 },
      FlyingWarning: { type: "sprite", layer: "HUD", width: 48, height: 48, anchorX: 0.5, anchorY: 0.5, animations: { Default: "flying_warning.png" }, defaultAnim: "Default", hidden: true, zOrder: 16 },
      TxtPowerupNotice: { type: "text", layer: "HUD", fontSize: 26, fontWeight: "900", align: "center", color: "74;222;128", hidden: true, zOrder: 24 },
      TxtEndBanner: { type: "text", layer: "HUD", width: 760, height: 92, fontSize: 38, fontWeight: "900", color: "250;204;21", bgColor: "rgba(15, 23, 42, 0.90)", borderColor: "#facc15", radius: 16, hidden: true, zOrder: 30 },

      TouchJoystick: { type: "joystick", layer: "TouchControls", radius: 68, zOrder: 10 },
      BtnJump: { type: "sprite", layer: "TouchControls", width: 96, height: 96, anchorX: 0, anchorY: 0, animations: { Default: "btn_jump.png" }, defaultAnim: "Default", zOrder: 12 },
      BtnDuck: { type: "sprite", layer: "TouchControls", width: 96, height: 96, anchorX: 0, anchorY: 0, animations: { Default: "btn_duck.png" }, defaultAnim: "Default", zOrder: 12 },
      BtnVision: { type: "sprite", layer: "TouchControls", width: 96, height: 96, anchorX: 0, anchorY: 0, animations: { Default: "btn_vision.png" }, defaultAnim: "Default", zOrder: 12 },
      BtnPolice: { type: "sprite", layer: "TouchControls", width: 96, height: 96, anchorX: 0, anchorY: 0, animations: { Default: "btn_police.png" }, defaultAnim: "Default", zOrder: 12 },

      PauseBackdrop: { type: "sprite", layer: "PauseMenu", width: 1280, height: 720, customDraw: drawDarkBackdrop, zOrder: 1 },
      TxtPauseTitle: { type: "text", layer: "PauseMenu", fontSize: 48, fontWeight: "900", align: "center", color: "248;250;252", zOrder: 5 },
      TxtPauseDifficulty: { type: "text", layer: "PauseMenu", fontSize: 19, fontWeight: "700", align: "center", color: "250;204;21", zOrder: 5 },
      BtnResume: { type: "text", layer: "PauseMenu", width: 340, height: 58, fontSize: 22, fontWeight: "800", color: "15;23;42", bgColor: "#22c55e", borderColor: "#bbf7d0", radius: 12, shadow: false, zOrder: 10 },
      BtnToggleTouch: { type: "text", layer: "PauseMenu", width: 340, height: 54, fontSize: 20, fontWeight: "700", color: "248;250;252", bgColor: "#0284c7", borderColor: "#7dd3fc", radius: 12, shadow: false, zOrder: 10 },
      BtnTestWhistle: { type: "text", layer: "PauseMenu", width: 340, height: 54, fontSize: 20, fontWeight: "700", color: "15;23;42", bgColor: "#facc15", borderColor: "#fef08a", radius: 12, shadow: false, zOrder: 10 },
      BtnPauseRestart: { type: "text", layer: "PauseMenu", width: 340, height: 54, fontSize: 20, fontWeight: "700", color: "248;250;252", bgColor: "#475569", borderColor: "#94a3b8", radius: 12, shadow: false, zOrder: 10 },
      BtnPauseMenu: { type: "text", layer: "PauseMenu", width: 340, height: 54, fontSize: 20, fontWeight: "700", color: "248;250;252", bgColor: "#991b1b", borderColor: "#fca5a5", radius: 12, shadow: false, zOrder: 10 }
    },
    initialInstances: [
      { objectName: "BgSkyWorld", x: 0, y: 0, zOrder: 0 },
      { objectName: "BgGroundWorld", x: 0, y: 360, zOrder: 1 },
      { objectName: "BgCorridorGuides", x: 0, y: 0, zOrder: 2 },

      { objectName: "PoliceShadow", x: 280, y: 540, zOrder: 539 },
      { objectName: "Police", x: 280, y: 540, zOrder: 541 },

      { objectName: "VisionVignette", x: 0, y: 0 },
      { objectName: "HudTopBar", x: 0, y: 0 },
      { objectName: "TxtScore", x: 24, y: 14, text: "00 / 50" },
      { objectName: "TxtCages", x: 24, y: 46, text: "" },
      { objectName: "TxtVisionCooldown", x: 205, y: 26, text: "VISÃO PRONTA [E]" },
      { objectName: "TxtTimer", x: 640, y: 10, text: "05:00" },
      { objectName: "TxtLives", x: 640, y: 50, text: "" },
      { objectName: "TxtWave", x: 960, y: 14, text: "ONDA 1/3" },
      { objectName: "TxtHudDifficulty", x: 960, y: 44, text: "" },
      { objectName: "BtnPause", x: 1134, y: 16, text: "⏸ PAUSA" },
      { objectName: "TxtHudHint", x: 640, y: 692, text: "WASD/Setas: Mover  •  Espaço: Pular  •  Shift/C: Agachar  •  J/Enter/Clique: Gaiola  •  E/V: Visão  •  Esc/P: Pausar" },
      { objectName: "TxtPowerupNotice", x: 640, y: 102, text: "" },
      { objectName: "TxtEndBanner", x: 260, y: 300, text: "" },

      { objectName: "TouchJoystick", x: 185, y: 555 },
      { objectName: "BtnJump", x: 1036, y: 422 },
      { objectName: "BtnDuck", x: 1036, y: 598 },
      { objectName: "BtnVision", x: 942, y: 510 },
      { objectName: "BtnPolice", x: 1130, y: 510 },

      { objectName: "PauseBackdrop", x: 0, y: 0 },
      { objectName: "TxtPauseTitle", x: 640, y: 105, text: "JOGO PAUSADO" },
      { objectName: "TxtPauseDifficulty", x: 640, y: 168, text: "" },
      { objectName: "BtnResume", x: 470, y: 215, text: "▶ CONTINUAR" },
      { objectName: "BtnToggleTouch", x: 470, y: 290, text: "CONTROLES TOUCH: OFF" },
      { objectName: "BtnTestWhistle", x: 470, y: 360, text: "🔊 TESTAR APITO FINAL" },
      { objectName: "BtnPauseRestart", x: 470, y: 430, text: "↻ REINICIAR PARTIDA" },
      { objectName: "BtnPauseMenu", x: 470, y: 500, text: "⌂ MENU PRINCIPAL" }
    ],
    onStart: function onStartGameplay(scene) {
      runCodeEvent("stage1_00_difficulty_and_i18n", scene);
      runCodeEvent("stage1_02_gameplay_init", scene);
      runCodeEvent("stage3_01_object_pools", scene);
      // Limpa latches de input para evitar arremesso acidental no frame 1
      if (gdjs._dinoTrap && gdjs._dinoTrap.INPUT) {
        gdjs._dinoTrap.INPUT._prevJump = true;
        gdjs._dinoTrap.INPUT._prevPolice = true;
        gdjs._dinoTrap.INPUT._prevVision = true;
        gdjs._dinoTrap.INPUT._prevPause = true;
      }
    },
    onStep: function onStepGameplay(scene) {
      snapshotUiFrameTriggers(scene);
      const game = scene.getGame();
      const globalVars = game.getVariables();
      const sceneVars = scene.getVariables();
      const touchEnabled = globalVars.get("TouchControlsEnabled").getAsBoolean();
      const isPaused = sceneVars.get("IsPaused").getAsBoolean();

      // Atualiza joystick flutuante antes da camada unificada de input
      const joys = scene.getObjects("TouchJoystick");
      if (joys.length > 0 && typeof joys[0].update === "function") {
        joys[0].update(game.getInputManager(), scene.getLayer("TouchControls"), touchEnabled, isPaused);
      }

      // Oculta legenda de teclado desktop quando TouchControls está ativo
      const hintObjs = scene.getObjects("TxtHudHint");
      if (hintObjs.length > 0) {
        hintObjs[0].hide(touchEnabled);
      }

      // 1. Executa blocos JS oficiais na ordem exata do Event Sheet
      runCodeEvent("stage2_01_input_layer", scene);

      // 2. Controle de Pausa (Esc / P / BtnPause)
      const inp = gdjs._dinoTrap && gdjs._dinoTrap.INPUT;
      const pauseToggledByKey = Boolean(inp && inp.pausePressed);
      const pauseToggledByBtn = !isPaused && isUiButtonTriggered(scene, "HUD", "BtnPause");
      if (pauseToggledByKey || pauseToggledByBtn) {
        const nextPaused = !sceneVars.get("IsPaused").getAsBoolean();
        sceneVars.get("IsPaused").setBoolean(nextPaused);
        scene.getSoundManager().playSound("sfx_ui_click.wav", false, 80, 1);
        if (gdjs._dinoTrap && typeof gdjs._dinoTrap.syncUiLayers === "function") {
          gdjs._dinoTrap.syncUiLayers(scene);
        }
      }

      // 3. Interações do PauseMenu quando pausado
      if (sceneVars.get("IsPaused").getAsBoolean()) {
        const toggleObjs = scene.getObjects("BtnToggleTouch");
        if (toggleObjs.length > 0) {
          const tOn = globalVars.get("TouchControlsEnabled").getAsBoolean();
          const tFn = gdjs._dinoTrap && typeof gdjs._dinoTrap.t === "function" ? gdjs._dinoTrap.t : null;
          toggleObjs[0].setString(tFn ? tFn(tOn ? "pause.touch_on" : "pause.touch_off") : ("CONTROLES TOUCH: " + (tOn ? "ON" : "OFF")));
        }

        if (isUiButtonTriggered(scene, "PauseMenu", "BtnResume")) {
          sceneVars.get("IsPaused").setBoolean(false);
          scene.getSoundManager().playSound("sfx_ui_click.wav", false, 80, 1);
          gdjs._dinoTrap.syncUiLayers(scene);
        } else if (isUiButtonTriggered(scene, "PauseMenu", "BtnToggleTouch")) {
          gdjs._dinoTrap.toggleTouchOverlay(scene);
          scene.getSoundManager().playSound("sfx_ui_click.wav", false, 80, 1);
        } else if (isUiButtonTriggered(scene, "PauseMenu", "BtnTestWhistle")) {
          scene.getSoundManager().playSound("whistle_end.wav", false, 100, 1);
        } else if (isUiButtonTriggered(scene, "PauseMenu", "BtnPauseRestart")) {
          scene.getSoundManager().playSound("sfx_ui_click.wav", false, 80, 1);
          scene.requestChange(gdjs.RuntimeScene.REPLACE_SCENE, "Gameplay");
          return;
        } else if (isUiButtonTriggered(scene, "PauseMenu", "BtnPauseMenu")) {
          scene.getSoundManager().playSound("sfx_ui_click.wav", false, 80, 1);
          scene.requestChange(gdjs.RuntimeScene.REPLACE_SCENE, "MainMenu");
          return;
        }
      }

      // 4. Executa pipeline de Gameplay (Etapas 2, 3 e 4)
      runCodeEvent("stage2_02_police_fsm_and_z", scene);
      runCodeEvent("stage3_02_dino_fsm_and_collision", scene);
      runCodeEvent("stage3_03_wave_spawner", scene);
      runCodeEvent("stage3_04_powerups", scene);
      runCodeEvent("stage4_01_match_loop_and_hud", scene);
      runCodeEvent("stage4_02_vision_radar", scene);
    }
  };

  // ===========================================================================
  // CENA 3: EndScreen
  // ===========================================================================
  const EndScreenScene = {
    name: "EndScreen",
    layers: ["Base layer"],
    variables: {},
    objectDefs: {
      BgSky: { type: "sprite", width: 1280, height: 360, animations: { Default: "bg_sky_horizon.png" }, defaultAnim: "Default", anchorX: 0, anchorY: 0 },
      BgGround: { type: "sprite", width: 1280, height: 360, tileRepeatX: true, trimTileSeam: true, animations: { Default: "bg_ground_tile.png" }, defaultAnim: "Default", anchorX: 0, anchorY: 0 },
      EndOverlay: { type: "sprite", width: 1280, height: 720, customDraw: drawDarkBackdrop, opacity: 220 },
      TxtEndTitle: { type: "text", fontSize: 56, fontWeight: "900", align: "center", color: "250;204;21" },
      TxtEndDifficulty: { type: "text", fontSize: 22, fontWeight: "800", align: "center", color: "250;204;21" },
      TxtEndStats: { type: "text", fontSize: 28, fontWeight: "700", align: "center", color: "241;245;249", lineHeight: 1.55 },
      BtnRestart: { type: "text", width: 340, height: 68, fontSize: 24, fontWeight: "800", color: "15;23;42", bgColor: "#22c55e", borderColor: "#bbf7d0", radius: 14, shadow: false },
      BtnBackMenu: { type: "text", width: 340, height: 62, fontSize: 22, fontWeight: "800", color: "248;250;252", bgColor: "#334155", borderColor: "#94a3b8", radius: 14, shadow: false }
    },
    initialInstances: [
      { objectName: "BgSky", x: 0, y: 0, zOrder: 0 },
      { objectName: "BgGround", x: 0, y: 360, zOrder: 1 },
      { objectName: "EndOverlay", x: 0, y: 0, zOrder: 2 },
      { objectName: "TxtEndTitle", x: 640, y: 138, zOrder: 10, text: "FIM DE PARTIDA" },
      { objectName: "TxtEndDifficulty", x: 640, y: 212, zOrder: 10, text: "" },
      { objectName: "TxtEndStats", x: 640, y: 266, zOrder: 10, text: "" },
      { objectName: "BtnRestart", x: 470, y: 415, zOrder: 12, text: "↻ JOGAR NOVAMENTE" },
      { objectName: "BtnBackMenu", x: 470, y: 505, zOrder: 12, text: "⌂ MENU PRINCIPAL" }
    ],
    onStart: function onStartEndScreen(scene) {
      runCodeEvent("stage1_00_difficulty_and_i18n", scene);
      runCodeEvent("stage4_03_endscreen_presenter", scene);
      scene._endKeyPrev = true;
    },
    onStep: function onStepEndScreen(scene) {
      snapshotUiFrameTriggers(scene);
      const inputMgr = scene.getGame().getInputManager();
      const enterDown = inputMgr.isKeyPressed(13) || inputMgr.isKeyPressed(32);
      const enterJustPressed = enterDown && !scene._endKeyPrev;
      scene._endKeyPrev = enterDown;

      if (isUiButtonTriggered(scene, "Base layer", "BtnRestart") || enterJustPressed) {
        scene.getSoundManager().playSound("sfx_ui_click.wav", false, 85, 1);
        scene.requestChange(gdjs.RuntimeScene.REPLACE_SCENE, "Gameplay");
      } else if (isUiButtonTriggered(scene, "Base layer", "BtnBackMenu") || inputMgr.isKeyPressed(27)) {
        scene.getSoundManager().playSound("sfx_ui_click.wav", false, 85, 1);
        scene.requestChange(gdjs.RuntimeScene.REPLACE_SCENE, "MainMenu");
      }
    }
  };

  gdjs._dinoTrapScenes = {
    MainMenu: MainMenuScene,
    Gameplay: GameplayScene,
    EndScreen: EndScreenScene
  };
})(window);
