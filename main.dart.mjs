// Compiles a dart2wasm-generated main module from `source` which can then
// be instantiated via the `instantiate` method.
//
// `source` needs to be a `Response` object (or promise thereof) e.g. created
// via the `fetch()` JS API.
export async function compileStreaming(source) {
  const builtins = {builtins: ['js-string'], importedStringConstants: ''};
  return new CompiledApp(
      await _compileStreaming(source, builtins), builtins);
}

// Compiles a dart2wasm-generated wasm module from `bytes` which is then
// instantiable via the `instantiate` method.
export async function compile(bytes) {
  const builtins = {builtins: ['js-string'], importedStringConstants: ''};
  return new CompiledApp(await WebAssembly.compile(bytes, builtins), builtins);
}

let _isCompileStreamingSupported;
async function _compileStreaming(source, builtins) {
  _isCompileStreamingSupported ??= WebAssembly.compileStreaming(
    new Response(
      new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,2,23,1,14,119,97,115,109,58,106,115,45,115,116,114,105,110,103,4,99,97,115,116,0,0]),
      {headers: {'Content-Type': 'application/wasm'}},
    ),
    builtins,
  ).then(() => false, (e) => e instanceof WebAssembly.CompileError);
  if (await _isCompileStreamingSupported) {
    return WebAssembly.compileStreaming(source, builtins);
  }
  return WebAssembly.compile(await (await source).arrayBuffer(), builtins);
}

class CompiledApp {
  constructor(module, builtins) {
    this.module = module;
    this.builtins = builtins;
  }

  // The second argument is an options object containing:
  // `loadDeferredModules` is a JS function that takes an array of module names
  //   matching wasm files produced by the dart2wasm compiler. It also takes a
  //   callback that should be invoked for each loaded module with 2 arguments:
  //   (1) the module name, (2) the loaded module in a format supported by
  //   `WebAssembly.compile` or `WebAssembly.compileStreaming`. The callback
  //   returns a Promise that resolves when the module is instantiated.
  //   loadDeferredModules should return a Promise that resolves when all the
  //   modules have been loaded and the callback promises have resolved.
  // `loadDeferredId` is a JS function that takes load ID produced by the
  //   compiler when the `use-load-ids` option is passed. Each load ID maps to
  //   one or more wasm files as specified in the emitted JSON file. It also
  //   takes a callback that should be invoked for each loaded module with 2
  //   arguments: (1) the module name, (2) the loaded module in a format
  //   supported by `WebAssembly.compile` or `WebAssembly.compileStreaming`.
  //   The callback returns a Promise that resolves when the module is
  //   instantiated.
  //   loadDeferredId should return a Promise that resolves when all the
  //   modules have been loaded and the callback promises have resolved.
  async instantiate(additionalImports, {loadDeferredModules, loadDeferredId} = {}) {
    let dartInstance;

    // Prints to the console
    function printToConsole(value) {
      if (typeof dartPrint == "function") {
        dartPrint(value);
        return;
      }
      if (typeof console == "object" && typeof console.log != "undefined") {
        console.log(value);
        return;
      }
      if (typeof print == "function") {
        print(value);
        return;
      }

      throw "Unable to print message: " + value;
    }

    // A special symbol attached to functions that wrap Dart functions.
    const jsWrappedDartFunctionSymbol = Symbol("JSWrappedDartFunction");

    function finalizeWrapper(dartFunction, wrapped) {
      wrapped.dartFunction = dartFunction;
      wrapped[jsWrappedDartFunctionSymbol] = true;
      return wrapped;
    }

    // Imports
    const dart2wasm = {
            AB: x0 => new Int16Array(x0),
      AC: (o, start, length) => new Uint8ClampedArray(o.buffer, o.byteOffset + start, length),
      AD: x0 => x0.screen,
      AE: (x0,x1) => x0.get(x1),
      AF: x0 => x0.changedTouches,
      AG: x0 => x0.state,
      AH: x0 => x0.readText(),
      AI: () => globalThis.maydanKv,
      AJ: () => globalThis.maydanSafeTop(),
      AK: () => {
        // On browsers return `globalThis.location.href`
        if (globalThis.location != null) {
          return globalThis.location.href;
        }
        return null;
      },
      AL: x0 => x0.name,
      AM: x0 => x0.href,
      AN: x0 => x0.message,
      AO: x0 => x0.stream,
      AP: (x0,x1) => { x0.crossOrigin = x1 },
      B: s => printToConsole(s),
      BB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI16ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      BC: (o, start, length) => new Uint8Array(o.buffer, o.byteOffset + start, length),
      BD: o => {
        if (o === null || o === undefined) return 0;
        if (typeof(o) === 'string') return 1;
        return 2;
      },
      BE: (o, p) => p in o,
      BF: x0 => x0.key,
      BG: (x0,x1) => x0.go(x1),
      BH: x0 => x0.clipboard,
      BI: (x0,x1) => x0.get(x1),
      BJ: x0 => x0.naturalHeight,
      BK: (a, l) => a.length = l,
      BL: x0 => x0.error,
      BM: x0 => x0.location,
      BN: (x0,x1) => { x0.currentTime = x1 },
      BO: (x0,x1) => { x0.channelCount = x1 },
      BP: (x0,x1) => { x0.preload = x1 },
      C: Function.prototype.call.bind(Number.prototype.toString),
      CB: x0 => new Uint16Array(x0),
      CC: (o, start, length) => new Int8Array(o.buffer, o.byteOffset + start, length),
      CD: x0 => x0.tabIndex,
      CE: (x0,x1) => { x0.textContent = x1 },
      CF: x0 => x0.identifier,
      CG: (x0,x1) => x0.querySelectorAll(x1),
      CH: (x0,x1) => x0.writeText(x1),
      CI: (o, t) => typeof o === t,
      CJ: x0 => x0.naturalWidth,
      CK: (x0,x1) => globalThis.maydanDiag(x0,x1),
      CL: () => globalThis.maydanCanPickContact(),
      CM: (x0,x1) => x0.removeItem(x1),
      CN: x0 => x0.userAgent,
      CO: x0 => x0.channelCount,
      CP: x0 => x0.extraAssets,
      D: Function.prototype.call.bind(BigInt.prototype.toString),
      DB: x0 => new Int32Array(x0),
      DC: (x0,x1) => x0.querySelector(x1),
      DD: (x0,x1) => x0.contains(x1),
      DE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      DF: x0 => x0.touches,
      DG: (x0,x1) => x0.requestAnimationFrame(x1),
      DH: x0 => x0.unlock(),
      DI: (x0,x1,x2) => x0.set(x1,x2),
      DJ: (x0,x1) => x0.createElement(x1),
      DK: (x0,x1,x2) => globalThis.maydanVideoInfo(x0,x1,x2),
      DL: x0 => globalThis.maydanDoShare(x0),
      DM: (x0,x1,x2) => x0.setItem(x1,x2),
      DN: (x0,x1,x2,x3) => x0.open(x1,x2,x3),
      DO: x0 => x0.sampleRate,
      DP: x0 => x0.fontManifest,
      E: (exn) => {
        let stackString = exn.toString();
        let frames = stackString.split('\n');
        let drop = 4;
        if (frames[0].startsWith('Error')) {
            drop += 1;
        }
        return frames.slice(drop).join('\n');
      },
      EB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI32ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      EC: (x0,x1) => x0.item(x1),
      ED: x0 => x0.activeElement,
      EE: x0 => x0.matches,
      EF: x0 => x0.pressure,
      EG: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      EH: (x0,x1) => x0.lock(x1),
      EI: () => globalThis.maydanOnline(),
      EJ: (x0,x1) => { x0.pointerEvents = x1 },
      EK: x0 => x0.poster,
      EL: (x0,x1,x2) => globalThis.maydanPrepShare(x0,x1,x2),
      EM: x0 => new BroadcastChannel(x0),
      EN: (x0,x1) => x0.key(x1),
      EO: x0 => ({sampleRate: x0}),
      EP: x0 => x0.assetManifest,
      F: () => new Error().stack,
      FB: x0 => new Uint32Array(x0),
      FC: x0 => x0.length,
      FD: x0 => x0.parentNode,
      FE: (x0,x1) => x0.matchMedia(x1),
      FF: x0 => x0.tiltY,
      FG: x0 => x0.now(),
      FH: x0 => x0.orientation,
      FI: (x0,x1) => x0.getRandomValues(x1),
      FJ: (x0,x1) => { x0.height = x1 },
      FK: x0 => x0.h,
      FL: (x0,x1) => globalThis.maydanInstall.loginUrl(x0,x1),
      FM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      FN: x0 => x0.length,
      FO: x0 => new AudioContext(x0),
      FP: x0 => x0.buildConfig,
      G: s => JSON.stringify(s),
      GB: x0 => new Float32Array(x0),
      GC: (x0,x1) => x0.querySelectorAll(x1),
      GD: x0 => x0.tagName,
      GE: x0 => x0.matches,
      GF: x0 => x0.tiltX,
      GG: x0 => x0.performance,
      GH: (x0,x1) => x0.querySelector(x1),
      GI: () => globalThis.crypto,
      GJ: (x0,x1) => { x0.width = x1 },
      GK: x0 => x0.w,
      GL: (x0,x1) => x0.keys(x1),
      GM: x0 => x0.close(),
      GN: x0 => ({name: x0}),
      GO: () => new AudioContext(),
      GP: x0 => x0.length,
      H: Function.prototype.call.bind(Number.prototype.toString),
      HB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF32ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      HC: (x0,x1) => x0.getAttribute(x1),
      HD: x0 => x0.target,
      HE: o => typeof o === 'function' && o[jsWrappedDartFunctionSymbol] === true,
      HF: x0 => x0.pointerType,
      HG: (d, digits) => d.toFixed(digits),
      HH: (x0,x1) => { x0.title = x1 },
      HI: l => new DataView(new ArrayBuffer(l)),
      HJ: x0 => x0.style,
      HK: x0 => x0.dur,
      HL: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      HM: (x0,x1) => x0.postMessage(x1),
      HN: (x0,x1) => x0.query(x1),
      HO: x0 => x0.sampleRate,
      HP: x0 => x0.getReader(),
      I: Function.prototype.call.bind(String.prototype.indexOf),
      IB: x0 => new Float64Array(x0),
      IC: x0 => x0.remove(),
      ID: x0 => x0.clientY,
      IE: f => f.dartFunction,
      IF: x0 => x0.pointerId,
      IG: x0 => x0.maxHeight,
      IH: (x0,x1) => x0.vibrate(x1),
      II: Function.prototype.call.bind(DataView.prototype.getBigUint64),
      IJ: (x0,x1) => { x0.src = x1 },
      IK: (x0,x1,x2,x3,x4) => globalThis.maydanImage(x0,x1,x2,x3,x4),
      IL: x0 => globalThis.maydanOnNet(x0),
      IM: (x0,x1) => { x0.onmessage = x1 },
      IN: x0 => ({audio: x0}),
      IO: x0 => x0.getSettings(),
      IP: x0 => x0.value,
      J: (s, p, i) => s.lastIndexOf(p, i),
      JB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF64ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      JC: (x0,x1) => x0.appendChild(x1),
      JD: x0 => x0.clientX,
      JE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      JF: x0 => x0.getCoalescedEvents(),
      JG: x0 => x0.maxWidth,
      JH: x0 => x0.arrayBuffer(),
      JI: o => o.byteLength,
      JJ: () => globalThis.document,
      JK: (x0,x1,x2,x3) => globalThis.maydanEncode(x0,x1,x2,x3),
      JL: x0 => globalThis.maydanPush.setBadge(x0),
      JM: x0 => x0.canvasKitMaximumSurfaces,
      JN: (x0,x1) => x0.getUserMedia(x1),
      JO: x0 => x0.state,
      JP: x0 => x0.done,
      K: (exn) => {
        if (exn instanceof Error) {
          return exn.stack;
        } else {
          return null;
        }
      },
      KB: x0 => new ArrayBuffer(x0),
      KC: (x0,x1) => x0.append(x1),
      KD: (x0,x1,x2) => x0.addEventListener(x1,x2),
      KE: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      KF: s => s.trimLeft(),
      KG: x0 => x0.minHeight,
      KH: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof ArrayBuffer) return 1;
        if (globalThis.SharedArrayBuffer !== undefined &&
            o instanceof SharedArrayBuffer) {
          return 2;
        }
        return 3;
      },
      KI: (o, offsetInBytes, lengthInBytes) => {
        var dst = new ArrayBuffer(lengthInBytes);
        new Uint8Array(dst).set(new Uint8Array(o, offsetInBytes, lengthInBytes));
        return new DataView(dst);
      },
      KJ: (o, p, v) => o[p] = v,
      KK: (x0,x1,x2,x3) => x0.putImageData(x1,x2,x3),
      KL: () => globalThis.maydanPush.unsubscribe(),
      KM: x0 => x0.nextSibling,
      KN: x0 => x0.getAudioTracks(),
      KO: x0 => x0.pause(),
      KP: x0 => x0.read(),
      L: o => o === undefined,
      LB: (x0,x1,x2) => new Uint8Array(x0,x1,x2),
      LC: (x0,x1,x2,x3) => x0.setProperty(x1,x2,x3),
      LD: (x0,x1,x2) => x0.setAttribute(x1,x2),
      LE: (p, s, f) => p.then(s, (e) => f(e, e === undefined)),
      LF: (x0,x1) => x0[x1],
      LG: x0 => x0.minWidth,
      LH: x0 => x0.status,
      LI: (a, s, e) => a.slice(s, e),
      LJ: x0 => x0.firstElementChild,
      LK: x0 => x0.arrayBuffer(),
      LL: () => globalThis.maydanInstall.prompt(),
      LM: (x0,x1) => x0.debug(x1),
      LN: x0 => x0.stop(),
      LO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      LP: x0 => x0.body,
      M: o => String(o),
      MB: (x0,x1,x2) => new DataView(x0,x1,x2),
      MC: x0 => x0.style,
      MD: (x0,x1) => x0.closest(x1),
      ME: (o, i) => o[i],
      MF: x0 => x0.index,
      MG: (x0,x1) => x0.removeProperty(x1),
      MH: (x0,x1) => x0.fetch(x1),
      MI: () => new FileReader(),
      MJ: x0 => x0.src,
      MK: (x0,x1) => x0.transferFromImageBitmap(x1),
      ML: x0 => globalThis.maydanPush.subscribe(x0),
      MM: x0 => x0.hostElement,
      MN: (o,s,v) => o[s] = v,
      MO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      MP: x0 => x0.assetBase,
      N: (c) =>
      queueMicrotask(() => dartInstance.exports.$invokeCallback(c)),
      NB: (o, p) => o[p],
      NC: x0 => x0.debugShowSemanticsNodes,
      ND: (ms, c) =>
      setTimeout(() => dartInstance.exports.$invokeCallback(c),ms),
      NE: o => o.length,
      NF: s => s.toUpperCase(),
      NG: (x0,x1) => x0.add(x1),
      NH: x0 => x0.content,
      NI: (x0,x1) => x0.readAsArrayBuffer(x1),
      NJ: x0 => x0.close(),
      NK: x0 => x0.rasterEndMilliseconds,
      NL: () => globalThis.maydanPush.status(),
      NM: x0 => x0.location,
      NN: () => Symbol("jsBoxedDartObjectProperty"),
      NO: x0 => x0.destination,
      NP: x0 => x0.loader,
      O: (x0,x1) => x0.didCreateEngineInitializer(x1),
      OB: (o) => new DataView(o.buffer, o.byteOffset, o.byteLength),
      OC: o => o,
      OD: (handle) => clearTimeout(handle),
      OE: o => {
        if (o === undefined) return 1;
        var type = typeof o;
        if (type === 'boolean') return 2;
        if (type === 'number') return 3;
        if (type === 'string') return 4;
        if (o instanceof Array) return 5;
        if (ArrayBuffer.isView(o)) {
          if (o instanceof Int8Array) return 6;
          if (o instanceof Uint8Array) return 7;
          if (o instanceof Uint8ClampedArray) return 8;
          if (o instanceof Int16Array) return 9;
          if (o instanceof Uint16Array) return 10;
          if (o instanceof Int32Array) return 11;
          if (o instanceof Uint32Array) return 12;
          if (o instanceof Float32Array) return 13;
          if (o instanceof Float64Array) return 14;
          if (o instanceof DataView) return 15;
        }
        if (o instanceof ArrayBuffer) return 16;
        // Feature check for `SharedArrayBuffer` before doing a type-check.
        if (globalThis.SharedArrayBuffer !== undefined &&
            o instanceof SharedArrayBuffer) {
            return 17;
        }
        if (o instanceof Promise) return 18;
        return 19;
      },
      OF: x0 => x0.flags,
      OG: x0 => x0.data,
      OH: x0 => x0.document,
      OI: x0 => x0.result,
      OJ: x0 => x0.height,
      OK: x0 => x0.rasterStartMilliseconds,
      OL: () => globalThis.maydanPush.takeOpenChat(),
      OM: (x0,x1) => x0.getModifierState(x1),
      ON: x0 => x0.mediaDevices,
      OO: (x0,x1) => { x0.onmessage = x1 },
      OP: () => globalThis._flutter,
      P: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      PB: Function.prototype.call.bind(Object.getOwnPropertyDescriptor(DataView.prototype, 'byteLength').get),
      PC: o => {
        if (o === undefined || o === null) return 0;
        if (typeof o === 'boolean') return 1;
        return 2;
      },
      PD: x0 => x0.maxTouchPoints,
      PE: x0 => x0.language,
      PF: (a, s) => a.join(s),
      PG: (x0,x1) => x0.removeAttribute(x1),
      PH: () => typeof dartUseDateNowForTicks !== "undefined",
      PI: (x0,x1,x2,x3) => x0.addEventListener(x1,x2,x3),
      PJ: x0 => x0.width,
      PK: x0 => x0.imageBitmaps,
      PL: () => globalThis.maydanPush.takeDirty(),
      PM: x0 => x0.metaKey,
      PN: x0 => x0.state,
      PO: x0 => x0.port,
      Q: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      QB: o => o.byteOffset,
      QC: (x0,x1) => x0.warn(x1),
      QD: x0 => x0.platform,
      QE: (x0,x1,x2,x3) => x0.register(x1,x2,x3),
      QF: (x0,x1) => x0.error(x1),
      QG: (x0,x1) => { x0.value = x1 },
      QH: () => Date.now(),
      QI: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      QJ: (x0,x1,x2,x3,x4,x5) => x0.createImageBitmap(x1,x2,x3,x4,x5),
      QK: (x0,x1) => { x0.height = x1 },
      QL: (x0,x1) => globalThis.maydanInstall.guestUrl(x0,x1),
      QM: x0 => x0.altKey,
      QN: x0 => x0.permissions,
      QO: (x0,x1) => x0.addModule(x1),
      R: (x0,x1) => ({initializeEngine: x0,autoStart: x1}),
      RB: o => o.buffer,
      RC: x0 => x0.console,
      RD: s => new Date(s * 1000).getTimezoneOffset() * 60,
      RE: () => globalThis.window.FinalizationRegistry,
      RF: () => globalThis.console,
      RG: (x0,x1) => { x0.value = x1 },
      RH: () => 1000 * performance.now(),
      RI: (x0,x1,x2,x3) => x0.removeEventListener(x1,x2,x3),
      RJ: (x0,x1,x2) => x0.createImageBitmap(x1,x2),
      RK: (x0,x1) => { x0.width = x1 },
      RL: x0 => x0.pop(),
      RM: x0 => x0.ctrlKey,
      RN: x0 => globalThis.MediaRecorder.isTypeSupported(x0),
      RO: x0 => ({parameterData: x0}),
      S: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      SB: Function.prototype.call.bind(DataView.prototype.getUint8),
      SC: () => globalThis.window,
      SD: Date.now,
      SE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      SF: s => s.trimRight(),
      SG: x0 => x0.value,
      SH: x0 => new Uint8Array(x0),
      SI: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      SJ: (x0,x1) => x0.createImageBitmap(x1),
      SK: x0 => x0.convertToBlob(),
      SL: () => new AbortController(),
      SM: x0 => x0.isComposing,
      SN: x0 => x0.stop(),
      SO: (x0,x1,x2) => new AudioWorkletNode(x0,x1,x2),
      T: x0 => new Promise(x0),
      TB: (b, o) => new DataView(b, o),
      TC: (o, c) => o instanceof c,
      TD: (x0,x1) => x0.contains(x1),
      TE: x0 => new window.FinalizationRegistry(x0),
      TF: x0 => x0.blur(),
      TG: x0 => x0.selectionDirection,
      TH: (x0,x1,x2) => x0.slice(x1,x2),
      TI: () => new XMLHttpRequest(),
      TJ: x0 => new Blob(x0),
      TK: (x0,x1,x2) => new ImageData(x0,x1,x2),
      TL: (x0,x1,x2,x3,x4,x5) => ({method: x0,headers: x1,body: x2,credentials: x3,redirect: x4,signal: x5}),
      TM: x0 => x0.code,
      TN: x0 => x0.createMediaStreamDestination(),
      TO: x0 => x0.audioWorklet,
      U: (x0,x1,x2) => x0.call(x1,x2),
      UB: (b, o, l) => new DataView(b, o, l),
      UC: (x0,x1) => x0.exec(x1),
      UD: (decoder, codeUnits) => decoder.decode(codeUnits),
      UE: (x0,x1) => x0.unregister(x1),
      UF: x0 => x0.button,
      UG: x0 => x0.selectionStart,
      UH: (x0,x1) => x0.decode(x1),
      UI: (x0,x1,x2,x3) => x0.open(x1,x2,x3),
      UJ: x0 => x0.close(),
      UK: (x0,x1) => x0.getContext(x1),
      UL: (x0,x1) => globalThis.fetch(x0,x1),
      UM: x0 => x0.repeat,
      UN: (x0,x1,x2) => ({mimeType: x0,audioBitsPerSecond: x1,bitsPerSecond: x2}),
      UO: x0 => x0.suspend(),
      V: (constructor, args) => {
        const factoryFunction = constructor.bind.apply(
            constructor, [null, ...args]);
        return new factoryFunction();
      },
      VB: Function.prototype.call.bind(DataView.prototype.getFloat64),
      VC: x0 => x0.length,
      VD: () => new TextDecoder("utf-8", {fatal: true}),
      VE: x0 => x0.preventDefault(),
      VF: (x0,x1) => x0.prepend(x1),
      VG: x0 => x0.selectionEnd,
      VH: (x0,x1) => x0.adoptText(x1),
      VI: x0 => x0.send(),
      VJ: x0 => x0.naturalHeight,
      VK: (x0,x1) => new OffscreenCanvas(x0,x1),
      VL: (x0,x1) => x0.get(x1),
      VM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      VN: (x0,x1) => new MediaRecorder(x0,x1),
      VO: (x0,x1) => x0.getFloatTimeDomainData(x1),
      W: x0 => new Array(x0),
      WB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float64Array) return 1;
        return 2;
      },
      WC: (x0,x1) => { x0.lastIndex = x1 },
      WD: () => new TextDecoder("utf-8", {fatal: false}),
      WE: x0 => x0.parent,
      WF: x0 => x0.parentElement,
      WG: x0 => x0.value,
      WH: x0 => x0.first(),
      WI: x0 => x0.type,
      WJ: x0 => x0.naturalWidth,
      WK: x0 => x0.allocationSize(),
      WL: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1,x2) { return wasmFunction(f,arguments.length,x0,x1,x2) }),
      WM: (x0,x1) => { x0.loop = x1 },
      WN: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      WO: x0 => x0.fftSize,
      X: o => [o],
      XB: Function.prototype.call.bind(DataView.prototype.setFloat64),
      XC: (s, m) => {
        try {
          return new RegExp(s, m);
        } catch (e) {
          return String(e);
        }
      },
      XD: (a, i, v) => a[i] = v,
      XE: x0 => x0.timeStamp,
      XF: x0 => x0.innerHeight,
      XG: x0 => x0.selectionDirection,
      XH: x0 => x0.next(),
      XI: x0 => x0.response,
      XJ: (x0,x1) => { x0.src = x1 },
      XK: (x0,x1) => x0.copyTo(x1),
      XL: (x0,x1) => x0.forEach(x1),
      XM: (x0,x1) => { x0.volume = x1 },
      XN: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      XO: (x0,x1) => x0.querySelector(x1),
      Y: (o0, o1) => [o0, o1],
      YB: (t, s) => t.set(s),
      YC: o => o instanceof RegExp,
      YD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI8ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      YE: (x0,x1) => x0.hasAttribute(x1),
      YF: x0 => x0.innerWidth,
      YG: x0 => x0.selectionStart,
      YH: x0 => x0.current(),
      YI: (x0,x1) => { x0.responseType = x1 },
      YJ: x0 => x0.displayHeight,
      YK: (x0,x1) => { x0.height = x1 },
      YL: x0 => x0.name,
      YM: (x0,x1) => { x0.muted = x1 },
      YN: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      YO: (x0,x1) => x0.appendChild(x1),
      Z: (o0, o1, o2) => [o0, o1, o2],
      ZB: Function.prototype.call.bind(DataView.prototype.setFloat32),
      ZC: (string, times) => string.repeat(times),
      ZD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI16ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      ZE: x0 => x0.type,
      ZF: x0 => x0.height,
      ZG: x0 => x0.selectionEnd,
      ZH: (x0,x1) => new Intl.v8BreakIterator(x0,x1),
      ZI: x0 => x0.vendor,
      ZJ: x0 => x0.displayWidth,
      ZK: (x0,x1) => { x0.width = x1 },
      ZL: x0 => x0.statusText,
      ZM: x0 => x0.load(),
      ZN: x0 => x0.resume(),
      ZO: x0 => x0.body,
      a: (o0, o1, o2, o3) => [o0, o1, o2, o3],
      aB: Function.prototype.call.bind(DataView.prototype.getFloat32),
      aC: x0 => x0.dotAll,
      aD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      aE: (x0,x1) => x0.getModifierState(x1),
      aF: x0 => x0.width,
      aG: (x0,x1) => { x0.name = x1 },
      aH: x0 => x0.v8BreakIterator,
      aI: x0 => x0.navigator,
      aJ: x0 => x0.duration,
      aK: (x0,x1) => x0.toDataURL(x1),
      aL: x0 => x0.url,
      aM: (x0,x1) => { x0.src = x1 },
      aN: (x0,x1) => x0.createMediaStreamSource(x1),
      aO: (x0,x1,x2) => x0.addEventListener(x1,x2),
      b: (x0,x1,x2) => { x0[x1] = x2 },
      bB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float32Array) return 1;
        return 2;
      },
      bC: x0 => x0.unicode,
      bD: (s) => +s,
      bE: x0 => x0.buttons,
      bF: x0 => x0.clientHeight,
      bG: (x0,x1) => { x0.placeholder = x1 },
      bH: () => globalThis.Intl,
      bI: () => globalThis.window,
      bJ: (x0,x1) => ({frameIndex: x0,completeFramesOnly: x1}),
      bK: (x0,x1,x2,x3) => x0.drawImage(x1,x2,x3),
      bL: x0 => x0.status,
      bM: x0 => x0.message,
      bN: (x0,x1) => x0.start(x1),
      bO: x0 => x0.click(),
      c: o => o,
      cB: Function.prototype.call.bind(DataView.prototype.getUint32),
      cC: x0 => x0.ignoreCase,
      cD: s => {
        if (!/^\s*[+-]?(?:Infinity|NaN|(?:\.\d+|\d+(?:\.\d*)?)(?:[eE][+-]?\d+)?)\s*$/.test(s)) {
          return NaN;
        }
        return parseFloat(s);
      },
      cE: x0 => x0.ctrlKey,
      cF: x0 => x0.clientWidth,
      cG: (x0,x1) => { x0.autocomplete = x1 },
      cH: (x0,x1) => x0.segment(x1),
      cI: x0 => new Blob(x0),
      cJ: (x0,x1) => x0.decode(x1),
      cK: (x0,x1,x2,x3,x4,x5,x6,x7,x8,x9) => x0.drawImage(x1,x2,x3,x4,x5,x6,x7,x8,x9),
      cL: x0 => x0.getReader(),
      cM: x0 => x0.code,
      cN: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      cO: (x0,x1) => x0.removeChild(x1),
      d: (o, p) => o[p],
      dB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Uint32Array) return 1;
        return 2;
      },
      dC: x0 => x0.multiline,
      dD: s => s.trim(),
      dE: x0 => x0.getBoundingClientRect(),
      dF: x0 => x0.isConnected,
      dG: (x0,x1) => { x0.type = x1 },
      dH: x0 => x0.index,
      dI: (x0,x1,x2) => x0.insertBefore(x1,x2),
      dJ: x0 => x0.image,
      dK: (x0,x1) => x0.getContext(x1),
      dL: x0 => x0.read(),
      dM: x0 => x0.error,
      dN: (x0,x1) => { x0.onended = x1 },
      dO: x0 => x0.firstChild,
      e: () => globalThis,
      eB: Function.prototype.call.bind(DataView.prototype.getInt32),
      eC: (string, token) => string.split(token),
      eD: x0 => x0.classList,
      eE: x0 => x0.y,
      eF: x0 => x0.head,
      eG: (x0,x1) => { x0.name = x1 },
      eH: x0 => x0.next(),
      eI: x0 => x0.id,
      eJ: x0 => x0.close(),
      eK: x0 => x0.format,
      eL: x0 => x0.value,
      eM: (x0,x1) => x0.start(x1),
      eN: x0 => x0.disconnect(),
      eO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      f: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      fB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int32Array) return 1;
        return 2;
      },
      fC: o => o instanceof Array,
      fD: x0 => x0.relatedTarget,
      fE: x0 => x0.x,
      fF: (x0,x1) => { x0.content = x1 },
      fG: (x0,x1) => { x0.placeholder = x1 },
      fH: x0 => x0.value,
      fI: x0 => x0.offsetHeight,
      fJ: (x0,x1,x2,x3,x4) => ({type: x0,data: x1,premultiplyAlpha: x2,colorSpaceConversion: x3,preferAnimation: x4}),
      fK: (x0,x1,x2,x3,x4) => x0.getImageData(x1,x2,x3,x4),
      fL: x0 => x0.done,
      fM: (x0,x1) => x0.end(x1),
      fN: (x0,x1) => x0.removeTrack(x1),
      fO: (x0,x1) => x0.item(x1),
      g: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      gB: o => o instanceof Uint16Array,
      gC: (a, i) => a[i],
      gD: x0 => x0.hasFocus(),
      gE: x0 => x0.top,
      gF: (x0,x1) => { x0.name = x1 },
      gG: (x0,x1) => { x0.scrollTop = x1 },
      gH: x0 => x0.done,
      gI: x0 => x0.offsetWidth,
      gJ: x0 => new window.ImageDecoder(x0),
      gK: x0 => x0.data,
      gL: x0 => x0.cancel(),
      gM: x0 => x0.length,
      gN: x0 => x0.close(),
      gO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      h: (x0,x1) => ({addView: x0,removeView: x1}),
      hB: Function.prototype.call.bind(DataView.prototype.getUint16),
      hC: a => a.length,
      hD: x0 => x0.shiftKey,
      hE: x0 => x0.left,
      hF: (x0,x1) => x0.removeChild(x1),
      hG: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      hH: (o, m, a) => o[m].apply(o, a),
      hI: x0 => x0.stopPropagation(),
      hJ: x0 => x0.name,
      hK: (x0,x1,x2) => globalThis.maydanDecode(x0,x1,x2),
      hL: x0 => x0.body,
      hM: x0 => x0.buffered,
      hN: (x0,x1) => x0.warn(x1),
      hO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      i: (l, r) => l === r,
      iB: o => o instanceof Int16Array,
      iC: (x0,x1) => x0.test(x1),
      iD: x0 => x0.body,
      iE: x0 => x0.scrollTop,
      iF: x0 => x0.firstChild,
      iG: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      iH: x0 => x0.iterator,
      iI: x0 => x0.disabled,
      iJ: x0 => x0.repetitionCount,
      iK: x0 => x0.data,
      iL: x0 => x0.headers,
      iM: x0 => x0.videoWidth,
      iN: () => globalThis.console,
      iO: x0 => x0.name,
      j: x0 => x0.random(),
      jB: Function.prototype.call.bind(DataView.prototype.getInt16),
      jC: x0 => x0.userAgent,
      jD: x0 => x0.visibilityState,
      jE: x0 => x0.offsetTop,
      jF: x0 => x0.viewConstraints,
      jG: s => {
        if (/[[\]{}()*+?.\\^$|]/.test(s)) {
            s = s.replace(/[[\]{}()*+?.\\^$|]/g, '\\$&');
        }
        return s;
      },
      jH: () => globalThis.Symbol,
      jI: (x0,x1) => { x0.min = x1 },
      jJ: x0 => x0.frameCount,
      jK: x0 => x0.h,
      jL: x0 => x0.signal,
      jM: x0 => x0.videoHeight,
      jN: x0 => x0.state,
      jO: x0 => x0.parentNode,
      k: o => o,
      kB: o => o instanceof Uint8ClampedArray,
      kC: x0 => x0.navigator,
      kD: (x0,x1,x2) => x0.removeEventListener(x1,x2),
      kE: x0 => x0.scrollLeft,
      kF: x0 => x0.hostElement,
      kG: x0 => x0.keyCode,
      kH: (x0,x1) => new Intl.Segmenter(x0,x1),
      kI: (x0,x1) => { x0.max = x1 },
      kJ: x0 => x0.selectedTrack,
      kK: x0 => x0.w,
      kL: x0 => x0.abort(),
      kM: x0 => x0.duration,
      kN: (x0,x1) => x0.connect(x1),
      kO: x0 => x0.length,
      l: o => {
        if (o === undefined || o === null) return 0;
        if (typeof o === 'number') return 1;
        return 2;
      },
      lB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Uint8Array) return 1;
        return 2;
      },
      lC: Function.prototype.call.bind(String.prototype.toLowerCase),
      lD: (a, l) => a.length = l,
      lE: x0 => x0.offsetLeft,
      lF: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      lG: (x0,x1) => x0.scrollIntoView(x1),
      lH: x0 => x0.Segmenter,
      lI: (x0,x1) => { x0.disabled = x1 },
      lJ: x0 => x0.completed,
      lK: (x0,x1,x2) => globalThis.maydanPickMedia(x0,x1,x2),
      lL: () => new Array(),
      lM: (x0,x1) => { x0.playsInline = x1 },
      lN: x0 => x0.createAnalyser(),
      lO: x0 => x0.files,
      m: () => globalThis.Math,
      mB: Function.prototype.call.bind(DataView.prototype.setInt32),
      mC: Object.is,
      mD: x0 => x0.disconnect(),
      mE: x0 => x0.offsetParent,
      mF: x0 => ({runApp: x0}),
      mG: x0 => x0.multiViewEnabled,
      mH: x0 => x0.buffer,
      mI: (x0,x1) => { x0.scrollLeft = x1 },
      mJ: x0 => x0.ready,
      mK: x0 => x0.type,
      mL: (x0,x1) => new WebSocket(x0,x1),
      mM: (x0,x1) => { x0.controls = x1 },
      mN: (x0,x1) => { x0.smoothingTimeConstant = x1 },
      mO: (x0,x1,x2) => x0.removeEventListener(x1,x2),
      n: (x0,x1,x2,x3) => x0.addEventListener(x1,x2,x3),
      nB: Function.prototype.call.bind(DataView.prototype.setUint32),
      nC: x0 => x0.vendor,
      nD: x0 => new Intl.Locale(x0),
      nE: x0 => x0.offsetY,
      nF: Function.prototype.call.bind(DataView.prototype.getBigInt64),
      nG: (x0,x1) => x0.replaceWith(x1),
      nH: x0 => x0.wasmMemory,
      nI: (x0,x1) => { x0.spellcheck = x1 },
      nJ: x0 => x0.tracks,
      nK: x0 => x0.name,
      nL: x0 => x0.reason,
      nM: (x0,x1) => { x0.autoplay = x1 },
      nN: (x0,x1) => { x0.fftSize = x1 },
      nO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      o: b => !!b,
      oB: Function.prototype.call.bind(DataView.prototype.setInt16),
      oC: (x0,x1) => x0.createTextNode(x1),
      oD: x0 => x0.region,
      oE: x0 => x0.offsetX,
      oF: Function.prototype.call.bind(DataView.prototype.setBigInt64),
      oG: (x0,x1) => { x0.className = x1 },
      oH: () => globalThis.window._flutter_skwasmInstance,
      oI: (x0,x1) => { x0.disabled = x1 },
      oJ: () => globalThis.window.ImageDecoder,
      oK: x0 => x0.bytes,
      oL: x0 => x0.code,
      oM: (x0,x1) => { x0.width = x1 },
      oN: (x0,x1) => { x0.onerror = x1 },
      oO: x0 => x0.target,
      p: () => globalThis.document,
      pB: Function.prototype.call.bind(DataView.prototype.setUint16),
      pC: (x0,x1) => { x0.id = x1 },
      pD: x0 => x0.script,
      pE: (o, p, r) => o.replace(p, () => r),
      pF: (o, start, length) => new BigInt64Array(o.buffer, o.byteOffset + start, length),
      pG: (x0,x1) => { x0.tabIndex = x1 },
      pH: () => new TextDecoder(),
      pI: (a, i) => a.splice(i, 1),
      pJ: x0 => x0.decode(),
      pK: () => globalThis.maydanLocate(),
      pL: x0 => x0.data,
      pM: (x0,x1) => { x0.height = x1 },
      pN: x0 => x0.message,
      pO: (x0,x1) => { x0.display = x1 },
      q: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      qB: Function.prototype.call.bind(DataView.prototype.setUint8),
      qC: (x0,x1) => { x0.nonce = x1 },
      qD: x0 => x0.language,
      qE: (o, p, r) => o.replaceAll(p, () => r),
      qF: (x0,x1,x2,x3) => x0.pushState(x1,x2,x3),
      qG: (x0,x1) => { x0.action = x1 },
      qH: (map, o, v) => map.set(o, v),
      qI: a => a.pop(),
      qJ: (x0,x1,x2,x3) => x0.open(x1,x2,x3),
      qK: x0 => x0.acc,
      qL: (x0,x1,x2) => x0.close(x1,x2),
      qM: (x0,x1) => { x0.border = x1 },
      qN: (x0,x1) => { x0.onstop = x1 },
      qO: (x0,x1) => { x0.accept = x1 },
      r: (x0,x1) => x0.focus(x1),
      rB: Function.prototype.call.bind(DataView.prototype.setInt8),
      rC: x0 => x0.nonce,
      rD: x0 => x0.languages,
      rE: x0 => x0.deltaMode,
      rF: x0 => x0.history,
      rG: (x0,x1) => { x0.method = x1 },
      rH: (map, o) => map.get(o),
      rI: () => globalThis.maydanShortBy(),
      rJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      rK: x0 => x0.lng,
      rL: (x0,x1) => x0.close(x1),
      rM: x0 => x0.style,
      rN: x0 => ({type: x0}),
      rO: (x0,x1) => { x0.multiple = x1 },
      s: () => ({}),
      sB: Function.prototype.call.bind(DataView.prototype.getInt8),
      sC: () => globalThis.window.flutterConfiguration,
      sD: (x0,x1) => x0.observe(x1),
      sE: x0 => x0.deltaY,
      sF: x0 => x0.search,
      sG: (x0,x1) => { x0.noValidate = x1 },
      sH: () => new WeakMap(),
      sI: (x0,x1,x2) => globalThis.maydanChrome(x0,x1,x2),
      sJ: (x0,x1,x2) => x0.addEventListener(x1,x2),
      sK: x0 => x0.lat,
      sL: x0 => x0.close(),
      sM: (x0,x1) => { x0.id = x1 },
      sN: (x0,x1) => new Blob(x0,x1),
      sO: (x0,x1) => { x0.draggable = x1 },
      t: (o, p, v) => o[p] = v,
      tB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int8Array) return 1;
        return 2;
      },
      tC: (x0,x1) => x0.attachShadow(x1),
      tD: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      tE: x0 => x0.deltaX,
      tF: x0 => x0.location,
      tG: x0 => x0.click(),
      tH: x0 => x0.debugSkipFontRetryDelay,
      tI: () => globalThis.maydanInstall.reload(),
      tJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      tK: x0 => x0.error,
      tL: (x0,x1) => x0.send(x1),
      tM: (x0,x1) => x0.createElement(x1),
      tN: x0 => globalThis.URL.createObjectURL(x0),
      tO: (x0,x1) => { x0.type = x1 },
      u: () => [],
      uB: (o, start, length) => new Float64Array(o.buffer, o.byteOffset + start, length),
      uC: (x0,x1) => x0.createElement(x1),
      uD: x0 => new ResizeObserver(x0),
      uE: x0 => x0.wheelDeltaY,
      uF: x0 => x0.pathname,
      uG: (x0,x1) => x0.getElementsByClassName(x1),
      uH: (x0,x1,x2) => x0.set(x1,x2),
      uI: x0 => new WeakRef(x0),
      uJ: x0 => x0.send(),
      uK: x0 => globalThis.maydanPrint(x0),
      uL: x0 => x0.readyState,
      uM: () => globalThis.document,
      uN: x0 => x0.arrayBuffer(),
      uO: x0 => x0.remove(),
      v: (a, i) => a.push(i),
      vB: (o, start, length) => new Float32Array(o.buffer, o.byteOffset + start, length),
      vC: x0 => x0.scale,
      vD: (x0,x1) => x0.getPropertyValue(x1),
      vE: x0 => x0.wheelDeltaX,
      vF: (x0,x1,x2,x3) => x0.replaceState(x1,x2,x3),
      vG: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      vH: x0 => x0.fontFallbackBaseUrl,
      vI: x0 => x0.deref(),
      vJ: x0 => x0.status,
      vK: () => {
        return typeof process != "undefined" &&
               Object.prototype.toString.call(process) == "[object process]" &&
               process.platform == "win32"
      },
      vL: (x0,x1) => { x0.binaryType = x1 },
      vM: (x0,x1) => x0.removeAttribute(x1),
      vN: x0 => x0.type,
      vO: (x0,x1) => x0.createMediaElementSource(x1),
      w: x0 => new Int8Array(x0),
      wB: (o, start, length) => new Uint32Array(o.buffer, o.byteOffset + start, length),
      wC: x0 => x0.visualViewport,
      wD: x0 => globalThis.parseFloat(x0),
      wE: x0 => x0.bottom,
      wF: o => {
        const proto = Object.getPrototypeOf(o);
        return proto === Object.prototype || proto === null;
      },
      wG: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF64ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      wH: (handle) => clearInterval(handle),
      wI: () => globalThis.WeakRef,
      wJ: x0 => x0.response,
      wK: x0 => globalThis.fetch(x0),
      wL: (x0,x1) => x0.getItem(x1),
      wM: x0 => x0.currentTime,
      wN: x0 => x0.mimeType,
      wO: x0 => x0.createGain(),
      x: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI8ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      xB: (o, start, length) => new Int32Array(o.buffer, o.byteOffset + start, length),
      xC: x0 => x0.devicePixelRatio,
      xD: (x0,x1) => x0.getComputedStyle(x1),
      xE: x0 => x0.right,
      xF: o => Object.keys(o),
      xG: (x0,x1) => x0.dispatchEvent(x1),
      xH: (ms, c) =>
      setInterval(() => dartInstance.exports.$invokeCallback(c), ms),
      xI: (x0,x1) => globalThis.localStorage.setItem(x0,x1),
      xJ: (x0,x1,x2) => x0.setRequestHeader(x1,x2),
      xK: x0 => x0.arrayBuffer(),
      xL: x0 => x0.localStorage,
      xM: (x0,x1) => { x0.playbackRate = x1 },
      xN: (x0,x1) => { x0.ondataavailable = x1 },
      xO: x0 => x0.createStereoPanner(),
      y: x0 => new Uint8Array(x0),
      yB: (o, start, length) => new Uint16Array(o.buffer, o.byteOffset + start, length),
      yC: x0 => x0.height,
      yD: x0 => x0.documentElement,
      yE: x0 => x0.clientY,
      yF: x0 => x0.state,
      yG: (x0,x1) => x0.createEvent(x1),
      yH: () => Date.now(),
      yI: x0 => globalThis.localStorage.getItem(x0),
      yJ: (x0,x1) => { x0.responseType = x1 },
      yK: () => globalThis.maydanPickContact(),
      yL: (x0,x1,x2,x3) => x0.replaceState(x1,x2,x3),
      yM: x0 => x0.pause(),
      yN: x0 => x0.size,
      yO: (x0,x1) => { x0.value = x1 },
      z: x0 => new Uint8ClampedArray(x0),
      zB: (o, start, length) => new Int16Array(o.buffer, o.byteOffset + start, length),
      zC: x0 => x0.width,
      zD: x0 => x0.computedStyleMap(),
      zE: x0 => x0.clientX,
      zF: x0 => x0.hash,
      zG: (x0,x1,x2,x3) => x0.initEvent(x1,x2,x3),
      zH: (x0,x1) => x0.del(x1),
      zI: () => globalThis.maydanInstall.mode(),
      zJ: () => new XMLHttpRequest(),
      zK: x0 => x0.tel,
      zL: x0 => x0.history,
      zM: x0 => x0.play(),
      zN: x0 => x0.data,
      zO: x0 => x0.gain,

    };

    const baseImports = {
      _: dart2wasm,
      Math: Math,
      Date: Date,
      Object: Object,
      Array: Array,
      Reflect: Reflect,
      WebAssembly: {
        JSTag: WebAssembly.JSTag,
      },
      "": new Proxy({}, { get(_, prop) { return prop; } }),

    };

    

    dartInstance = await WebAssembly.instantiate(this.module, {
      ...baseImports,
      ...additionalImports,
      
    });

    return new InstantiatedApp(this, dartInstance);
  }
}

class InstantiatedApp {
  constructor(compiledApp, instantiatedModule) {
    this.compiledApp = compiledApp;
    this.instantiatedModule = instantiatedModule;
  }

  // Call the main function with the given arguments.
  invokeMain(...args) {
    this.instantiatedModule.exports.$invokeMain(args);
  }
}
