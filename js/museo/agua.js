// El río que rodea la casa: agua que corre, refleja el cielo y la selva y brilla
// con el sol. Es un solo plano; todo el movimiento se calcula al pintar cada
// píxel, para que siga fluido en el celular.

import * as THREE from '../../vendor/three/three.module.js';
import { campoDeOleaje, normalesDeOleaje } from '../logica/rio.js';

const VERTICES = /* glsl */ `
  varying vec3 vMundo;
  varying float vFondo;

  void main() {
    vec4 mundo = modelMatrix * vec4(position, 1.0);
    vec4 vista = viewMatrix * mundo;
    vMundo = mundo.xyz;
    vFondo = -vista.z;
    gl_Position = projectionMatrix * vista;
  }
`;

const PIXELES = /* glsl */ `
  uniform float uTiempo;
  uniform float uNivel;
  uniform sampler2D uOleaje;
  uniform sampler2D uCielo;
  uniform sampler2D uSelvaCerca;
  uniform sampler2D uSelvaLejos;
  // Cada anillo de selva: radio, alto, giro y repeticiones de su textura.
  uniform vec4 uAnilloCerca;
  uniform vec4 uAnilloLejos;
  uniform vec3 uSol;
  uniform vec3 uColorSol;
  uniform vec3 uColorHondo;
  uniform vec3 uColorClaro;
  uniform vec3 uColorNiebla;
  uniform float uNieblaCerca;
  uniform float uNieblaLejos;

  varying vec3 vMundo;
  varying float vFondo;

  // Una capa de rizos que viaja con la corriente (en metros por segundo).
  vec2 rizos(vec2 p, float escala, vec2 corriente) {
    return texture2D(uOleaje, (p - uTiempo * corriente) * escala).xy * 2.0 - 1.0;
  }

  // Lo que el agua refleja de un anillo de selva: su color y cuánto tapa.
  vec4 selvaReflejada(sampler2D mapa, vec4 anillo, vec3 origen, vec3 rayo) {
    float a = dot(rayo.xz, rayo.xz);
    float b = dot(origen.xz, rayo.xz);
    float c = dot(origen.xz, origen.xz) - anillo.x * anillo.x;
    if (c > 0.0 || a < 0.00001) return vec4(0.0);

    float t = (-b + sqrt(b * b - a * c)) / a;
    vec3 punto = origen + rayo * t;
    float v = (punto.y - uNivel + 0.3) / anillo.y;
    if (v > 1.0) return vec4(0.0);

    float u = (atan(punto.x, punto.z) - anillo.z) / 6.2831853 * anillo.w;
    // Un nivel borroso de la textura: el agua no devuelve un reflejo nítido.
    vec4 hoja = textureLod(mapa, vec2(u, v), 1.5);
    vec3 color = hoja.rgb / max(hoja.a, 0.05);
    // Solo la niebla que hay entre el agua y la selva; la del camino hasta el
    // agua se aplica al final, sobre todo el río.
    float niebla = smoothstep(uNieblaCerca, uNieblaLejos, t);
    return vec4(mix(color, uColorNiebla, niebla), smoothstep(0.35, 0.65, hoja.a));
  }

  void main() {
    vec2 p = vMundo.xz;
    vec3 mirada = vMundo - cameraPosition;
    float lejos = length(mirada);
    mirada /= lejos;

    // Tres capas de rizos de distinto tamaño. Lejos se aplanan, como pasa al
    // mirar el agua casi de canto.
    vec2 ola = rizos(p, 0.07, vec2(0.32, 0.07)) * 0.5
             + rizos(p.yx, 0.19, vec2(0.08, 0.24)) * 0.34
             + rizos(p, 0.53, vec2(0.38, -0.11)) * 0.26;
    ola *= mix(1.0, 0.32, smoothstep(5.0, 45.0, lejos));
    vec3 normal = normalize(vec3(ola.x * 0.34, 1.0, ola.y * 0.34));

    vec3 rayo = reflect(mirada, normal);
    rayo.y = abs(rayo.y) + 0.015;
    rayo = normalize(rayo);

    // ----- Lo que se refleja: cielo, selva lejana y selva cercana -----
    vec3 reflejo = texture2D(uCielo, vec2(0.5, 0.5 + asin(rayo.y) / 3.14159265)).rgb;
    vec4 atras = selvaReflejada(uSelvaLejos, uAnilloLejos, vMundo, rayo);
    reflejo = mix(reflejo, atras.rgb, atras.a);
    vec4 cerca = selvaReflejada(uSelvaCerca, uAnilloCerca, vMundo, rayo);
    reflejo = mix(reflejo, cerca.rgb, cerca.a);

    // El sol destella en los rizos. Entre las hojas se cuela solo un poco.
    float despejado = mix(0.3, 1.0, (1.0 - atras.a) * (1.0 - cerca.a));
    float alSol = max(dot(rayo, uSol), 0.0);
    vec3 destello = uColorSol * (pow(alSol, 700.0) * 2.2 + pow(alSol, 50.0) * 0.16) * despejado;

    // De frente se ve el fondo del río; de canto, el agua hace de espejo.
    float deFrente = max(dot(-mirada, normal), 0.0);
    float espejo = 0.04 + 0.96 * pow(1.0 - deFrente, 3.2);
    vec3 agua = mix(uColorHondo, uColorClaro, clamp(deFrente * 0.6 + ola.x * 0.35 + 0.2, 0.0, 1.0));
    // Cada rizo tiene un lado al sol y un lado en sombra.
    agua *= 1.0 + dot(normal.xz, normalize(uSol.xz)) * 1.3;
    vec3 color = mix(agua, reflejo * 0.92, espejo) + destello;

    // Sombra de la casa sobre el agua, corrida hacia donde no da el sol.
    vec2 fuera = abs(p - vec2(-1.6, 0.6)) - vec2(4.4, 6.4);
    float sombra = 1.0 - smoothstep(0.0, 2.6, length(max(fuera, 0.0)));
    color *= 1.0 - 0.35 * sombra;

    color = mix(color, uColorNiebla, smoothstep(uNieblaCerca, uNieblaLejos, vFondo));
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Mapa de rizos que se repite sin costura. */
function texturaOleaje() {
  const lado = 128;
  const textura = new THREE.DataTexture(normalesDeOleaje(campoDeOleaje(lado, 11), lado), lado, lado, THREE.RGBAFormat);
  textura.wrapS = THREE.RepeatWrapping;
  textura.wrapT = THREE.RepeatWrapping;
  textura.magFilter = THREE.LinearFilter;
  textura.minFilter = THREE.LinearMipmapLinearFilter;
  textura.generateMipmaps = true;
  textura.anisotropy = 4;
  textura.needsUpdate = true;
  return textura;
}

/**
 * Crea el río. Para reflejar lo que hay afuera necesita saber cómo es:
 *  - cielo: la textura del cielo.
 *  - selvas: los dos anillos de selva, primero el cercano:
 *    [{ mapa, radio, alto, giro, rep }, ...].
 *  - sol: hacia dónde está el sol (Vector3) y su color.
 *  - niebla: la niebla de la escena.
 * Devuelve la malla y `avanzar(dt)`, que hace correr el agua.
 */
export function crearRio({ radio, nivel, cielo, selvas, sol, colorSol, niebla }) {
  const [cerca, lejos] = selvas;
  const anillo = (s) => new THREE.Vector4(s.radio, s.alto, s.giro, s.rep);

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTICES,
    fragmentShader: PIXELES,
    uniforms: {
      uTiempo: { value: 0 },
      uNivel: { value: nivel },
      uOleaje: { value: texturaOleaje() },
      uCielo: { value: cielo },
      uSelvaCerca: { value: cerca.mapa },
      uSelvaLejos: { value: lejos.mapa },
      uAnilloCerca: { value: anillo(cerca) },
      uAnilloLejos: { value: anillo(lejos) },
      uSol: { value: sol.clone().normalize() },
      uColorSol: { value: new THREE.Color(colorSol) },
      uColorHondo: { value: new THREE.Color('#0b5f63') },
      uColorClaro: { value: new THREE.Color('#2cb0a6') },
      uColorNiebla: { value: niebla.color },
      uNieblaCerca: { value: niebla.near },
      uNieblaLejos: { value: niebla.far },
    },
  });

  const malla = new THREE.Mesh(new THREE.CircleGeometry(radio, 40), material);
  malla.rotation.x = -Math.PI / 2;
  malla.position.y = nivel;
  // Se pinta después de la casa: lo que el piso tapa no se calcula.
  malla.renderOrder = 1;

  return {
    malla,
    avanzar(dt) {
      material.uniforms.uTiempo.value += dt;
    },
  };
}
