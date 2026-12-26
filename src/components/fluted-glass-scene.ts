/**
 * Moving light behind fluted glass. Every frame is computed from the time
 * alone, in one pass over the canvas, so a late frame never makes the picture
 * jump.
 */

const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0, 1);
}`;

const HEADER = `#version 300 es
precision highp float;
uniform vec2 size; // canvas in pixels
uniform float time, show, dark; // seconds; seconds since opening; 1 in the dark theme
out vec4 color;

// How brightly a ribbon that winds its way up the picture shines at p.
float ribbon(vec2 p, float middle, float swing, float speed, float phase, float thickness) {
  float t = time * speed;
  float x = middle + swing * (sin(p.y * 2.3 - t + phase) + .45 * sin(p.y * 4.1 - t * 1.6 + phase * 2.));
  float d = (p.x - x) / (thickness * (.75 + .45 * sin(p.y * 1.7 + t * .7 + phase)));
  return exp(-d * d);
}`;

/**
 * What is behind the glass. Lengths are in picture heights, and ratio is the
 * width of the picture. `width` is how wide a flute should be, and `behind`
 * is how bright it is behind the point that is `across` (-0.5 to 0.5) a flute
 * with the given middle. A flute is a lens: it shows a wider piece of what is
 * behind it, squeezed.
 */
const PICTURES = {
  // Two ribbons of light.
  ribbons: `
float width(float ratio) { return .083; }

float behind(float middle, float across, float flute, float y, float ratio) {
  vec2 p = vec2((middle + across * (.34 + across * across)) * .87 / ratio, y);
  return ribbon(p, .50, .19, .44, 0., .20) + .75 * ribbon(p, .60, .24, .32, 2.4, .13);
}`,

  // The number 404, drawn with light passing through it.
  notFound: `
float line(vec2 p, vec2 a, vec2 b) {
  vec2 d = b - a;
  return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.));
}
float four(vec2 p) {
  vec2 top = vec2(.10, .44), corner = vec2(-.32, -.16);
  return min(min(line(p, top, corner), line(p, corner, vec2(.34, -.16))), line(p, top, vec2(.10, -.44)));
}
float zero(vec2 p) { return abs(length(vec2(p.x, p.y - clamp(p.y, -.17, .17))) - .275); }

// The height of the digits. They fit the width on a narrow screen.
float height(float ratio) { return min(ratio / 3.05, .58); }
float width(float ratio) { return height(ratio) * .165; }

float behind(float middle, float across, float flute, float y, float ratio) {
  vec2 p = vec2(middle + across * flute * (2.2 + 2. * across * across), y);
  vec2 at = (p - vec2(ratio, 1) * .5) / height(ratio) + vec2(.07 * sin(time * .5), 0);
  float number = smoothstep(.135, .035, min(min(four(at + vec2(.88, 0)), zero(at)), four(at - vec2(.84, 0))));
  float passing = .5 + .5 * sin(at.x * 2.1 - time * .9 + 1.3 * sin(at.y * 1.8 + time * .4));
  p.x /= ratio;
  float haze = ribbon(p, .45, .25, .44, 0., .22) + .7 * ribbon(p, .62, .30, .32, 2.4, .16);
  return mix(.12 * haze, .66 + .80 * passing, number);
}`,
} as const;

export type Picture = keyof typeof PICTURES;

const GLASS = `
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 p = gl_FragCoord.xy / size.y;
  float ratio = size.x / size.y;
  float flute = ratio / floor(ratio / width(ratio) + .5);
  float across = fract(p.x / flute) - .5;

  float glow = behind((floor(p.x / flute) + .5) * flute, across, flute, p.y, ratio);
  float opened = max(show * .42 - .1, 0.);
  glow *= smoothstep(0., .8, opened - p.y * .55); // the light rises from the bottom

  float shade = smoothstep(.5, .12, abs(across)), edge = smoothstep(.34, .5, across);
  float glass = smoothstep(0., 1.2, show);

  // The dark theme is the light one turned around: pale light on deep blue, with the same soft steps between the colors.
  vec3 night = mix(vec3(.085, .190, .480), vec3(.150, .330, .780), smoothstep(0., .6, glow));
  night = mix(night, vec3(.500, .680, .970), smoothstep(.3, 1.25, glow));
  night = mix(night, vec3(.860, .920, 1.), smoothstep(1., 1.7, glow) * .8);
  night *= 1. - .10 * (1. - shade) * glass;
  night += .05 * edge * glass;

  vec3 day = mix(vec3(.950, .957, .970), vec3(.72, .82, .98), smoothstep(.02, .45, glow));
  day = mix(day, vec3(.16, .44, .95), smoothstep(.35, 1.05, glow));
  day = mix(day, vec3(.05, .27, .80), smoothstep(1.05, 1.6, glow) * .6);
  day *= 1. - .06 * (1. - shade) * glass;
  day += .10 * edge * glass;

  // A trace of fixed grain keeps the soft gradients from showing bands.
  color = vec4(mix(day, night, dark) + (hash(gl_FragCoord.xy) - .5) / 200., 1);
}`;

const UNIFORMS = ["size", "time", "show", "dark"] as const;

/** Large high-density screens get a slightly softer picture instead of a slower one. */
const MAX_PIXELS = 3_000_000;

function compile(gl: WebGL2RenderingContext, picture: Picture) {
  const program = gl.createProgram();
  const fragment = HEADER + PICTURES[picture] + GLASS;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/**
 * Draws the picture on the canvas until the returned function is called. Where the
 * picture cannot be drawn the canvas is hidden, which uncovers what is behind it.
 */
export function startFlutedGlass(canvas: HTMLCanvasElement, picture: Picture) {
  const root = document.documentElement;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let gl: WebGL2RenderingContext | null = null;
  let uniforms: Record<string, WebGLUniformLocation | null> = {};
  let request = 0;
  let last = 0;
  let show = 0;

  // The GPU reports when it has finished a frame, and only then gets the next one.
  // If it keeps falling behind, the picture is drawn with fewer pixels.
  let quality = 1;
  let work: WebGLSync | null = null;
  let waited = false;
  let late = 0;

  function prepare() {
    gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
    const program = gl && compile(gl, picture);
    if (!gl || !program) {
      gl = null;
      canvas.hidden = true;
      return false;
    }
    gl.useProgram(program);
    uniforms = Object.fromEntries(UNIFORMS.map(name => [name, gl!.getUniformLocation(program, name)]));
    work = null;
    canvas.hidden = false;
    return true;
  }

  function draw() {
    if (!gl) {
      return;
    }
    // Setting the size clears the canvas, so it is done right before drawing and never shows.
    const { clientWidth, clientHeight } = canvas;
    const scale = quality * Math.min(2, window.devicePixelRatio, Math.sqrt(MAX_PIXELS / (clientWidth * clientHeight)));
    const width = Math.round(clientWidth * scale);
    const height = Math.round(clientHeight * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.uniform2f(uniforms.size, width, height);
    gl.uniform1f(uniforms.time, 10 + show);
    gl.uniform1f(uniforms.show, show);
    gl.uniform1f(uniforms.dark, root.classList.contains("dark") ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function tick(now: number) {
    request = requestAnimationFrame(tick);
    const passed = now - last;
    // 60 frames a second are plenty for something this soft, also on faster screens.
    if (!gl || passed < 12) {
      return;
    }
    if (work) {
      if (gl.getSyncParameter(work, gl.SYNC_STATUS) !== gl.SIGNALED) {
        waited = true;
        return;
      }
      gl.deleteSync(work);
      late = Math.max(0, late + (waited && passed > 25 ? 1 : -0.25));
      waited = false;
      if (late > 12 && quality > 0.5) {
        quality *= 0.8;
        late = 0;
      }
    }
    last = now;
    // Keeps to real time even at one frame a second; after a longer pause (a hidden tab) it goes on from where it was.
    show += Math.min(passed, 1000) / 1000;
    draw();
    work = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  }

  // Runs on every resize and theme change, before the browser paints, so the picture is never seen stretched or in the old colors.
  // Nothing is set up or drawn while the canvas is not shown and has no size, as beside the auth forms on phones.
  function update() {
    cancelAnimationFrame(request);
    if (!canvas.clientWidth && !canvas.hidden) {
      return;
    }
    if (!gl && !prepare()) {
      return;
    }
    if (still.matches) {
      show = Math.max(show, 60);
    } else {
      last ||= performance.now();
      request = requestAnimationFrame(tick);
    }
    draw();
  }

  const onLost = (event: Event) => {
    event.preventDefault();
    cancelAnimationFrame(request);
    gl = null;
    canvas.hidden = true;
  };

  const resize = new ResizeObserver(update);
  resize.observe(canvas);
  const theme = new MutationObserver(update);
  theme.observe(root, { attributeFilter: ["class"] });
  still.addEventListener("change", update);
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", update);

  return () => {
    cancelAnimationFrame(request);
    resize.disconnect();
    theme.disconnect();
    still.removeEventListener("change", update);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", update);
  };
}
