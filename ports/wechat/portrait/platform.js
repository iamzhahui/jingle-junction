"use strict";
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
module.exports = function setup(wx, assetPaths, diagnostic) {
  var _a, _b, _c, _d, _e;
  const g = globalThis, env = /* @__PURE__ */ Object.create(null);
  g.__JJ_ENV = env;
  const paths = require("./canvas-paths.js");
  env.roundRectPath = paths.roundRectPath;
  env.ellipsePath = paths.ellipsePath;
  const seen = /* @__PURE__ */ new Set();
  const log = (kind, args) => {
    const flat = args.map((a) => {
      var _a2, _b2;
      return typeof a === "string" ? a : (_b2 = (_a2 = a == null ? void 0 : a.errMsg) != null ? _a2 : a == null ? void 0 : a.message) != null ? _b2 : String(a);
    }).join(" ");
    if (seen.has(kind + flat)) return;
    seen.add(kind + flat);
    console[kind]("[JJ]", flat);
  };
  env.console = { log: (...a) => log("log", a), error: (...a) => log("error", a), warn: (...a) => log("warn", a), info: (...a) => log("info", a), debug: (...a) => log("debug", a) };
  const sizes = () => wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
  let info = sizes();
  const surface = wx.createCanvas(), canvasTypes = new WeakSet([surface]), imageTypes = /* @__PURE__ */ new WeakSet();
  env.HTMLCanvasElement = class {
    static [Symbol.hasInstance](v) {
      return canvasTypes.has(v);
    }
  };
  env.HTMLImageElement = class {
    static [Symbol.hasInstance](v) {
      return imageTypes.has(v);
    }
  };
  env.HTMLVideoElement = class {
    static [Symbol.hasInstance]() {
      return false;
    }
  };
  let gl;
  try {
    gl = surface.getContext("webgl2", { antialias: true, alpha: false });
  } catch (error) {
    console.error("[JJ WebGL2]", error);
  }
  if (!gl || typeof gl.createVertexArray !== "function" || typeof gl.texStorage2D !== "function") {
    const error = Error("WeChat canvas did not provide native WebGL2");
    error.code = "JJ_NO_WEBGL2";
    throw error;
  }
  const canvas = {
    get width() {
      return surface.width;
    },
    set width(n) {
      surface.width = n;
    },
    get height() {
      return surface.height;
    },
    set height(n) {
      surface.height = n;
    },
    getContext(name) {
      return name === "webgl2" ? gl : null;
    }
  };
  const listeners = /* @__PURE__ */ new Map(), win = /* @__PURE__ */ new Map();
  const event = (registry, n, f) => {
    if (!registry.has(n)) registry.set(n, /* @__PURE__ */ new Set());
    registry.get(n).add(f);
  };
  const remove = (registry, n, f) => {
    var _a2;
    return (_a2 = registry.get(n)) == null ? void 0 : _a2.delete(f);
  };
  const dispatch = (registry, n, e) => {
    var _a2;
    return (_a2 = registry.get(n)) == null ? void 0 : _a2.forEach((f) => f(e));
  };
  canvas.style = {};
  canvas.addEventListener = (n, f) => event(listeners, n, f);
  canvas.removeEventListener = (n, f) => remove(listeners, n, f);
  canvas.setPointerCapture = () => {
  };
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: info.windowWidth, height: info.windowHeight });
  canvas.setAttribute = () => {
  };
  const frame = typeof surface.requestAnimationFrame === "function" ? surface.requestAnimationFrame.bind(surface) : typeof g.requestAnimationFrame === "function" ? g.requestAnimationFrame.bind(g) : (fn) => setTimeout(fn, 33);
  const cancel = typeof surface.cancelAnimationFrame === "function" ? surface.cancelAnimationFrame.bind(surface) : typeof g.cancelAnimationFrame === "function" ? g.cancelAnimationFrame.bind(g) : clearTimeout;
  const now = typeof ((_a = g.performance) == null ? void 0 : _a.now) === "function" ? g.performance.now.bind(g.performance) : Date.now;
  env.performance = { now };
  env.requestAnimationFrame = (fn) => frame(() => fn(now()));
  env.cancelAnimationFrame = cancel;
  const fs = wx.getFileSystemManager(), pending = /* @__PURE__ */ new Map();
  const searchNames = Object.keys(assetPaths);
  const urlAssets = new RegExp("^(?:" + searchNames.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")$");
  const resolve = (p) => typeof p === "string" && urlAssets.test(p) ? assetPaths[p] : null;
  const blobs = /* @__PURE__ */ new Map();
  function ensure(path) {
    const root = path.split("/")[0];
    if (root === "assets") return Promise.resolve();
    if (!pending.has(root)) pending.set(root, new Promise((ok, no) => wx.loadSubpackage({ name: root, success: ok, fail: (e) => {
      diagnostic == null ? void 0 : diagnostic.note("ART_" + root, e);
      console.error("[JJ art package]", root, e.errMsg);
      no(e);
    } })).catch((e) => {
      pending.delete(root);
      throw e;
    }));
    return pending.get(root);
  }
  function read(path) {
    return ensure(path).then(() => new Promise((ok, no) => fs.readFile({ filePath: path, success: (r) => ok(r.data), fail: no })));
  }
  let serial = 0;
  function createBlobURL(blob) {
    const suffix = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : blob.type === "image/jpeg" ? "jpg" : "bin";
    const path = wx.env.USER_DATA_PATH + "/jj-art-" + String(Date.now()) + "-" + String(++serial) + "." + suffix;
    const parts = blob.parts;
    const total = parts.reduce((sum, p) => sum + p.byteLength, 0), value = new Uint8Array(total);
    let n = 0;
    for (const part of parts) {
      const v = part instanceof ArrayBuffer ? new Uint8Array(part) : new Uint8Array(part.buffer, part.byteOffset, part.byteLength);
      value.set(v, n);
      n += v.byteLength;
    }
    fs.writeFileSync(path, value.buffer);
    const url = "blob:jj-art-" + serial;
    blobs.set(url, path);
    return url;
  }
  function revoke(url) {
    const path = blobs.get(url);
    if (!path) return;
    blobs.delete(url);
    try {
      fs.unlinkSync(path);
    } catch (e) {
    }
  }
  env.AbortController = class {
    constructor() {
      const callbacks = /* @__PURE__ */ new Set();
      this.signal = { aborted: false, addEventListener: (_, f) => callbacks.add(f), removeEventListener: (_, f) => callbacks.delete(f) };
      this.notify = () => callbacks.forEach((f) => f());
    }
    abort() {
      this.signal.aborted = true;
      this.notify();
    }
  };
  env.AbortSignal = class {
    static any(signals) {
      const c = new env.AbortController();
      for (const s of signals) {
        if (s.aborted) c.abort();
        else s.addEventListener("abort", () => c.abort());
      }
      return c.signal;
    }
  };
  env.ProgressEvent = class {
    constructor(type, options) {
      Object.assign(this, { type }, options);
    }
  };
  env.Blob = class {
    constructor(parts, o = {}) {
      this.parts = parts;
      this.type = o.type;
    }
  };
  env.URL = (_b = class {
  }, __publicField(_b, "createObjectURL", createBlobURL), __publicField(_b, "revokeObjectURL", revoke), _b);
  env.self = env;
  env.window = env;
  env.createImageBitmap = void 0;
  env.Headers = class {
    constructor(x = {}) {
      this.x = x;
    }
    get(n) {
      var _a2;
      return (_a2 = this.x[n]) != null ? _a2 : null;
    }
  };
  env.Request = class {
    constructor(url, options = {}) {
      this.url = url;
      this.options = options;
    }
  };
  env.fetch = async (request) => {
    const raw = typeof request === "string" ? request : request.url, path = resolve(raw);
    if (!path) throw Error("Asset not in JJ manifest: " + raw);
    const bytes = await read(path);
    return { status: 200, statusText: "OK", url: raw, arrayBuffer: async () => bytes, text: async () => new env.TextDecoder().decode(bytes) };
  };
  env.TextDecoder = typeof g.TextDecoder === "function" ? g.TextDecoder : class {
    decode(bytes) {
      const a = new Uint8Array(bytes.buffer || bytes, bytes.byteOffset || 0, bytes.byteLength);
      let s = "";
      for (let j = 0; j < a.length; j++) s += "%" + a[j].toString(16).padStart(2, "0");
      return decodeURIComponent(s);
    }
  };
  function newImage() {
    const image = wx.createImage();
    imageTypes.add(image);
    const events = /* @__PURE__ */ new Map();
    let originalSrc = "", completed = false;
    const emit = (n, e) => {
      var _a2;
      return (_a2 = events.get(n)) == null ? void 0 : _a2.forEach((fn) => fn.call(image, e));
    };
    image.onload = () => {
      completed = true;
      emit("load", { target: image });
    };
    image.onerror = (e) => {
      diagnostic == null ? void 0 : diagnostic.note("TEXTURE", e);
      emit("error", e);
    };
    return {
      get src() {
        return originalSrc;
      },
      set src(p) {
        originalSrc = p;
        const packaged = resolve(p), native = blobs.get(p);
        if (packaged) ensure(packaged).then(() => {
          image.src = packaged;
        }, (e) => image.onerror(e));
        else if (native) image.src = native;
        else image.onerror(Error("Image not in JJ manifest: " + p));
      },
      get complete() {
        return completed;
      },
      get drawable() {
        return completed ? image : null;
      },
      addEventListener: (n, fn) => event(events, n, fn),
      removeEventListener: (n, fn) => remove(events, n, fn)
    };
  }
  let used = false;
  const element = (n, main = false) => {
    if (n === "canvas") {
      if (main && !used) {
        used = true;
        return canvas;
      }
      const c = wx.createCanvas();
      canvasTypes.add(c);
      return c;
    }
    if (n === "img") return newImage();
    if (n === "video") return { pause() {
    }, load() {
    }, removeAttribute() {
    }, readyState: 0, setAttribute() {
    }, addEventListener() {
    } };
    throw Error("Unsupported renderer node: " + n);
  };
  env.setInterval = setInterval;
  env.clearInterval = clearInterval;
  env.document = {
    hidden: false,
    body: { classList: { contains: () => false } },
    querySelector: () => null,
    createElement: (n) => element(n),
    createElementNS: (_, n) => element(n, true),
    addEventListener() {
    },
    removeEventListener() {
    }
  };
  env.matchMedia = () => ({ matches: true });
  env.devicePixelRatio = info.pixelRatio;
  env.innerWidth = info.windowWidth;
  env.innerHeight = info.windowHeight;
  env.addEventListener = (n, f) => event(win, n, f);
  env.removeEventListener = (n, f) => remove(win, n, f);
  const mount = { get clientWidth() {
    return info.windowWidth;
  }, get clientHeight() {
    return info.windowHeight;
  }, appendChild() {
  }, removeChild() {
  } };
  (_c = wx.onWindowResize) == null ? void 0 : _c.call(wx, () => {
    info = sizes();
    env.innerWidth = info.windowWidth;
    env.innerHeight = info.windowHeight;
    dispatch(win, "resize", {});
  });
  (_d = wx.onHide) == null ? void 0 : _d.call(wx, () => {
    env.document.hidden = true;
  });
  (_e = wx.onShow) == null ? void 0 : _e.call(wx, () => {
    env.document.hidden = false;
  });
  let id = null;
  const touch = (phase, event2) => {
    var _a2, _b2, _c2;
    for (const t of event2.changedTouches || []) {
      const i = (_a2 = t.identifier) != null ? _a2 : 0;
      if (phase === "pointerdown" && id === null) id = i;
      if (i !== id) continue;
      dispatch(listeners, phase, { type: phase, pointerId: i, pointerType: "touch", clientX: (_b2 = t.clientX) != null ? _b2 : t.x, clientY: (_c2 = t.clientY) != null ? _c2 : t.y, preventDefault() {
      } });
      if (phase === "pointerup" || phase === "pointercancel") id = null;
    }
  };
  return { canvas, gl, mount, sizes, touch, dispatch: (n, e) => dispatch(win, n, e), read, element, onFrame: () => diagnostic == null ? void 0 : diagnostic.firstFrame() };
};
