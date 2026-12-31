import { bootGame } from './shell.js';

const STORAGE_KEY = 'shudama_records_v1';

const AUDIO_CUES = [
  null,
  'audio/roll.wav',
  'audio/slide.wav',
  'audio/ready.wav',
  'audio/set.wav',
  'audio/go.wav',
  'audio/jump.wav',
  'audio/bounce.wav',
  'audio/gem.wav',
  'audio/boost.wav',
  'audio/bumper.wav',
  'audio/gravity.wav',
  'audio/powerup.wav',
  'audio/hourglass.wav',
  'audio/finish.wav',
  'audio/oob.wav',
  'audio/ui.wav',
];

const GLB_CUSTOM_FS = `
bool evalCustomGlbShading(int shadingId, vec3 worldPos, vec3 localPos, vec3 N, vec3 V, vec3 albedo, float alpha, vec3 emissive, float ao, float metallic, float roughness, float time, float isSkinned, out vec4 result) {
  vec3 keyDir = length(uKeyDirAmbient.xyz) > 0.001
    ? normalize(uKeyDirAmbient.xyz)
    : normalize(vec3(-0.52, 0.78, 0.34));
  float ndv = max(dot(N, V), 0.0);
  float shadow = sampleShadowPcf(vShadowPos, N, keyDir);
  float dist = length(uCamPosTime.xyz - worldPos);
  float fog = smoothstep(48.0, 185.0, dist) * 0.42;
  vec3 mistCol = vec3(0.86, 0.84, 0.78);

  if (shadingId == 16) {
    float r = clamp(roughness, 0.16, 0.96);
    float a = r * r;
    float a2 = a * a;
    float k = (r + 1.0) * (r + 1.0) * 0.125;
    float gvDenom = ndv * (1.0 - k) + k;
    vec3 f0 = mix(vec3(0.035), albedo, metallic);
    vec3 diffBase = (1.0 - metallic) * albedo * INV_PI;
    float sunVis = mix(0.38, 1.0, shadow);
    vec3 sunRad = vec3(1.94, 1.76, 1.48) * sunVis;
    vec3 total = shadeGgx(keyDir, sunRad, N, V, diffBase, f0, a2, k, gvDenom);
    vec3 fillDir = normalize(vec3(0.55, 0.42, -0.62));
    total += shadeGgx(fillDir, vec3(0.30, 0.34, 0.40), N, V, diffBase, f0, a2, k, gvDenom);
    for (int i = 0; i < 16; i++) {
      if (i >= uLightCount) break;
      vec4 posRad = uLightPosRad[i];
      vec4 colInt = uLightColInt[i];
      float rad = max(posRad.w, 0.001);
      vec3 toL = posRad.xyz - worldPos;
      float dist2 = dot(toL, toL);
      if (dist2 < rad * rad) {
        float d = sqrt(dist2);
        vec3 L = toL / max(d, 0.0001);
        float ratio = d / rad;
        float win = max(1.0 - ratio * ratio, 0.0);
        float atten = (win * win) / (1.0 + 0.55 * dist2);
        total += shadeGgx(L, colInt.rgb * (colInt.w * atten * 1.65), N, V, diffBase, f0, a2, k, gvDenom);
      }
    }
    vec3 hemi = mix(vec3(0.36, 0.31, 0.25), vec3(0.66, 0.63, 0.57), N.y * 0.5 + 0.5);
    float creaseAo = mix(0.34, 1.0, ao);
    vec3 ambient = albedo * hemi * creaseAo * (1.0 - metallic * 0.6);
    float rim = pow(1.0 - ndv, 3.0) * smoothstep(-0.15, 0.9, N.y) * 0.14;
    vec3 lit = ambient + total * mix(0.52, 1.0, ao) + vec3(0.96, 0.91, 0.82) * rim + emissive;
    lit = mix(lit, mistCol, fog);
    result = vec4(max(lit, vec3(0.0)), alpha);
    return true;
  }

  if (shadingId == 17) {
    float ndl = max(dot(N, keyDir), 0.0);
    float wrap = max(0.0, (dot(N, keyDir) + 0.38) / 1.38);
    vec3 H = normalize(keyDir + V);
    float ndh = max(dot(N, H), 0.0);
    float fres = pow(1.0 - ndv, 3.2);
    float specSharp = pow(ndh, 190.0) * 2.4 * mix(0.35, 1.0, shadow);
    float specBroad = pow(ndh, 28.0) * 0.34 * mix(0.45, 1.0, shadow);
    vec3 fillDir = normalize(vec3(0.62, 0.45, -0.58));
    vec3 H2 = normalize(fillDir + V);
    float fillSpec = pow(max(dot(N, H2), 0.0), 48.0) * 0.32;
    vec3 deepRuby = albedo * vec3(0.34, 0.18, 0.18);
    vec3 sunlitWax = albedo * vec3(1.22, 1.06, 1.02);
    vec3 body = mix(deepRuby, sunlitWax, clamp(0.24 + 0.76 * wrap * mix(0.50, 1.0, shadow), 0.0, 1.0));
    body *= mix(0.58, 1.0, ao);
    vec3 skyRefl = mix(vec3(0.56, 0.54, 0.52), vec3(0.95, 0.92, 0.85), N.y * 0.5 + 0.5);
    vec3 lit = body
      + vec3(1.0, 0.94, 0.88) * (specSharp + specBroad)
      + vec3(0.92, 0.94, 0.98) * fillSpec
      + skyRefl * fres * 0.34
      + emissive;
    lit = mix(lit, mistCol, fog * 0.7);
    result = vec4(max(lit, vec3(0.0)), alpha);
    return true;
  }

  result = vec4(0.0);
  return false;
}
`;

const WORLD_CUSTOM_FS = `
bool evalCustomWorldShading(int shadingId, vec3 worldPos, vec3 localPos, vec3 N, vec3 V, vec4 color, vec3 emissive, float time, out vec4 result) {
  vec3 keyDir = length(uKeyDirAmbient.xyz) > 0.001
    ? normalize(uKeyDirAmbient.xyz)
    : normalize(vec3(-0.52, 0.78, 0.34));
  float ndv = max(dot(N, V), 0.0);
  vec3 H = normalize(keyDir + V);
  float ndh = max(dot(N, H), 0.0);

  if (shadingId == 16) {
    float ripple = sin(worldPos.x * 2.4 + worldPos.z * 1.9) * 0.5 + 0.5;
    float pool = smoothstep(0.10, 0.28, ripple * 0.14 + 0.20);
    float fres = pow(1.0 - ndv, 2.8);
    float glint = pow(ndh, 140.0) * 1.65 + pow(ndh, 24.0) * 0.22;
    vec3 ink = vec3(0.014, 0.015, 0.019) * pool;
    vec3 skyRefl = vec3(0.68, 0.71, 0.75) * fres * 0.58;
    result = vec4(ink + skyRefl + vec3(1.0, 0.96, 0.90) * glint + emissive, color.a);
    return true;
  }

  if (shadingId == 17) {
    float zCurve = worldPos.z * 2.8 + sin(worldPos.x * 0.45) * 0.55;
    float grain = sin(zCurve * 2.1) * 0.5 + 0.5;
    float fine = sin(worldPos.z * 24.0 + sin(worldPos.x * 0.8) * 2.0) * 0.5 + 0.5;
    float plank = smoothstep(0.0, 0.04, abs(fract(worldPos.z * 0.22) - 0.5));
    vec3 warmA = vec3(0.79, 0.64, 0.45);
    vec3 warmB = vec3(0.66, 0.51, 0.34);
    vec3 wood = mix(warmB, warmA, grain * 0.68 + fine * 0.32) * mix(0.84, 1.0, plank);
    float vig = 1.0 - smoothstep(4.0, 18.0, length(worldPos.xz)) * 0.18;
    float ndl = max(dot(N, keyDir), 0.0);
    vec3 lit = wood * (0.64 + 0.48 * ndl) * vig;
    result = vec4(lit, 1.0);
    return true;
  }

  if (shadingId == 18) {
    vec2 p = worldPos.xz * 0.045;
    float c1 = sin(p.x * 2.3 + time * 0.04 + sin(p.y * 1.9)) * cos(p.y * 2.1 - time * 0.03 + cos(p.x * 1.7));
    float c2 = sin((p.x * 3.8 - p.y * 2.9) + time * 0.025) * 0.5 + 0.5;
    float c3 = cos((p.x * 6.5 + p.y * 5.2) - time * 0.02) * 0.5 + 0.5;
    float puff = smoothstep(-0.32, 0.72, c1 * 0.58 + (c2 - 0.5) * 0.52 + (c3 - 0.5) * 0.24);
    vec3 valley = vec3(0.56, 0.62, 0.68);
    vec3 ridge = vec3(0.96, 0.93, 0.87);
    vec3 baseCol = mix(valley, ridge, puff);
    float dist = length(uCamPosTime.xyz - worldPos);
    float fade = 1.0 - smoothstep(55.0, 185.0, dist);
    result = vec4(baseCol, color.a * fade * (0.52 + 0.44 * puff));
    return true;
  }

  result = vec4(0.0);
  return false;
}
`;

const SHOT_IDS = {
  'first-fold': 1,
  'gravity-loop': 2,
  'course-desk': 3,
  'medal-slip': 4,
};

bootGame({
  wasmUrl: 'shudama.wasm',
  ffiPrefix: 'shudama',
  manifestUrl: 'models/manifest.json',
  fontUrl: 'textures/font-sdf.png',
  audioCues: AUDIO_CUES,
  pointerLock: false,
  shaders: {
    glbCustomFs: GLB_CUSTOM_FS,
    worldCustomFs: WORLD_CUSTOM_FS,
  },
  persistence: {
    load(blood, statePtr) {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      for (let i = 0; i < parsed.length; i++) {
        const rec = parsed[i];
        if (rec && typeof rec.bestMs === 'number' && typeof rec.medal === 'number') {
          blood.shudama_set_record?.(statePtr, i >>> 0, rec.bestMs >>> 0, rec.medal >>> 0);
        }
      }
    },
    isDirty(blood, statePtr) {
      return Boolean(blood.shudama_records_dirty?.(statePtr));
    },
    save(blood, statePtr) {
      const out = [];
      for (let i = 0; i < 3; i++) {
        out.push({
          bestMs: (blood.shudama_get_best_ms?.(statePtr, i) ?? 0) >>> 0,
          medal: (blood.shudama_get_medal?.(statePtr, i) ?? 0) >>> 0,
        });
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(out));
      blood.shudama_clear_records_dirty?.(statePtr);
    },
  },
  onInit({ blood, statePtr, canvas }) {
    canvas.addEventListener('pointerdown', () => {
      if (blood.shudama_wants_pointer_lock?.(statePtr) && document.pointerLockElement !== canvas) {
        try {
          canvas.requestPointerLock?.();
        } catch {}
      }
    });
    const params = new URLSearchParams(window.location.search);
    const shotName = params.get('shot');
    const courseParam = params.get('course');
    if (shotName && SHOT_IDS[shotName]) {
      blood.shudama_apply_shot?.(statePtr, SHOT_IDS[shotName]);
    } else if (courseParam !== null) {
      const parsed = Number.parseInt(courseParam, 10);
      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 3) {
        blood.shudama_select_course?.(statePtr, (parsed - 1) >>> 0);
      }
    }
  },
  onFrame({ blood, statePtr, canvas }) {
    if (!blood.shudama_wants_pointer_lock?.(statePtr) && document.pointerLockElement === canvas) {
      try {
        document.exitPointerLock?.();
      } catch {}
    }
  },
  debugHooks({ blood, statePtr }) {
    return {
      selectCourse(idx) {
        blood.shudama_select_course?.(statePtr, idx >>> 0);
      },
      applyShot(idOrName) {
        const id = typeof idOrName === 'string' ? (SHOT_IDS[idOrName] || 0) : (idOrName >>> 0);
        if (id > 0) blood.shudama_apply_shot?.(statePtr, id);
      },
      telemetry() {
        return {
          mode: blood.shudama_get_mode?.(statePtr) ?? 0,
          course: blood.shudama_get_course?.(statePtr) ?? 0,
          gems: blood.shudama_get_gems?.(statePtr) ?? 0,
          totalGems: blood.shudama_get_total_gems?.(statePtr) ?? 0,
          timeMs: blood.shudama_get_time_ms?.(statePtr) ?? 0,
        };
      },
    };
  },
});
