/* 첫 화면 3D — «일터의 불빛» (2026-12-28 대표 승인)
   푸른 새벽 물가에 선 일터들의 창에 불이 하나씩 켜진다. 01·02·03 이 넘어가면 보는 자리가 바뀐다.
   ★ 원래 사진 화면은 지우지 않는다 — 3D 를 못 그리면(옛 PC·데이터 절약·오류) 사진이 그대로 나온다.
   ★ 바깥 주소에서 아무것도 받지 않는다. three.js(MIT)를 필요한 만큼만 묶어 assets/js/pu-hero3d.js 로 만든다.
   만들기: esbuild assets/js/src/pu-hero3d.src.js --bundle --minify --format=iife --outfile=assets/js/pu-hero3d.js */
import {
  WebGLRenderer, Scene, PerspectiveCamera, InstancedMesh, BoxGeometry, PlaneGeometry, Mesh,
  ShaderMaterial, InstancedBufferAttribute, Matrix4, Vector3, BackSide, SphereGeometry
} from 'three';

const 하늘식 = `
vec3 sky(vec3 d){
  float h = clamp(d.y, -0.05, 1.0);
  float sun = pow(max(dot(normalize(vec3(d.x, d.y*1.6, d.z)), normalize(vec3(0.42, 0.05, -1.0))), 0.0), 5.0);
  vec3 low = mix(vec3(0.20,0.39,0.60), vec3(0.96,0.70,0.52), sun*0.85);
  vec3 mid = mix(vec3(0.08,0.20,0.40), vec3(0.35,0.42,0.60), sun*0.6);
  vec3 top = vec3(0.025,0.065,0.17);
  vec3 c = mix(low, mid, smoothstep(0.0, 0.20, h));
  return mix(c, top, smoothstep(0.14, 0.62, h));
}
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }`;

const 건물꼭짓점 = `
attribute vec3 aSize; attribute vec2 aSeed;
uniform float uRise; uniform float uFlip;
varying vec3 vW; varying vec3 vN; varying vec2 vUv2; flat varying vec2 vSeed; varying float vTop;
void main(){
  float r = smoothstep(aSeed.y*0.55, aSeed.y*0.55+0.45, uRise);
  vec3 p = position; p.y += 0.5;
  vec3 s = aSize; s.y *= mix(0.12, 1.0, r);
  vec3 w = p*s + instanceMatrix[3].xyz;
  float along = abs(normal.x) > 0.5 ? p.z*s.z : p.x*s.x;
  vUv2 = vec2(along, w.y); vTop = s.y - w.y; vSeed = aSeed;
  w.y *= uFlip;
  vN = vec3(normal.x, normal.y*uFlip, normal.z); vW = w;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;

const 건물조각 = `
uniform float uTime; uniform float uLit;
varying vec3 vW; varying vec3 vN; varying vec2 vUv2; flat varying vec2 vSeed; varying float vTop;
${하늘식}
void main(){
  vec3 toW = vW - cameraPosition; float dist = length(toW); vec3 dir = toW/dist;
  float side = step(abs(vN.y), 0.5);
  float dawn = max(dot(vN, normalize(vec3(0.75,0.15,-0.4))), 0.0);
  vec3 base = mix(vec3(0.030,0.070,0.145), vec3(0.060,0.120,0.215), vSeed.x);
  base += dawn*vec3(0.34,0.22,0.19);
  base = mix(vec3(0.10,0.19,0.32), base, side);
  vec2 cell = vec2(0.34, 0.46);
  vec2 g = vUv2/cell; vec2 id = floor(g); vec2 f = fract(g);
  vec2 aa = fwidth(g)*1.1;
  float w = smoothstep(0.16-aa.x, 0.16+aa.x, f.x)*(1.0-smoothstep(0.84-aa.x, 0.84+aa.x, f.x))
          * smoothstep(0.24-aa.y, 0.24+aa.y, f.y)*(1.0-smoothstep(0.80-aa.y, 0.80+aa.y, f.y));
  float n = hash(id + vSeed*91.7 + abs(vN.x)*13.0);
  float n2 = hash(id*1.7 + vSeed*37.1);
  float on = smoothstep(n*1.0, n*1.0+0.06, uLit*(0.42+0.26*vSeed.x));
  float breathe = 0.86 + 0.14*sin(uTime*(0.25+n2*0.5) + n*40.0);
  vec3 lamp = mix(vec3(1.0,0.77,0.46), vec3(0.80,0.90,1.0), step(0.86, n2));
  float faint = 1.0 - smoothstep(0.55, 1.6, max(aa.x, aa.y));
  float m = mix(0.38, w, faint) * side * step(0.25, vTop) * step(0.4, vUv2.y);
  vec3 refl = sky(reflect(dir, vN));
  vec3 c = base + refl*0.10*side;
  c = mix(c, refl*0.28 + vec3(0.02,0.05,0.10), m*0.75);
  c = mix(c, lamp*(0.70+0.45*n2)*breathe, m*on);
  float fog = 1.0 - exp(-pow(dist*0.0125, 1.7));
  vec3 fc = sky(normalize(vec3(dir.x, 0.03, dir.z)));
  c = mix(c, fc, clamp(fog, 0.0, 0.94));
  gl_FragColor = vec4(c, 1.0);
}`;

const 물꼭짓점 = `
varying vec3 vW;
void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;

/* 물 — 뒤집힌 건물이 아래에 그려져 있고, 그 위를 얇은 물빛으로 덮는다(잔물결은 진하기로 낸다) */
const 물조각 = `
uniform float uTime; varying vec3 vW;
${하늘식}
float nz(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec3 t = vW - cameraPosition; float dist = length(t); vec3 d = t/dist;
  float far = 1.0 - smoothstep(25.0, 95.0, dist);
  float r = nz(vec2(vW.x*0.35, vW.z*1.7 + uTime*0.35))*0.6 + nz(vec2(vW.x*0.9 - uTime*0.12, vW.z*4.2 + uTime*0.5))*0.4;
  float fres = pow(1.0 - max(-d.y, 0.0), 3.0);
  vec3 s = sky(normalize(vec3(d.x, abs(d.y) + 0.02 + (r-0.5)*0.16*far, d.z)));
  vec3 c = mix(vec3(0.012,0.040,0.090), s, 0.30 + 0.45*fres);
  float a = mix(0.50, 0.40 + r*0.55, far);
  float haze = 1.0 - exp(-pow(dist*0.0125, 1.7));
  a = mix(a, 0.35, haze*0.6);
  gl_FragColor = vec4(c, a);
}`;

const 하늘꼭짓점 = `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.0); gl_Position = p.xyww; }`;
const 하늘조각 = `varying vec3 vD; ${하늘식}
void main(){ vec3 d = normalize(vD); d.y = abs(d.y); vec3 c = sky(d);
  c += (hash(gl_FragCoord.xy)-0.5)/255.0; gl_FragColor = vec4(c,1.0); }`;

/* 보는 자리 셋 — [자리, 바라보는 곳]. 폰(세로)은 더 물러나 본다 */
const 자리 = [
  [[-5, 2.5, 30], [2, 6.6, -14]],
  [[20, 1.4, 20], [1, 6.2, -16]],
  [[-22, 11, 26], [3, 5.2, -18]]
];

function 씨앗(n) { let a = n; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function 그릴수있나() {
  const c = navigator.connection;
  if (c && c.saveData) return false;
  if (navigator.deviceMemory && navigator.deviceMemory < 2) return false;
  return !!window.WebGL2RenderingContext;
}

export function 시작(칸) {
  if (!칸 || 칸.querySelector('canvas.pu3d_cv') || !그릴수있나()) return null;
  const 폰 = window.matchMedia('(max-width:767px)').matches;
  const 가만히 = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  let 그림;
  try { 그림 = new WebGLRenderer({ antialias: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true }); }
  catch (e) { return null; }
  const cv = 그림.domElement; cv.className = 'pu3d_cv'; cv.setAttribute('aria-hidden', 'true');
  const 장면 = new Scene(), 눈 = new PerspectiveCamera(38, 1, 0.1, 400);
  const 공통 = { uTime: { value: 0 }, uLit: { value: 0 }, uRise: { value: 0 } };

  const r = 씨앗(2006), 자료 = [];
  const 끝 = 폰 ? 30 : 46;
  for (let x = -끝; x <= 끝; x += 2.7) for (let z = -8; z >= -64; z -= 3.3) {
    if (r() < 0.16) continue;
    const 앞 = z > -13, 가운데 = Math.exp(-Math.pow((x - 13) / 13, 2)), 깊이 = Math.min(1, (-8 - z) / 24);
    let h = 1.2 + r() * 2.2 + 가운데 * (1.5 + r() * 9.5) * (0.35 + 깊이 * 0.75) + (r() > 0.95 ? 3.2 : 0);
    if (앞) h = 1.0 + r() * 2.2 + 가운데 * r() * 2.5;
    자료.push([x + (r() - .5) * .8, z + (r() - .5) * .9, 1.35 + r() * 1.0, h, 1.4 + r() * 1.1, r(), r()]);
  }
  const 수 = 자료.length, 크기 = new Float32Array(수 * 3), 씨 = new Float32Array(수 * 2), m = new Matrix4();
  const 상자 = new BoxGeometry(1, 1, 1);
  자료.forEach((d, i) => { 크기.set([d[2], d[3], d[4]], i * 3); 씨.set([d[5], d[6]], i * 2); });
  상자.setAttribute('aSize', new InstancedBufferAttribute(크기, 3));
  상자.setAttribute('aSeed', new InstancedBufferAttribute(씨, 2));
  const 건물재질들 = [];
  for (const 뒤집기 of [1, -1]) {
    const 재질 = new ShaderMaterial({ vertexShader: 건물꼭짓점, fragmentShader: 건물조각, uniforms: { ...공통, uFlip: { value: 뒤집기 } }, side: 뒤집기 < 0 ? BackSide : 0 });
    건물재질들.push(재질);
    const 떼 = new InstancedMesh(상자, 재질, 수); 떼.frustumCulled = false;
    자료.forEach((d, i) => 떼.setMatrixAt(i, m.makeTranslation(d[0], 0, d[1])));
    장면.add(떼);
  }
  const 물 = new Mesh(new PlaneGeometry(400, 300), new ShaderMaterial({ vertexShader: 물꼭짓점, fragmentShader: 물조각, uniforms: 공통, transparent: true, depthWrite: false }));
  물.rotation.x = -Math.PI / 2; 물.position.set(0, 0.02, -60); 장면.add(물);
  const 하늘 = new Mesh(new SphereGeometry(10, 32, 16), new ShaderMaterial({ vertexShader: 하늘꼭짓점, fragmentShader: 하늘조각, side: BackSide, depthWrite: false }));
  하늘.frustumCulled = false; 하늘.renderOrder = -1; 장면.add(하늘);

  let 번 = 0, 보임 = true, 멈춤 = 가만히, 꺼짐 = false, 돎 = 0, 앞때 = 0, 지난 = 0, 느림 = 0, 셈 = 0, 비율 = Math.min(window.devicePixelRatio || 1, 폰 ? 1.75 : 1.5);
  let ro = null, io = null;
  const 마우스 = { x: 0, y: 0, 갈x: 0, 갈y: 0 }, 지금 = new Vector3(...자리[0][0]), 볼곳 = new Vector3(...자리[0][1]), 갈곳 = new Vector3(), 볼갈 = new Vector3();
  function 멎기() { if (돎) { cancelAnimationFrame(돎); 돎 = 0; } }
  function 크기맞춤() {
    if (꺼짐) return;
    const w = 칸.clientWidth, h = 칸.clientHeight; if (!w || !h) return;
    그림.setPixelRatio(비율); 그림.setSize(w, h, false);
    눈.aspect = w / h; 눈.fov = w / h < 0.8 ? 56 : 38; 눈.updateProjectionMatrix(); if (멈춤) 한장();
  }
  function 목표() {
    const [p, t] = 자리[번 % 자리.length], 세로 = 눈.aspect < 0.8;
    갈곳.set(p[0] + (세로 ? 5 : 0), p[1] + (세로 ? 0.6 : 0), p[2] + (세로 ? 2 : 0));
    볼갈.set(t[0] + (세로 ? 6 : 0), t[1] + (세로 ? 7.5 : 0), t[2]);
  }
  function 그리기() {
    눈.position.copy(지금); 눈.position.x += 마우스.x * 1.1 + Math.sin(지난 * 0.09) * 0.7; 눈.position.y = Math.max(0.9, 눈.position.y - 마우스.y * 0.5);
    눈.lookAt(볼곳); 그림.render(장면, 눈);
  }
  function 한장() { if (꺼짐) return; 목표(); 지금.copy(갈곳); 볼곳.copy(볼갈); 공통.uRise.value = 1; 공통.uLit.value = 1; 그리기(); }
  function 돌기(t) {
    돎 = 0; if (꺼짐 || 멈춤 || !보임 || document.hidden) return;
    const dt = Math.min(0.2, Math.max(0, (t - 앞때) / 1000)); const 진짜 = t - 앞때; 앞때 = t; 지난 += dt;
    공통.uTime.value = 지난; 공통.uRise.value = Math.min(1, 지난 / 2.6); 공통.uLit.value = Math.min(1, Math.max(0, (지난 - 0.7) / 6));
    목표(); const k = 1 - Math.exp(-dt * 1.1); 지금.lerp(갈곳, k); 볼곳.lerp(볼갈, k);
    const j = 1 - Math.exp(-dt * 3); 마우스.x += (마우스.갈x - 마우스.x) * j; 마우스.y += (마우스.갈y - 마우스.y) * j; 그리기();
    /* 느린 기기 — 처음 몇 초를 재서 버거우면 선명도를 낮추고, 그래도 버거우면 멈춘 그림으로 둔다 */
    if (지난 > 1 && 진짜 < 400) { 셈++; if (진짜 > 45) 느림++; if (셈 >= 90) { if (느림 > 45) { if (비율 > 0.8) { 비율 = Math.max(0.75, 비율 * 0.7); 크기맞춤(); } else { 멈춤 = true; 한장(); return; } } 셈 = 느림 = 0; } }
    돌려(); }
  function 돌려() { if (!돎 && !멈춤 && !꺼짐 && 보임 && !document.hidden) 돎 = requestAnimationFrame(돌기); }
  function 다시() { if (꺼짐 || 멈춤 || 돎 || !보임 || document.hidden) return; 앞때 = performance.now(); 돌려(); }
  const 보임바뀜 = () => { if (!document.hidden && 보임) 다시(); else 멎기(); };
  const 포인터 = e => { if (!innerWidth || !innerHeight) return; 마우스.갈x = (e.clientX / innerWidth - .5) * 2; 마우스.갈y = (e.clientY / innerHeight - .5) * 2; };
  function 끝내기() {
    if (꺼짐) return;
    꺼짐 = true; 보임 = false; 멎기();
    if (ro) ro.disconnect();
    if (io) io.disconnect();
    document.removeEventListener('visibilitychange', 보임바뀜);
    window.removeEventListener('pointermove', 포인터);
    칸.classList.remove('pu3d');
    칸.querySelectorAll('.pu3d_text').forEach(el => el.remove());
    cv.remove();
    상자.dispose(); 물.geometry.dispose(); 물.material.dispose(); 하늘.geometry.dispose(); 하늘.material.dispose();
    건물재질들.forEach(재 => 재.dispose());
    그림.dispose();
  }

  try {
    칸.insertBefore(cv, 칸.firstChild); 칸.classList.add('pu3d');
    크기맞춤(); 목표(); 지금.copy(갈곳).add(new Vector3(0, 1.5, 7)); 볼곳.copy(볼갈);
    ro = new ResizeObserver(크기맞춤); ro.observe(칸);
    io = new IntersectionObserver(e => { 보임 = e[e.length - 1].isIntersecting; if (보임) 다시(); else 멎기(); }); io.observe(칸);
    document.addEventListener('visibilitychange', 보임바뀜);
    if (window.matchMedia('(hover:hover)').matches) window.addEventListener('pointermove', 포인터, { passive: true });
    cv.addEventListener('webglcontextlost', 끝내기, { once: true });
    if (멈춤) 한장(); else 다시();
  } catch (e) { 끝내기(); return null; }
  return { 자리로(n) { if (꺼짐) return; 번 = n; if (멈춤) 한장(); }, 상태: () => ({ 비율, 수, 돎: !!돎, 지난: Math.round(지난 * 10) / 10 }) };
}

/* 홈페이지에 붙이기 — 사진 넘김(Swiper)은 그대로 돌고, 넘어갈 때 보는 자리만 바꾼다 */
function 붙이기() {
  const 칸 = document.querySelector('.swiper-main'); if (!칸) return;
  const 삼디 = 시작(칸); if (!삼디) return;
  window.puHero3d = 삼디;
  const 글 = 칸.querySelector('.swiper-slide.item1 .slider_content_wrap');
  if (글 && !칸.querySelector('.pu3d_text')) { const 새 = document.createElement('div'); 새.className = 'item pu3d_text'; 새.appendChild(글.cloneNode(true)); 칸.appendChild(새); }
  let 앞 = -1, mo = null;
  const 보기 = () => {
    if (!칸.classList.contains('pu3d')) { if (mo) mo.disconnect(); return; }
    const b = [...칸.querySelectorAll('.main_slide_pagination_bullet')]; const n = b.findIndex(x => x.classList.contains('active'));
    if (n >= 0 && n !== 앞) { 앞 = n; 삼디.자리로(n); }
  };
  const 띠 = 칸.querySelector('.main_slide_tools'); if (띠) { mo = new MutationObserver(보기); mo.observe(띠, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); }
  보기();
}
/* 바깥 지도·글꼴을 다 받을 때까지 기다리지 않는다 — 글이 준비되면 바로 켠다 */
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(붙이기, 0)); else setTimeout(붙이기, 0);
