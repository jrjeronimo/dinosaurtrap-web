// Gerado automaticamente por scripts/stage5/build_html5.mjs
window.gdjs = window.gdjs || {};
window.gdjs.projectData = {
  "firstLayout": "MainMenu",
  "properties": {
    "name": "Dinosaur Trap",
    "version": "1.0.0",
    "author": "Dinosaur Trap Team",
    "windowWidth": 1280,
    "windowHeight": 720,
    "orientation": "landscape",
    "sizeOnStartupMode": "noChanges",
    "scaleMode": "linear",
    "loadingScreen": {
      "showGDevelopSplash": false,
      "showWatermark": false,
      "backgroundColor": 989018,
      "backgroundColorHex": "#0f172a"
    }
  },
  "resources": {
    "resources": [
      {
        "kind": "image",
        "name": "bg_ground_tile.png",
        "file": "assets/sprites/bg_ground_tile.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "bg_sky_horizon.png",
        "file": "assets/sprites/bg_sky_horizon.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "btn_duck.png",
        "file": "assets/sprites/btn_duck.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "btn_jump.png",
        "file": "assets/sprites/btn_jump.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "btn_police.png",
        "file": "assets/sprites/btn_police.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "btn_vision.png",
        "file": "assets/sprites/btn_vision.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "cage_dome.png",
        "file": "assets/sprites/cage_dome.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "dino_basic.png",
        "file": "assets/sprites/dino_basic.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "dino_flying.png",
        "file": "assets/sprites/dino_flying.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "dino_high.png",
        "file": "assets/sprites/dino_high.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "dino_low.png",
        "file": "assets/sprites/dino_low.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "flying_warning.png",
        "file": "assets/sprites/flying_warning.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "joy_base.png",
        "file": "assets/sprites/joy_base.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "joy_knob.png",
        "file": "assets/sprites/joy_knob.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "police_duck.png",
        "file": "assets/sprites/police_duck.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "police_idle.png",
        "file": "assets/sprites/police_idle.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "police_stun.png",
        "file": "assets/sprites/police_stun.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "powerup_cage.png",
        "file": "assets/sprites/powerup_cage.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "powerup_life.png",
        "file": "assets/sprites/powerup_life.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "shadow_ellipse.png",
        "file": "assets/sprites/shadow_ellipse.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "spawn_marker.png",
        "file": "assets/sprites/spawn_marker.png",
        "preload": true
      },
      {
        "kind": "image",
        "name": "vision_arrow.png",
        "file": "assets/sprites/vision_arrow.png",
        "preload": true
      },
      {
        "kind": "audio",
        "name": "sfx_cage_throw.wav",
        "file": "assets/audio/sfx_cage_throw.wav",
        "preload": true
      },
      {
        "kind": "audio",
        "name": "sfx_capture.wav",
        "file": "assets/audio/sfx_capture.wav",
        "preload": true
      },
      {
        "kind": "audio",
        "name": "sfx_flying_swoop.wav",
        "file": "assets/audio/sfx_flying_swoop.wav",
        "preload": true
      },
      {
        "kind": "audio",
        "name": "sfx_jump.wav",
        "file": "assets/audio/sfx_jump.wav",
        "preload": true
      },
      {
        "kind": "audio",
        "name": "sfx_powerup.wav",
        "file": "assets/audio/sfx_powerup.wav",
        "preload": true
      },
      {
        "kind": "audio",
        "name": "sfx_stun.wav",
        "file": "assets/audio/sfx_stun.wav",
        "preload": true
      },
      {
        "kind": "audio",
        "name": "sfx_ui_click.wav",
        "file": "assets/audio/sfx_ui_click.wav",
        "preload": true
      },
      {
        "kind": "audio",
        "name": "sfx_vision.wav",
        "file": "assets/audio/sfx_vision.wav",
        "preload": true
      },
      {
        "kind": "audio",
        "name": "whistle_end.wav",
        "file": "assets/audio/whistle_end.wav",
        "preload": true
      },
      {
        "kind": "json",
        "name": "config/difficulties/easy.json",
        "file": "config/difficulties/easy.json",
        "preload": true
      },
      {
        "kind": "json",
        "name": "config/difficulties/hard.json",
        "file": "config/difficulties/hard.json",
        "preload": true
      },
      {
        "kind": "json",
        "name": "config/difficulties/impossible.json",
        "file": "config/difficulties/impossible.json",
        "preload": true
      },
      {
        "kind": "json",
        "name": "config/difficulties/index.json",
        "file": "config/difficulties/index.json",
        "preload": true
      },
      {
        "kind": "json",
        "name": "config/difficulties/normal.json",
        "file": "config/difficulties/normal.json",
        "preload": true
      },
      {
        "kind": "json",
        "name": "config/difficulties/very_easy.json",
        "file": "config/difficulties/very_easy.json",
        "preload": true
      },
      {
        "kind": "json",
        "name": "config/i18n/pt-BR.json",
        "file": "config/i18n/pt-BR.json",
        "preload": true
      }
    ]
  }
};
