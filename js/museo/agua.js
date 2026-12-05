// El río que rodea la casa: agua que corre, refleja de verdad lo que tiene
// encima (el cielo, la selva de las orillas, la propia casa) y brilla con el
// sol. Es un solo plano; todo el movimiento se calcula al pintar cada píxel,
// para que siga fluido en el celular.
//
// El reflejo es una segunda foto de la escena, tomada en cada cuadro desde
// debajo del agua, como si la superficie fuera un espejo. Se toma a la mitad
// del tamaño de la pantalla: los rizos la deforman y no hace falta más.

import * as THREE from '../../vendor/three/three.module.js';
import { campoDeOleaje, normalesDeOleaje } from '../logica/rio.js';
import { mapaDeOrillas } from '../logica/paisaje.js';

/** El mapa de orillas cubre un cuadrado de este lado, en metros, centrado en la casa. */
const LADO_ORILLAS = 256;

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
  uniform sampler2D uOleaje;
  // La foto del reflejo y la cámara del visitante, para saber qué punto de esa
  // foto le toca a cada rizo.
  uniform sampler2D uReflejo;
  uniform mat4 uProyVista;
  uniform float uAlcance;
  // Dónde el río es bajo: 1 en el borde del agua, 0 río adentro.
  uniform sampler2D uOrillas;
  uniform vec3 uColorBajo;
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

  // Bruma: más clara y dorada mirando hacia el sol.
  vec3 bruma(vec3 mirada) {
    float alSol = max(dot(mirada, uSol), 0.0);
    return uColorNiebla + uColorSol * (pow(alSol, 6.0) * 0.1 + pow(alSol, 40.0) * 0.2);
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
    // Junto a la orilla el agua es baja y mansa.
    float bajo = texture2D(uOrillas, p / ${LADO_ORILLAS}.0 + 0.5).r;
    ola *= 1.0 - 0.45 * bajo;
    vec3 normal = normalize(vec3(ola.x * 0.34, 1.0, ola.y * 0.34));

    vec3 rayo = reflect(mirada, normal);
    rayo.y = abs(rayo.y) + 0.015;
    rayo = normalize(rayo);

    // ----- Lo que se refleja -----
    // El rayo reflejado, doblado bajo el agua, apunta al sitio de la foto donde
    // quedó lo que este rizo refleja. Con el agua quieta cae justo en este
    // mismo píxel; cada rizo lo corre un poco.
    vec4 recorte = uProyVista * vec4(vMundo + vec3(rayo.x, -rayo.y, rayo.z) * uAlcance, 1.0);
    vec2 enFoto = clamp(recorte.xy / recorte.w * 0.5 + 0.5, 0.002, 0.998);
    // La foto está tomada desde abajo: sale cabeza abajo.
    vec3 reflejo = texture2D(uReflejo, vec2(enFoto.x, 1.0 - enFoto.y)).rgb;

    // El sol destella en los rizos. Donde el agua refleja selva y no cielo, el
    // sol se cuela solo un poco entre las hojas.
    float claridad = dot(reflejo, vec3(0.3, 0.55, 0.15));
    float despejado = mix(0.25, 1.0, smoothstep(0.25, 0.6, claridad));
    float alSol = max(dot(rayo, uSol), 0.0);
    vec3 destello = uColorSol * (pow(alSol, 700.0) * 2.2 + pow(alSol, 50.0) * 0.16) * despejado;

    // De frente se ve el fondo del río; de canto, el agua hace de espejo.
    float deFrente = max(dot(-mirada, normal), 0.0);
    float espejo = 0.04 + 0.96 * pow(1.0 - deFrente, 3.2);
    vec3 agua = mix(uColorHondo, uColorClaro, clamp(deFrente * 0.6 + ola.x * 0.35 + 0.2, 0.0, 1.0));
    // Cada rizo tiene un lado al sol y un lado en sombra.
    agua *= 1.0 + dot(normal.xz, normalize(uSol.xz)) * 1.3;
    // En el bajo se ve el fondo de barro, y la sombra del monte lo oscurece.
    agua = mix(agua, uColorBajo, bajo * bajo * 0.8);
    espejo *= 1.0 - 0.3 * bajo * bajo;
    vec3 color = mix(agua, reflejo * 0.92, espejo) + destello;

    // Sombra de la casa sobre el agua, corrida hacia donde no da el sol.
    vec2 fuera = abs(p - vec2(-1.6, 0.6)) - vec2(4.4, 6.4);
    float sombra = 1.0 - smoothstep(0.0, 2.6, length(max(fuera, 0.0)));
    color *= 1.0 - 0.35 * sombra;

    color = mix(color, bruma(mirada), smoothstep(uNieblaCerca, uNieblaLejos, vFondo));
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** El mapa de dónde el río es bajo, sacado de la forma de las orillas. */
function texturaOrillas() {
  const lado = 256;
  const textura = new THREE.DataTexture(mapaDeOrillas(lado, LADO_ORILLAS), lado, lado, THREE.RedFormat);
  textura.magFilter = THREE.LinearFilter;
  textura.minFilter = THREE.LinearFilter;
  textura.needsUpdate = true;
  return textura;
}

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
 * Crea el río.
 *  - radio y nivel: hasta dónde llega el agua y a qué altura está.
 *  - sol: hacia dónde está el sol (Vector3) y su color.
 *  - niebla: la niebla de la escena.
 * Devuelve:
 *  - malla: el agua.
 *  - avanzar(dt): hace correr el agua.
 *  - ajustar(ancho, alto): avisa el tamaño de la pantalla, en píxeles.
 *  - reflejar(renderizador, escena, camara): toma la foto del reflejo. Va
 *    antes de dibujar cada cuadro.
 *  - sinReflejo(objeto): ese objeto no sale en el reflejo (lo que está dentro
 *    de la casa no se ve desde el agua, y así se dibuja menos).
 *  - aligerar(): baja un escalón la calidad del reflejo, para celulares que no
 *    alcanzan a dibujar fluido. Devuelve false cuando ya no se puede bajar más.
 */
export function crearRio({ radio, nivel, sol, colorSol, niebla }) {
  const foto = new THREE.WebGLRenderTarget(256, 256, { depthBuffer: true });
  // Guardada como sRGB conserva mejor los verdes oscuros de la selva.
  foto.texture.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTICES,
    fragmentShader: PIXELES,
    uniforms: {
      uTiempo: { value: 0 },
      uOleaje: { value: texturaOleaje() },
      uReflejo: { value: foto.texture },
      uProyVista: { value: new THREE.Matrix4() },
      // A qué distancia, más o menos, está lo que el agua refleja.
      uAlcance: { value: 16 },
      uOrillas: { value: texturaOrillas() },
      uColorBajo: { value: new THREE.Color('#4d5a34') },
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
  // Se pinta después de la casa y de las orillas: lo que tapan no se calcula.
  malla.renderOrder = 2;

  // La cámara del reflejo: la del visitante, vista en el espejo del agua.
  const espejo = new THREE.PerspectiveCamera();
  espejo.rotation.order = 'YXZ';
  const ocultos = new Set([malla]);

  // Calidad del reflejo: qué fracción de la pantalla mide la foto y cada
  // cuántos cuadros se vuelve a tomar.
  const CALIDADES = [
    { fraccion: 1 / 2, cada: 1 },
    { fraccion: 1 / 3, cada: 2 },
    { fraccion: 1 / 4, cada: 3 },
  ];
  let calidad = 0;
  let pantalla = { ancho: 512, alto: 512 };
  let cuadro = 0;

  function ajustar(ancho = pantalla.ancho, alto = pantalla.alto) {
    pantalla = { ancho, alto };
    const { fraccion } = CALIDADES[calidad];
    foto.setSize(Math.max(2, Math.round(ancho * fraccion)), Math.max(2, Math.round(alto * fraccion)));
    // La foto nueva está vacía: hay que tomarla ya.
    cuadro = 0;
  }

  return {
    malla,
    avanzar(dt) {
      material.uniforms.uTiempo.value += dt;
    },
    ajustar,
    sinReflejo(objeto) {
      ocultos.add(objeto);
    },
    aligerar() {
      if (calidad >= CALIDADES.length - 1) return false;
      calidad++;
      ajustar();
      return true;
    },
    reflejar(renderizador, escena, camara) {
      // Entre foto y foto el agua sigue usando la anterior, con la cámara de
      // cuando se tomó: cada rizo sigue reflejando el mismo punto del paisaje.
      if (cuadro++ % CALIDADES[calidad].cada !== 0) return;

      camara.updateMatrixWorld();
      material.uniforms.uProyVista.value.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse);

      // Misma posición, del otro lado del agua, y la mirada inclinada al
      // revés. El visitante nunca ladea la cabeza, así que basta con eso.
      espejo.position.set(camara.position.x, 2 * nivel - camara.position.y, camara.position.z);
      espejo.rotation.set(-camara.rotation.x, camara.rotation.y, 0);
      espejo.projectionMatrix.copy(camara.projectionMatrix);
      espejo.projectionMatrixInverse.copy(camara.projectionMatrixInverse);
      espejo.updateMatrixWorld();

      const visibles = [];
      for (const objeto of ocultos) {
        if (objeto.visible) visibles.push(objeto);
        objeto.visible = false;
      }
      const destino = renderizador.getRenderTarget();
      renderizador.setRenderTarget(foto);
      renderizador.render(escena, espejo);
      renderizador.setRenderTarget(destino);
      for (const objeto of visibles) objeto.visible = true;
    },
  };
}
