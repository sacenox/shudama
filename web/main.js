import { bootGame } from './shell.js';

const STORAGE_KEY = 'shudama_records_v2';
const GHOST_PREFIX = 'shudama_ghost_v2_';
const COURSE_COUNT = 8;
const GHOST_FALLBACK_SAMPLES = 7200;
const MAX_RECORD_MS = 3600000;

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
  'audio/mine.wav',
  'audio/trapdoor.wav',
  'audio/speed.wav',
  'audio/shield.wav',
];

const TEXTURES = [
  { id: 1, url: 'textures/ui-atlas.png', filter: 'linear', wrap: 'clamp' },
  { id: 2, url: 'textures/course-cards.png', filter: 'linear', wrap: 'clamp' },
  { id: 3, url: 'textures/desk-wood.png', filter: 'linear', wrap: 'clamp' },
  { id: 4, url: 'textures/vfx-atlas.png', filter: 'linear', wrap: 'repeat' },
];

const GLB_CUSTOM_FS = `
vec3 acesTone(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

float paperHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float paperValueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = paperHash(i);
  float b = paperHash(i + vec2(1.0, 0.0));
  float c = paperHash(i + vec2(0.0, 1.0));
  float d = paperHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float cottonPaperGrain(vec3 wp, vec3 n) {
  vec3 an = abs(n);
  vec2 uv = an.y > 0.55 ? wp.xz : (an.x > an.z ? wp.zy : wp.xy);
  float tooth = paperValueNoise(uv * 12.0);
  float f1 = sin(uv.x * 46.0 + uv.y * 9.0 + tooth * 3.1) * 0.5 + 0.5;
  float f2 = sin(uv.y * 44.0 - uv.x * 8.0 + tooth * 2.7) * 0.5 + 0.5;
  return (tooth * 0.54 + f1 * 0.23 + f2 * 0.23) - 0.5;
}

bool evalCustomGlbShading(int shadingId, vec3 worldPos, vec3 localPos, vec3 N, vec3 V, vec3 albedo, float alpha, vec3 emissive, float ao, float metallic, float roughness, float time, float isSkinned, out vec4 result) {
  vec3 keyDir = length(uKeyDirAmbient.xyz) > 0.001
    ? normalize(uKeyDirAmbient.xyz)
    : normalize(vec3(-0.52, 0.78, 0.34));
  float ndv = max(dot(N, V), 0.0);

  if (shadingId == 19) {
    vec3 uiKey = normalize(vec3(-0.42, 0.65, 0.63));
    vec3 uiFill = normalize(vec3(0.58, -0.25, 0.77));
    vec3 uiV = vec3(0.0, 0.0, 1.0);
    float undv = max(dot(N, uiV), 0.0);
    float r = clamp(roughness, 0.12, 0.85);
    float a = r * r;
    float a2 = a * a;
    float k = (r + 1.0) * (r + 1.0) * 0.125;
    float gvDenom = undv * (1.0 - k) + k;
    vec3 f0 = mix(vec3(0.045), albedo, metallic);
    vec3 diffBase = (1.0 - metallic) * albedo * INV_PI;
    vec3 lit = shadeGgx(uiKey, vec3(2.35, 2.15, 1.85), N, uiV, diffBase, f0, a2, k, gvDenom);
    lit += shadeGgx(uiFill, vec3(0.68, 0.74, 0.84), N, uiV, diffBase, f0, a2, k, gvDenom);
    vec3 H = normalize(uiKey + uiV);
    float ndh = max(dot(N, H), 0.0);
    float specBoost = pow(ndh, mix(140.0, 32.0, r)) * (0.20 + metallic * 1.10);
    vec3 hemi = mix(vec3(0.30, 0.26, 0.22), vec3(0.70, 0.66, 0.60), N.y * 0.5 + 0.5);
    float rim = pow(1.0 - undv, 2.8) * 0.24;
    vec3 envSpec = mix(vec3(0.98, 0.93, 0.84), albedo * 1.42, metallic);
    lit = lit * mix(0.55, 1.0, ao)
      + albedo * hemi * mix(0.45, 1.0, ao) * (1.0 - metallic * 0.52)
      + envSpec * (specBoost + rim * (0.30 + metallic * 0.70))
      + emissive;
    vec3 srgb = pow(acesTone(max(lit, vec3(0.0)) * 1.04), vec3(1.0 / 2.2));
    result = vec4(srgb, alpha);
    return true;
  }

  float shadow = sampleShadowPcf(vShadowPos, N, keyDir);
  float dist = length(uCamPosTime.xyz - worldPos);
  float fog = smoothstep(52.0, 190.0, dist) * 0.40;
  vec3 mistCol = vec3(0.89, 0.84, 0.75);

  if (shadingId == 18) {
    float fres = pow(1.0 - ndv, 2.1);
    float pulse = 0.85 + 0.15 * sin(time * 4.0);
    vec3 ghostCol = mix(vec3(0.88, 0.14, 0.16), vec3(1.0, 0.68, 0.58), fres) * pulse;
    result = vec4(ghostCol + emissive, clamp(0.18 + fres * 0.55, 0.0, 0.72));
    return true;
  }

  if (shadingId == 20) {
    float fres = pow(1.0 - ndv, 1.8);
    float pulse = 0.90 + 0.10 * sin(time * 5.0);
    vec3 ringCol = mix(albedo * 1.15, vec3(1.0, 0.55, 0.46), fres * 0.75) * pulse;
    float haloAlpha = clamp(alpha * (0.28 + fres * 0.72), 0.16, 0.52);
    result = vec4(ringCol + emissive, haloAlpha);
    return true;
  }

  if (shadingId == 16) {
    float grain = cottonPaperGrain(worldPos, N);
    float luma = dot(albedo, vec3(0.299, 0.587, 0.114));
    float isPaper = smoothstep(0.14, 0.48, luma) * (1.0 - metallic);
    vec3 paperAlbedo = albedo * (1.0 + grain * 0.095 * isPaper);
    float crease = 1.0 - smoothstep(0.35, 0.96, ao);
    paperAlbedo = mix(paperAlbedo, paperAlbedo * vec3(0.86, 0.79, 0.68), crease * 0.52 * isPaper);
    float r = clamp(roughness + grain * 0.08 * isPaper, 0.18, 0.98);
    float a = r * r;
    float a2 = a * a;
    float k = (r + 1.0) * (r + 1.0) * 0.125;
    float gvDenom = ndv * (1.0 - k) + k;
    vec3 f0 = mix(vec3(0.032), paperAlbedo, metallic);
    vec3 diffBase = (1.0 - metallic) * paperAlbedo * INV_PI;
    float sunVis = mix(0.32, 1.0, shadow);
    vec3 sunRad = vec3(1.88, 1.64, 1.30) * sunVis;
    vec3 total = shadeGgx(keyDir, sunRad, N, V, diffBase, f0, a2, k, gvDenom);
    vec3 fillDir = normalize(vec3(0.58, 0.40, -0.60));
    total += shadeGgx(fillDir, vec3(0.24, 0.29, 0.38), N, V, diffBase, f0, a2, k, gvDenom);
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
    vec3 hemi = mix(vec3(0.26, 0.28, 0.34), vec3(0.60, 0.55, 0.47), N.y * 0.5 + 0.5);
    float creaseAo = mix(0.24, 1.0, ao);
    vec3 ambient = paperAlbedo * hemi * creaseAo * (1.0 - metallic * 0.58);
    float rim = pow(1.0 - ndv, 3.0) * smoothstep(-0.15, 0.9, N.y) * 0.13;
    vec3 lit = ambient + total * mix(0.44, 1.0, ao) + vec3(0.98, 0.90, 0.78) * rim + emissive;
    lit = mix(lit, mistCol, fog);
    result = vec4(max(lit, vec3(0.0)), alpha);
    return true;
  }

  if (shadingId == 17) {
    float wrap = max(0.0, (dot(N, keyDir) + 0.38) / 1.38);
    vec3 H = normalize(keyDir + V);
    float ndh = max(dot(N, H), 0.0);
    float fres = pow(1.0 - ndv, 3.1);
    float specSharp = pow(ndh, 195.0) * 2.55 * mix(0.35, 1.0, shadow);
    float specBroad = pow(ndh, 28.0) * 0.36 * mix(0.45, 1.0, shadow);
    vec3 fillDir = normalize(vec3(0.62, 0.45, -0.58));
    vec3 H2 = normalize(fillDir + V);
    float fillSpec = pow(max(dot(N, H2), 0.0), 48.0) * 0.35;
    vec3 deepRuby = albedo * vec3(0.32, 0.16, 0.17);
    vec3 sunlitWax = albedo * vec3(1.25, 1.06, 1.00);
    vec3 body = mix(deepRuby, sunlitWax, clamp(0.24 + 0.76 * wrap * mix(0.48, 1.0, shadow), 0.0, 1.0));
    body *= mix(0.56, 1.0, ao);
    vec3 skyRefl = mix(vec3(0.48, 0.54, 0.62), vec3(0.98, 0.92, 0.80), N.y * 0.5 + 0.5);
    vec3 lit = body
      + vec3(1.0, 0.94, 0.86) * (specSharp + specBroad)
      + vec3(0.88, 0.92, 0.98) * fillSpec
      + skyRefl * fres * 0.36
      + emissive;
    lit = mix(lit, mistCol, fog * 0.65);
    result = vec4(max(lit, vec3(0.0)), alpha);
    return true;
  }

  result = vec4(0.0);
  return false;
}
`;

const WORLD_CUSTOM_FS = `
float cloudLayer(vec2 p, float t) {
  vec2 w = vec2(sin(p.y * 1.15 + t * 0.4) * 0.65, cos(p.x * 1.05 - t * 0.3) * 0.65);
  vec2 q = p + w;
  float c1 = sin(q.x * 1.35 + cos(q.y * 1.25)) * cos(q.y * 1.30 - sin(q.x * 1.15));
  float c2 = sin((q.x * 2.45 - q.y * 1.95) + t * 0.35) * cos((q.x * 1.80 + q.y * 2.35) - t * 0.25);
  float c3 = sin((q.x * 4.4 + q.y * 3.7) - t * 0.2) * 0.5 + 0.5;
  return c1 * 0.52 + c2 * 0.34 + (c3 - 0.5) * 0.26;
}

bool evalCustomWorldShading(int shadingId, vec3 worldPos, vec3 localPos, vec3 N, vec3 V, vec4 color, vec3 emissive, float time, out vec4 result) {
  if (shadingId == 18) {
    vec2 p = worldPos.xz * 0.052 + vec2(time * 0.032, -time * 0.020);
    float base = cloudLayer(p, time * 0.15);
    float puff = smoothstep(-0.42, 0.62, base);
    float sunSlope = clamp(cos(p.x * 1.35 - p.y * 1.1) * 0.5 + 0.5, 0.0, 1.0);
    vec3 valley = vec3(0.32, 0.42, 0.55);
    vec3 midMist = vec3(0.77, 0.79, 0.81);
    vec3 sunTop = vec3(1.0, 0.95, 0.85);
    vec3 baseCol = mix(valley, midMist, smoothstep(0.0, 0.52, puff));
    baseCol = mix(baseCol, sunTop, smoothstep(0.38, 0.92, puff));
    baseCol += vec3(0.08, 0.06, 0.04) * sunSlope * puff;
    float dist = length(uCamPosTime.xyz - worldPos);
    float fade = 1.0 - smoothstep(68.0, 210.0, dist);
    float haze = smoothstep(46.0, 175.0, dist) * 0.42;
    baseCol = mix(baseCol, vec3(0.91, 0.87, 0.79), haze);
    result = vec4(baseCol, color.a * fade * (0.68 + 0.30 * puff));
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
  'hazards': 5,
  'countdown': 6,
};

function loadGhostForCourse(blood, statePtr, cid) {
  try {
    const raw = localStorage.getItem(`${GHOST_PREFIX}${cid}`);
    blood.shudama_ghost_clear?.(statePtr);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.samples)) return;
    const arr = parsed.samples;
    const capacity = (blood.shudama_ghost_capacity?.() ?? GHOST_FALLBACK_SAMPLES) >>> 0;
    const limit = Math.min(arr.length, capacity * 7);
    const sampleDtMsRaw = Number(parsed.sampleDtMs);
    const sampleDtMs = Number.isFinite(sampleDtMsRaw) && sampleDtMsRaw > 0 && sampleDtMsRaw <= MAX_RECORD_MS
      ? Math.floor(sampleDtMsRaw)
      : 50;
    blood.shudama_ghost_set_sample_dt?.(statePtr, sampleDtMs / 1000);
    for (let i = 0; i + 6 < limit; i += 7) {
      const px = arr[i];
      const py = arr[i + 1];
      const pz = arr[i + 2];
      let qx = arr[i + 3];
      let qy = arr[i + 4];
      let qz = arr[i + 5];
      let qw = arr[i + 6];
      if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz)
        || !Number.isFinite(qx) || !Number.isFinite(qy) || !Number.isFinite(qz) || !Number.isFinite(qw)) {
        continue;
      }
      const ql = Math.hypot(qx, qy, qz, qw);
      if (ql > 1e-6) {
        qx /= ql;
        qy /= ql;
        qz /= ql;
        qw /= ql;
      } else {
        qx = 0;
        qy = 0;
        qz = 0;
        qw = 1;
      }
      blood.shudama_ghost_push?.(statePtr, px, py, pz, qx, qy, qz, qw);
    }
    const timeMs = Number.isFinite(parsed.timeMs) && parsed.timeMs >= 0 && parsed.timeMs <= MAX_RECORD_MS
      ? Math.floor(parsed.timeMs) >>> 0
      : 0;
    blood.shudama_ghost_set_time?.(statePtr, timeMs);
  } catch {}
}

function saveGhostForCourse(blood, statePtr, cid) {
  try {
    const capacity = (blood.shudama_ghost_capacity?.() ?? GHOST_FALLBACK_SAMPLES) >>> 0;
    const count = Math.min((blood.shudama_ghost_count?.(statePtr) ?? 0) >>> 0, capacity);
    const timeMs = (blood.shudama_ghost_time_ms?.(statePtr) ?? 0) >>> 0;
    const sampleDtMs = Math.max(1, Math.round((blood.shudama_ghost_sample_dt?.(statePtr) ?? 0.05) * 1000));
    if (count < 2) return;
    const samples = [];
    for (let i = 0; i < count; i++) {
      samples.push(
        Number((blood.shudama_ghost_sample_f32?.(statePtr, i, 0) ?? 0).toFixed(3)),
        Number((blood.shudama_ghost_sample_f32?.(statePtr, i, 1) ?? 0).toFixed(3)),
        Number((blood.shudama_ghost_sample_f32?.(statePtr, i, 2) ?? 0).toFixed(3)),
        Number((blood.shudama_ghost_sample_f32?.(statePtr, i, 3) ?? 0).toFixed(4)),
        Number((blood.shudama_ghost_sample_f32?.(statePtr, i, 4) ?? 0).toFixed(4)),
        Number((blood.shudama_ghost_sample_f32?.(statePtr, i, 5) ?? 0).toFixed(4)),
        Number((blood.shudama_ghost_sample_f32?.(statePtr, i, 6) ?? 1).toFixed(4)),
      );
    }
    localStorage.setItem(`${GHOST_PREFIX}${cid}`, JSON.stringify({ timeMs, sampleDtMs, samples }));
  } catch {}
}

let lastLoadedGhostCourse = -1;

bootGame({
  wasmUrl: 'shudama.wasm',
  ffiPrefix: 'shudama',
  manifestUrl: 'models/manifest.json',
  fontUrl: 'textures/font-sdf.png',
  textures: TEXTURES,
  audioCues: AUDIO_CUES,
  pointerLock: true,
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
      for (let i = 0; i < parsed.length && i < COURSE_COUNT; i++) {
        const rec = parsed[i];
        if (!rec || !Number.isFinite(rec.bestMs) || !Number.isFinite(rec.medal)) continue;
        const bestMs = Math.floor(rec.bestMs);
        const medal = Math.floor(rec.medal);
        if (bestMs < 0 || bestMs > MAX_RECORD_MS || medal < 0 || medal > 3) continue;
        if (medal > 0 && bestMs === 0) continue;
        blood.shudama_set_record?.(statePtr, i >>> 0, bestMs >>> 0, medal >>> 0);
      }
    },
    isDirty(blood, statePtr) {
      return Boolean(blood.shudama_records_dirty?.(statePtr) || blood.shudama_ghost_dirty?.(statePtr));
    },
    save(blood, statePtr) {
      if (blood.shudama_records_dirty?.(statePtr)) {
        const out = [];
        for (let i = 0; i < COURSE_COUNT; i++) {
          out.push({
            bestMs: (blood.shudama_get_best_ms?.(statePtr, i) ?? 0) >>> 0,
            medal: (blood.shudama_get_medal?.(statePtr, i) ?? 0) >>> 0,
          });
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(out));
        blood.shudama_clear_records_dirty?.(statePtr);
      }
      if (blood.shudama_ghost_dirty?.(statePtr)) {
        const cid = (blood.shudama_get_course?.(statePtr) ?? 0) >>> 0;
        saveGhostForCourse(blood, statePtr, cid);
        lastLoadedGhostCourse = cid;
        blood.shudama_clear_ghost_dirty?.(statePtr);
      }
    },
  },
  onInit({ blood, statePtr }) {
    const params = new URLSearchParams(window.location.search);
    const shotName = params.get('shot');
    const courseParam = params.get('course');
    if (shotName && SHOT_IDS[shotName]) {
      blood.shudama_apply_shot?.(statePtr, SHOT_IDS[shotName]);
      lastLoadedGhostCourse = -1;
    } else if (courseParam !== null) {
      const parsed = Number.parseInt(courseParam, 10);
      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= COURSE_COUNT) {
        const cid = (parsed - 1) >>> 0;
        blood.shudama_select_course?.(statePtr, cid);
        loadGhostForCourse(blood, statePtr, cid);
        lastLoadedGhostCourse = cid;
      }
    }
  },
  onFrame({ blood, statePtr }) {
    const mode = (blood.shudama_get_mode?.(statePtr) ?? 0) >>> 0;
    if (mode !== 0 && !blood.shudama_is_frozen_shot?.(statePtr)) {
      const cid = (blood.shudama_get_course?.(statePtr) ?? 0) >>> 0;
      if (cid !== lastLoadedGhostCourse) {
        loadGhostForCourse(blood, statePtr, cid);
        lastLoadedGhostCourse = cid;
      }
    }
  },
  debugHooks({ blood, statePtr }) {
    return {
      selectCourse(idx) {
        blood.shudama_select_course?.(statePtr, idx >>> 0);
      },
      applyShot(idOrName) {
        const id = typeof idOrName === 'string' ? (SHOT_IDS[idOrName] || 0) : (idOrName >>> 0);
        if (id > 0) {
          blood.shudama_apply_shot?.(statePtr, id);
          lastLoadedGhostCourse = -1;
        }
      },
      wantsPointerLock() {
        return (blood.shudama_wants_pointer_lock?.(statePtr) ?? 0) !== 0;
      },
      telemetry() {
        return {
          mode: blood.shudama_get_mode?.(statePtr) ?? 0,
          course: blood.shudama_get_course?.(statePtr) ?? 0,
          gems: blood.shudama_get_gems?.(statePtr) ?? 0,
          totalGems: blood.shudama_get_total_gems?.(statePtr) ?? 0,
          timeMs: blood.shudama_get_time_ms?.(statePtr) ?? 0,
          ghostSamples: blood.shudama_ghost_count?.(statePtr) ?? 0,
        };
      },
    };
  },
}).then(api => {
  const canvas = document.getElementById('view');
  if (!canvas) return;
  const lockFromGesture = e => {
    if (e.type === 'keydown' && (e.ctrlKey || e.altKey || e.metaKey || e.code === 'Escape' || e.key === 'Escape' || e.repeat)) return;
    if (!api.wantsPointerLock?.()) return;
    if (document.pointerLockElement === canvas) return;
    api.requestPointerLock?.();
  };
  canvas.addEventListener('pointerdown', lockFromGesture);
  window.addEventListener('keydown', lockFromGesture);
});
