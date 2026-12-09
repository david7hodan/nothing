// === 1. ЛОГИКА КАЛЬКУЛЯТОРА ===
let firstNumber = "";
let secondNumber = "";
let operator = null;

const display = document.getElementById("display");
const expression = document.getElementById("expression");

// Параметры для связи с шейдером
let shaderPulse = 0.0;
let shaderHueShift = 0.0;

function spawnRipple(e) {
  if (!e || !e.currentTarget) return;
  const btn = e.currentTarget;
  const circle = document.createElement("span");
  const diameter = Math.max(btn.clientWidth, btn.clientHeight);
  const rect = btn.getBoundingClientRect();

  circle.style.width = circle.style.height = `${diameter}px`;
  circle.style.left = `${(e.clientX || rect.left + diameter / 2) - rect.left - diameter / 2}px`;
  circle.style.top = `${(e.clientY || rect.top + diameter / 2) - rect.top - diameter / 2}px`;
  circle.classList.add("ripple");

  btn.appendChild(circle);
  setTimeout(() => circle.remove(), 600);
}

function triggerPulse(strength = 1.0, hueDelta = 0.15) {
  shaderPulse = Math.min(shaderPulse + strength, 2.5);
  shaderHueShift += hueDelta;
  display.classList.remove("pop");
  void display.offsetWidth; // перезапуск CSS-анимации
  display.classList.add("pop");
}

function press(digit, e) {
  spawnRipple(e);
  triggerPulse(0.45, 0.05);

  if (operator === null) {
    firstNumber += digit;
    display.value = firstNumber;
  } else {
    secondNumber += digit;
    display.value = secondNumber;
    expression.textContent = `${firstNumber} ${operator}`;
  }
}

function setOp(op, e) {
  spawnRipple(e);
  if (firstNumber === "") return;
  operator = op;
  expression.textContent = `${firstNumber} ${operator}`;
  triggerPulse(0.8, 0.25);
}

function clearDisplay(e) {
  spawnRipple(e);
  firstNumber = "";
  secondNumber = "";
  operator = null;
  display.value = "0";
  expression.textContent = "";
  triggerPulse(1.2, -0.4);
}

function calculate(a, b, op) {
  switch (op) {
    case "+": return a + b;
    case "-": return a - b;
    case "*": return a * b;
    case "/": return b === 0 ? "Error" : a / b;
    default: return "Error";
  }
}

function getResult(e) {
  spawnRipple(e);
  if (firstNumber === "" || secondNumber === "" || operator === null) return;

  const result = calculate(Number(firstNumber), Number(secondNumber), operator);
  expression.textContent = `${firstNumber} ${operator} ${secondNumber} =`;
  display.value = result;

  // Мощный энергетический импульс в шейдер при получении результата
  triggerPulse(2.2, 0.65);

  firstNumber = result === "Error" ? "" : String(result);
  secondNumber = "";
  operator = null;
}

// === 2. 3D-НАКЛОН КАРТОЧКИ ОТ ПАЛЬЦА / МЫШИ ===
const card = document.getElementById("calc-card");
function handleTilt(clientX, clientY) {
  const x = (clientX / window.innerWidth - 0.5) * 18;
  const y = (clientY / window.innerHeight - 0.5) * -18;
  card.style.transform = `rotateY(${x}deg) rotateX(${y}deg)`;
}

window.addEventListener("mousemove", (e) => handleTilt(e.clientX, e.clientY));
window.addEventListener("touchmove", (e) => {
  if (e.touches[0]) handleTilt(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: true });
window.addEventListener("touchend", () => {
  card.style.transform = "rotateY(0deg) rotateX(0deg)";
});

// === 3. WEBGL ФРАГМЕНТНЫЙ ШЕЙДЕР (ЖИВАЯ ПЛАЗМА + РЕАКЦИЯ НА НАЖАТИЯ) ===
const canvas = document.getElementById("shader-bg");
const gl = canvas.getContext("webgl");

function resizeCanvas() {
  canvas.width = window.innerWidth * Math.min(window.devicePixelRatio, 2);
  canvas.height = window.innerHeight * Math.min(window.devicePixelRatio, 2);
  if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

if (gl) {
  const vsSource = `
    attribute vec2 a_pos;
    void main() {
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const fsSource = `
    precision highp float;
    uniform vec2 u_res;
    uniform float u_time;
    uniform float u_pulse;
    uniform float u_hue;

    // Палитра с плавным переливом
    vec3 palette(float t) {
      vec3 a = vec3(0.5, 0.5, 0.5);
      vec3 b = vec3(0.5, 0.5, 0.5);
      vec3 c = vec3(1.0, 1.0, 1.0);
      vec3 d = vec3(0.00 + u_hue, 0.33 + u_hue * 0.5, 0.67);
      return a + b * cos(6.28318 * (c * t + d));
    }

    void main() {
      vec2 uv = (gl_FragCoord.xy * 2.0 - u_res.xy) / min(u_res.x, u_res.y);
      vec2 uv0 = uv;
      vec3 finalColor = vec3(0.0);

      // Фрактальные энергетические кольца, ускоряющиеся от u_pulse
      for (float i = 0.0; i < 4.0; i++) {
        uv = fract(uv * (1.45 + u_pulse * 0.08)) - 0.5;
        float d = length(uv) * exp(-length(uv0));
        vec3 col = palette(length(uv0) + i * 0.4 + u_time * 0.25);

        d = sin(d * 8.0 + u_time * (1.5 + u_pulse)) / 8.0;
        d = abs(d);
        d = pow(0.012 / d, 1.25);

        finalColor += col * d * (0.65 + u_pulse * 0.45);
      }

      // Мягкое затухание к краям
      finalColor *= 1.15 - length(uv0) * 0.35;
      gl_FragColor = vec4(finalColor, 1.0);
    }
  `;

  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, vsSource));
  gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, fsSource));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const posLoc = gl.getAttribLocation(prog, "a_pos");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, "u_res");
  const uTime = gl.getUniformLocation(prog, "u_time");
  const uPulse = gl.getUniformLocation(prog, "u_pulse");
  const uHue = gl.getUniformLocation(prog, "u_hue");

  const start = performance.now();
  function render(now) {
    const t = (now - start) * 0.001;
    shaderPulse *= 0.93; // плавное затухание импульса

    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, t);
    gl.uniform1f(uPulse, shaderPulse);
    gl.uniform1f(uHue, shaderHueShift);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}