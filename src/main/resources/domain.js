var Placement = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // node_modules/base64-js/index.js
  var require_base64_js = __commonJS({
    "node_modules/base64-js/index.js"(exports) {
      "use strict";
      exports.byteLength = byteLength;
      exports.toByteArray = toByteArray;
      exports.fromByteArray = fromByteArray;
      var lookup = [];
      var revLookup = [];
      var Arr = typeof Uint8Array !== "undefined" ? Uint8Array : Array;
      var code = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
      for (i = 0, len = code.length; i < len; ++i) {
        lookup[i] = code[i];
        revLookup[code.charCodeAt(i)] = i;
      }
      var i;
      var len;
      revLookup["-".charCodeAt(0)] = 62;
      revLookup["_".charCodeAt(0)] = 63;
      function getLens(b64) {
        var len2 = b64.length;
        if (len2 % 4 > 0) {
          throw new Error("Invalid string. Length must be a multiple of 4");
        }
        var validLen = b64.indexOf("=");
        if (validLen === -1) validLen = len2;
        var placeHoldersLen = validLen === len2 ? 0 : 4 - validLen % 4;
        return [validLen, placeHoldersLen];
      }
      function byteLength(b64) {
        var lens = getLens(b64);
        var validLen = lens[0];
        var placeHoldersLen = lens[1];
        return (validLen + placeHoldersLen) * 3 / 4 - placeHoldersLen;
      }
      function _byteLength(b64, validLen, placeHoldersLen) {
        return (validLen + placeHoldersLen) * 3 / 4 - placeHoldersLen;
      }
      function toByteArray(b64) {
        var tmp;
        var lens = getLens(b64);
        var validLen = lens[0];
        var placeHoldersLen = lens[1];
        var arr = new Arr(_byteLength(b64, validLen, placeHoldersLen));
        var curByte = 0;
        var len2 = placeHoldersLen > 0 ? validLen - 4 : validLen;
        var i2;
        for (i2 = 0; i2 < len2; i2 += 4) {
          tmp = revLookup[b64.charCodeAt(i2)] << 18 | revLookup[b64.charCodeAt(i2 + 1)] << 12 | revLookup[b64.charCodeAt(i2 + 2)] << 6 | revLookup[b64.charCodeAt(i2 + 3)];
          arr[curByte++] = tmp >> 16 & 255;
          arr[curByte++] = tmp >> 8 & 255;
          arr[curByte++] = tmp & 255;
        }
        if (placeHoldersLen === 2) {
          tmp = revLookup[b64.charCodeAt(i2)] << 2 | revLookup[b64.charCodeAt(i2 + 1)] >> 4;
          arr[curByte++] = tmp & 255;
        }
        if (placeHoldersLen === 1) {
          tmp = revLookup[b64.charCodeAt(i2)] << 10 | revLookup[b64.charCodeAt(i2 + 1)] << 4 | revLookup[b64.charCodeAt(i2 + 2)] >> 2;
          arr[curByte++] = tmp >> 8 & 255;
          arr[curByte++] = tmp & 255;
        }
        return arr;
      }
      function tripletToBase64(num3) {
        return lookup[num3 >> 18 & 63] + lookup[num3 >> 12 & 63] + lookup[num3 >> 6 & 63] + lookup[num3 & 63];
      }
      function encodeChunk(uint8, start, end) {
        var tmp;
        var output = [];
        for (var i2 = start; i2 < end; i2 += 3) {
          tmp = (uint8[i2] << 16 & 16711680) + (uint8[i2 + 1] << 8 & 65280) + (uint8[i2 + 2] & 255);
          output.push(tripletToBase64(tmp));
        }
        return output.join("");
      }
      function fromByteArray(uint8) {
        var tmp;
        var len2 = uint8.length;
        var extraBytes = len2 % 3;
        var parts = [];
        var maxChunkLength = 16383;
        for (var i2 = 0, len22 = len2 - extraBytes; i2 < len22; i2 += maxChunkLength) {
          parts.push(encodeChunk(uint8, i2, i2 + maxChunkLength > len22 ? len22 : i2 + maxChunkLength));
        }
        if (extraBytes === 1) {
          tmp = uint8[len2 - 1];
          parts.push(
            lookup[tmp >> 2] + lookup[tmp << 4 & 63] + "=="
          );
        } else if (extraBytes === 2) {
          tmp = (uint8[len2 - 2] << 8) + uint8[len2 - 1];
          parts.push(
            lookup[tmp >> 10] + lookup[tmp >> 4 & 63] + lookup[tmp << 2 & 63] + "="
          );
        }
        return parts.join("");
      }
    }
  });

  // node_modules/ieee754/index.js
  var require_ieee754 = __commonJS({
    "node_modules/ieee754/index.js"(exports) {
      exports.read = function(buffer, offset, isLE, mLen, nBytes) {
        var e, m;
        var eLen = nBytes * 8 - mLen - 1;
        var eMax = (1 << eLen) - 1;
        var eBias = eMax >> 1;
        var nBits = -7;
        var i = isLE ? nBytes - 1 : 0;
        var d = isLE ? -1 : 1;
        var s = buffer[offset + i];
        i += d;
        e = s & (1 << -nBits) - 1;
        s >>= -nBits;
        nBits += eLen;
        for (; nBits > 0; e = e * 256 + buffer[offset + i], i += d, nBits -= 8) {
        }
        m = e & (1 << -nBits) - 1;
        e >>= -nBits;
        nBits += mLen;
        for (; nBits > 0; m = m * 256 + buffer[offset + i], i += d, nBits -= 8) {
        }
        if (e === 0) {
          e = 1 - eBias;
        } else if (e === eMax) {
          return m ? NaN : (s ? -1 : 1) * Infinity;
        } else {
          m = m + Math.pow(2, mLen);
          e = e - eBias;
        }
        return (s ? -1 : 1) * m * Math.pow(2, e - mLen);
      };
      exports.write = function(buffer, value, offset, isLE, mLen, nBytes) {
        var e, m, c;
        var eLen = nBytes * 8 - mLen - 1;
        var eMax = (1 << eLen) - 1;
        var eBias = eMax >> 1;
        var rt = mLen === 23 ? Math.pow(2, -24) - Math.pow(2, -77) : 0;
        var i = isLE ? 0 : nBytes - 1;
        var d = isLE ? 1 : -1;
        var s = value < 0 || value === 0 && 1 / value < 0 ? 1 : 0;
        value = Math.abs(value);
        if (isNaN(value) || value === Infinity) {
          m = isNaN(value) ? 1 : 0;
          e = eMax;
        } else {
          e = Math.floor(Math.log(value) / Math.LN2);
          if (value * (c = Math.pow(2, -e)) < 1) {
            e--;
            c *= 2;
          }
          if (e + eBias >= 1) {
            value += rt / c;
          } else {
            value += rt * Math.pow(2, 1 - eBias);
          }
          if (value * c >= 2) {
            e++;
            c /= 2;
          }
          if (e + eBias >= eMax) {
            m = 0;
            e = eMax;
          } else if (e + eBias >= 1) {
            m = (value * c - 1) * Math.pow(2, mLen);
            e = e + eBias;
          } else {
            m = value * Math.pow(2, eBias - 1) * Math.pow(2, mLen);
            e = 0;
          }
        }
        for (; mLen >= 8; buffer[offset + i] = m & 255, i += d, m /= 256, mLen -= 8) {
        }
        e = e << mLen | m;
        eLen += mLen;
        for (; eLen > 0; buffer[offset + i] = e & 255, i += d, e /= 256, eLen -= 8) {
        }
        buffer[offset + i - d] |= s * 128;
      };
    }
  });

  // node_modules/buffer/index.js
  var require_buffer = __commonJS({
    "node_modules/buffer/index.js"(exports) {
      "use strict";
      var base64 = require_base64_js();
      var ieee754 = require_ieee754();
      var customInspectSymbol = typeof Symbol === "function" && typeof Symbol["for"] === "function" ? Symbol["for"]("nodejs.util.inspect.custom") : null;
      exports.Buffer = Buffer4;
      exports.SlowBuffer = SlowBuffer;
      exports.INSPECT_MAX_BYTES = 50;
      var K_MAX_LENGTH = 2147483647;
      exports.kMaxLength = K_MAX_LENGTH;
      Buffer4.TYPED_ARRAY_SUPPORT = typedArraySupport();
      if (!Buffer4.TYPED_ARRAY_SUPPORT && typeof console !== "undefined" && typeof console.error === "function") {
      }
      function typedArraySupport() {
        try {
          const arr = new Uint8Array(1);
          const proto = { foo: function() {
            return 42;
          } };
          Object.setPrototypeOf(proto, Uint8Array.prototype);
          Object.setPrototypeOf(arr, proto);
          return arr.foo() === 42;
        } catch (e) {
          return false;
        }
      }
      Object.defineProperty(Buffer4.prototype, "parent", {
        enumerable: true,
        get: function() {
          if (!Buffer4.isBuffer(this)) return void 0;
          return this.buffer;
        }
      });
      Object.defineProperty(Buffer4.prototype, "offset", {
        enumerable: true,
        get: function() {
          if (!Buffer4.isBuffer(this)) return void 0;
          return this.byteOffset;
        }
      });
      function createBuffer(length) {
        if (length > K_MAX_LENGTH) {
          throw new RangeError('The value "' + length + '" is invalid for option "size"');
        }
        const buf = new Uint8Array(length);
        Object.setPrototypeOf(buf, Buffer4.prototype);
        return buf;
      }
      function Buffer4(arg, encodingOrOffset, length) {
        if (typeof arg === "number") {
          if (typeof encodingOrOffset === "string") {
            throw new TypeError(
              'The "string" argument must be of type string. Received type number'
            );
          }
          return allocUnsafe(arg);
        }
        return from(arg, encodingOrOffset, length);
      }
      Buffer4.poolSize = 8192;
      function from(value, encodingOrOffset, length) {
        if (typeof value === "string") {
          return fromString(value, encodingOrOffset);
        }
        if (ArrayBuffer.isView(value)) {
          return fromArrayView(value);
        }
        if (value == null) {
          throw new TypeError(
            "The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof value
          );
        }
        if (isInstance(value, ArrayBuffer) || value && isInstance(value.buffer, ArrayBuffer)) {
          return fromArrayBuffer(value, encodingOrOffset, length);
        }
        if (typeof SharedArrayBuffer !== "undefined" && (isInstance(value, SharedArrayBuffer) || value && isInstance(value.buffer, SharedArrayBuffer))) {
          return fromArrayBuffer(value, encodingOrOffset, length);
        }
        if (typeof value === "number") {
          throw new TypeError(
            'The "value" argument must not be of type number. Received type number'
          );
        }
        const valueOf = value.valueOf && value.valueOf();
        if (valueOf != null && valueOf !== value) {
          return Buffer4.from(valueOf, encodingOrOffset, length);
        }
        const b = fromObject(value);
        if (b) return b;
        if (typeof Symbol !== "undefined" && Symbol.toPrimitive != null && typeof value[Symbol.toPrimitive] === "function") {
          return Buffer4.from(value[Symbol.toPrimitive]("string"), encodingOrOffset, length);
        }
        throw new TypeError(
          "The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof value
        );
      }
      Buffer4.from = function(value, encodingOrOffset, length) {
        return from(value, encodingOrOffset, length);
      };
      Object.setPrototypeOf(Buffer4.prototype, Uint8Array.prototype);
      Object.setPrototypeOf(Buffer4, Uint8Array);
      function assertSize(size) {
        if (typeof size !== "number") {
          throw new TypeError('"size" argument must be of type number');
        } else if (size < 0) {
          throw new RangeError('The value "' + size + '" is invalid for option "size"');
        }
      }
      function alloc(size, fill, encoding) {
        assertSize(size);
        if (size <= 0) {
          return createBuffer(size);
        }
        if (fill !== void 0) {
          return typeof encoding === "string" ? createBuffer(size).fill(fill, encoding) : createBuffer(size).fill(fill);
        }
        return createBuffer(size);
      }
      Buffer4.alloc = function(size, fill, encoding) {
        return alloc(size, fill, encoding);
      };
      function allocUnsafe(size) {
        assertSize(size);
        return createBuffer(size < 0 ? 0 : checked(size) | 0);
      }
      Buffer4.allocUnsafe = function(size) {
        return allocUnsafe(size);
      };
      Buffer4.allocUnsafeSlow = function(size) {
        return allocUnsafe(size);
      };
      function fromString(string, encoding) {
        if (typeof encoding !== "string" || encoding === "") {
          encoding = "utf8";
        }
        if (!Buffer4.isEncoding(encoding)) {
          throw new TypeError("Unknown encoding: " + encoding);
        }
        const length = byteLength(string, encoding) | 0;
        let buf = createBuffer(length);
        const actual = buf.write(string, encoding);
        if (actual !== length) {
          buf = buf.slice(0, actual);
        }
        return buf;
      }
      function fromArrayLike(array) {
        const length = array.length < 0 ? 0 : checked(array.length) | 0;
        const buf = createBuffer(length);
        for (let i = 0; i < length; i += 1) {
          buf[i] = array[i] & 255;
        }
        return buf;
      }
      function fromArrayView(arrayView) {
        if (isInstance(arrayView, Uint8Array)) {
          const copy = new Uint8Array(arrayView);
          return fromArrayBuffer(copy.buffer, copy.byteOffset, copy.byteLength);
        }
        return fromArrayLike(arrayView);
      }
      function fromArrayBuffer(array, byteOffset, length) {
        if (byteOffset < 0 || array.byteLength < byteOffset) {
          throw new RangeError('"offset" is outside of buffer bounds');
        }
        if (array.byteLength < byteOffset + (length || 0)) {
          throw new RangeError('"length" is outside of buffer bounds');
        }
        let buf;
        if (byteOffset === void 0 && length === void 0) {
          buf = new Uint8Array(array);
        } else if (length === void 0) {
          buf = new Uint8Array(array, byteOffset);
        } else {
          buf = new Uint8Array(array, byteOffset, length);
        }
        Object.setPrototypeOf(buf, Buffer4.prototype);
        return buf;
      }
      function fromObject(obj) {
        if (Buffer4.isBuffer(obj)) {
          const len = checked(obj.length) | 0;
          const buf = createBuffer(len);
          if (buf.length === 0) {
            return buf;
          }
          obj.copy(buf, 0, 0, len);
          return buf;
        }
        if (obj.length !== void 0) {
          if (typeof obj.length !== "number" || numberIsNaN(obj.length)) {
            return createBuffer(0);
          }
          return fromArrayLike(obj);
        }
        if (obj.type === "Buffer" && Array.isArray(obj.data)) {
          return fromArrayLike(obj.data);
        }
      }
      function checked(length) {
        if (length >= K_MAX_LENGTH) {
          throw new RangeError("Attempt to allocate Buffer larger than maximum size: 0x" + K_MAX_LENGTH.toString(16) + " bytes");
        }
        return length | 0;
      }
      function SlowBuffer(length) {
        if (+length != length) {
          length = 0;
        }
        return Buffer4.alloc(+length);
      }
      Buffer4.isBuffer = function isBuffer(b) {
        return b != null && b._isBuffer === true && b !== Buffer4.prototype;
      };
      Buffer4.compare = function compare(a, b) {
        if (isInstance(a, Uint8Array)) a = Buffer4.from(a, a.offset, a.byteLength);
        if (isInstance(b, Uint8Array)) b = Buffer4.from(b, b.offset, b.byteLength);
        if (!Buffer4.isBuffer(a) || !Buffer4.isBuffer(b)) {
          throw new TypeError(
            'The "buf1", "buf2" arguments must be one of type Buffer or Uint8Array'
          );
        }
        if (a === b) return 0;
        let x = a.length;
        let y = b.length;
        for (let i = 0, len = Math.min(x, y); i < len; ++i) {
          if (a[i] !== b[i]) {
            x = a[i];
            y = b[i];
            break;
          }
        }
        if (x < y) return -1;
        if (y < x) return 1;
        return 0;
      };
      Buffer4.isEncoding = function isEncoding(encoding) {
        switch (String(encoding).toLowerCase()) {
          case "hex":
          case "utf8":
          case "utf-8":
          case "ascii":
          case "latin1":
          case "binary":
          case "base64":
          case "ucs2":
          case "ucs-2":
          case "utf16le":
          case "utf-16le":
            return true;
          default:
            return false;
        }
      };
      Buffer4.concat = function concat(list, length) {
        if (!Array.isArray(list)) {
          throw new TypeError('"list" argument must be an Array of Buffers');
        }
        if (list.length === 0) {
          return Buffer4.alloc(0);
        }
        let i;
        if (length === void 0) {
          length = 0;
          for (i = 0; i < list.length; ++i) {
            length += list[i].length;
          }
        }
        const buffer = Buffer4.allocUnsafe(length);
        let pos = 0;
        for (i = 0; i < list.length; ++i) {
          let buf = list[i];
          if (isInstance(buf, Uint8Array)) {
            if (pos + buf.length > buffer.length) {
              if (!Buffer4.isBuffer(buf)) buf = Buffer4.from(buf);
              buf.copy(buffer, pos);
            } else {
              Uint8Array.prototype.set.call(
                buffer,
                buf,
                pos
              );
            }
          } else if (!Buffer4.isBuffer(buf)) {
            throw new TypeError('"list" argument must be an Array of Buffers');
          } else {
            buf.copy(buffer, pos);
          }
          pos += buf.length;
        }
        return buffer;
      };
      function byteLength(string, encoding) {
        if (Buffer4.isBuffer(string)) {
          return string.length;
        }
        if (ArrayBuffer.isView(string) || isInstance(string, ArrayBuffer)) {
          return string.byteLength;
        }
        if (typeof string !== "string") {
          throw new TypeError(
            'The "string" argument must be one of type string, Buffer, or ArrayBuffer. Received type ' + typeof string
          );
        }
        const len = string.length;
        const mustMatch = arguments.length > 2 && arguments[2] === true;
        if (!mustMatch && len === 0) return 0;
        let loweredCase = false;
        for (; ; ) {
          switch (encoding) {
            case "ascii":
            case "latin1":
            case "binary":
              return len;
            case "utf8":
            case "utf-8":
              return utf8ToBytes(string).length;
            case "ucs2":
            case "ucs-2":
            case "utf16le":
            case "utf-16le":
              return len * 2;
            case "hex":
              return len >>> 1;
            case "base64":
              return base64ToBytes(string).length;
            default:
              if (loweredCase) {
                return mustMatch ? -1 : utf8ToBytes(string).length;
              }
              encoding = ("" + encoding).toLowerCase();
              loweredCase = true;
          }
        }
      }
      Buffer4.byteLength = byteLength;
      function slowToString(encoding, start, end) {
        let loweredCase = false;
        if (start === void 0 || start < 0) {
          start = 0;
        }
        if (start > this.length) {
          return "";
        }
        if (end === void 0 || end > this.length) {
          end = this.length;
        }
        if (end <= 0) {
          return "";
        }
        end >>>= 0;
        start >>>= 0;
        if (end <= start) {
          return "";
        }
        if (!encoding) encoding = "utf8";
        while (true) {
          switch (encoding) {
            case "hex":
              return hexSlice(this, start, end);
            case "utf8":
            case "utf-8":
              return utf8Slice(this, start, end);
            case "ascii":
              return asciiSlice(this, start, end);
            case "latin1":
            case "binary":
              return latin1Slice(this, start, end);
            case "base64":
              return base64Slice(this, start, end);
            case "ucs2":
            case "ucs-2":
            case "utf16le":
            case "utf-16le":
              return utf16leSlice(this, start, end);
            default:
              if (loweredCase) throw new TypeError("Unknown encoding: " + encoding);
              encoding = (encoding + "").toLowerCase();
              loweredCase = true;
          }
        }
      }
      Buffer4.prototype._isBuffer = true;
      function swap(b, n, m) {
        const i = b[n];
        b[n] = b[m];
        b[m] = i;
      }
      Buffer4.prototype.swap16 = function swap16() {
        const len = this.length;
        if (len % 2 !== 0) {
          throw new RangeError("Buffer size must be a multiple of 16-bits");
        }
        for (let i = 0; i < len; i += 2) {
          swap(this, i, i + 1);
        }
        return this;
      };
      Buffer4.prototype.swap32 = function swap32() {
        const len = this.length;
        if (len % 4 !== 0) {
          throw new RangeError("Buffer size must be a multiple of 32-bits");
        }
        for (let i = 0; i < len; i += 4) {
          swap(this, i, i + 3);
          swap(this, i + 1, i + 2);
        }
        return this;
      };
      Buffer4.prototype.swap64 = function swap64() {
        const len = this.length;
        if (len % 8 !== 0) {
          throw new RangeError("Buffer size must be a multiple of 64-bits");
        }
        for (let i = 0; i < len; i += 8) {
          swap(this, i, i + 7);
          swap(this, i + 1, i + 6);
          swap(this, i + 2, i + 5);
          swap(this, i + 3, i + 4);
        }
        return this;
      };
      Buffer4.prototype.toString = function toString() {
        const length = this.length;
        if (length === 0) return "";
        if (arguments.length === 0) return utf8Slice(this, 0, length);
        return slowToString.apply(this, arguments);
      };
      Buffer4.prototype.toLocaleString = Buffer4.prototype.toString;
      Buffer4.prototype.equals = function equals(b) {
        if (!Buffer4.isBuffer(b)) throw new TypeError("Argument must be a Buffer");
        if (this === b) return true;
        return Buffer4.compare(this, b) === 0;
      };
      Buffer4.prototype.inspect = function inspect() {
        let str2 = "";
        const max = exports.INSPECT_MAX_BYTES;
        str2 = this.toString("hex", 0, max).replace(/(.{2})/g, "$1 ").trim();
        if (this.length > max) str2 += " ... ";
        return "<Buffer " + str2 + ">";
      };
      if (customInspectSymbol) {
        Buffer4.prototype[customInspectSymbol] = Buffer4.prototype.inspect;
      }
      Buffer4.prototype.compare = function compare(target, start, end, thisStart, thisEnd) {
        if (isInstance(target, Uint8Array)) {
          target = Buffer4.from(target, target.offset, target.byteLength);
        }
        if (!Buffer4.isBuffer(target)) {
          throw new TypeError(
            'The "target" argument must be one of type Buffer or Uint8Array. Received type ' + typeof target
          );
        }
        if (start === void 0) {
          start = 0;
        }
        if (end === void 0) {
          end = target ? target.length : 0;
        }
        if (thisStart === void 0) {
          thisStart = 0;
        }
        if (thisEnd === void 0) {
          thisEnd = this.length;
        }
        if (start < 0 || end > target.length || thisStart < 0 || thisEnd > this.length) {
          throw new RangeError("out of range index");
        }
        if (thisStart >= thisEnd && start >= end) {
          return 0;
        }
        if (thisStart >= thisEnd) {
          return -1;
        }
        if (start >= end) {
          return 1;
        }
        start >>>= 0;
        end >>>= 0;
        thisStart >>>= 0;
        thisEnd >>>= 0;
        if (this === target) return 0;
        let x = thisEnd - thisStart;
        let y = end - start;
        const len = Math.min(x, y);
        const thisCopy = this.slice(thisStart, thisEnd);
        const targetCopy = target.slice(start, end);
        for (let i = 0; i < len; ++i) {
          if (thisCopy[i] !== targetCopy[i]) {
            x = thisCopy[i];
            y = targetCopy[i];
            break;
          }
        }
        if (x < y) return -1;
        if (y < x) return 1;
        return 0;
      };
      function bidirectionalIndexOf(buffer, val2, byteOffset, encoding, dir) {
        if (buffer.length === 0) return -1;
        if (typeof byteOffset === "string") {
          encoding = byteOffset;
          byteOffset = 0;
        } else if (byteOffset > 2147483647) {
          byteOffset = 2147483647;
        } else if (byteOffset < -2147483648) {
          byteOffset = -2147483648;
        }
        byteOffset = +byteOffset;
        if (numberIsNaN(byteOffset)) {
          byteOffset = dir ? 0 : buffer.length - 1;
        }
        if (byteOffset < 0) byteOffset = buffer.length + byteOffset;
        if (byteOffset >= buffer.length) {
          if (dir) return -1;
          else byteOffset = buffer.length - 1;
        } else if (byteOffset < 0) {
          if (dir) byteOffset = 0;
          else return -1;
        }
        if (typeof val2 === "string") {
          val2 = Buffer4.from(val2, encoding);
        }
        if (Buffer4.isBuffer(val2)) {
          if (val2.length === 0) {
            return -1;
          }
          return arrayIndexOf(buffer, val2, byteOffset, encoding, dir);
        } else if (typeof val2 === "number") {
          val2 = val2 & 255;
          if (typeof Uint8Array.prototype.indexOf === "function") {
            if (dir) {
              return Uint8Array.prototype.indexOf.call(buffer, val2, byteOffset);
            } else {
              return Uint8Array.prototype.lastIndexOf.call(buffer, val2, byteOffset);
            }
          }
          return arrayIndexOf(buffer, [val2], byteOffset, encoding, dir);
        }
        throw new TypeError("val must be string, number or Buffer");
      }
      function arrayIndexOf(arr, val2, byteOffset, encoding, dir) {
        let indexSize = 1;
        let arrLength = arr.length;
        let valLength = val2.length;
        if (encoding !== void 0) {
          encoding = String(encoding).toLowerCase();
          if (encoding === "ucs2" || encoding === "ucs-2" || encoding === "utf16le" || encoding === "utf-16le") {
            if (arr.length < 2 || val2.length < 2) {
              return -1;
            }
            indexSize = 2;
            arrLength /= 2;
            valLength /= 2;
            byteOffset /= 2;
          }
        }
        function read(buf, i2) {
          if (indexSize === 1) {
            return buf[i2];
          } else {
            return buf.readUInt16BE(i2 * indexSize);
          }
        }
        let i;
        if (dir) {
          let foundIndex = -1;
          for (i = byteOffset; i < arrLength; i++) {
            if (read(arr, i) === read(val2, foundIndex === -1 ? 0 : i - foundIndex)) {
              if (foundIndex === -1) foundIndex = i;
              if (i - foundIndex + 1 === valLength) return foundIndex * indexSize;
            } else {
              if (foundIndex !== -1) i -= i - foundIndex;
              foundIndex = -1;
            }
          }
        } else {
          if (byteOffset + valLength > arrLength) byteOffset = arrLength - valLength;
          for (i = byteOffset; i >= 0; i--) {
            let found = true;
            for (let j = 0; j < valLength; j++) {
              if (read(arr, i + j) !== read(val2, j)) {
                found = false;
                break;
              }
            }
            if (found) return i;
          }
        }
        return -1;
      }
      Buffer4.prototype.includes = function includes(val2, byteOffset, encoding) {
        return this.indexOf(val2, byteOffset, encoding) !== -1;
      };
      Buffer4.prototype.indexOf = function indexOf(val2, byteOffset, encoding) {
        return bidirectionalIndexOf(this, val2, byteOffset, encoding, true);
      };
      Buffer4.prototype.lastIndexOf = function lastIndexOf(val2, byteOffset, encoding) {
        return bidirectionalIndexOf(this, val2, byteOffset, encoding, false);
      };
      function hexWrite(buf, string, offset, length) {
        offset = Number(offset) || 0;
        const remaining = buf.length - offset;
        if (!length) {
          length = remaining;
        } else {
          length = Number(length);
          if (length > remaining) {
            length = remaining;
          }
        }
        const strLen = string.length;
        if (length > strLen / 2) {
          length = strLen / 2;
        }
        let i;
        for (i = 0; i < length; ++i) {
          const parsed = parseInt(string.substr(i * 2, 2), 16);
          if (numberIsNaN(parsed)) return i;
          buf[offset + i] = parsed;
        }
        return i;
      }
      function utf8Write(buf, string, offset, length) {
        return blitBuffer(utf8ToBytes(string, buf.length - offset), buf, offset, length);
      }
      function asciiWrite(buf, string, offset, length) {
        return blitBuffer(asciiToBytes(string), buf, offset, length);
      }
      function base64Write(buf, string, offset, length) {
        return blitBuffer(base64ToBytes(string), buf, offset, length);
      }
      function ucs2Write(buf, string, offset, length) {
        return blitBuffer(utf16leToBytes(string, buf.length - offset), buf, offset, length);
      }
      Buffer4.prototype.write = function write(string, offset, length, encoding) {
        if (offset === void 0) {
          encoding = "utf8";
          length = this.length;
          offset = 0;
        } else if (length === void 0 && typeof offset === "string") {
          encoding = offset;
          length = this.length;
          offset = 0;
        } else if (isFinite(offset)) {
          offset = offset >>> 0;
          if (isFinite(length)) {
            length = length >>> 0;
            if (encoding === void 0) encoding = "utf8";
          } else {
            encoding = length;
            length = void 0;
          }
        } else {
          throw new Error(
            "Buffer.write(string, encoding, offset[, length]) is no longer supported"
          );
        }
        const remaining = this.length - offset;
        if (length === void 0 || length > remaining) length = remaining;
        if (string.length > 0 && (length < 0 || offset < 0) || offset > this.length) {
          throw new RangeError("Attempt to write outside buffer bounds");
        }
        if (!encoding) encoding = "utf8";
        let loweredCase = false;
        for (; ; ) {
          switch (encoding) {
            case "hex":
              return hexWrite(this, string, offset, length);
            case "utf8":
            case "utf-8":
              return utf8Write(this, string, offset, length);
            case "ascii":
            case "latin1":
            case "binary":
              return asciiWrite(this, string, offset, length);
            case "base64":
              return base64Write(this, string, offset, length);
            case "ucs2":
            case "ucs-2":
            case "utf16le":
            case "utf-16le":
              return ucs2Write(this, string, offset, length);
            default:
              if (loweredCase) throw new TypeError("Unknown encoding: " + encoding);
              encoding = ("" + encoding).toLowerCase();
              loweredCase = true;
          }
        }
      };
      Buffer4.prototype.toJSON = function toJSON() {
        return {
          type: "Buffer",
          data: Array.prototype.slice.call(this._arr || this, 0)
        };
      };
      function base64Slice(buf, start, end) {
        if (start === 0 && end === buf.length) {
          return base64.fromByteArray(buf);
        } else {
          return base64.fromByteArray(buf.slice(start, end));
        }
      }
      function utf8Slice(buf, start, end) {
        end = Math.min(buf.length, end);
        const res = [];
        let i = start;
        while (i < end) {
          const firstByte = buf[i];
          let codePoint = null;
          let bytesPerSequence = firstByte > 239 ? 4 : firstByte > 223 ? 3 : firstByte > 191 ? 2 : 1;
          if (i + bytesPerSequence <= end) {
            let secondByte, thirdByte, fourthByte, tempCodePoint;
            switch (bytesPerSequence) {
              case 1:
                if (firstByte < 128) {
                  codePoint = firstByte;
                }
                break;
              case 2:
                secondByte = buf[i + 1];
                if ((secondByte & 192) === 128) {
                  tempCodePoint = (firstByte & 31) << 6 | secondByte & 63;
                  if (tempCodePoint > 127) {
                    codePoint = tempCodePoint;
                  }
                }
                break;
              case 3:
                secondByte = buf[i + 1];
                thirdByte = buf[i + 2];
                if ((secondByte & 192) === 128 && (thirdByte & 192) === 128) {
                  tempCodePoint = (firstByte & 15) << 12 | (secondByte & 63) << 6 | thirdByte & 63;
                  if (tempCodePoint > 2047 && (tempCodePoint < 55296 || tempCodePoint > 57343)) {
                    codePoint = tempCodePoint;
                  }
                }
                break;
              case 4:
                secondByte = buf[i + 1];
                thirdByte = buf[i + 2];
                fourthByte = buf[i + 3];
                if ((secondByte & 192) === 128 && (thirdByte & 192) === 128 && (fourthByte & 192) === 128) {
                  tempCodePoint = (firstByte & 15) << 18 | (secondByte & 63) << 12 | (thirdByte & 63) << 6 | fourthByte & 63;
                  if (tempCodePoint > 65535 && tempCodePoint < 1114112) {
                    codePoint = tempCodePoint;
                  }
                }
            }
          }
          if (codePoint === null) {
            codePoint = 65533;
            bytesPerSequence = 1;
          } else if (codePoint > 65535) {
            codePoint -= 65536;
            res.push(codePoint >>> 10 & 1023 | 55296);
            codePoint = 56320 | codePoint & 1023;
          }
          res.push(codePoint);
          i += bytesPerSequence;
        }
        return decodeCodePointsArray(res);
      }
      var MAX_ARGUMENTS_LENGTH = 4096;
      function decodeCodePointsArray(codePoints) {
        const len = codePoints.length;
        if (len <= MAX_ARGUMENTS_LENGTH) {
          return String.fromCharCode.apply(String, codePoints);
        }
        let res = "";
        let i = 0;
        while (i < len) {
          res += String.fromCharCode.apply(
            String,
            codePoints.slice(i, i += MAX_ARGUMENTS_LENGTH)
          );
        }
        return res;
      }
      function asciiSlice(buf, start, end) {
        let ret = "";
        end = Math.min(buf.length, end);
        for (let i = start; i < end; ++i) {
          ret += String.fromCharCode(buf[i] & 127);
        }
        return ret;
      }
      function latin1Slice(buf, start, end) {
        let ret = "";
        end = Math.min(buf.length, end);
        for (let i = start; i < end; ++i) {
          ret += String.fromCharCode(buf[i]);
        }
        return ret;
      }
      function hexSlice(buf, start, end) {
        const len = buf.length;
        if (!start || start < 0) start = 0;
        if (!end || end < 0 || end > len) end = len;
        let out = "";
        for (let i = start; i < end; ++i) {
          out += hexSliceLookupTable[buf[i]];
        }
        return out;
      }
      function utf16leSlice(buf, start, end) {
        const bytes = buf.slice(start, end);
        let res = "";
        for (let i = 0; i < bytes.length - 1; i += 2) {
          res += String.fromCharCode(bytes[i] + bytes[i + 1] * 256);
        }
        return res;
      }
      Buffer4.prototype.slice = function slice(start, end) {
        const len = this.length;
        start = ~~start;
        end = end === void 0 ? len : ~~end;
        if (start < 0) {
          start += len;
          if (start < 0) start = 0;
        } else if (start > len) {
          start = len;
        }
        if (end < 0) {
          end += len;
          if (end < 0) end = 0;
        } else if (end > len) {
          end = len;
        }
        if (end < start) end = start;
        const newBuf = this.subarray(start, end);
        Object.setPrototypeOf(newBuf, Buffer4.prototype);
        return newBuf;
      };
      function checkOffset(offset, ext, length) {
        if (offset % 1 !== 0 || offset < 0) throw new RangeError("offset is not uint");
        if (offset + ext > length) throw new RangeError("Trying to access beyond buffer length");
      }
      Buffer4.prototype.readUintLE = Buffer4.prototype.readUIntLE = function readUIntLE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) checkOffset(offset, byteLength2, this.length);
        let val2 = this[offset];
        let mul = 1;
        let i = 0;
        while (++i < byteLength2 && (mul *= 256)) {
          val2 += this[offset + i] * mul;
        }
        return val2;
      };
      Buffer4.prototype.readUintBE = Buffer4.prototype.readUIntBE = function readUIntBE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) {
          checkOffset(offset, byteLength2, this.length);
        }
        let val2 = this[offset + --byteLength2];
        let mul = 1;
        while (byteLength2 > 0 && (mul *= 256)) {
          val2 += this[offset + --byteLength2] * mul;
        }
        return val2;
      };
      Buffer4.prototype.readUint8 = Buffer4.prototype.readUInt8 = function readUInt8(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 1, this.length);
        return this[offset];
      };
      Buffer4.prototype.readUint16LE = Buffer4.prototype.readUInt16LE = function readUInt16LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        return this[offset] | this[offset + 1] << 8;
      };
      Buffer4.prototype.readUint16BE = Buffer4.prototype.readUInt16BE = function readUInt16BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        return this[offset] << 8 | this[offset + 1];
      };
      Buffer4.prototype.readUint32LE = Buffer4.prototype.readUInt32LE = function readUInt32LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return (this[offset] | this[offset + 1] << 8 | this[offset + 2] << 16) + this[offset + 3] * 16777216;
      };
      Buffer4.prototype.readUint32BE = Buffer4.prototype.readUInt32BE = function readUInt32BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return this[offset] * 16777216 + (this[offset + 1] << 16 | this[offset + 2] << 8 | this[offset + 3]);
      };
      Buffer4.prototype.readBigUInt64LE = defineBigIntMethod(function readBigUInt64LE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const lo = first + this[++offset] * 2 ** 8 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 24;
        const hi = this[++offset] + this[++offset] * 2 ** 8 + this[++offset] * 2 ** 16 + last * 2 ** 24;
        return BigInt(lo) + (BigInt(hi) << BigInt(32));
      });
      Buffer4.prototype.readBigUInt64BE = defineBigIntMethod(function readBigUInt64BE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const hi = first * 2 ** 24 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + this[++offset];
        const lo = this[++offset] * 2 ** 24 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + last;
        return (BigInt(hi) << BigInt(32)) + BigInt(lo);
      });
      Buffer4.prototype.readIntLE = function readIntLE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) checkOffset(offset, byteLength2, this.length);
        let val2 = this[offset];
        let mul = 1;
        let i = 0;
        while (++i < byteLength2 && (mul *= 256)) {
          val2 += this[offset + i] * mul;
        }
        mul *= 128;
        if (val2 >= mul) val2 -= Math.pow(2, 8 * byteLength2);
        return val2;
      };
      Buffer4.prototype.readIntBE = function readIntBE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) checkOffset(offset, byteLength2, this.length);
        let i = byteLength2;
        let mul = 1;
        let val2 = this[offset + --i];
        while (i > 0 && (mul *= 256)) {
          val2 += this[offset + --i] * mul;
        }
        mul *= 128;
        if (val2 >= mul) val2 -= Math.pow(2, 8 * byteLength2);
        return val2;
      };
      Buffer4.prototype.readInt8 = function readInt8(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 1, this.length);
        if (!(this[offset] & 128)) return this[offset];
        return (255 - this[offset] + 1) * -1;
      };
      Buffer4.prototype.readInt16LE = function readInt16LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        const val2 = this[offset] | this[offset + 1] << 8;
        return val2 & 32768 ? val2 | 4294901760 : val2;
      };
      Buffer4.prototype.readInt16BE = function readInt16BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        const val2 = this[offset + 1] | this[offset] << 8;
        return val2 & 32768 ? val2 | 4294901760 : val2;
      };
      Buffer4.prototype.readInt32LE = function readInt32LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return this[offset] | this[offset + 1] << 8 | this[offset + 2] << 16 | this[offset + 3] << 24;
      };
      Buffer4.prototype.readInt32BE = function readInt32BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return this[offset] << 24 | this[offset + 1] << 16 | this[offset + 2] << 8 | this[offset + 3];
      };
      Buffer4.prototype.readBigInt64LE = defineBigIntMethod(function readBigInt64LE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const val2 = this[offset + 4] + this[offset + 5] * 2 ** 8 + this[offset + 6] * 2 ** 16 + (last << 24);
        return (BigInt(val2) << BigInt(32)) + BigInt(first + this[++offset] * 2 ** 8 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 24);
      });
      Buffer4.prototype.readBigInt64BE = defineBigIntMethod(function readBigInt64BE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const val2 = (first << 24) + // Overflow
        this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + this[++offset];
        return (BigInt(val2) << BigInt(32)) + BigInt(this[++offset] * 2 ** 24 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + last);
      });
      Buffer4.prototype.readFloatLE = function readFloatLE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return ieee754.read(this, offset, true, 23, 4);
      };
      Buffer4.prototype.readFloatBE = function readFloatBE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return ieee754.read(this, offset, false, 23, 4);
      };
      Buffer4.prototype.readDoubleLE = function readDoubleLE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 8, this.length);
        return ieee754.read(this, offset, true, 52, 8);
      };
      Buffer4.prototype.readDoubleBE = function readDoubleBE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 8, this.length);
        return ieee754.read(this, offset, false, 52, 8);
      };
      function checkInt(buf, value, offset, ext, max, min) {
        if (!Buffer4.isBuffer(buf)) throw new TypeError('"buffer" argument must be a Buffer instance');
        if (value > max || value < min) throw new RangeError('"value" argument is out of bounds');
        if (offset + ext > buf.length) throw new RangeError("Index out of range");
      }
      Buffer4.prototype.writeUintLE = Buffer4.prototype.writeUIntLE = function writeUIntLE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) {
          const maxBytes = Math.pow(2, 8 * byteLength2) - 1;
          checkInt(this, value, offset, byteLength2, maxBytes, 0);
        }
        let mul = 1;
        let i = 0;
        this[offset] = value & 255;
        while (++i < byteLength2 && (mul *= 256)) {
          this[offset + i] = value / mul & 255;
        }
        return offset + byteLength2;
      };
      Buffer4.prototype.writeUintBE = Buffer4.prototype.writeUIntBE = function writeUIntBE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) {
          const maxBytes = Math.pow(2, 8 * byteLength2) - 1;
          checkInt(this, value, offset, byteLength2, maxBytes, 0);
        }
        let i = byteLength2 - 1;
        let mul = 1;
        this[offset + i] = value & 255;
        while (--i >= 0 && (mul *= 256)) {
          this[offset + i] = value / mul & 255;
        }
        return offset + byteLength2;
      };
      Buffer4.prototype.writeUint8 = Buffer4.prototype.writeUInt8 = function writeUInt8(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 1, 255, 0);
        this[offset] = value & 255;
        return offset + 1;
      };
      Buffer4.prototype.writeUint16LE = Buffer4.prototype.writeUInt16LE = function writeUInt16LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 65535, 0);
        this[offset] = value & 255;
        this[offset + 1] = value >>> 8;
        return offset + 2;
      };
      Buffer4.prototype.writeUint16BE = Buffer4.prototype.writeUInt16BE = function writeUInt16BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 65535, 0);
        this[offset] = value >>> 8;
        this[offset + 1] = value & 255;
        return offset + 2;
      };
      Buffer4.prototype.writeUint32LE = Buffer4.prototype.writeUInt32LE = function writeUInt32LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 4294967295, 0);
        this[offset + 3] = value >>> 24;
        this[offset + 2] = value >>> 16;
        this[offset + 1] = value >>> 8;
        this[offset] = value & 255;
        return offset + 4;
      };
      Buffer4.prototype.writeUint32BE = Buffer4.prototype.writeUInt32BE = function writeUInt32BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 4294967295, 0);
        this[offset] = value >>> 24;
        this[offset + 1] = value >>> 16;
        this[offset + 2] = value >>> 8;
        this[offset + 3] = value & 255;
        return offset + 4;
      };
      function wrtBigUInt64LE(buf, value, offset, min, max) {
        checkIntBI(value, min, max, buf, offset, 7);
        let lo = Number(value & BigInt(4294967295));
        buf[offset++] = lo;
        lo = lo >> 8;
        buf[offset++] = lo;
        lo = lo >> 8;
        buf[offset++] = lo;
        lo = lo >> 8;
        buf[offset++] = lo;
        let hi = Number(value >> BigInt(32) & BigInt(4294967295));
        buf[offset++] = hi;
        hi = hi >> 8;
        buf[offset++] = hi;
        hi = hi >> 8;
        buf[offset++] = hi;
        hi = hi >> 8;
        buf[offset++] = hi;
        return offset;
      }
      function wrtBigUInt64BE(buf, value, offset, min, max) {
        checkIntBI(value, min, max, buf, offset, 7);
        let lo = Number(value & BigInt(4294967295));
        buf[offset + 7] = lo;
        lo = lo >> 8;
        buf[offset + 6] = lo;
        lo = lo >> 8;
        buf[offset + 5] = lo;
        lo = lo >> 8;
        buf[offset + 4] = lo;
        let hi = Number(value >> BigInt(32) & BigInt(4294967295));
        buf[offset + 3] = hi;
        hi = hi >> 8;
        buf[offset + 2] = hi;
        hi = hi >> 8;
        buf[offset + 1] = hi;
        hi = hi >> 8;
        buf[offset] = hi;
        return offset + 8;
      }
      Buffer4.prototype.writeBigUInt64LE = defineBigIntMethod(function writeBigUInt64LE(value, offset = 0) {
        return wrtBigUInt64LE(this, value, offset, BigInt(0), BigInt("0xffffffffffffffff"));
      });
      Buffer4.prototype.writeBigUInt64BE = defineBigIntMethod(function writeBigUInt64BE(value, offset = 0) {
        return wrtBigUInt64BE(this, value, offset, BigInt(0), BigInt("0xffffffffffffffff"));
      });
      Buffer4.prototype.writeIntLE = function writeIntLE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          const limit = Math.pow(2, 8 * byteLength2 - 1);
          checkInt(this, value, offset, byteLength2, limit - 1, -limit);
        }
        let i = 0;
        let mul = 1;
        let sub = 0;
        this[offset] = value & 255;
        while (++i < byteLength2 && (mul *= 256)) {
          if (value < 0 && sub === 0 && this[offset + i - 1] !== 0) {
            sub = 1;
          }
          this[offset + i] = (value / mul >> 0) - sub & 255;
        }
        return offset + byteLength2;
      };
      Buffer4.prototype.writeIntBE = function writeIntBE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          const limit = Math.pow(2, 8 * byteLength2 - 1);
          checkInt(this, value, offset, byteLength2, limit - 1, -limit);
        }
        let i = byteLength2 - 1;
        let mul = 1;
        let sub = 0;
        this[offset + i] = value & 255;
        while (--i >= 0 && (mul *= 256)) {
          if (value < 0 && sub === 0 && this[offset + i + 1] !== 0) {
            sub = 1;
          }
          this[offset + i] = (value / mul >> 0) - sub & 255;
        }
        return offset + byteLength2;
      };
      Buffer4.prototype.writeInt8 = function writeInt8(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 1, 127, -128);
        if (value < 0) value = 255 + value + 1;
        this[offset] = value & 255;
        return offset + 1;
      };
      Buffer4.prototype.writeInt16LE = function writeInt16LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 32767, -32768);
        this[offset] = value & 255;
        this[offset + 1] = value >>> 8;
        return offset + 2;
      };
      Buffer4.prototype.writeInt16BE = function writeInt16BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 32767, -32768);
        this[offset] = value >>> 8;
        this[offset + 1] = value & 255;
        return offset + 2;
      };
      Buffer4.prototype.writeInt32LE = function writeInt32LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 2147483647, -2147483648);
        this[offset] = value & 255;
        this[offset + 1] = value >>> 8;
        this[offset + 2] = value >>> 16;
        this[offset + 3] = value >>> 24;
        return offset + 4;
      };
      Buffer4.prototype.writeInt32BE = function writeInt32BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 2147483647, -2147483648);
        if (value < 0) value = 4294967295 + value + 1;
        this[offset] = value >>> 24;
        this[offset + 1] = value >>> 16;
        this[offset + 2] = value >>> 8;
        this[offset + 3] = value & 255;
        return offset + 4;
      };
      Buffer4.prototype.writeBigInt64LE = defineBigIntMethod(function writeBigInt64LE(value, offset = 0) {
        return wrtBigUInt64LE(this, value, offset, -BigInt("0x8000000000000000"), BigInt("0x7fffffffffffffff"));
      });
      Buffer4.prototype.writeBigInt64BE = defineBigIntMethod(function writeBigInt64BE(value, offset = 0) {
        return wrtBigUInt64BE(this, value, offset, -BigInt("0x8000000000000000"), BigInt("0x7fffffffffffffff"));
      });
      function checkIEEE754(buf, value, offset, ext, max, min) {
        if (offset + ext > buf.length) throw new RangeError("Index out of range");
        if (offset < 0) throw new RangeError("Index out of range");
      }
      function writeFloat(buf, value, offset, littleEndian, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          checkIEEE754(buf, value, offset, 4, 34028234663852886e22, -34028234663852886e22);
        }
        ieee754.write(buf, value, offset, littleEndian, 23, 4);
        return offset + 4;
      }
      Buffer4.prototype.writeFloatLE = function writeFloatLE(value, offset, noAssert) {
        return writeFloat(this, value, offset, true, noAssert);
      };
      Buffer4.prototype.writeFloatBE = function writeFloatBE(value, offset, noAssert) {
        return writeFloat(this, value, offset, false, noAssert);
      };
      function writeDouble(buf, value, offset, littleEndian, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          checkIEEE754(buf, value, offset, 8, 17976931348623157e292, -17976931348623157e292);
        }
        ieee754.write(buf, value, offset, littleEndian, 52, 8);
        return offset + 8;
      }
      Buffer4.prototype.writeDoubleLE = function writeDoubleLE(value, offset, noAssert) {
        return writeDouble(this, value, offset, true, noAssert);
      };
      Buffer4.prototype.writeDoubleBE = function writeDoubleBE(value, offset, noAssert) {
        return writeDouble(this, value, offset, false, noAssert);
      };
      Buffer4.prototype.copy = function copy(target, targetStart, start, end) {
        if (!Buffer4.isBuffer(target)) throw new TypeError("argument should be a Buffer");
        if (!start) start = 0;
        if (!end && end !== 0) end = this.length;
        if (targetStart >= target.length) targetStart = target.length;
        if (!targetStart) targetStart = 0;
        if (end > 0 && end < start) end = start;
        if (end === start) return 0;
        if (target.length === 0 || this.length === 0) return 0;
        if (targetStart < 0) {
          throw new RangeError("targetStart out of bounds");
        }
        if (start < 0 || start >= this.length) throw new RangeError("Index out of range");
        if (end < 0) throw new RangeError("sourceEnd out of bounds");
        if (end > this.length) end = this.length;
        if (target.length - targetStart < end - start) {
          end = target.length - targetStart + start;
        }
        const len = end - start;
        if (this === target && typeof Uint8Array.prototype.copyWithin === "function") {
          this.copyWithin(targetStart, start, end);
        } else {
          Uint8Array.prototype.set.call(
            target,
            this.subarray(start, end),
            targetStart
          );
        }
        return len;
      };
      Buffer4.prototype.fill = function fill(val2, start, end, encoding) {
        if (typeof val2 === "string") {
          if (typeof start === "string") {
            encoding = start;
            start = 0;
            end = this.length;
          } else if (typeof end === "string") {
            encoding = end;
            end = this.length;
          }
          if (encoding !== void 0 && typeof encoding !== "string") {
            throw new TypeError("encoding must be a string");
          }
          if (typeof encoding === "string" && !Buffer4.isEncoding(encoding)) {
            throw new TypeError("Unknown encoding: " + encoding);
          }
          if (val2.length === 1) {
            const code = val2.charCodeAt(0);
            if (encoding === "utf8" && code < 128 || encoding === "latin1") {
              val2 = code;
            }
          }
        } else if (typeof val2 === "number") {
          val2 = val2 & 255;
        } else if (typeof val2 === "boolean") {
          val2 = Number(val2);
        }
        if (start < 0 || this.length < start || this.length < end) {
          throw new RangeError("Out of range index");
        }
        if (end <= start) {
          return this;
        }
        start = start >>> 0;
        end = end === void 0 ? this.length : end >>> 0;
        if (!val2) val2 = 0;
        let i;
        if (typeof val2 === "number") {
          for (i = start; i < end; ++i) {
            this[i] = val2;
          }
        } else {
          const bytes = Buffer4.isBuffer(val2) ? val2 : Buffer4.from(val2, encoding);
          const len = bytes.length;
          if (len === 0) {
            throw new TypeError('The value "' + val2 + '" is invalid for argument "value"');
          }
          for (i = 0; i < end - start; ++i) {
            this[i + start] = bytes[i % len];
          }
        }
        return this;
      };
      var errors = {};
      function E(sym, getMessage, Base) {
        errors[sym] = class NodeError extends Base {
          constructor() {
            super();
            Object.defineProperty(this, "message", {
              value: getMessage.apply(this, arguments),
              writable: true,
              configurable: true
            });
            this.name = `${this.name} [${sym}]`;
            this.stack;
            delete this.name;
          }
          get code() {
            return sym;
          }
          set code(value) {
            Object.defineProperty(this, "code", {
              configurable: true,
              enumerable: true,
              value,
              writable: true
            });
          }
          toString() {
            return `${this.name} [${sym}]: ${this.message}`;
          }
        };
      }
      E(
        "ERR_BUFFER_OUT_OF_BOUNDS",
        function(name) {
          if (name) {
            return `${name} is outside of buffer bounds`;
          }
          return "Attempt to access memory outside buffer bounds";
        },
        RangeError
      );
      E(
        "ERR_INVALID_ARG_TYPE",
        function(name, actual) {
          return `The "${name}" argument must be of type number. Received type ${typeof actual}`;
        },
        TypeError
      );
      E(
        "ERR_OUT_OF_RANGE",
        function(str2, range, input) {
          let msg = `The value of "${str2}" is out of range.`;
          let received = input;
          if (Number.isInteger(input) && Math.abs(input) > 2 ** 32) {
            received = addNumericalSeparator(String(input));
          } else if (typeof input === "bigint") {
            received = String(input);
            if (input > BigInt(2) ** BigInt(32) || input < -(BigInt(2) ** BigInt(32))) {
              received = addNumericalSeparator(received);
            }
            received += "n";
          }
          msg += ` It must be ${range}. Received ${received}`;
          return msg;
        },
        RangeError
      );
      function addNumericalSeparator(val2) {
        let res = "";
        let i = val2.length;
        const start = val2[0] === "-" ? 1 : 0;
        for (; i >= start + 4; i -= 3) {
          res = `_${val2.slice(i - 3, i)}${res}`;
        }
        return `${val2.slice(0, i)}${res}`;
      }
      function checkBounds(buf, offset, byteLength2) {
        validateNumber(offset, "offset");
        if (buf[offset] === void 0 || buf[offset + byteLength2] === void 0) {
          boundsError(offset, buf.length - (byteLength2 + 1));
        }
      }
      function checkIntBI(value, min, max, buf, offset, byteLength2) {
        if (value > max || value < min) {
          const n = typeof min === "bigint" ? "n" : "";
          let range;
          if (byteLength2 > 3) {
            if (min === 0 || min === BigInt(0)) {
              range = `>= 0${n} and < 2${n} ** ${(byteLength2 + 1) * 8}${n}`;
            } else {
              range = `>= -(2${n} ** ${(byteLength2 + 1) * 8 - 1}${n}) and < 2 ** ${(byteLength2 + 1) * 8 - 1}${n}`;
            }
          } else {
            range = `>= ${min}${n} and <= ${max}${n}`;
          }
          throw new errors.ERR_OUT_OF_RANGE("value", range, value);
        }
        checkBounds(buf, offset, byteLength2);
      }
      function validateNumber(value, name) {
        if (typeof value !== "number") {
          throw new errors.ERR_INVALID_ARG_TYPE(name, "number", value);
        }
      }
      function boundsError(value, length, type) {
        if (Math.floor(value) !== value) {
          validateNumber(value, type);
          throw new errors.ERR_OUT_OF_RANGE(type || "offset", "an integer", value);
        }
        if (length < 0) {
          throw new errors.ERR_BUFFER_OUT_OF_BOUNDS();
        }
        throw new errors.ERR_OUT_OF_RANGE(
          type || "offset",
          `>= ${type ? 1 : 0} and <= ${length}`,
          value
        );
      }
      var INVALID_BASE64_RE = /[^+/0-9A-Za-z-_]/g;
      function base64clean(str2) {
        str2 = str2.split("=")[0];
        str2 = str2.trim().replace(INVALID_BASE64_RE, "");
        if (str2.length < 2) return "";
        while (str2.length % 4 !== 0) {
          str2 = str2 + "=";
        }
        return str2;
      }
      function utf8ToBytes(string, units) {
        units = units || Infinity;
        let codePoint;
        const length = string.length;
        let leadSurrogate = null;
        const bytes = [];
        for (let i = 0; i < length; ++i) {
          codePoint = string.charCodeAt(i);
          if (codePoint > 55295 && codePoint < 57344) {
            if (!leadSurrogate) {
              if (codePoint > 56319) {
                if ((units -= 3) > -1) bytes.push(239, 191, 189);
                continue;
              } else if (i + 1 === length) {
                if ((units -= 3) > -1) bytes.push(239, 191, 189);
                continue;
              }
              leadSurrogate = codePoint;
              continue;
            }
            if (codePoint < 56320) {
              if ((units -= 3) > -1) bytes.push(239, 191, 189);
              leadSurrogate = codePoint;
              continue;
            }
            codePoint = (leadSurrogate - 55296 << 10 | codePoint - 56320) + 65536;
          } else if (leadSurrogate) {
            if ((units -= 3) > -1) bytes.push(239, 191, 189);
          }
          leadSurrogate = null;
          if (codePoint < 128) {
            if ((units -= 1) < 0) break;
            bytes.push(codePoint);
          } else if (codePoint < 2048) {
            if ((units -= 2) < 0) break;
            bytes.push(
              codePoint >> 6 | 192,
              codePoint & 63 | 128
            );
          } else if (codePoint < 65536) {
            if ((units -= 3) < 0) break;
            bytes.push(
              codePoint >> 12 | 224,
              codePoint >> 6 & 63 | 128,
              codePoint & 63 | 128
            );
          } else if (codePoint < 1114112) {
            if ((units -= 4) < 0) break;
            bytes.push(
              codePoint >> 18 | 240,
              codePoint >> 12 & 63 | 128,
              codePoint >> 6 & 63 | 128,
              codePoint & 63 | 128
            );
          } else {
            throw new Error("Invalid code point");
          }
        }
        return bytes;
      }
      function asciiToBytes(str2) {
        const byteArray = [];
        for (let i = 0; i < str2.length; ++i) {
          byteArray.push(str2.charCodeAt(i) & 255);
        }
        return byteArray;
      }
      function utf16leToBytes(str2, units) {
        let c, hi, lo;
        const byteArray = [];
        for (let i = 0; i < str2.length; ++i) {
          if ((units -= 2) < 0) break;
          c = str2.charCodeAt(i);
          hi = c >> 8;
          lo = c % 256;
          byteArray.push(lo);
          byteArray.push(hi);
        }
        return byteArray;
      }
      function base64ToBytes(str2) {
        return base64.toByteArray(base64clean(str2));
      }
      function blitBuffer(src, dst, offset, length) {
        let i;
        for (i = 0; i < length; ++i) {
          if (i + offset >= dst.length || i >= src.length) break;
          dst[i + offset] = src[i];
        }
        return i;
      }
      function isInstance(obj, type) {
        return obj instanceof type || obj != null && obj.constructor != null && obj.constructor.name != null && obj.constructor.name === type.name;
      }
      function numberIsNaN(obj) {
        return obj !== obj;
      }
      var hexSliceLookupTable = (function() {
        const alphabet = "0123456789abcdef";
        const table = new Array(256);
        for (let i = 0; i < 16; ++i) {
          const i16 = i * 16;
          for (let j = 0; j < 16; ++j) {
            table[i16 + j] = alphabet[i] + alphabet[j];
          }
        }
        return table;
      })();
      function defineBigIntMethod(fn) {
        return typeof BigInt === "undefined" ? BufferBigIntNotDefined : fn;
      }
      function BufferBigIntNotDefined() {
        throw new Error("BigInt not supported");
      }
    }
  });

  // rules/main.js
  var main_exports = {};
  __export(main_exports, {
    inventory: () => inventory,
    invoke: () => invoke
  });

  // rules/env.js
  var import_buffer = __toESM(require_buffer(), 1);
  globalThis.Buffer = import_buffer.Buffer;

  // rules/main.js
  var import_buffer2 = __toESM(require_buffer(), 1);

  // rules/adapters/router.js
  function Router() {
    const routes = [], guards = [];
    const api = { routes, use(fn) {
      guards.push(fn);
    } };
    for (const method of ["get", "post", "patch", "delete", "put"])
      api[method] = (path2, ...steps) => routes.push({ method: method.toUpperCase(), path: path2, steps: [...guards, ...steps] });
    return api;
  }
  var router_default = { Router };

  // rules/placement/http.js
  var ApiError = class extends Error {
    constructor(status, message, extra = {}) {
      super(message);
      this.status = status;
      this.extra = extra;
    }
  };
  var bad = (msg, extra) => new ApiError(400, msg, extra);
  var conflict = (msg, extra) => new ApiError(409, msg, extra);
  var notFound = (msg = "Not found") => new ApiError(404, msg);
  var str = (v, max = 255) => {
    if (v === void 0 || v === null) return null;
    const s = String(v).trim();
    if (s === "") return null;
    if (s.length > max) throw bad(`Value too long (max ${max} characters)`);
    return s;
  };
  var requiredStr = (v, label, max = 255) => {
    const s = str(v, max);
    if (!s) throw bad(`${label} is required`);
    return s;
  };
  var num = (v, label, { min = -Infinity, max = Infinity, int = false } = {}) => {
    if (v === void 0 || v === null || v === "") return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < min || n > max || int && !Number.isInteger(n)) {
      throw bad(`${label} is invalid`);
    }
    return n;
  };

  // rules/adapters/upload.js
  function upload({ storage, limits }) {
    const bind = (name, count, many) => async (req, res, next) => {
      const input = req.uploads;
      if (input.length > count || input.some((f) => f.fieldname !== name)) throw new ApiError(400, "Unexpected upload");
      if (input.some((f) => f.size > limits.fileSize)) throw new ApiError(413, "File is too large");
      for (const f of input) {
        if (storage.destination) {
          storage.filename(req, f, (err, n) => {
            if (err) throw err;
            f.filename = n;
          });
          f.path = storage.destination + "/" + f.filename;
          host.store(f.index, f.path);
        } else f.buffer = Buffer.from(host.bytes(f.index), "base64");
      }
      if (many) req.files = input;
      else req.file = input[0];
      return next();
    };
    return { single: (n) => bind(n, 1, false), array: (n, c) => bind(n, c, true) };
  }
  upload.memoryStorage = () => ({});
  upload.diskStorage = (cfg) => cfg;
  var upload_default = upload;

  // rules/adapters/platform.js
  var crypto = {
    randomUUID: () => host.uuid(),
    randomInt: (n) => host.randomInt(n),
    randomBytes: (n) => Buffer.from(host.random(n), "base64"),
    createHmac: (algo, key) => ({ update: (msg) => ({ digest: () => host.hmac(key, msg) }) }),
    timingSafeEqual: (a, b) => host.equal(a.toString("hex"), b.toString("hex"))
  };
  var join = (...parts) => parts.filter(Boolean).join("/");
  var path = { resolve: join, join, basename: (s) => s.split(/[\\/]/).pop(), extname: (s) => s.match(/\.[^.]*$/)?.[0] || "" };
  var fs = {
    mkdirSync() {
    },
    existsSync: (p) => host.exists(p),
    unlinkSync: (p) => host.remove(p),
    promises: { unlink: async (p) => host.remove(p), open: async (p) => ({ read: async (buf) => Buffer.from(host.prefix(p), "base64").copy(buf), close() {
    } }) }
  };
  var zlib = { inflateRawSync: (bytes, o) => Buffer.from(host.inflate(bytes.toString("base64"), o.maxOutputLength), "base64") };
  var bcrypt = { hash: async (password) => host.hash(password) };
  var nodemailer = { createTransport: () => ({ sendMail: async (m) => {
    const parts = (m.attachments || []).map((a) => ({ name: a.filename, data: a.content.toString("base64") }));
    host.mail(m.to, m.subject, m.text, JSON.stringify(parts));
  } }) };

  // rules/services/tabular.js
  var MAX_UNZIPPED = 50 * 1024 * 1024;
  function isXlsx(buffer, name = "") {
    const zip = buffer?.length > 4 && buffer[0] === 80 && buffer[1] === 75 && buffer[2] === 3 && buffer[3] === 4;
    return zip && (/\.xlsx$/i.test(name) || !/\.(csv|txt)$/i.test(name));
  }
  var isTableName = (name = "") => /\.(csv|xlsx)$/i.test(name);
  function readZip(buf) {
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
      if (buf.readUInt32LE(i) === 101010256) {
        eocd = i;
        break;
      }
    }
    if (eocd < 0) throw new Error("This file is not a valid .xlsx");
    const count = buf.readUInt16LE(eocd + 10);
    let p = buf.readUInt32LE(eocd + 16);
    const files = /* @__PURE__ */ new Map();
    for (let n = 0; n < count; n++) {
      if (buf.readUInt32LE(p) !== 33639248) throw new Error("This file is not a valid .xlsx");
      const method = buf.readUInt16LE(p + 10);
      const csize = buf.readUInt32LE(p + 20);
      const nameLen = buf.readUInt16LE(p + 28), extraLen = buf.readUInt16LE(p + 30), commentLen = buf.readUInt16LE(p + 32);
      const local = buf.readUInt32LE(p + 42);
      const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
      files.set(name, { method, csize, local });
      p += 46 + nameLen + extraLen + commentLen;
    }
    return (name) => {
      const f = files.get(name);
      if (!f) return null;
      const start = f.local + 30 + buf.readUInt16LE(f.local + 26) + buf.readUInt16LE(f.local + 28);
      const raw = buf.subarray(start, start + f.csize);
      if (f.method === 0) return raw.toString("utf8");
      if (f.method === 8) return zlib.inflateRawSync(raw, { maxOutputLength: MAX_UNZIPPED }).toString("utf8");
      throw new Error("This .xlsx uses an unsupported compression");
    };
  }
  var unescapeXml = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&amp;/g, "&");
  var textOf = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescapeXml(m[1])).join("");
  function colIndex(ref) {
    let n = 0;
    for (const ch of ref.replace(/[^A-Za-z]/g, "").toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n - 1;
  }
  var BUILTIN_DATE_IDS = /* @__PURE__ */ new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47]);
  function dateStyles(zipGet) {
    const xml = zipGet("xl/styles.xml");
    const out = /* @__PURE__ */ new Set();
    if (!xml) return out;
    const custom = /* @__PURE__ */ new Map();
    for (const m of xml.matchAll(/<numFmt\s[^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g)) custom.set(Number(m[1]), unescapeXml(m[2]));
    const cellXfs = /<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/.exec(xml)?.[1] || "";
    [...cellXfs.matchAll(/<xf\s[^>]*?numFmtId="(\d+)"/g)].forEach((m, i) => {
      const id = Number(m[1]);
      const code = (custom.get(id) || "").replace(/"[^"]*"|\[[^\]]*\]|\\./g, "");
      if (BUILTIN_DATE_IDS.has(id) || custom.has(id) && /[ymdhs]/i.test(code)) out.add(i);
    });
    return out;
  }
  var serialToText = (v) => {
    const d = new Date(Math.round((Number(v) - 25569) * 864e5));
    if (Number.isNaN(d.getTime())) return String(v);
    const iso = d.toISOString();
    return Number(v) % 1 === 0 ? iso.slice(0, 10) : iso.slice(0, 19).replace("T", " ");
  };
  function xlsxToRows(buffer) {
    const get = readZip(buffer);
    const shared = [];
    const sst = get("xl/sharedStrings.xml");
    if (sst) for (const m of sst.matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)) shared.push(textOf(m[1]));
    const dates = dateStyles(get);
    let sheetPath = "xl/worksheets/sheet1.xml";
    const wb = get("xl/workbook.xml"), rels = get("xl/_rels/workbook.xml.rels");
    const first = wb && /<sheet\s[^>]*r:id="([^"]+)"/.exec(wb);
    if (first && rels) {
      const rel = [...rels.matchAll(/<Relationship\s[^>]*>/g)].map((m) => m[0]).find((t) => new RegExp(`Id="${first[1]}"`).test(t));
      const target = rel && /Target="([^"]+)"/.exec(rel)?.[1];
      if (target) sheetPath = target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`;
    }
    const sheet = get(sheetPath);
    if (!sheet) throw new Error("The first sheet of this .xlsx could not be found");
    const rows = [];
    for (const rm of sheet.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const row = [];
      for (const cm of (rm[1] || "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const attrs = cm[1], inner = cm[2] || "";
        const ref = /\br="([A-Za-z]+\d+)"/.exec(attrs)?.[1];
        const type = /\bt="([^"]+)"/.exec(attrs)?.[1];
        const style = Number(/\bs="(\d+)"/.exec(attrs)?.[1] ?? -1);
        const v = /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(inner)?.[1];
        let val2 = "";
        if (type === "s") val2 = shared[Number(v)] ?? "";
        else if (type === "inlineStr") val2 = textOf(inner);
        else if (type === "str" || type === "e") val2 = v == null ? "" : unescapeXml(v);
        else if (type === "b") val2 = v === "1" ? "TRUE" : "FALSE";
        else if (v != null) val2 = dates.has(style) ? serialToText(v) : v;
        const idx = ref ? colIndex(ref) : row.length;
        while (row.length < idx) row.push("");
        row[idx] = val2;
      }
      while (row.length && String(row[row.length - 1]).trim() === "") row.pop();
      rows.push(row);
    }
    while (rows.length && !rows[rows.length - 1].length) rows.pop();
    return rows;
  }
  var csvCell = (v) => /[",\r\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
  function toCsvBuffer(buffer, name = "") {
    if (!isXlsx(buffer, name)) return buffer;
    let rows;
    try {
      rows = xlsxToRows(buffer);
    } catch (e) {
      throw new Error(e.message || "This .xlsx could not be read");
    }
    if (!rows.some((r) => r.some((c) => String(c).trim() !== ""))) throw new Error("The spreadsheet is empty");
    return Buffer.from(rows.map((r) => r.map(csvCell).join(",")).join("\n"), "utf8");
  }

  // rules/config/db.js
  async function querySql(client, sql, params = []) {
    const result = JSON.parse(host.sql(sql, JSON.stringify(params.map((v) => typeof v === "boolean" ? Number(v) : v))));
    if (result.error) throw Object.assign(new Error("Database operation failed"), { code: result.error });
    return result;
  }
  var execute = async (sql, args) => {
    const r = await querySql(null, sql, args);
    return /^\s*select/i.test(sql) ? [r.rows] : [{ insertId: r.rows[0]?.id, affectedRows: r.rowCount }];
  };
  var connect = async () => ({ query: async (cmd) => host.transaction(cmd), release() {
  } });
  var pool = { connect, end() {
  } };
  var db_default = { query: execute, execute, getConnection: async () => ({
    query: execute,
    execute,
    beginTransaction: () => host.transaction("BEGIN"),
    commit: () => host.transaction("COMMIT"),
    rollback: () => host.transaction("ROLLBACK"),
    release() {
    }
  }) };

  // node_modules/csv-parse/lib/api/CsvError.js
  var CsvError = class _CsvError extends Error {
    constructor(code, message, options, ...contexts) {
      if (Array.isArray(message)) message = message.join(" ").trim();
      super(message);
      if (Error.captureStackTrace !== void 0) {
        Error.captureStackTrace(this, _CsvError);
      }
      this.code = code;
      for (const context of contexts) {
        for (const key in context) {
          const value = context[key];
          this[key] = Buffer.isBuffer(value) ? value.toString(options.encoding) : value == null ? value : JSON.parse(JSON.stringify(value));
        }
      }
    }
  };

  // node_modules/csv-parse/lib/utils/is_object.js
  var is_object = function(obj) {
    return typeof obj === "object" && obj !== null && !Array.isArray(obj);
  };

  // node_modules/csv-parse/lib/api/normalize_columns_array.js
  var normalize_columns_array = function(columns) {
    const normalizedColumns = [];
    for (let i = 0, l = columns.length; i < l; i++) {
      const column = columns[i];
      if (column === void 0 || column === null || column === false) {
        normalizedColumns[i] = { disabled: true };
      } else if (typeof column === "string") {
        normalizedColumns[i] = { name: column };
      } else if (is_object(column)) {
        if (typeof column.name !== "string") {
          throw new CsvError("CSV_OPTION_COLUMNS_MISSING_NAME", [
            "Option columns missing name:",
            `property "name" is required at position ${i}`,
            "when column is an object literal"
          ]);
        }
        normalizedColumns[i] = column;
      } else {
        throw new CsvError("CSV_INVALID_COLUMN_DEFINITION", [
          "Invalid column definition:",
          "expect a string or a literal object,",
          `got ${JSON.stringify(column)} at position ${i}`
        ]);
      }
    }
    return normalizedColumns;
  };

  // node_modules/csv-parse/lib/utils/ResizeableBuffer.js
  var ResizeableBuffer = class {
    constructor(size = 100) {
      this.size = size;
      this.length = 0;
      this.buf = Buffer.allocUnsafe(size);
    }
    prepend(val2) {
      if (Buffer.isBuffer(val2)) {
        const length = this.length + val2.length;
        if (length >= this.size) {
          this.resize();
          if (length >= this.size) {
            throw Error("INVALID_BUFFER_STATE");
          }
        }
        const buf = this.buf;
        this.buf = Buffer.allocUnsafe(this.size);
        val2.copy(this.buf, 0);
        buf.copy(this.buf, val2.length);
        this.length += val2.length;
      } else {
        const length = this.length++;
        if (length === this.size) {
          this.resize();
        }
        const buf = this.clone();
        this.buf[0] = val2;
        buf.copy(this.buf, 1, 0, length);
      }
    }
    append(val2) {
      const length = this.length++;
      if (length === this.size) {
        this.resize();
      }
      this.buf[length] = val2;
    }
    clone() {
      return Buffer.from(this.buf.slice(0, this.length));
    }
    resize() {
      const length = this.length;
      this.size = this.size * 2;
      const buf = Buffer.allocUnsafe(this.size);
      this.buf.copy(buf, 0, 0, length);
      this.buf = buf;
    }
    toString(encoding) {
      if (encoding) {
        return this.buf.slice(0, this.length).toString(encoding);
      } else {
        return Uint8Array.prototype.slice.call(this.buf.slice(0, this.length));
      }
    }
    toJSON() {
      return this.toString("utf8");
    }
    reset() {
      this.length = 0;
    }
  };
  var ResizeableBuffer_default = ResizeableBuffer;

  // node_modules/csv-parse/lib/api/init_state.js
  var np = 12;
  var cr = 13;
  var nl = 10;
  var space = 32;
  var tab = 9;
  var init_state = function(options) {
    return {
      bomSkipped: false,
      bufBytesStart: 0,
      castField: options.cast_function,
      commenting: false,
      // Current error encountered by a record
      error: void 0,
      enabled: options.from_line === 1,
      escaping: false,
      escapeIsQuote: Buffer.isBuffer(options.escape) && Buffer.isBuffer(options.quote) && Buffer.compare(options.escape, options.quote) === 0,
      // columns can be `false`, `true`, `Array`
      expectedRecordLength: Array.isArray(options.columns) ? options.columns.length : void 0,
      field: new ResizeableBuffer_default(20),
      firstLineToHeaders: options.cast_first_line_to_header,
      needMoreDataSize: Math.max(
        // Skip if the remaining buffer smaller than comment
        options.comment !== null ? options.comment.length : 0,
        ...options.delimiter.map((delimiter) => delimiter.length),
        // Skip if the remaining buffer can be escape sequence
        options.quote !== null ? options.quote.length : 0
      ),
      previousBuf: void 0,
      quoting: false,
      stop: false,
      rawBuffer: new ResizeableBuffer_default(100),
      record: [],
      recordHasError: false,
      record_length: 0,
      recordDelimiterMaxLength: options.record_delimiter.length === 0 ? 0 : Math.max(...options.record_delimiter.map((v) => v.length)),
      trimChars: [
        Buffer.from(" ", options.encoding)[0],
        Buffer.from("	", options.encoding)[0]
      ],
      wasQuoting: false,
      wasRowDelimiter: false,
      timchars: [
        Buffer.from(Buffer.from([cr], "utf8").toString(), options.encoding),
        Buffer.from(Buffer.from([nl], "utf8").toString(), options.encoding),
        Buffer.from(Buffer.from([np], "utf8").toString(), options.encoding),
        Buffer.from(Buffer.from([space], "utf8").toString(), options.encoding),
        Buffer.from(Buffer.from([tab], "utf8").toString(), options.encoding)
      ]
    };
  };

  // node_modules/csv-parse/lib/utils/underscore.js
  var underscore = function(str2) {
    return str2.replace(/([A-Z])/g, function(_, match) {
      return "_" + match.toLowerCase();
    });
  };

  // node_modules/csv-parse/lib/api/normalize_options.js
  var normalize_options = function(opts) {
    const options = {};
    for (const opt in opts) {
      options[underscore(opt)] = opts[opt];
    }
    if (options.encoding === void 0 || options.encoding === true) {
      options.encoding = "utf8";
    } else if (options.encoding === null || options.encoding === false) {
      options.encoding = null;
    } else if (typeof options.encoding !== "string" && options.encoding !== null) {
      throw new CsvError(
        "CSV_INVALID_OPTION_ENCODING",
        [
          "Invalid option encoding:",
          "encoding must be a string or null to return a buffer,",
          `got ${JSON.stringify(options.encoding)}`
        ],
        options
      );
    }
    if (options.bom === void 0 || options.bom === null || options.bom === false) {
      options.bom = false;
    } else if (options.bom !== true) {
      throw new CsvError(
        "CSV_INVALID_OPTION_BOM",
        [
          "Invalid option bom:",
          "bom must be true,",
          `got ${JSON.stringify(options.bom)}`
        ],
        options
      );
    }
    options.cast_function = null;
    if (options.cast === void 0 || options.cast === null || options.cast === false || options.cast === "") {
      options.cast = void 0;
    } else if (typeof options.cast === "function") {
      options.cast_function = options.cast;
      options.cast = true;
    } else if (options.cast !== true) {
      throw new CsvError(
        "CSV_INVALID_OPTION_CAST",
        [
          "Invalid option cast:",
          "cast must be true or a function,",
          `got ${JSON.stringify(options.cast)}`
        ],
        options
      );
    }
    if (options.cast_date === void 0 || options.cast_date === null || options.cast_date === false || options.cast_date === "") {
      options.cast_date = false;
    } else if (options.cast_date === true) {
      options.cast_date = function(value) {
        const date = Date.parse(value);
        return !isNaN(date) ? new Date(date) : value;
      };
    } else if (typeof options.cast_date !== "function") {
      throw new CsvError(
        "CSV_INVALID_OPTION_CAST_DATE",
        [
          "Invalid option cast_date:",
          "cast_date must be true or a function,",
          `got ${JSON.stringify(options.cast_date)}`
        ],
        options
      );
    }
    options.cast_first_line_to_header = null;
    if (options.columns === true) {
      options.cast_first_line_to_header = void 0;
    } else if (typeof options.columns === "function") {
      options.cast_first_line_to_header = options.columns;
      options.columns = true;
    } else if (Array.isArray(options.columns)) {
      options.columns = normalize_columns_array(options.columns);
    } else if (options.columns === void 0 || options.columns === null || options.columns === false) {
      options.columns = false;
    } else {
      throw new CsvError(
        "CSV_INVALID_OPTION_COLUMNS",
        [
          "Invalid option columns:",
          "expect an array, a function or true,",
          `got ${JSON.stringify(options.columns)}`
        ],
        options
      );
    }
    if (options.group_columns_by_name === void 0 || options.group_columns_by_name === null || options.group_columns_by_name === false) {
      options.group_columns_by_name = false;
    } else if (options.group_columns_by_name !== true) {
      throw new CsvError(
        "CSV_INVALID_OPTION_GROUP_COLUMNS_BY_NAME",
        [
          "Invalid option group_columns_by_name:",
          "expect an boolean,",
          `got ${JSON.stringify(options.group_columns_by_name)}`
        ],
        options
      );
    } else if (options.columns === false) {
      throw new CsvError(
        "CSV_INVALID_OPTION_GROUP_COLUMNS_BY_NAME",
        [
          "Invalid option group_columns_by_name:",
          "the `columns` mode must be activated."
        ],
        options
      );
    }
    if (options.comment === void 0 || options.comment === null || options.comment === false || options.comment === "") {
      options.comment = null;
    } else {
      if (typeof options.comment === "string") {
        options.comment = Buffer.from(options.comment, options.encoding);
      }
      if (!Buffer.isBuffer(options.comment)) {
        throw new CsvError(
          "CSV_INVALID_OPTION_COMMENT",
          [
            "Invalid option comment:",
            "comment must be a buffer or a string,",
            `got ${JSON.stringify(options.comment)}`
          ],
          options
        );
      }
    }
    if (options.comment_no_infix === void 0 || options.comment_no_infix === null || options.comment_no_infix === false) {
      options.comment_no_infix = false;
    } else if (options.comment_no_infix !== true) {
      throw new CsvError(
        "CSV_INVALID_OPTION_COMMENT",
        [
          "Invalid option comment_no_infix:",
          "value must be a boolean,",
          `got ${JSON.stringify(options.comment_no_infix)}`
        ],
        options
      );
    }
    const delimiter_json = JSON.stringify(options.delimiter);
    if (!Array.isArray(options.delimiter))
      options.delimiter = [options.delimiter];
    if (options.delimiter.length === 0) {
      throw new CsvError(
        "CSV_INVALID_OPTION_DELIMITER",
        [
          "Invalid option delimiter:",
          "delimiter must be a non empty string or buffer or array of string|buffer,",
          `got ${delimiter_json}`
        ],
        options
      );
    }
    options.delimiter = options.delimiter.map(function(delimiter) {
      if (delimiter === void 0 || delimiter === null || delimiter === false) {
        return Buffer.from(",", options.encoding);
      }
      if (typeof delimiter === "string") {
        delimiter = Buffer.from(delimiter, options.encoding);
      }
      if (!Buffer.isBuffer(delimiter) || delimiter.length === 0) {
        throw new CsvError(
          "CSV_INVALID_OPTION_DELIMITER",
          [
            "Invalid option delimiter:",
            "delimiter must be a non empty string or buffer or array of string|buffer,",
            `got ${delimiter_json}`
          ],
          options
        );
      }
      return delimiter;
    });
    if (options.escape === void 0 || options.escape === true) {
      options.escape = Buffer.from('"', options.encoding);
    } else if (typeof options.escape === "string") {
      options.escape = Buffer.from(options.escape, options.encoding);
    } else if (options.escape === null || options.escape === false) {
      options.escape = null;
    }
    if (options.escape !== null) {
      if (!Buffer.isBuffer(options.escape)) {
        throw new Error(
          `Invalid Option: escape must be a buffer, a string or a boolean, got ${JSON.stringify(options.escape)}`
        );
      }
    }
    if (options.from === void 0 || options.from === null) {
      options.from = 1;
    } else {
      if (typeof options.from === "string" && /\d+/.test(options.from)) {
        options.from = parseInt(options.from);
      }
      if (Number.isInteger(options.from)) {
        if (options.from < 0) {
          throw new Error(
            `Invalid Option: from must be a positive integer, got ${JSON.stringify(opts.from)}`
          );
        }
      } else {
        throw new Error(
          `Invalid Option: from must be an integer, got ${JSON.stringify(options.from)}`
        );
      }
    }
    if (options.from_line === void 0 || options.from_line === null) {
      options.from_line = 1;
    } else {
      if (typeof options.from_line === "string" && /\d+/.test(options.from_line)) {
        options.from_line = parseInt(options.from_line);
      }
      if (Number.isInteger(options.from_line)) {
        if (options.from_line <= 0) {
          throw new Error(
            `Invalid Option: from_line must be a positive integer greater than 0, got ${JSON.stringify(opts.from_line)}`
          );
        }
      } else {
        throw new Error(
          `Invalid Option: from_line must be an integer, got ${JSON.stringify(opts.from_line)}`
        );
      }
    }
    if (options.ignore_last_delimiters === void 0 || options.ignore_last_delimiters === null) {
      options.ignore_last_delimiters = false;
    } else if (typeof options.ignore_last_delimiters === "number") {
      options.ignore_last_delimiters = Math.floor(options.ignore_last_delimiters);
      if (options.ignore_last_delimiters === 0) {
        options.ignore_last_delimiters = false;
      }
    } else if (typeof options.ignore_last_delimiters !== "boolean") {
      throw new CsvError(
        "CSV_INVALID_OPTION_IGNORE_LAST_DELIMITERS",
        [
          "Invalid option `ignore_last_delimiters`:",
          "the value must be a boolean value or an integer,",
          `got ${JSON.stringify(options.ignore_last_delimiters)}`
        ],
        options
      );
    }
    if (options.ignore_last_delimiters === true && options.columns === false) {
      throw new CsvError(
        "CSV_IGNORE_LAST_DELIMITERS_REQUIRES_COLUMNS",
        [
          "The option `ignore_last_delimiters`",
          "requires the activation of the `columns` option"
        ],
        options
      );
    }
    if (options.info === void 0 || options.info === null || options.info === false) {
      options.info = false;
    } else if (options.info !== true) {
      throw new Error(
        `Invalid Option: info must be true, got ${JSON.stringify(options.info)}`
      );
    }
    if (options.max_record_size === void 0 || options.max_record_size === null || options.max_record_size === false) {
      options.max_record_size = 0;
    } else if (Number.isInteger(options.max_record_size) && options.max_record_size >= 0) {
    } else if (typeof options.max_record_size === "string" && /\d+/.test(options.max_record_size)) {
      options.max_record_size = parseInt(options.max_record_size);
    } else {
      throw new Error(
        `Invalid Option: max_record_size must be a positive integer, got ${JSON.stringify(options.max_record_size)}`
      );
    }
    if (options.objname === void 0 || options.objname === null || options.objname === false) {
      options.objname = void 0;
    } else if (Buffer.isBuffer(options.objname)) {
      if (options.objname.length === 0) {
        throw new Error(`Invalid Option: objname must be a non empty buffer`);
      }
      if (options.encoding === null) {
      } else {
        options.objname = options.objname.toString(options.encoding);
      }
    } else if (typeof options.objname === "string") {
      if (options.objname.length === 0) {
        throw new Error(`Invalid Option: objname must be a non empty string`);
      }
    } else if (typeof options.objname === "number") {
    } else {
      throw new Error(
        `Invalid Option: objname must be a string or a buffer, got ${options.objname}`
      );
    }
    if (options.objname !== void 0) {
      if (typeof options.objname === "number") {
        if (options.columns !== false) {
          throw Error(
            "Invalid Option: objname index cannot be combined with columns or be defined as a field"
          );
        }
      } else {
        if (options.columns === false) {
          throw Error(
            "Invalid Option: objname field must be combined with columns or be defined as an index"
          );
        }
      }
    }
    if (options.on_record === void 0 || options.on_record === null) {
      options.on_record = void 0;
    } else if (typeof options.on_record !== "function") {
      throw new CsvError(
        "CSV_INVALID_OPTION_ON_RECORD",
        [
          "Invalid option `on_record`:",
          "expect a function,",
          `got ${JSON.stringify(options.on_record)}`
        ],
        options
      );
    }
    if (options.on_skip !== void 0 && options.on_skip !== null && typeof options.on_skip !== "function") {
      throw new Error(
        `Invalid Option: on_skip must be a function, got ${JSON.stringify(options.on_skip)}`
      );
    }
    if (options.quote === null || options.quote === false || options.quote === "") {
      options.quote = null;
    } else {
      if (options.quote === void 0 || options.quote === true) {
        options.quote = Buffer.from('"', options.encoding);
      } else if (typeof options.quote === "string") {
        options.quote = Buffer.from(options.quote, options.encoding);
      }
      if (!Buffer.isBuffer(options.quote)) {
        throw new Error(
          `Invalid Option: quote must be a buffer or a string, got ${JSON.stringify(options.quote)}`
        );
      }
    }
    if (options.raw === void 0 || options.raw === null || options.raw === false) {
      options.raw = false;
    } else if (options.raw !== true) {
      throw new Error(
        `Invalid Option: raw must be true, got ${JSON.stringify(options.raw)}`
      );
    }
    if (options.record_delimiter === void 0) {
      options.record_delimiter = [];
    } else if (typeof options.record_delimiter === "string" || Buffer.isBuffer(options.record_delimiter)) {
      if (options.record_delimiter.length === 0) {
        throw new CsvError(
          "CSV_INVALID_OPTION_RECORD_DELIMITER",
          [
            "Invalid option `record_delimiter`:",
            "value must be a non empty string or buffer,",
            `got ${JSON.stringify(options.record_delimiter)}`
          ],
          options
        );
      }
      options.record_delimiter = [options.record_delimiter];
    } else if (!Array.isArray(options.record_delimiter)) {
      throw new CsvError(
        "CSV_INVALID_OPTION_RECORD_DELIMITER",
        [
          "Invalid option `record_delimiter`:",
          "value must be a string, a buffer or array of string|buffer,",
          `got ${JSON.stringify(options.record_delimiter)}`
        ],
        options
      );
    }
    options.record_delimiter = options.record_delimiter.map(function(rd, i) {
      if (typeof rd !== "string" && !Buffer.isBuffer(rd)) {
        throw new CsvError(
          "CSV_INVALID_OPTION_RECORD_DELIMITER",
          [
            "Invalid option `record_delimiter`:",
            "value must be a string, a buffer or array of string|buffer",
            `at index ${i},`,
            `got ${JSON.stringify(rd)}`
          ],
          options
        );
      } else if (rd.length === 0) {
        throw new CsvError(
          "CSV_INVALID_OPTION_RECORD_DELIMITER",
          [
            "Invalid option `record_delimiter`:",
            "value must be a non empty string or buffer",
            `at index ${i},`,
            `got ${JSON.stringify(rd)}`
          ],
          options
        );
      }
      if (typeof rd === "string") {
        rd = Buffer.from(rd, options.encoding);
      }
      return rd;
    });
    if (typeof options.relax_column_count === "boolean") {
    } else if (options.relax_column_count === void 0 || options.relax_column_count === null) {
      options.relax_column_count = false;
    } else {
      throw new Error(
        `Invalid Option: relax_column_count must be a boolean, got ${JSON.stringify(options.relax_column_count)}`
      );
    }
    if (typeof options.relax_column_count_less === "boolean") {
    } else if (options.relax_column_count_less === void 0 || options.relax_column_count_less === null) {
      options.relax_column_count_less = false;
    } else {
      throw new Error(
        `Invalid Option: relax_column_count_less must be a boolean, got ${JSON.stringify(options.relax_column_count_less)}`
      );
    }
    if (typeof options.relax_column_count_more === "boolean") {
    } else if (options.relax_column_count_more === void 0 || options.relax_column_count_more === null) {
      options.relax_column_count_more = false;
    } else {
      throw new Error(
        `Invalid Option: relax_column_count_more must be a boolean, got ${JSON.stringify(options.relax_column_count_more)}`
      );
    }
    if (typeof options.relax_quotes === "boolean") {
    } else if (options.relax_quotes === void 0 || options.relax_quotes === null) {
      options.relax_quotes = false;
    } else {
      throw new Error(
        `Invalid Option: relax_quotes must be a boolean, got ${JSON.stringify(options.relax_quotes)}`
      );
    }
    if (typeof options.skip_empty_lines === "boolean") {
    } else if (options.skip_empty_lines === void 0 || options.skip_empty_lines === null) {
      options.skip_empty_lines = false;
    } else {
      throw new Error(
        `Invalid Option: skip_empty_lines must be a boolean, got ${JSON.stringify(options.skip_empty_lines)}`
      );
    }
    if (typeof options.skip_records_with_empty_values === "boolean") {
    } else if (options.skip_records_with_empty_values === void 0 || options.skip_records_with_empty_values === null) {
      options.skip_records_with_empty_values = false;
    } else {
      throw new Error(
        `Invalid Option: skip_records_with_empty_values must be a boolean, got ${JSON.stringify(options.skip_records_with_empty_values)}`
      );
    }
    if (typeof options.skip_records_with_error === "boolean") {
    } else if (options.skip_records_with_error === void 0 || options.skip_records_with_error === null) {
      options.skip_records_with_error = false;
    } else {
      throw new Error(
        `Invalid Option: skip_records_with_error must be a boolean, got ${JSON.stringify(options.skip_records_with_error)}`
      );
    }
    if (options.rtrim === void 0 || options.rtrim === null || options.rtrim === false) {
      options.rtrim = false;
    } else if (options.rtrim !== true) {
      throw new Error(
        `Invalid Option: rtrim must be a boolean, got ${JSON.stringify(options.rtrim)}`
      );
    }
    if (options.ltrim === void 0 || options.ltrim === null || options.ltrim === false) {
      options.ltrim = false;
    } else if (options.ltrim !== true) {
      throw new Error(
        `Invalid Option: ltrim must be a boolean, got ${JSON.stringify(options.ltrim)}`
      );
    }
    if (options.trim === void 0 || options.trim === null || options.trim === false) {
      options.trim = false;
    } else if (options.trim !== true) {
      throw new Error(
        `Invalid Option: trim must be a boolean, got ${JSON.stringify(options.trim)}`
      );
    }
    if (options.trim === true && opts.ltrim !== false) {
      options.ltrim = true;
    } else if (options.ltrim !== true) {
      options.ltrim = false;
    }
    if (options.trim === true && opts.rtrim !== false) {
      options.rtrim = true;
    } else if (options.rtrim !== true) {
      options.rtrim = false;
    }
    if (options.to === void 0 || options.to === null) {
      options.to = -1;
    } else {
      if (typeof options.to === "string" && /\d+/.test(options.to)) {
        options.to = parseInt(options.to);
      }
      if (Number.isInteger(options.to)) {
        if (options.to <= 0) {
          throw new Error(
            `Invalid Option: to must be a positive integer greater than 0, got ${JSON.stringify(opts.to)}`
          );
        }
      } else {
        throw new Error(
          `Invalid Option: to must be an integer, got ${JSON.stringify(opts.to)}`
        );
      }
    }
    if (options.to_line === void 0 || options.to_line === null) {
      options.to_line = -1;
    } else {
      if (typeof options.to_line === "string" && /\d+/.test(options.to_line)) {
        options.to_line = parseInt(options.to_line);
      }
      if (Number.isInteger(options.to_line)) {
        if (options.to_line <= 0) {
          throw new Error(
            `Invalid Option: to_line must be a positive integer greater than 0, got ${JSON.stringify(opts.to_line)}`
          );
        }
      } else {
        throw new Error(
          `Invalid Option: to_line must be an integer, got ${JSON.stringify(opts.to_line)}`
        );
      }
    }
    return options;
  };

  // node_modules/csv-parse/lib/api/index.js
  var isRecordEmpty = function(record) {
    return record.every(
      (field) => field == null || field.toString && field.toString().trim() === ""
    );
  };
  var cr2 = 13;
  var nl2 = 10;
  var boms = {
    // Note, the following are equals:
    // Buffer.from("\ufeff")
    // Buffer.from([239, 187, 191])
    // Buffer.from('EFBBBF', 'hex')
    utf8: Buffer.from([239, 187, 191]),
    // Note, the following are equals:
    // Buffer.from "\ufeff", 'utf16le
    // Buffer.from([255, 254])
    utf16le: Buffer.from([255, 254])
  };
  var transform = function(original_options = {}) {
    const info = {
      bytes: 0,
      comment_lines: 0,
      empty_lines: 0,
      invalid_field_length: 0,
      lines: 1,
      records: 0
    };
    const options = normalize_options(original_options);
    return {
      info,
      original_options,
      options,
      state: init_state(options),
      __needMoreData: function(i, bufLen, end) {
        if (end) return false;
        const { encoding, escape, quote } = this.options;
        const { quoting, needMoreDataSize, recordDelimiterMaxLength } = this.state;
        const numOfCharLeft = bufLen - i - 1;
        const requiredLength = Math.max(
          needMoreDataSize,
          // Skip if the remaining buffer smaller than record delimiter
          // If "record_delimiter" is yet to be discovered:
          // 1. It is equals to `[]` and "recordDelimiterMaxLength" equals `0`
          // 2. We set the length to windows line ending in the current encoding
          // Note, that encoding is known from user or bom discovery at that point
          // recordDelimiterMaxLength,
          recordDelimiterMaxLength === 0 ? Buffer.from("\r\n", encoding).length : recordDelimiterMaxLength,
          // Skip if remaining buffer can be an escaped quote
          quoting ? (escape === null ? 0 : escape.length) + quote.length : 0,
          // Skip if remaining buffer can be record delimiter following the closing quote
          quoting ? quote.length + recordDelimiterMaxLength : 0
        );
        return numOfCharLeft < requiredLength;
      },
      // Central parser implementation
      parse: function(nextBuf, end, push, close) {
        const {
          bom,
          comment_no_infix,
          encoding,
          from_line,
          ltrim,
          max_record_size,
          raw,
          relax_quotes,
          rtrim,
          skip_empty_lines,
          to,
          to_line
        } = this.options;
        let { comment, escape, quote, record_delimiter } = this.options;
        const { bomSkipped, previousBuf, rawBuffer, escapeIsQuote } = this.state;
        let buf;
        if (previousBuf === void 0) {
          if (nextBuf === void 0) {
            close();
            return;
          } else {
            buf = nextBuf;
          }
        } else if (previousBuf !== void 0 && nextBuf === void 0) {
          buf = previousBuf;
        } else {
          buf = Buffer.concat([previousBuf, nextBuf]);
        }
        if (bomSkipped === false) {
          if (bom === false) {
            this.state.bomSkipped = true;
          } else if (buf.length < 3) {
            if (end === false) {
              this.state.previousBuf = buf;
              return;
            }
          } else {
            for (const encoding2 in boms) {
              if (boms[encoding2].compare(buf, 0, boms[encoding2].length) === 0) {
                const bomLength = boms[encoding2].length;
                this.state.bufBytesStart += bomLength;
                buf = buf.slice(bomLength);
                this.options = normalize_options({
                  ...this.original_options,
                  encoding: encoding2
                });
                ({ comment, escape, quote } = this.options);
                break;
              }
            }
            this.state.bomSkipped = true;
          }
        }
        const bufLen = buf.length;
        let pos;
        for (pos = 0; pos < bufLen; pos++) {
          if (this.__needMoreData(pos, bufLen, end)) {
            break;
          }
          if (this.state.wasRowDelimiter === true) {
            this.info.lines++;
            this.state.wasRowDelimiter = false;
          }
          if (to_line !== -1 && this.info.lines > to_line) {
            this.state.stop = true;
            close();
            return;
          }
          if (this.state.quoting === false && record_delimiter.length === 0) {
            const record_delimiterCount = this.__autoDiscoverRecordDelimiter(
              buf,
              pos
            );
            if (record_delimiterCount) {
              record_delimiter = this.options.record_delimiter;
            }
          }
          const chr = buf[pos];
          if (raw === true) {
            rawBuffer.append(chr);
          }
          if ((chr === cr2 || chr === nl2) && this.state.wasRowDelimiter === false) {
            this.state.wasRowDelimiter = true;
          }
          if (this.state.escaping === true) {
            this.state.escaping = false;
          } else {
            if (escape !== null && this.state.quoting === true && this.__isEscape(buf, pos, chr) && pos + escape.length < bufLen) {
              if (escapeIsQuote) {
                if (this.__isQuote(buf, pos + escape.length)) {
                  this.state.escaping = true;
                  pos += escape.length - 1;
                  continue;
                }
              } else {
                this.state.escaping = true;
                pos += escape.length - 1;
                continue;
              }
            }
            if (this.state.commenting === false && this.__isQuote(buf, pos)) {
              if (this.state.quoting === true) {
                const nextChr = buf[pos + quote.length];
                const isNextChrTrimable = rtrim && this.__isCharTrimable(buf, pos + quote.length);
                const isNextChrComment = comment !== null && this.__compareBytes(comment, buf, pos + quote.length, nextChr);
                const isNextChrDelimiter = this.__isDelimiter(
                  buf,
                  pos + quote.length,
                  nextChr
                );
                const isNextChrRecordDelimiter = record_delimiter.length === 0 ? this.__autoDiscoverRecordDelimiter(buf, pos + quote.length) : this.__isRecordDelimiter(nextChr, buf, pos + quote.length);
                if (escape !== null && this.__isEscape(buf, pos, chr) && this.__isQuote(buf, pos + escape.length)) {
                  pos += escape.length - 1;
                } else if (!nextChr || isNextChrDelimiter || isNextChrRecordDelimiter || isNextChrComment || isNextChrTrimable) {
                  this.state.quoting = false;
                  this.state.wasQuoting = true;
                  pos += quote.length - 1;
                  continue;
                } else if (relax_quotes === false) {
                  const err = this.__error(
                    new CsvError(
                      "CSV_INVALID_CLOSING_QUOTE",
                      [
                        "Invalid Closing Quote:",
                        `got "${String.fromCharCode(nextChr)}"`,
                        `at line ${this.info.lines}`,
                        "instead of delimiter, record delimiter, trimable character",
                        "(if activated) or comment"
                      ],
                      this.options,
                      this.__infoField()
                    )
                  );
                  if (err !== void 0) return err;
                } else {
                  this.state.quoting = false;
                  this.state.wasQuoting = true;
                  this.state.field.prepend(quote);
                  pos += quote.length - 1;
                }
              } else {
                if (this.state.field.length !== 0) {
                  if (relax_quotes === false) {
                    const info2 = this.__infoField();
                    const bom2 = Object.keys(boms).map(
                      (b) => boms[b].equals(this.state.field.toString()) ? b : false
                    ).filter(Boolean)[0];
                    const err = this.__error(
                      new CsvError(
                        "INVALID_OPENING_QUOTE",
                        [
                          "Invalid Opening Quote:",
                          `a quote is found on field ${JSON.stringify(info2.column)} at line ${info2.lines}, value is ${JSON.stringify(this.state.field.toString(encoding))}`,
                          bom2 ? `(${bom2} bom)` : void 0
                        ],
                        this.options,
                        info2,
                        {
                          field: this.state.field
                        }
                      )
                    );
                    if (err !== void 0) return err;
                  }
                } else {
                  this.state.quoting = true;
                  pos += quote.length - 1;
                  continue;
                }
              }
            }
            if (this.state.quoting === false) {
              const recordDelimiterLength = this.__isRecordDelimiter(
                chr,
                buf,
                pos
              );
              if (recordDelimiterLength !== 0) {
                const skipCommentLine = this.state.commenting && this.state.wasQuoting === false && this.state.record.length === 0 && this.state.field.length === 0;
                if (skipCommentLine) {
                  this.info.comment_lines++;
                } else {
                  if (this.state.enabled === false && this.info.lines + (this.state.wasRowDelimiter === true ? 1 : 0) >= from_line) {
                    this.state.enabled = true;
                    this.__resetField();
                    this.__resetRecord();
                    pos += recordDelimiterLength - 1;
                    continue;
                  }
                  if (skip_empty_lines === true && this.state.wasQuoting === false && this.state.record.length === 0 && this.state.field.length === 0) {
                    this.info.empty_lines++;
                    pos += recordDelimiterLength - 1;
                    continue;
                  }
                  this.info.bytes = this.state.bufBytesStart + pos;
                  const errField = this.__onField();
                  if (errField !== void 0) return errField;
                  this.info.bytes = this.state.bufBytesStart + pos + recordDelimiterLength;
                  const errRecord = this.__onRecord(push);
                  if (errRecord !== void 0) return errRecord;
                  if (to !== -1 && this.info.records >= to) {
                    this.state.stop = true;
                    close();
                    return;
                  }
                }
                this.state.commenting = false;
                pos += recordDelimiterLength - 1;
                continue;
              }
              if (this.state.commenting) {
                continue;
              }
              if (comment !== null && (comment_no_infix === false || this.state.record.length === 0 && this.state.field.length === 0)) {
                const commentCount = this.__compareBytes(comment, buf, pos, chr);
                if (commentCount !== 0) {
                  this.state.commenting = true;
                  continue;
                }
              }
              const delimiterLength = this.__isDelimiter(buf, pos, chr);
              if (delimiterLength !== 0) {
                this.info.bytes = this.state.bufBytesStart + pos;
                const errField = this.__onField();
                if (errField !== void 0) return errField;
                pos += delimiterLength - 1;
                continue;
              }
            }
          }
          if (this.state.commenting === false) {
            if (max_record_size !== 0 && this.state.record_length + this.state.field.length > max_record_size) {
              return this.__error(
                new CsvError(
                  "CSV_MAX_RECORD_SIZE",
                  [
                    "Max Record Size:",
                    "record exceed the maximum number of tolerated bytes",
                    `of ${max_record_size}`,
                    `at line ${this.info.lines}`
                  ],
                  this.options,
                  this.__infoField()
                )
              );
            }
          }
          const lappend = ltrim === false || this.state.quoting === true || this.state.field.length !== 0 || !this.__isCharTrimable(buf, pos);
          const rappend = rtrim === false || this.state.wasQuoting === false;
          if (lappend === true && rappend === true) {
            this.state.field.append(chr);
          } else if (rtrim === true && !this.__isCharTrimable(buf, pos)) {
            return this.__error(
              new CsvError(
                "CSV_NON_TRIMABLE_CHAR_AFTER_CLOSING_QUOTE",
                [
                  "Invalid Closing Quote:",
                  "found non trimable byte after quote",
                  `at line ${this.info.lines}`
                ],
                this.options,
                this.__infoField()
              )
            );
          } else {
            if (lappend === false) {
              pos += this.__isCharTrimable(buf, pos) - 1;
            }
            continue;
          }
        }
        if (end === true) {
          if (this.state.quoting === true) {
            const err = this.__error(
              new CsvError(
                "CSV_QUOTE_NOT_CLOSED",
                [
                  "Quote Not Closed:",
                  `the parsing is finished with an opening quote at line ${this.info.lines}`
                ],
                this.options,
                this.__infoField()
              )
            );
            if (err !== void 0) return err;
          } else {
            if (this.state.wasQuoting === true || this.state.record.length !== 0 || this.state.field.length !== 0) {
              this.info.bytes = this.state.bufBytesStart + pos;
              const errField = this.__onField();
              if (errField !== void 0) return errField;
              const errRecord = this.__onRecord(push);
              if (errRecord !== void 0) return errRecord;
            } else if (this.state.wasRowDelimiter === true) {
              this.info.empty_lines++;
            } else if (this.state.commenting === true) {
              this.info.comment_lines++;
            }
          }
        } else {
          this.state.bufBytesStart += pos;
          this.state.previousBuf = buf.slice(pos);
        }
        if (this.state.wasRowDelimiter === true) {
          this.info.lines++;
          this.state.wasRowDelimiter = false;
        }
      },
      __onRecord: function(push) {
        const {
          columns,
          group_columns_by_name,
          encoding,
          info: info2,
          from,
          relax_column_count,
          relax_column_count_less,
          relax_column_count_more,
          raw,
          skip_records_with_empty_values
        } = this.options;
        const { enabled, record } = this.state;
        if (enabled === false) {
          return this.__resetRecord();
        }
        const recordLength = record.length;
        if (columns === true) {
          if (skip_records_with_empty_values === true && isRecordEmpty(record)) {
            this.__resetRecord();
            return;
          }
          return this.__firstLineToColumns(record);
        }
        if (columns === false && this.info.records === 0) {
          this.state.expectedRecordLength = recordLength;
        }
        if (recordLength !== this.state.expectedRecordLength) {
          const err = columns === false ? new CsvError(
            "CSV_RECORD_INCONSISTENT_FIELDS_LENGTH",
            [
              "Invalid Record Length:",
              `expect ${this.state.expectedRecordLength},`,
              `got ${recordLength} on line ${this.info.lines}`
            ],
            this.options,
            this.__infoField(),
            {
              record
            }
          ) : new CsvError(
            "CSV_RECORD_INCONSISTENT_COLUMNS",
            [
              "Invalid Record Length:",
              `columns length is ${columns.length},`,
              // rename columns
              `got ${recordLength} on line ${this.info.lines}`
            ],
            this.options,
            this.__infoField(),
            {
              record
            }
          );
          if (relax_column_count === true || relax_column_count_less === true && recordLength < this.state.expectedRecordLength || relax_column_count_more === true && recordLength > this.state.expectedRecordLength) {
            this.info.invalid_field_length++;
            this.state.error = err;
          } else {
            const finalErr = this.__error(err);
            if (finalErr) return finalErr;
          }
        }
        if (skip_records_with_empty_values === true && isRecordEmpty(record)) {
          this.__resetRecord();
          return;
        }
        if (this.state.recordHasError === true) {
          this.__resetRecord();
          this.state.recordHasError = false;
          return;
        }
        this.info.records++;
        if (from === 1 || this.info.records >= from) {
          const { objname } = this.options;
          if (columns !== false) {
            const obj = {};
            for (let i = 0, l = record.length; i < l; i++) {
              if (columns[i] === void 0 || columns[i].disabled) continue;
              if (group_columns_by_name === true && obj[columns[i].name] !== void 0) {
                if (Array.isArray(obj[columns[i].name])) {
                  obj[columns[i].name] = obj[columns[i].name].concat(record[i]);
                } else {
                  obj[columns[i].name] = [obj[columns[i].name], record[i]];
                }
              } else {
                obj[columns[i].name] = record[i];
              }
            }
            if (raw === true || info2 === true) {
              const extRecord = Object.assign(
                { record: obj },
                raw === true ? { raw: this.state.rawBuffer.toString(encoding) } : {},
                info2 === true ? { info: this.__infoRecord() } : {}
              );
              const err = this.__push(
                objname === void 0 ? extRecord : [obj[objname], extRecord],
                push
              );
              if (err) {
                return err;
              }
            } else {
              const err = this.__push(
                objname === void 0 ? obj : [obj[objname], obj],
                push
              );
              if (err) {
                return err;
              }
            }
          } else {
            if (raw === true || info2 === true) {
              const extRecord = Object.assign(
                { record },
                raw === true ? { raw: this.state.rawBuffer.toString(encoding) } : {},
                info2 === true ? { info: this.__infoRecord() } : {}
              );
              const err = this.__push(
                objname === void 0 ? extRecord : [record[objname], extRecord],
                push
              );
              if (err) {
                return err;
              }
            } else {
              const err = this.__push(
                objname === void 0 ? record : [record[objname], record],
                push
              );
              if (err) {
                return err;
              }
            }
          }
        }
        this.__resetRecord();
      },
      __firstLineToColumns: function(record) {
        const { firstLineToHeaders } = this.state;
        try {
          const headers = firstLineToHeaders === void 0 ? record : firstLineToHeaders.call(null, record);
          if (!Array.isArray(headers)) {
            return this.__error(
              new CsvError(
                "CSV_INVALID_COLUMN_MAPPING",
                [
                  "Invalid Column Mapping:",
                  "expect an array from column function,",
                  `got ${JSON.stringify(headers)}`
                ],
                this.options,
                this.__infoField(),
                {
                  headers
                }
              )
            );
          }
          const normalizedHeaders = normalize_columns_array(headers);
          this.state.expectedRecordLength = normalizedHeaders.length;
          this.options.columns = normalizedHeaders;
          this.__resetRecord();
          return;
        } catch (err) {
          return err;
        }
      },
      __resetRecord: function() {
        if (this.options.raw === true) {
          this.state.rawBuffer.reset();
        }
        this.state.error = void 0;
        this.state.record = [];
        this.state.record_length = 0;
      },
      __onField: function() {
        const { cast, encoding, rtrim, max_record_size } = this.options;
        const { enabled, wasQuoting } = this.state;
        if (enabled === false) {
          return this.__resetField();
        }
        let field = this.state.field.toString(encoding);
        if (rtrim === true && wasQuoting === false) {
          field = field.trimRight();
        }
        if (cast === true) {
          const [err, f] = this.__cast(field);
          if (err !== void 0) return err;
          field = f;
        }
        this.state.record.push(field);
        if (max_record_size !== 0 && typeof field === "string") {
          this.state.record_length += field.length;
        }
        this.__resetField();
      },
      __resetField: function() {
        this.state.field.reset();
        this.state.wasQuoting = false;
      },
      __push: function(record, push) {
        const { on_record } = this.options;
        if (on_record !== void 0) {
          const info2 = this.__infoRecord();
          try {
            record = on_record.call(null, record, info2);
          } catch (err) {
            return err;
          }
          if (record === void 0 || record === null) {
            return;
          }
        }
        push(record);
      },
      // Return a tuple with the error and the casted value
      __cast: function(field) {
        const { columns, relax_column_count } = this.options;
        const isColumns = Array.isArray(columns);
        if (isColumns === true && relax_column_count && this.options.columns.length <= this.state.record.length) {
          return [void 0, void 0];
        }
        if (this.state.castField !== null) {
          try {
            const info2 = this.__infoField();
            return [void 0, this.state.castField.call(null, field, info2)];
          } catch (err) {
            return [err];
          }
        }
        if (this.__isFloat(field)) {
          return [void 0, parseFloat(field)];
        } else if (this.options.cast_date !== false) {
          const info2 = this.__infoField();
          return [void 0, this.options.cast_date.call(null, field, info2)];
        }
        return [void 0, field];
      },
      // Helper to test if a character is a space or a line delimiter
      __isCharTrimable: function(buf, pos) {
        const isTrim = (buf2, pos2) => {
          const { timchars } = this.state;
          loop1: for (let i = 0; i < timchars.length; i++) {
            const timchar = timchars[i];
            for (let j = 0; j < timchar.length; j++) {
              if (timchar[j] !== buf2[pos2 + j]) continue loop1;
            }
            return timchar.length;
          }
          return 0;
        };
        return isTrim(buf, pos);
      },
      // Keep it in case we implement the `cast_int` option
      // __isInt(value){
      //   // return Number.isInteger(parseInt(value))
      //   // return !isNaN( parseInt( obj ) );
      //   return /^(\-|\+)?[1-9][0-9]*$/.test(value)
      // }
      __isFloat: function(value) {
        return value - parseFloat(value) + 1 >= 0;
      },
      __compareBytes: function(sourceBuf, targetBuf, targetPos, firstByte) {
        if (sourceBuf[0] !== firstByte) return 0;
        const sourceLength = sourceBuf.length;
        for (let i = 1; i < sourceLength; i++) {
          if (sourceBuf[i] !== targetBuf[targetPos + i]) return 0;
        }
        return sourceLength;
      },
      __isDelimiter: function(buf, pos, chr) {
        const { delimiter, ignore_last_delimiters } = this.options;
        if (ignore_last_delimiters === true && this.state.record.length === this.options.columns.length - 1) {
          return 0;
        } else if (ignore_last_delimiters !== false && typeof ignore_last_delimiters === "number" && this.state.record.length === ignore_last_delimiters - 1) {
          return 0;
        }
        loop1: for (let i = 0; i < delimiter.length; i++) {
          const del = delimiter[i];
          if (del[0] === chr) {
            for (let j = 1; j < del.length; j++) {
              if (del[j] !== buf[pos + j]) continue loop1;
            }
            return del.length;
          }
        }
        return 0;
      },
      __isRecordDelimiter: function(chr, buf, pos) {
        const { record_delimiter } = this.options;
        const recordDelimiterLength = record_delimiter.length;
        loop1: for (let i = 0; i < recordDelimiterLength; i++) {
          const rd = record_delimiter[i];
          const rdLength = rd.length;
          if (rd[0] !== chr) {
            continue;
          }
          for (let j = 1; j < rdLength; j++) {
            if (rd[j] !== buf[pos + j]) {
              continue loop1;
            }
          }
          return rd.length;
        }
        return 0;
      },
      __isEscape: function(buf, pos, chr) {
        const { escape } = this.options;
        if (escape === null) return false;
        const l = escape.length;
        if (escape[0] === chr) {
          for (let i = 0; i < l; i++) {
            if (escape[i] !== buf[pos + i]) {
              return false;
            }
          }
          return true;
        }
        return false;
      },
      __isQuote: function(buf, pos) {
        const { quote } = this.options;
        if (quote === null) return false;
        const l = quote.length;
        for (let i = 0; i < l; i++) {
          if (quote[i] !== buf[pos + i]) {
            return false;
          }
        }
        return true;
      },
      __autoDiscoverRecordDelimiter: function(buf, pos) {
        const { encoding } = this.options;
        const rds = [
          // Important, the windows line ending must be before mac os 9
          Buffer.from("\r\n", encoding),
          Buffer.from("\n", encoding),
          Buffer.from("\r", encoding)
        ];
        loop: for (let i = 0; i < rds.length; i++) {
          const l = rds[i].length;
          for (let j = 0; j < l; j++) {
            if (rds[i][j] !== buf[pos + j]) {
              continue loop;
            }
          }
          this.options.record_delimiter.push(rds[i]);
          this.state.recordDelimiterMaxLength = rds[i].length;
          return rds[i].length;
        }
        return 0;
      },
      __error: function(msg) {
        const { encoding, raw, skip_records_with_error } = this.options;
        const err = typeof msg === "string" ? new Error(msg) : msg;
        if (skip_records_with_error) {
          this.state.recordHasError = true;
          if (this.options.on_skip !== void 0) {
            this.options.on_skip(
              err,
              raw ? this.state.rawBuffer.toString(encoding) : void 0
            );
          }
          return void 0;
        } else {
          return err;
        }
      },
      __infoDataSet: function() {
        return {
          ...this.info,
          columns: this.options.columns
        };
      },
      __infoRecord: function() {
        const { columns, raw, encoding } = this.options;
        return {
          ...this.__infoDataSet(),
          error: this.state.error,
          header: columns === true,
          index: this.state.record.length,
          raw: raw ? this.state.rawBuffer.toString(encoding) : void 0
        };
      },
      __infoField: function() {
        const { columns } = this.options;
        const isColumns = Array.isArray(columns);
        return {
          ...this.__infoRecord(),
          column: isColumns === true ? columns.length > this.state.record.length ? columns[this.state.record.length].name : null : this.state.record.length,
          quoting: this.state.wasQuoting
        };
      }
    };
  };

  // node_modules/csv-parse/lib/sync.js
  var parse = function(data, opts = {}) {
    if (typeof data === "string") {
      data = Buffer.from(data);
    }
    const records = opts && opts.objname ? {} : [];
    const parser = transform(opts);
    const push = (record) => {
      if (parser.options.objname === void 0) records.push(record);
      else {
        records[record[0]] = record[1];
      }
    };
    const close = () => {
    };
    const err1 = parser.parse(data, false, push, close);
    if (err1 !== void 0) throw err1;
    const err2 = parser.parse(void 0, true, push, close);
    if (err2 !== void 0) throw err2;
    return records;
  };

  // rules/services/branches.js
  var BTECH_BRANCHES = ["CSE", "CSAI", "CSAM", "CSD", "CSEcon", "CSB", "CSSS", "ECE", "EVE"];
  var MTECH_BRANCHES = [
    "CSE",
    "CSE specialization in AI",
    "CSE Research",
    "ECE",
    "ECE specialization in VLSI and Embedded systems",
    "ECE specialization in Communication",
    "ECE specialization in Machine Learning",
    "Computational Biology"
  ];
  var BRANCHES_BY_PROGRAM = { BTech: BTECH_BRANCHES, MTech: MTECH_BRANCHES };
  var normBranch = (v) => String(v ?? "").trim().replace(/\s+/g, " ").toLowerCase();
  function canonicalBranch(value, program) {
    const want = normBranch(value);
    const lists = program ? [BRANCHES_BY_PROGRAM[program] || []] : [BTECH_BRANCHES, MTECH_BRANCHES];
    for (const list of lists) {
      const hit = list.find((b) => normBranch(b) === want);
      if (hit) return hit;
    }
    return null;
  }

  // rules/services/admin.service.js
  var STUDENT_FIELDS = [
    "name",
    "email",
    "batch",
    "program",
    "branch",
    "cgpa",
    "backlogs",
    "eligible_for_placement",
    "ineligibility_reason",
    "ineligibility_comment",
    "tenth_percent",
    "twelfth_percent",
    "btech_cgpa",
    "is_disabled",
    "eligible_6m_intern"
  ];
  var normalizeBoolean = (value) => {
    if (typeof value === "boolean") return value;
    if (["true", "1", "yes", "on"].includes(String(value).toLowerCase())) return true;
    if (["false", "0", "no", "off"].includes(String(value).toLowerCase())) return false;
    return null;
  };
  var buildStudentUpdate = (fields) => {
    const normalizedFields = { ...fields };
    if (normalizedFields.eligible_for_placement !== void 0) {
      const eligible = normalizeBoolean(normalizedFields.eligible_for_placement);
      if (eligible === null) throw new Error("eligible_for_placement must be true or false");
      normalizedFields.eligible_for_placement = eligible;
      if (eligible && normalizedFields.ineligibility_reason === void 0) {
        normalizedFields.ineligibility_reason = null;
        normalizedFields.ineligibility_comment = null;
      } else if (!eligible && normalizedFields.ineligibility_reason === void 0) {
        normalizedFields.ineligibility_reason = "Other";
      }
    }
    for (const flagField of ["is_disabled", "eligible_6m_intern"]) {
      if (normalizedFields[flagField] === void 0 || normalizedFields[flagField] === "") continue;
      const v = normalizeBoolean(normalizedFields[flagField]);
      if (v === null) throw new Error(`${flagField} must be true or false`);
      normalizedFields[flagField] = v ? 1 : 0;
    }
    for (const [field, max] of [["tenth_percent", 100], ["twelfth_percent", 100], ["btech_cgpa", 10]]) {
      const raw = normalizedFields[field];
      if (raw === void 0 || raw === null || String(raw).trim() === "") continue;
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0 || n > max) throw new Error(`${field} must be between 0 and ${max}`);
    }
    const updates = [];
    const values = [];
    for (const field of STUDENT_FIELDS) {
      if (normalizedFields[field] === void 0) continue;
      let value = normalizedFields[field];
      if (typeof value === "string") value = value.trim();
      if (field === "email") value = String(value).toLowerCase();
      if (field === "branch") {
        const exact = canonicalBranch(value);
        if (!exact) throw new Error(`Invalid branch: ${value}`);
        value = exact;
      }
      if (["batch", "backlogs"].includes(field)) value = Number(value);
      if (["cgpa", "tenth_percent", "twelfth_percent", "btech_cgpa"].includes(field) && value !== "" && value !== null) value = Number(value);
      updates.push(`${field} = ?`);
      values.push(value === "" ? null : value);
    }
    if (!updates.length) throw new Error("At least one student field is required");
    return { updates, values };
  };
  var searchStudents = async ({ query = "", page = 1, limit = 50 } = {}) => {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
    const like = `%${String(query).trim()}%`;
    const where = query ? "WHERE roll_number ILIKE ? OR name ILIKE ? OR email ILIKE ?" : "";
    const params = query ? [like, like, like] : [];
    const [[count]] = await db_default.execute(
      `SELECT COUNT(*) AS total FROM students ${where}`,
      params
    );
    const [students] = await db_default.execute(
      `SELECT id, roll_number, name, email, batch, program, branch, cgpa,
      backlogs, eligible_for_placement, ineligibility_reason,
      ineligibility_comment, banned, ban_reason, created_at, updated_at,
      tenth_percent, twelfth_percent, btech_cgpa, is_disabled, eligible_6m_intern
     FROM students ${where} ORDER BY roll_number ASC LIMIT ? OFFSET ?`,
      [...params, safeLimit, (safePage - 1) * safeLimit]
    );
    return { students, total: count.total, page: safePage, limit: safeLimit };
  };
  var updateStudent = async (identifier, fields) => {
    const { updates, values } = buildStudentUpdate(fields);
    const connection = await db_default.getConnection();
    try {
      await connection.beginTransaction();
      const [existing] = await connection.execute(
        "SELECT id, email FROM students WHERE id::text = ? OR lower(roll_number) = lower(?) LIMIT 1",
        [identifier, identifier]
      );
      if (!existing.length) throw new Error("Student not found");
      const student = existing[0];
      if (fields.branch !== void 0 || fields.program !== void 0) {
        const [cur] = await connection.execute("SELECT program, branch FROM students WHERE id = ?", [student.id]);
        const program = String(fields.program ?? cur[0].program).trim();
        const branch = String(fields.branch ?? cur[0].branch);
        if (!canonicalBranch(branch, program)) {
          throw new Error(`Branch "${branch}" is not a ${program} branch. Allowed: ${(BRANCHES_BY_PROGRAM[program] || []).join(", ")}`);
        }
      }
      await connection.execute(
        `UPDATE students SET ${updates.join(", ")} WHERE id = ?`,
        [...values, student.id]
      );
      if (fields.email !== void 0) {
        await connection.execute("UPDATE users SET email = ? WHERE lower(email) = lower(?)", [
          String(fields.email).trim().toLowerCase(),
          student.email
        ]);
      }
      await connection.commit();
      const [updated] = await connection.execute("SELECT * FROM students WHERE id = ?", [student.id]);
      return updated[0];
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  };
  var bulkUpdateStudents = async (records) => {
    if (!records.length) throw new Error("No students were provided");
    const results = [];
    const errors = [];
    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      if (!String(row.roll_number || "").trim()) {
        errors.push({ rowNumber: i + 2, errors: ["Roll number is required"] });
        continue;
      }
      try {
        const { roll_number: roll_number2, ...fields } = row;
        results.push(await updateStudent(roll_number2.trim(), fields));
      } catch (error) {
        errors.push({ rowNumber: i + 2, roll_number, errors: [error.message] });
      }
    }
    return { success: errors.length === 0, updated: results.length, total: records.length, students: results, errors };
  };
  var bulkUpdateStudentsFromCSV = async (buffer) => {
    const records = parse(buffer.toString("utf8"), { columns: true, skip_empty_lines: true, trim: true });
    return bulkUpdateStudents(records);
  };
  var setStudentBan = async (identifier, banned, reason = null) => {
    if (banned && !String(reason || "").trim()) {
      throw new Error("A reason is required when banning a student");
    }
    const [students] = await db_default.execute(
      "SELECT id FROM students WHERE id::text = ? OR lower(roll_number) = lower(?) LIMIT 1",
      [identifier, identifier]
    );
    if (!students.length) throw new Error("Student not found");
    const values = banned ? [true, reason?.trim() || null, false, "Ban", reason?.trim() || null, students[0].id] : [false, null, true, null, null, students[0].id];
    await db_default.execute(
      `UPDATE students SET banned = ?, ban_reason = ?, eligible_for_placement = ?,
      ineligibility_reason = ?, ineligibility_comment = ? WHERE id = ?`,
      values
    );
    const [updated] = await db_default.execute("SELECT * FROM students WHERE id = ?", [students[0].id]);
    return updated[0];
  };
  var createAdmin = async (email, password) => {
    const [existingUsers] = await db_default.execute(
      "SELECT id FROM users WHERE lower(email) = lower(?)",
      [email]
    );
    if (existingUsers.length > 0) {
      throw new Error("Email already exists");
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await db_default.execute(
      "INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?) RETURNING id",
      [email, passwordHash, "admin"]
    );
    return {
      id: result.insertId,
      email,
      role: "admin"
    };
  };
  var getAdmins = async () => {
    const [admins] = await db_default.execute(
      `SELECT id, email, role, created_at, activated_at
     FROM users
     WHERE role IN ('admin', 'super_admin')
     ORDER BY array_position(ARRAY['student','scp','placecom','admin','super_admin'], role) DESC, email ASC`
    );
    return admins;
  };
  var getStudentsForRoleManagement = async () => {
    const [users] = await db_default.execute(
      `
    SELECT
      id,
      email,
      role,
      activated_at,
      created_at
    FROM users
    WHERE role IN ('student', 'placecom', 'scp')
    ORDER BY email ASC
    `
    );
    return users;
  };
  var updateStudentRole = async (userId, role) => {
    const allowedRoles = [
      "student",
      "placecom",
      "scp"
    ];
    if (!allowedRoles.includes(role)) {
      throw new Error("Invalid student role");
    }
    const [users] = await db_default.execute(
      `
    SELECT
      id,
      email,
      role
    FROM users
    WHERE id = ?
    LIMIT 1
    `,
      [userId]
    );
    if (users.length === 0) {
      throw new Error("User not found");
    }
    const user = users[0];
    if (!["student", "placecom", "scp"].includes(
      user.role
    )) {
      throw new Error(
        "Only student, PlaceCom and SCP accounts can be modified"
      );
    }
    await db_default.execute(
      `
    UPDATE users
    SET role = ?
    WHERE id = ?
    `,
      [role, userId]
    );
    return {
      id: user.id,
      email: user.email,
      previous_role: user.role,
      role
    };
  };
  var loadStudentForDelete = async (identifier) => {
    const [rows] = await db_default.execute(
      "SELECT id, roll_number, name, email FROM students WHERE id::text = ? OR lower(roll_number) = lower(?) LIMIT 1",
      [identifier, identifier]
    );
    if (!rows.length) throw new Error("Student not found");
    return rows[0];
  };
  var getStudentDeleteImpact = async (identifier) => {
    const student = await loadStudentForDelete(identifier);
    const one = async (sql) => Number((await db_default.execute(sql, [student.id]))[0][0].n);
    return {
      student,
      applications: await one("SELECT COUNT(*) AS n FROM applications WHERE student_id = ?"),
      offers: await one("SELECT COUNT(*) AS n FROM offers WHERE student_id = ?"),
      acceptedOffers: await one("SELECT COUNT(*) AS n FROM offers WHERE student_id = ? AND status = 'accepted'"),
      resumes: await one("SELECT COUNT(*) AS n FROM resumes WHERE student_id = ?"),
      duties: await one("SELECT COUNT(*) AS n FROM duties WHERE assigned_to_student_id = ?")
    };
  };
  var deleteStudent = async (identifier, actor2 = {}) => {
    const student = await loadStudentForDelete(identifier);
    let actorEmail = actor2.email || null;
    if (!actorEmail && actor2.userId) {
      const [u] = await db_default.execute("SELECT email FROM users WHERE id = ? LIMIT 1", [actor2.userId]);
      actorEmail = u[0]?.email || null;
    }
    const [resumes] = await db_default.execute("SELECT stored_name FROM resumes WHERE student_id = ?", [student.id]);
    const conn = await db_default.getConnection();
    try {
      await conn.beginTransaction();
      const id = student.id;
      await conn.execute("DELETE FROM penalty_debarred_jobs WHERE case_id IN (SELECT id FROM penalty_cases WHERE student_id = ?)", [id]);
      await conn.execute("DELETE FROM penalty_events WHERE case_id IN (SELECT id FROM penalty_cases WHERE student_id = ?)", [id]);
      await conn.execute("DELETE FROM penalty_cases WHERE student_id = ?", [id]);
      await conn.execute("DELETE FROM application_rounds WHERE application_id IN (SELECT id FROM applications WHERE student_id = ?)", [id]);
      await conn.execute("DELETE FROM offers WHERE student_id = ?", [id]);
      await conn.execute("DELETE FROM attendance_attempts WHERE student_id = ?", [id]);
      await conn.execute("DELETE FROM placement_notifications WHERE student_id = ?", [id]);
      await conn.execute("DELETE FROM applications WHERE student_id = ?", [id]);
      await conn.execute("DELETE FROM resumes WHERE student_id = ?", [id]);
      await conn.execute("DELETE FROM students WHERE id = ?", [id]);
      await conn.execute(
        `INSERT INTO placement_audit_log (id, actor_email, action, entity, entity_id, detail, created_at)
       VALUES (gen_random_uuid()::text, ?, 'student.delete', 'student', ?, ?, timezone('UTC', statement_timestamp()))`,
        [actorEmail || null, String(id), JSON.stringify({ roll: student.roll_number, name: student.name, email: student.email })]
      );
      await conn.execute("DELETE FROM users WHERE lower(email) = lower(?)", [student.email]);
      await conn.commit();
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
    const dir = path.resolve(process.env.STORAGE_DIR || "./storage", "resumes");
    for (const r of resumes) {
      try {
        fs.unlinkSync(path.join(dir, path.basename(r.stored_name)));
      } catch {
      }
    }
    return student;
  };

  // rules/controllers/admin.controller.js
  var createAdminController = async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: "Email and password are required"
        });
      }
      const admin = await createAdmin(
        email,
        password
      );
      return res.status(201).json({
        success: true,
        message: "Admin created successfully",
        data: admin
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message || "Failed to create admin"
      });
    }
  };
  var getAdminsController = async (req, res) => {
    try {
      const admins = await getAdmins();
      return res.status(200).json({ success: true, data: admins });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message || "Failed to fetch administrators"
      });
    }
  };
  var getStudentsForRoleManagementController = async (req, res) => {
    try {
      const students = await getStudentsForRoleManagement();
      return res.status(200).json({
        success: true,
        data: students
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message || "Failed to fetch students"
      });
    }
  };
  var updateStudentRoleController = async (req, res) => {
    try {
      const { id } = req.params;
      const { role } = req.body;
      if (!role) {
        return res.status(400).json({
          success: false,
          message: "Role is required"
        });
      }
      const result = await updateStudentRole(
        id,
        role
      );
      return res.status(200).json({
        success: true,
        message: "Student role updated successfully",
        data: result
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message || "Failed to update student role"
      });
    }
  };
  var searchStudentsController = async (req, res) => {
    try {
      const data = await searchStudents(req.query);
      return res.status(200).json({ success: true, data });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message || "Failed to fetch students" });
    }
  };
  var updateStudentController = async (req, res) => {
    try {
      const student = await updateStudent(req.params.id, req.body || {});
      return res.status(200).json({ success: true, message: "Student updated successfully", data: student });
    } catch (error) {
      return res.status(error.message === "Student not found" ? 404 : 400).json({
        success: false,
        message: error.message || "Failed to update student"
      });
    }
  };
  var bulkUpdateStudentsController = async (req, res) => {
    try {
      if (!req.file || !req.file.mimetype.includes("csv") && !isTableName(req.file.originalname)) {
        return res.status(400).json({ success: false, message: "A CSV or Excel (.xlsx) file is required" });
      }
      const result = await bulkUpdateStudentsFromCSV(toCsvBuffer(req.file.buffer, req.file.originalname));
      return res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message || "Failed to update students" });
    }
  };
  var banStudentController = async (req, res) => {
    try {
      if (!String(req.body?.reason || "").trim()) {
        return res.status(400).json({ success: false, message: "A reason is required when banning a student" });
      }
      const student = await setStudentBan(req.params.id, true, req.body?.reason);
      return res.status(200).json({ success: true, message: "Student banned successfully", data: student });
    } catch (error) {
      return res.status(error.message === "Student not found" ? 404 : 400).json({ success: false, message: error.message });
    }
  };
  var unbanStudentController = async (req, res) => {
    try {
      const student = await setStudentBan(req.params.id, false);
      return res.status(200).json({ success: true, message: "Student unbanned successfully", data: student });
    } catch (error) {
      return res.status(error.message === "Student not found" ? 404 : 400).json({ success: false, message: error.message });
    }
  };
  var studentDeleteImpactController = async (req, res) => {
    try {
      return res.status(200).json({ success: true, data: await getStudentDeleteImpact(req.params.id) });
    } catch (error) {
      return res.status(error.message === "Student not found" ? 404 : 400).json({ success: false, message: error.message });
    }
  };
  var deleteStudentController = async (req, res) => {
    try {
      const student = await deleteStudent(req.params.id, req.user);
      return res.status(200).json({ success: true, message: `Deleted ${student.name} (${student.roll_number})` });
    } catch (error) {
      return res.status(error.message === "Student not found" ? 404 : 400).json({ success: false, message: error.message });
    }
  };

  // rules/services/email.service.js
  var smtpConfigured = process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASSWORD && process.env.MAIL_FROM;
  var transporter = smtpConfigured ? nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD
    }
  }) : null;
  var sendStudentInvitation = async (email, name, temporaryPassword) => {
    if (!transporter) {
      return false;
    }
    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to: email,
      subject: "Activate your Training & Placement @ IIITD student account",
      text: `Hello ${name},

Your Training & Placement @ IIITD account was created.

Login email: ${email}
Temporary password: ${temporaryPassword}

Sign in at ${clientUrl}/login and change this temporary password to activate your account.

This email was sent by Training & Placement @ IIITD.`
    });
    return true;
  };

  // rules/services/student.service.js
  var ALLOWED_PROGRAMS = [
    "BTech",
    "MTech"
  ];
  var INELIGIBILITY_REASONS = [
    "CGPA < required",
    "Ban",
    "Branch not eligible",
    "Other"
  ];
  var generateTemporaryPassword = () => crypto.randomBytes(18).toString("base64").replaceAll("+", "-").replaceAll("/", "_");
  var parseBoolean = (value) => {
    const normalized = String(value).trim().toLowerCase();
    if (["true", "1", "yes", "on"].includes(
      normalized
    )) {
      return true;
    }
    if (["false", "0", "no", "off"].includes(
      normalized
    )) {
      return false;
    }
    return null;
  };
  var validateStudent = (student, rowNumber) => {
    const errors = [];
    if (!student.roll_number?.trim()) {
      errors.push("Roll number is required");
    }
    if (!student.name?.trim()) {
      errors.push("Name is required");
    }
    if (!student.email?.trim()) {
      errors.push("Email is required");
    }
    if (!student.batch?.trim()) {
      errors.push("Batch is required");
    } else {
      const batch = Number(student.batch);
      if (!Number.isInteger(batch) || batch < 2e3 || batch > 2100) {
        errors.push(
          "Batch must be a valid year"
        );
      }
    }
    if (!student.program?.trim()) {
      errors.push("Program is required");
    } else if (!ALLOWED_PROGRAMS.includes(
      student.program.trim()
    )) {
      errors.push(
        `Invalid program: ${student.program}. Allowed values: BTech, MTech`
      );
    }
    if (!student.branch?.trim()) {
      errors.push(
        `Invalid branch: ${student.branch}`
      );
    } else if (!canonicalBranch(student.branch, student.program?.trim())) {
      const list = BRANCHES_BY_PROGRAM[student.program?.trim()];
      errors.push(
        list ? `Invalid branch for ${student.program.trim()}: ${student.branch}. Allowed: ${list.join(", ")}` : `Invalid branch: ${student.branch}`
      );
    }
    const cgpa = Number(student.cgpa);
    if (Number.isNaN(cgpa) || cgpa < 0 || cgpa > 10) {
      errors.push(
        "CGPA must be between 0 and 10"
      );
    }
    const backlogs = Number(
      student.backlogs
    );
    if (!Number.isInteger(backlogs) || backlogs < 0) {
      errors.push(
        "Backlogs must be a non-negative integer"
      );
    }
    const eligible = parseBoolean(
      student.eligible_for_placement
    );
    if (eligible === null) {
      errors.push(
        "eligible_for_placement must be true/false"
      );
    }
    const optional = (key, label, max) => {
      const raw = String(student[key] ?? "").trim();
      if (raw === "") return null;
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0 || n > max) {
        errors.push(`${label} must be between 0 and ${max}`);
        return null;
      }
      return Number(n.toFixed(2));
    };
    const tenthPercent = optional("tenth_percent", "10th marks (%)", 100);
    const twelfthPercent = optional("twelfth_percent", "12th marks (%)", 100);
    const btechCgpa = optional("btech_cgpa", "B.Tech CGPA", 10);
    const optionalFlag = (key, label) => {
      const raw = student[key];
      if (raw === void 0 || raw === null || String(raw).trim() === "") return false;
      const v = parseBoolean(raw);
      if (v === null) errors.push(`${label} must be yes/no`);
      return v === true;
    };
    const isDisabled = optionalFlag("is_disabled", "is_disabled");
    const eligible6m = optionalFlag("eligible_6m_intern", "eligible_6m_intern");
    const suppliedReason = student.ineligibility_reason?.trim();
    const ineligibilityReason = eligible ? null : suppliedReason || "Other";
    if (suppliedReason && !INELIGIBILITY_REASONS.includes(
      suppliedReason
    )) {
      errors.push(
        `Invalid ineligibility reason: ${student.ineligibility_reason}`
      );
    }
    if (eligible && suppliedReason) {
      errors.push(
        "ineligibility_reason must be empty when the student is eligible"
      );
    }
    if (errors.length > 0) {
      return {
        valid: false,
        rowNumber,
        errors
      };
    }
    return {
      valid: true,
      data: {
        roll_number: student.roll_number.trim(),
        name: student.name.trim(),
        email: student.email.trim().toLowerCase(),
        batch: Number(student.batch.trim()),
        program: student.program.trim(),
        branch: canonicalBranch(student.branch, student.program.trim()),
        cgpa: Number(cgpa.toFixed(2)),
        backlogs,
        tenth_percent: tenthPercent,
        twelfth_percent: twelfthPercent,
        btech_cgpa: btechCgpa,
        is_disabled: isDisabled,
        eligible_6m_intern: eligible6m,
        eligible_for_placement: eligible,
        ineligibility_reason: ineligibilityReason,
        ineligibility_comment: eligible ? null : student.ineligibility_comment?.trim() || null
      }
    };
  };
  var getStudentProfile = async (userId) => {
    const [authUsers] = await db_default.execute(
      `
      SELECT
        id,
        email,
        role
      FROM users
      WHERE id = ?
      LIMIT 1
      `,
      [userId]
    );
    if (authUsers.length === 0) {
      throw new Error(
        "User not found"
      );
    }
    const user = authUsers[0];
    const allowedRoles = [
      "student",
      "placecom",
      "scp"
    ];
    if (!allowedRoles.includes(user.role)) {
      throw new Error(
        "Student profile not available for this account"
      );
    }
    const [students] = await db_default.execute(
      `
      SELECT
        id,
        roll_number,
        name,
        email,
        batch,
        program,
        branch,
        cgpa,
        backlogs,
        eligible_for_placement,
        ineligibility_reason,
        ineligibility_comment,
        banned,
        ban_reason,
        tenth_percent,
        twelfth_percent,
        btech_cgpa,
        is_disabled,
        eligible_6m_intern
      FROM students
      WHERE lower(email) = lower(?)
      LIMIT 1
      `,
      [user.email]
    );
    if (students.length === 0) {
      throw new Error(
        "Student profile not found"
      );
    }
    return {
      ...students[0],
      role: user.role
    };
  };
  var importStudents = async (records) => {
    if (!records.length) {
      throw new Error(
        "No students were provided"
      );
    }
    const validStudents = [];
    const errors = [];
    for (let i = 0; i < records.length; i++) {
      const result = validateStudent(
        records[i],
        i + 2
      );
      if (result.valid) {
        validStudents.push({
          ...result.data,
          __rowNumber: records[i].__rowNumber || i + 2
        });
      } else {
        errors.push(result);
      }
    }
    const studentConnection = await db_default.getConnection();
    try {
      await studentConnection.beginTransaction();
      const importedStudents = [];
      const skippedExisting = [];
      for (const student of validStudents) {
        const temporaryPassword = process.env.STUDENT_TEMP_PASSWORD || generateTemporaryPassword();
        const passwordHash = await bcrypt.hash(temporaryPassword, 12);
        const [existingAuthUser] = await studentConnection.execute(
          `
          SELECT id
          FROM users
          WHERE lower(email) = lower(?)
          LIMIT 1
          `,
          [student.email]
        );
        if (existingAuthUser.length > 0) {
          skippedExisting.push({
            rowNumber: student.__rowNumber,
            email: student.email,
            reason: "Student email already exists"
          });
          continue;
        }
        const [existingStudent] = await studentConnection.execute(
          `
          SELECT id
          FROM students
          WHERE lower(email) = lower(?)
             OR lower(roll_number) = lower(?)
          LIMIT 1
          `,
          [
            student.email,
            student.roll_number
          ]
        );
        if (existingStudent.length > 0) {
          skippedExisting.push({
            rowNumber: student.__rowNumber,
            roll_number: student.roll_number,
            email: student.email,
            reason: "Student already exists"
          });
          continue;
        }
        await studentConnection.execute(
          `
        INSERT INTO users
        (
          email,
          password_hash,
          role
        )
        VALUES (?, ?, 'student')
        `,
          [
            student.email,
            passwordHash
          ]
        );
        const [studentResult] = await studentConnection.execute(
          `
          INSERT INTO students
          (
            roll_number,
            name,
            email,
            batch,
            program,
            branch,
            cgpa,
            backlogs,
            eligible_for_placement,
            ineligibility_reason,
            ineligibility_comment,
            tenth_percent,
            twelfth_percent,
            btech_cgpa,
            is_disabled,
            eligible_6m_intern
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id
          `,
          [
            student.roll_number,
            student.name,
            student.email,
            student.batch,
            student.program,
            student.branch,
            student.cgpa,
            student.backlogs,
            student.eligible_for_placement,
            student.ineligibility_reason,
            student.ineligibility_comment,
            student.tenth_percent,
            student.twelfth_percent,
            student.btech_cgpa,
            student.is_disabled ? 1 : 0,
            student.eligible_6m_intern ? 1 : 0
          ]
        );
        importedStudents.push({
          student_id: studentResult.insertId,
          temporary_password: temporaryPassword,
          ...student
        });
      }
      await studentConnection.commit();
      for (const student of importedStudents) {
        try {
          student.invitation_sent = await sendStudentInvitation(
            student.email,
            student.name,
            student.temporary_password
          );
        } catch (emailError) {
          student.invitation_sent = false;
        }
      }
      return {
        success: true,
        imported: importedStudents.length,
        total: records.length,
        students: importedStudents.map(({ temporary_password, ...safe }) => safe),
        skipped_existing: skippedExisting,
        errors
      };
    } catch (error) {
      await studentConnection.rollback();
      throw error;
    } finally {
      studentConnection.release();
    }
  };
  var importStudentsFromCSV = async (fileBuffer) => {
    const csvText = fileBuffer.toString(
      "utf-8"
    );
    const records = parse(
      csvText,
      {
        columns: true,
        skip_empty_lines: true,
        trim: true
      }
    );
    return importStudents(
      records
    );
  };

  // rules/controllers/student.controller.js
  var getStudentProfileController = async (req, res) => {
    try {
      const student = await getStudentProfile(req.user.userId);
      return res.status(200).json({
        success: true,
        data: student
      });
    } catch (error) {
      const statusCode = error.message === "User not found" ? 404 : error.message === "Student profile not found" ? 404 : 500;
      return res.status(statusCode).json({
        success: false,
        message: error.message || "Failed to fetch student profile"
      });
    }
  };
  var bulkStudentImportController = async (req, res) => {
    try {
      if (!req.file && !Array.isArray(req.body?.students)) {
        return res.status(400).json({
          success: false,
          message: "A CSV file or students array is required"
        });
      }
      if (req.file && req.file.mimetype !== "text/csv" && !isTableName(req.file.originalname)) {
        return res.status(400).json({
          success: false,
          message: "Only CSV or Excel (.xlsx) files are allowed"
        });
      }
      const result = req.file ? await importStudentsFromCSV(
        toCsvBuffer(req.file.buffer, req.file.originalname)
      ) : await importStudents(
        req.body.students
      );
      if (!result.success) {
        return res.status(400).json(result);
      }
      const skipped = result.skipped_existing?.length || 0;
      const invalid = result.errors?.length || 0;
      return res.status(201).json({
        success: true,
        message: `${result.imported} new student(s) created` + (skipped ? `; ${skipped} existing student(s) skipped \u2014 use Student Directory to modify them` : "") + (invalid ? `; ${invalid} invalid row(s) skipped` : ""),
        data: result
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message || "Failed to import students"
      });
    }
  };
  var registerStudentController = async (req, res) => {
    try {
      const result = await importStudents([req.body || {}]);
      return res.status(result.imported > 0 ? 201 : 400).json({
        success: result.imported > 0,
        message: result.imported > 0 ? "Student registered successfully" : "Student was not registered",
        data: result
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message || "Failed to register student"
      });
    }
  };

  // rules/middleware/auth.middleware.js
  var authenticate = (req, res, next) => req.user ? next() : res.status(401).json({ error: "Sign in required" });

  // rules/middleware/role.middleware.js
  var requireRole = (...roles) => {
    return (req, res, next) => {
      if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: "Access denied"
        });
      }
      next();
    };
  };

  // rules/routes/admin.route.js
  var router = router_default.Router();
  var upload2 = upload_default({ storage: upload_default.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
  router.post(
    "/create",
    authenticate,
    requireRole("super_admin"),
    createAdminController
  );
  router.get(
    "/admins",
    authenticate,
    requireRole("super_admin"),
    getAdminsController
  );
  router.get("/students/search", authenticate, requireRole("admin", "super_admin"), searchStudentsController);
  router.get("/students/list", authenticate, requireRole("admin", "super_admin"), searchStudentsController);
  router.patch("/students/:id", authenticate, requireRole("admin", "super_admin"), updateStudentController);
  router.post("/students/:id/ban", authenticate, requireRole("admin", "super_admin"), banStudentController);
  router.get("/students/:id/delete-impact", authenticate, requireRole("admin", "super_admin"), studentDeleteImpactController);
  router.delete("/students/:id", authenticate, requireRole("admin", "super_admin"), deleteStudentController);
  router.post("/students/:id/unban", authenticate, requireRole("admin", "super_admin"), unbanStudentController);
  router.patch(
    "/students/bulk-update",
    authenticate,
    requireRole("admin", "super_admin"),
    upload2.single("file"),
    bulkUpdateStudentsController
  );
  router.post(
    "/students/bulk-update",
    authenticate,
    requireRole("admin", "super_admin"),
    upload2.single("file"),
    bulkUpdateStudentsController
  );
  router.post(
    "/students/bulk",
    authenticate,
    requireRole("admin", "super_admin"),
    bulkStudentImportController
  );
  router.post(
    "/students/register",
    authenticate,
    requireRole("admin", "super_admin"),
    registerStudentController
  );
  router.get(
    "/students",
    authenticate,
    requireRole("admin"),
    getStudentsForRoleManagementController
  );
  router.patch(
    "/students/:id/role",
    authenticate,
    requireRole("admin"),
    updateStudentRoleController
  );
  var admin_route_default = router;

  // rules/services/duty.service.js
  var DUTY_SHIFTS = ["shift1", "shift2", "whole_shift"];
  var DUTY_TYPES = ["PPT", "Test", "Interview", "Other"];
  var CO_ASSIGNEES_SQL = `
  (SELECT string_agg(s2.name, ', ' ORDER BY s2.name)
   FROM duties d2
   JOIN students s2 ON s2.id = d2.assigned_to_student_id
   WHERE d2.duty_group_id = d.duty_group_id AND d2.id <> d.id) AS co_assignees`;
  var resolveDutyUserEmail = async (userId) => {
    const [users] = await db_default.execute(
      "SELECT email FROM users WHERE id = ? LIMIT 1",
      [userId]
    );
    if (!users[0]?.email) {
      throw new Error("Authenticated account could not be identified");
    }
    return users[0].email;
  };
  var getPlaceComMembers = async () => {
    const [members] = await db_default.execute(
      `
    SELECT
      u.id AS user_id,
      u.email,
      s.id AS student_id,
      s.roll_number,
      s.name,
      s.batch,
      s.program,
      s.branch
    FROM users u
    LEFT JOIN anthropod_students.students s
      ON lower(s.email) = lower(u.email)
    WHERE u.role IN ('placecom', 'scp')
    ORDER BY s.name ASC, u.email ASC
    `
    );
    for (const member of members) {
      if (!member.student_id) {
        member.total_duties = 0;
        member.completed_duties = 0;
        member.pending_duties = 0;
        member.total_duty_hours = 0;
        continue;
      }
      const [stats] = await db_default.execute(
        `
      SELECT
        COUNT(*) AS total_duties,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END)
          AS completed_duties,
        SUM(CASE WHEN status = 'assigned' THEN 1 ELSE 0 END)
          AS pending_duties,
        COALESCE(SUM(total_duty_hours), 0)
          AS total_duty_hours
      FROM duties
      WHERE assigned_to_student_id = ?
      `,
        [member.student_id]
      );
      member.total_duties = Number(stats[0]?.total_duties || 0);
      member.completed_duties = Number(stats[0]?.completed_duties || 0);
      member.pending_duties = Number(stats[0]?.pending_duties || 0);
      member.total_duty_hours = Number(stats[0]?.total_duty_hours || 0);
    }
    return members;
  };
  var assignDuty = async ({
    assignments,
    assignedByEmail,
    assignedByUserId,
    companyName,
    hrName,
    hrContact,
    dutyType,
    dutyTypeOther,
    dutyDate,
    roundId
  }) => {
    if (!Array.isArray(assignments) || assignments.length === 0) {
      throw new Error("At least one PlaceCom or SCP member is required");
    }
    const seen = /* @__PURE__ */ new Set();
    const list = assignments.map((a) => ({
      studentId: Number(a?.studentId),
      shift: a?.shift
    }));
    for (const { studentId, shift } of list) {
      if (!Number.isInteger(studentId) || studentId <= 0) {
        throw new Error("Every assignment needs a valid member");
      }
      if (seen.has(studentId)) {
        throw new Error("The same member cannot be assigned twice to one duty");
      }
      seen.add(studentId);
      if (!DUTY_SHIFTS.includes(shift)) {
        throw new Error("Shift must be one of: shift1, shift2, whole_shift");
      }
    }
    let linkedRoundId = null;
    if (roundId) {
      const [rr] = await db_default.execute(
        `SELECT jr.id, jr.name, jr.kind, jr.status, j.title, j.status AS job_status, c.name AS company
       FROM job_rounds jr JOIN jobs j ON j.id = jr.job_id JOIN companies c ON c.id = j.company_id
       WHERE jr.id = ? LIMIT 1`,
        [roundId]
      );
      const round = rr[0];
      if (!round) throw new Error("Selected round was not found");
      if (round.status !== "active" || round.job_status === "draft") {
        throw new Error("That round is not live");
      }
      linkedRoundId = round.id;
      companyName = round.company;
      dutyType = { test: "Test", interview: "Interview" }[round.kind] || "Other";
      dutyTypeOther = `${round.title} \xB7 ${round.name}`;
    }
    if (!DUTY_TYPES.includes(dutyType)) {
      throw new Error("Duty type must be one of: PPT, Test, Interview, Other");
    }
    const otherText = dutyTypeOther?.trim() || null;
    if (dutyType === "Other" && !otherText) {
      throw new Error("Please describe the duty when the type is Other");
    }
    let resolvedAssignedByEmail = assignedByEmail;
    if (!resolvedAssignedByEmail && assignedByUserId) {
      const [assigningUsers] = await db_default.execute(
        "SELECT email FROM users WHERE id = ? LIMIT 1",
        [assignedByUserId]
      );
      resolvedAssignedByEmail = assigningUsers[0]?.email;
    }
    if (!resolvedAssignedByEmail) {
      throw new Error("Authenticated SCP account could not be identified");
    }
    if (!companyName?.trim()) {
      throw new Error("Company name is required");
    }
    if (!dutyDate) {
      throw new Error("Duty date is required");
    }
    const ids = list.map((a) => a.studentId);
    const [members] = await db_default.query(
      `
    SELECT s.id AS student_id, u.role
    FROM users u
    JOIN anthropod_students.students s
      ON lower(s.email) = lower(u.email)
    WHERE s.id IN (${ids.map(() => "?").join(",")})
    `,
      ids
    );
    const memberById = new Map(members.map((m) => [m.student_id, m]));
    for (const id of ids) {
      const member = memberById.get(id);
      if (!member) {
        throw new Error(`PlaceCom or SCP member ${id} not found`);
      }
      if (!["placecom", "scp"].includes(member.role)) {
        throw new Error(
          "Duty can only be assigned to a PlaceCom or SCP member"
        );
      }
    }
    const dutyGroupId = crypto.randomUUID();
    const connection = await db_default.getConnection();
    try {
      await connection.beginTransaction();
      const created = [];
      for (const { studentId, shift } of list) {
        const [result] = await connection.execute(
          `
        INSERT INTO duties
        (
          duty_group_id,
          assigned_to_student_id,
          assigned_by_email,
          company_name,
          hr_name,
          hr_contact,
          duty_type,
          duty_type_other,
          duty_date,
          shift,
          round_id
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id
        `,
          [
            dutyGroupId,
            studentId,
            resolvedAssignedByEmail,
            companyName.trim(),
            hrName?.trim() || null,
            hrContact?.trim() || null,
            dutyType,
            dutyType === "Other" ? otherText : null,
            dutyDate,
            shift,
            linkedRoundId
          ]
        );
        created.push({
          id: result.insertId,
          duty_group_id: dutyGroupId,
          assigned_to_student_id: studentId,
          company_name: companyName.trim(),
          hr_name: hrName?.trim() || null,
          hr_contact: hrContact?.trim() || null,
          duty_type: dutyType,
          duty_type_other: dutyType === "Other" ? otherText : null,
          duty_date: dutyDate,
          shift,
          round_id: linkedRoundId,
          status: "assigned"
        });
      }
      await connection.commit();
      return created;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  };
  var getMyDuties = async (email) => {
    const resolvedEmail = email || null;
    if (!resolvedEmail) {
      throw new Error("Authenticated account could not be identified");
    }
    const [rows] = await db_default.execute(
      `
    SELECT
      d.id,
      d.assigned_to_student_id,
      d.assigned_by_email,

      d.company_name,
      d.hr_name,
      d.hr_contact,
      d.duty_type,
      d.duty_type_other,
      d.duty_date,
      d.shift,
      d.duty_group_id,
      ${CO_ASSIGNEES_SQL},

      d.total_duty_hours,
      d.attendance_submitted,
      d.feedback_submitted,
      d.question_bank_shared,

      d.handed_off_to_student_id,
      handoff.name AS handed_off_to_name,

      d.comments,
      d.status,
      d.created_at,
      d.completed_at,
      d.updated_at,

      assigned.name AS assigned_to_name,
      assigned.roll_number AS assigned_to_roll_number

    FROM duties d

    JOIN students assigned
      ON assigned.id = d.assigned_to_student_id

    LEFT JOIN students handoff
      ON handoff.id = d.handed_off_to_student_id

    WHERE lower(assigned.email) = lower(?)

    ORDER BY d.duty_date DESC, d.created_at DESC
    `,
      [resolvedEmail]
    );
    return rows;
  };
  var updateDutyProgress = async ({
    dutyId,
    email,
    totalDutyHours,
    attendanceSubmitted,
    feedbackSubmitted,
    questionBankShared,
    handedOffToStudentId,
    comments
  }) => {
    const [duties] = await db_default.execute(
      `
    SELECT
      d.id,
      d.assigned_to_student_id,
      s.email
    FROM duties d
    JOIN students s
      ON s.id = d.assigned_to_student_id
    WHERE d.id = ?
    LIMIT 1
    `,
      [dutyId]
    );
    if (duties.length === 0) {
      throw new Error("Duty not found");
    }
    if (duties[0].email !== email) {
      throw new Error("You are not allowed to update this duty");
    }
    if (totalDutyHours !== null && totalDutyHours !== void 0 && (Number.isNaN(Number(totalDutyHours)) || Number(totalDutyHours) < 0)) {
      throw new Error("Total duty hours must be a valid non-negative number");
    }
    let handoffId = null;
    if (handedOffToStudentId !== null && handedOffToStudentId !== void 0 && handedOffToStudentId !== "") {
      const [handoffStudent] = await db_default.execute(
        `
      SELECT
        s.id,
        s.name,
        u.role
      FROM students s
      JOIN anthropod_auth.users u
        ON lower(u.email) = lower(s.email)
      WHERE s.id = ?
      LIMIT 1
      `,
        [handedOffToStudentId]
      );
      if (handoffStudent.length === 0) {
        throw new Error("Handoff student not found");
      }
      if (!["placecom", "scp"].includes(handoffStudent[0].role)) {
        throw new Error(
          "Duty can only be handed off to a PlaceCom or SCP member"
        );
      }
      handoffId = Number(handedOffToStudentId);
    }
    await db_default.execute(
      `
    UPDATE duties
    SET
      total_duty_hours = ?,
      attendance_submitted = COALESCE(?,attendance_submitted),
      feedback_submitted = COALESCE(?,feedback_submitted),
      question_bank_shared = COALESCE(?,question_bank_shared),
      handed_off_to_student_id = ?,
      comments = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
    `,
      [
        totalDutyHours === "" || totalDutyHours === void 0 ? null : totalDutyHours,
        attendanceSubmitted === void 0 || attendanceSubmitted === null ? null : Boolean(attendanceSubmitted),
        feedbackSubmitted === void 0 || feedbackSubmitted === null ? null : Boolean(feedbackSubmitted),
        questionBankShared === void 0 || questionBankShared === null ? null : Boolean(questionBankShared),
        handoffId,
        comments?.trim() || null,
        dutyId
      ]
    );
    const [updated] = await db_default.execute(
      `
    SELECT
      d.*,
      assigned.name AS assigned_to_name,
      assigned.roll_number AS assigned_to_roll_number,
      handoff.name AS handed_off_to_name
    FROM duties d
    JOIN students assigned
      ON assigned.id = d.assigned_to_student_id
    LEFT JOIN students handoff
      ON handoff.id = d.handed_off_to_student_id
    WHERE d.id = ?
    LIMIT 1
    `,
      [dutyId]
    );
    return updated[0];
  };
  var completeDuty = async (dutyId, email) => {
    const [result] = await db_default.execute(
      `
    UPDATE duties d
    SET status = 'completed',
        completed_at = timezone('UTC', statement_timestamp())
    FROM students s
    WHERE s.id = d.assigned_to_student_id
      AND d.id = ?
      AND lower(s.email) = lower(?)
    `,
      [dutyId, email]
    );
    if (result.affectedRows === 0) {
      throw new Error("Duty not found or you are not allowed to complete it");
    }
    return true;
  };
  var getAllDuties = async () => {
    const [rows] = await db_default.execute(
      `
    SELECT
      d.id,
      d.assigned_to_student_id,
      d.assigned_by_email,

      d.company_name,
      d.hr_name,
      d.hr_contact,
      d.duty_type,
      d.duty_type_other,
      d.duty_date,
      d.shift,
      d.duty_group_id,
      ${CO_ASSIGNEES_SQL},

      d.total_duty_hours,
      d.attendance_submitted,
      d.feedback_submitted,
      d.question_bank_shared,

      d.handed_off_to_student_id,
      handoff.name AS handed_off_to_name,

      d.comments,
      d.status,
      d.created_at,
      d.completed_at,
      d.updated_at,

      assigned.name AS assigned_to_name,
      assigned.roll_number AS assigned_to_roll_number

    FROM duties d

    JOIN students assigned
      ON assigned.id = d.assigned_to_student_id

    LEFT JOIN students handoff
      ON handoff.id = d.handed_off_to_student_id

    ORDER BY d.duty_date DESC, d.created_at DESC
    `
    );
    return rows;
  };

  // rules/controllers/duty.controller.js
  var getPlaceComMembersController = async (req, res) => {
    try {
      const members = await getPlaceComMembers();
      return res.status(200).json({
        success: true,
        data: members
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message || "Failed to fetch PlaceCom members"
      });
    }
  };
  var assignDutyController = async (req, res) => {
    try {
      const {
        assignments,
        studentIds,
        studentId,
        assignedToStudentId,
        companyName,
        hrName,
        hrContact,
        dutyType,
        dutyTypeOther,
        dutyDate,
        shift,
        roundId
      } = req.body;
      let list;
      if (Array.isArray(assignments)) {
        list = assignments.map((a) => ({
          studentId: Number(a?.studentId),
          shift: a?.shift
        }));
      } else {
        const rawIds = Array.isArray(studentIds) ? studentIds : [studentId ?? assignedToStudentId];
        list = rawIds.map((id) => ({ studentId: Number(id), shift }));
      }
      if (list.length === 0 || list.some((a) => !Number.isInteger(a.studentId) || a.studentId <= 0)) {
        return res.status(400).json({
          success: false,
          message: "At least one valid PlaceCom or SCP member is required"
        });
      }
      const duties = await assignDuty({
        assignments: list,
        assignedByEmail: req.user.email,
        assignedByUserId: req.user.userId,
        companyName,
        hrName,
        hrContact,
        dutyType,
        dutyTypeOther,
        dutyDate,
        roundId
      });
      return res.status(201).json({
        success: true,
        message: duties.length === 1 ? "Duty assigned successfully" : `Duty assigned to ${duties.length} members`,
        data: duties
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message || "Failed to assign duty"
      });
    }
  };
  var getMyDutiesController = async (req, res) => {
    try {
      const duties = await getMyDuties(req.user.email || await resolveDutyUserEmail(req.user.userId));
      return res.status(200).json({
        success: true,
        data: duties
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message || "Failed to fetch duties"
      });
    }
  };
  var updateDutyProgressController = async (req, res) => {
    try {
      const {
        totalDutyHours,
        attendanceSubmitted,
        feedbackSubmitted,
        questionBankShared,
        handedOffToStudentId,
        comments
      } = req.body;
      const duty = await updateDutyProgress({
        dutyId: Number(req.params.id),
        email: req.user.email || await resolveDutyUserEmail(req.user.userId),
        totalDutyHours,
        attendanceSubmitted,
        feedbackSubmitted,
        questionBankShared,
        handedOffToStudentId,
        comments
      });
      return res.status(200).json({
        success: true,
        message: "Duty updated successfully",
        data: duty
      });
    } catch (error) {
      const statusCode = error.message?.includes("not allowed") || error.message === "Duty not found" ? 403 : 400;
      return res.status(statusCode).json({
        success: false,
        message: error.message || "Failed to update duty"
      });
    }
  };
  var completeDutyController = async (req, res) => {
    try {
      await completeDuty(
        Number(req.params.id),
        req.user.email || await resolveDutyUserEmail(req.user.userId)
      );
      return res.status(200).json({
        success: true,
        message: "Duty marked as completed"
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message || "Failed to complete duty"
      });
    }
  };
  var getAllDutiesController = async (req, res) => {
    try {
      const duties = await getAllDuties();
      return res.status(200).json({
        success: true,
        data: duties
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message || "Failed to fetch duties"
      });
    }
  };

  // rules/routes/duty.route.js
  var router2 = router_default.Router();
  router2.get(
    "/placecom-members",
    authenticate,
    requireRole("scp", "placecom"),
    getPlaceComMembersController
  );
  router2.post(
    "/",
    authenticate,
    requireRole("scp"),
    assignDutyController
  );
  router2.get(
    "/all",
    authenticate,
    requireRole("scp"),
    getAllDutiesController
  );
  router2.get(
    "/my",
    authenticate,
    requireRole("placecom", "scp"),
    getMyDutiesController
  );
  router2.patch(
    "/:id",
    authenticate,
    requireRole("placecom", "scp"),
    updateDutyProgressController
  );
  router2.patch(
    "/:id/complete",
    authenticate,
    requireRole("placecom", "scp"),
    completeDutyController
  );
  var duty_route_default = router2;

  // rules/routes/student.route.js
  var router3 = router_default.Router();
  var upload3 = upload_default({
    storage: upload_default.memoryStorage(),
    limits: {
      fileSize: 5 * 1024 * 1024
    }
  });
  router3.get(
    "/me",
    authenticate,
    requireRole("student", "placecom", "scp"),
    getStudentProfileController
  );
  router3.post(
    "/bulk-import",
    authenticate,
    requireRole("scp", "super_admin"),
    upload3.single("file"),
    bulkStudentImportController
  );
  var student_route_default = router3;

  // rules/placement/db.js
  function wrap(client) {
    async function query(sql, params) {
      try {
        return await querySql(client, sql, params);
      } catch (error) {
        if (error.code !== "23505") throw error;
        throw Object.assign(new Error("Duplicate value", { cause: error }), { code: "DUP" });
      }
    }
    return {
      forUpdate: " FOR UPDATE",
      async all(sql, params) {
        return (await query(sql, params)).rows;
      },
      async one(sql, params) {
        return (await query(sql, params)).rows[0] ?? null;
      },
      async run(sql, params) {
        return { changes: (await query(sql, params)).rowCount };
      }
    };
  }
  function createPlacementDb() {
    return {
      ...wrap(pool),
      async tx(fn) {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          const result = await fn(wrap(client));
          await client.query("COMMIT");
          return result;
        } catch (error) {
          await client.query("ROLLBACK").catch(() => {
          });
          throw error;
        } finally {
          client.release();
        }
      },
      close: () => pool.end()
    };
  }

  // rules/placement/util.js
  var uid = () => crypto.randomUUID();
  var nowSql = (d = /* @__PURE__ */ new Date()) => d.toISOString().slice(0, 19).replace("T", " ");
  function toSql(v) {
    if (v === void 0 || v === null || v === "") return null;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) throw bad("Invalid date");
    return nowSql(d);
  }
  var placeholders = (arr) => arr.map(() => "?").join(",");
  var fmtIst = (v) => {
    const m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    if (!m) return "";
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) + 330 * 6e4);
    const p = (n) => String(n).padStart(2, "0");
    return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} IST`;
  };

  // rules/placement/notify.js
  async function queueNotification(t, studentId, subject, body) {
    await t.run(
      `INSERT INTO placement_notifications (id, student_id, channel, subject, body, status, created_at)
     VALUES (?,?,'email',?,?,'queued',?)`,
      [uid(), studentId, subject.slice(0, 255), body, nowSql()]
    );
  }
  function createMailer(db2, smtp) {
    const transport = smtp ? nodemailer.createTransport(smtp) : null;
    async function sendMail(to, subject, text, attachments) {
      if (!transport || !to?.length) return false;
      try {
        await transport.sendMail({ from: smtp.from, to: to.join(", "), subject: String(subject).slice(0, 255), text, ...attachments?.length ? { attachments } : {} });
        return true;
      } catch (e) {
        return false;
      }
    }
    return { sendMail };
  }

  // rules/placement/auth.js
  var ADMIN_ROLES = ["admin", "super_admin"];
  var STAFF_ROLES = [...ADMIN_ROLES, "scp", "placecom"];
  var STUDENT_ROLES = ["student", "placecom", "scp"];
  function loadActor(db2, findUser) {
    return async (req, res, next) => {
      try {
        const u = await findUser(req.user.userId);
        if (!u) return next(new ApiError(401, "Account not found"));
        let studentId = null;
        if (STUDENT_ROLES.includes(u.role)) {
          const s = await db2.one("SELECT id FROM students WHERE lower(email) = lower(?) AND purged_at IS NULL", [u.email]);
          studentId = s ? s.id : null;
        }
        req.user = { id: u.id, userId: u.id, email: u.email, role: u.role, studentId };
        next();
      } catch (e) {
        next(e);
      }
    };
  }
  var requireRoles = (...roles) => (req, res, next) => roles.includes(req.user?.role) ? next() : next(new ApiError(403, "You do not have access to this"));
  var requireStudent = (req, res, next) => req.user?.studentId ? next() : next(new ApiError(403, "This needs a student profile"));

  // rules/placement/audit.js
  async function audit(t, actor2, action, entity, entityId, detail) {
    await t.run(
      `INSERT INTO placement_audit_log (id, actor_id, actor_email, action, entity, entity_id, detail, created_at)
     VALUES (?,?,?,?,?,?,?,?)`,
      [
        uid(),
        actor2?.id ?? null,
        actor2?.email ?? null,
        action,
        entity ?? null,
        entityId == null ? null : String(entityId),
        detail ? JSON.stringify(detail) : null,
        nowSql()
      ]
    );
  }

  // rules/placement/services/groups.js
  var GROUPS = [
    { code: "final_btech", label: "Final-year B.Tech" },
    { code: "prefinal_btech", label: "Pre-final-year B.Tech" },
    { code: "final_mtech", label: "Final-year M.Tech" },
    { code: "other", label: "Other" }
  ];
  var GROUP_CODES = GROUPS.map((g) => g.code);
  var groupLabel = (code) => GROUPS.find((g) => g.code === code)?.label || code;
  function finalYear(now = /* @__PURE__ */ new Date()) {
    const fromEnv = Number(process.env.PLACEMENT_FINAL_YEAR);
    if (Number.isInteger(fromEnv) && fromEnv > 2e3) return fromEnv;
    return now.getUTCMonth() >= 6 ? now.getUTCFullYear() + 1 : now.getUTCFullYear();
  }
  function studentGroup(student, fy = finalYear()) {
    const batch = Number(student.batch);
    const program = String(student.program || "").toLowerCase();
    if (program === "btech" && batch === fy) return "final_btech";
    if (program === "btech" && batch === fy + 1) return "prefinal_btech";
    if (program === "mtech" && batch === fy) return "final_mtech";
    return "other";
  }
  var parseGroups = (csv) => String(csv || "").split(",").map((s) => s.trim()).filter(Boolean);
  function groupOptions(fy = finalYear()) {
    const hint = {
      final_btech: `B.Tech, batch ${fy}`,
      prefinal_btech: `B.Tech, batch ${fy + 1}`,
      final_mtech: `M.Tech, batch ${fy}`,
      other: "Everyone not in the three groups above"
    };
    return GROUPS.map((g) => ({ ...g, hint: hint[g.code] }));
  }

  // rules/placement/services/cycles.js
  var PROGRAMS = ["BTech", "MTech"];
  var PROGRAM_LABEL = { BTech: "B.Tech", MTech: "M.Tech" };
  var parseList = (csv) => String(csv || "").split(",").map((s) => s.trim()).filter(Boolean);
  var inCycle = (student, cycle) => Number(student.batch) === Number(cycle.batch) && parseList(cycle.programs).includes(String(student.program));
  function cycleBlockers(student, job) {
    if (!job.cycle_id) return [];
    const why = [];
    if (!inCycle(student, { batch: job.cycle_batch, programs: job.cycle_programs })) {
      why.push(`This job is for the ${job.cycle_name || "another"} cycle (batch ${job.cycle_batch}), not yours`);
    }
    const only = parseList(job.target_programs);
    if (only.length && !only.includes(String(student.program))) {
      why.push(`This job is for ${only.map((p) => PROGRAM_LABEL[p] || p).join(" / ")} students`);
    }
    return why;
  }
  async function cycleScope(db2, query) {
    const raw = query?.cycle;
    if (!raw) return { jobSql: "", jobArgs: [], studentSql: "", studentArgs: [], cycle: null };
    if (raw === "none") return { jobSql: " AND j.cycle_id IS NULL", jobArgs: [], studentSql: "", studentArgs: [], cycle: null };
    const cycle = await db2.one("SELECT * FROM placement_cycles WHERE id = ?", [raw]);
    if (!cycle) return { jobSql: " AND 1 = 0", jobArgs: [], studentSql: " AND 1 = 0", studentArgs: [], cycle: null };
    const progs = parseList(cycle.programs);
    return {
      jobSql: " AND j.cycle_id = ?",
      jobArgs: [cycle.id],
      studentSql: ` AND s.batch = ? AND s.program IN (${progs.map(() => "?").join(",")})`,
      studentArgs: [cycle.batch, ...progs],
      cycle
    };
  }

  // rules/placement/services/eligibility.js
  function applyBlockers(student, job) {
    const why = [];
    if (student.banned) why.push("Your placement access is suspended");
    if (student.status !== "active") why.push("Your profile is inactive");
    if (!student.eligible_for_placement) why.push("You are not eligible for placement");
    if (job.status !== "open") why.push("Applications are closed");
    if (job.apply_deadline && job.apply_deadline < nowSql()) why.push("The deadline has passed");
    const prog = String(student.program || "");
    const ownMin = prog === "MTech" ? job.min_cgpa_mtech : prog === "BTech" ? job.min_cgpa_btech : null;
    const minCgpa = ownMin ?? job.min_cgpa;
    if (minCgpa != null && Number(student.cgpa) < Number(minCgpa)) why.push(`Minimum CGPA is ${Number(minCgpa)}`);
    const marks = prog === "MTech" ? [["10th", job.min_10th_mtech, student.tenth_percent], ["12th", job.min_12th_mtech, student.twelfth_percent], ["B.Tech CGPA", job.min_btech_cgpa_mtech, student.btech_cgpa]] : prog === "BTech" ? [["10th", job.min_10th_btech, student.tenth_percent], ["12th", job.min_12th_btech, student.twelfth_percent]] : [];
    for (const [label, min, mine] of marks) {
      if (min == null) continue;
      const unit = label === "B.Tech CGPA" ? "" : "%";
      if (mine == null) why.push(`Your ${label} is not on your profile yet (needed: ${Number(min)}${unit}). Ask the placement office to add it`);
      else if (Number(mine) < Number(min)) why.push(`Minimum ${label} is ${Number(min)}${unit}`);
    }
    if (job.max_backlogs != null && Number(student.backlogs) > Number(job.max_backlogs)) {
      why.push(`At most ${job.max_backlogs} backlog(s) allowed`);
    }
    const branchRule = (prog === "MTech" ? job.allowed_branches_mtech : prog === "BTech" ? job.allowed_branches_btech : null) || job.allowed_branches;
    if (branchRule) {
      const allowed = branchRule.split(",").map(normBranch).filter(Boolean);
      if (allowed.length && !allowed.includes(normBranch(student.branch))) {
        why.push("Your branch is not eligible for this job");
      }
    }
    if (job.cycle_id) {
      why.push(...cycleBlockers(student, job));
    } else {
      const groups = parseGroups(job.target_groups);
      if (groups.length && !groups.includes(studentGroup(student))) {
        why.push(`This job is for: ${groups.map(groupLabel).join(", ")}`);
      }
      if (job.batch != null && Number(student.batch) !== Number(job.batch)) why.push(`Only for the ${job.batch} batch`);
    }
    if (job.disability_only && !student.is_disabled) why.push("This job is only for specially abled candidates");
    if (job.intern_6m && !student.eligible_6m_intern) why.push("You are not eligible for 6-month internships");
    return why;
  }

  // rules/placement/services/pay.js
  var trim = (n) => String(Number(Number(n).toFixed(2)));
  function fmtCtc(min, max) {
    if (min == null) return null;
    return max == null || Number(max) === Number(min) ? `${trim(min)} LPA` : `${trim(min)}-${trim(max)} LPA`;
  }
  var inr = (n) => Number(n).toLocaleString("en-IN");
  function fmtStipend(min, max) {
    if (min == null) return null;
    return max == null || Number(max) === Number(min) ? `Rs ${inr(min)}/month` : `Rs ${inr(min)}-${inr(max)}/month`;
  }
  function payText({ ctcMin, ctcMax, stipendMin, stipendMax }) {
    const ctc = fmtCtc(ctcMin, ctcMax);
    const stipend = fmtStipend(stipendMin, stipendMax);
    if (ctc && stipend) return `Stipend ${stipend}, CTC ${ctc}`;
    if (stipend) return `Stipend ${stipend}`;
    return ctc;
  }
  var isInternship = (type) => type === "internship" || type === "intern_6m" || type === "intern_6m_ft";

  // rules/placement/services/penaltyRules.js
  var R = (code, group, title, policy, blocks, scope, { flags = [], total = null, category = null, auto = false } = {}) => ({
    code,
    group,
    title,
    policy,
    blocks,
    scope,
    flags,
    total,
    category,
    auto
  });
  var RULES = [
    R("A1", "Attendance", "Absent at first step, 1st time", "Absent in the first step (PPT or test) after registering for a company.", "debar_companies", "placement", { total: 5, category: "A_PLUS", auto: true }),
    R("A2", "Attendance", "Absent at first step, 2nd time", "Same, second time.", "debar_companies", "placement", { total: 10, category: "A_PLUS", auto: true }),
    R("A3", "Attendance", "Absent at first step, 3rd time", "Same, third time.", "debar_cycle", "placement", { auto: true }),
    R("A4", "Attendance", "Quit midway or absent after the first step", "Left the process after proceeding past the PPT.", "deregister", "placement", { auto: true }),
    R("A6", "Attendance", "Less than 50% participation in phase 1", "Registered students must join half of the eligible companies in phase 1 (mid-July to mid-August).", "debar_cycle", "placement"),
    R("A7", "Attendance", "Skipped a company in phase 3", "Unplaced students must join every eligible company in phase 3 (December to March).", "debar_cycle", "placement"),
    R("B1", "Internship", "Final year: absent after registering", "Absent after registering for a company-specific internship.", "debar_cycle", "internship", { auto: true }),
    R("B2", "Internship", "Pre-final year: absent after applying", "Absent after applying; debarred from the next 5 companies.", "debar_companies", "internship", { total: 5, auto: true }),
    R("B3", "Internship", "Final year: withdrew after entering the process", "Deregistered from placement and internship.", "deregister", "both"),
    R("B3P", "Internship", "Pre-final year: withdrew after entering the process", "Debarred from the campus internship process.", "debar_cycle", "internship"),
    R("B4", "Internship", "Final year: rejected an internship offer or did not join", "Deregistered from the T&P portal.", "deregister", "both"),
    R("B4P", "Internship", "Pre-final year: rejected an internship offer or did not join", "Debarred from the internship and placement cycles.", "debar_cycle", "both"),
    R("B5", "Internship", "Internship feedback form not submitted", "Signed and stamped feedback form missing.", "none", "both", { flags: ["no_dues"] }),
    R("C1", "Offers and off-campus", "Off-campus application without approval", "Applied off-campus without the placement office approving it.", "deregister", "both", { flags: ["no_dues"] }),
    R("C2", "Offers and off-campus", "Off-campus offer not routed through the office", "Offer was not shared with the placement office.", "deregister", "both", { flags: ["no_dues"] }),
    R("C3", "Offers and off-campus", "Applied off-campus A+ while holding an A+ offer", "No doubling approval.", "deregister", "both", { flags: ["no_dues"] }),
    R("C4", "Offers and off-campus", "Changed decision after accepting an offer", "Code-of-conduct violation after an offer.", "none", "both", { flags: ["no_dues", "disciplinary"] }),
    R("C5", "Offers and off-campus", "Offer decision not reported by the deadline", "Deemed a rejection.", "none", "both", { flags: ["no_dues"] }),
    R("C6", "Offers and off-campus", "Documents not submitted within 5 days", "Offer letters, off-campus email or higher-studies documents.", "none", "both", { flags: ["no_dues"] }),
    R("D1", "Integrity", "Impersonation or proxy", "Immediate disqualification from the cycle.", "deregister", "both", { flags: ["disciplinary"] }),
    R("D2", "Integrity", "Unauthorised aids in a test or interview", "Phone, smartwatch, AI tools and similar.", "deregister", "both", { flags: ["disciplinary"] }),
    R("D3", "Integrity", "Collaboration or external help", "Help from friends or third parties during a test or interview.", "deregister", "both", { flags: ["disciplinary"] }),
    R("D4", "Integrity", "Copying or plagiarism", "Even partial copying.", "deregister", "both", { flags: ["disciplinary"] }),
    R("D5", "Integrity", "False documents or CGPA misrepresentation", "Incorrect or tampered records.", "deregister", "both", { flags: ["disciplinary"] }),
    R("E1", "Conduct", "Contacted company officials", "Any mode of contact.", "deregister", "both", { flags: ["disciplinary"] }),
    R("E3", "Conduct", "Undertaking breached", "Applied outside, or skipped a company covered by, the signed undertaking.", "deregister", "both"),
    R("E4", "Conduct", "Unplaced at the end of cycle on an undertaking", "Deregistered at the end of the cycle.", "deregister", "both")
  ];
  var RULE_BY_CODE = Object.fromEntries(RULES.map((r) => [r.code, r]));
  var FLAG_LABEL = { no_dues: "No-Dues clearance on hold", disciplinary: "Referred to the disciplinary committee" };
  var ESCALATION = ["", "Placement Head", "Faculty in Charge", "Director"];
  var currentCycle = () => `${finalYear() - 1}-${String(finalYear()).slice(-2)}`;
  function consequenceText(c) {
    if (c.rule_code === "ABSENT") return "Awaiting review. The penalty depends on earlier absences this cycle";
    const where = c.scope === "internship" ? " internships" : c.scope === "placement" ? " full-time placements" : " placements and internships";
    const parts = [];
    if (c.blocks === "debar_companies") {
      const kind = c.count_category === "A_PLUS" ? "A+ companies" : "companies";
      parts.push(`Debarred from the next ${c.debar_total} ${kind} (${c.debar_used} counted so far)`);
    } else if (c.blocks === "debar_cycle") parts.push(`Debarred from${where} for the rest of the cycle`);
    else if (c.blocks === "deregister") parts.push("Deregistered from the placement cycle");
    for (const f of String(c.flags || "").split(",").filter(Boolean)) parts.push(FLAG_LABEL[f] || f);
    return parts.join(". ") || "Recorded, no access restriction";
  }

  // rules/placement/services/penalties.js
  async function addEvent(t, caseId, actor2, action, note) {
    await t.run(
      "INSERT INTO penalty_events (id, case_id, actor_email, action, note, created_at) VALUES (?,?,?,?,?,?)",
      [uid(), caseId, actor2?.email ?? null, action, note || null, nowSql()]
    );
  }
  async function loadPenaltyIndex(db2, job, studentId = null) {
    const cases = await db2.all(
      `SELECT id, student_id, rule_code, title, blocks, scope FROM penalty_cases
     WHERE status IN ('active','completed') AND blocks <> 'none'${studentId ? " AND student_id = ?" : ""}`,
      studentId ? [studentId] : []
    );
    const hit = new Set(
      (await db2.all("SELECT case_id FROM penalty_debarred_jobs WHERE job_id = ?", [job.id])).map((x) => x.case_id)
    );
    return penaltyLookup(cases, hit, job);
  }
  async function studentPenaltyLookup(db2, studentId) {
    const cases = await db2.all("SELECT id,student_id,rule_code,title,blocks,scope FROM penalty_cases WHERE student_id=? AND status IN ('active','completed') AND blocks<>'none'", [studentId]);
    const hits = /* @__PURE__ */ new Map();
    for (const row of await db2.all("SELECT d.case_id,d.job_id FROM penalty_debarred_jobs d JOIN penalty_cases p ON p.id=d.case_id WHERE p.student_id=?", [studentId])) {
      if (!hits.has(row.job_id)) hits.set(row.job_id, /* @__PURE__ */ new Set());
      hits.get(row.job_id).add(row.case_id);
    }
    return (job) => penaltyLookup(cases, hits.get(job.id) || /* @__PURE__ */ new Set(), job)(studentId);
  }
  function penaltyLookup(cases, hit, job) {
    const type = job.intern_6m ? "intern_6m" : job.job_type || "fulltime";
    const byStudent = /* @__PURE__ */ new Map();
    for (const c of cases) {
      const scopeOk = c.scope === "both" || c.scope === "internship" === isInternship(type);
      let blocked = false;
      if (c.blocks === "debar_companies") blocked = hit.has(c.id);
      else if (c.blocks === "debar_cycle") blocked = scopeOk;
      else if (c.blocks === "deregister") blocked = true;
      if (!blocked) continue;
      const why = c.blocks === "deregister" ? "You are deregistered from this placement cycle" : `Placement penalty ${c.rule_code}: ${c.title}`;
      if (!byStudent.has(c.student_id)) byStudent.set(c.student_id, []);
      byStudent.get(c.student_id).push(why);
    }
    return (id) => byStudent.get(id) || [];
  }
  function fromRule(rule) {
    return {
      rule_code: rule.code,
      title: rule.title,
      blocks: rule.blocks,
      scope: rule.scope,
      flags: rule.flags.join(",") || null,
      debar_total: rule.total,
      count_category: rule.category
    };
  }
  async function createCase(t, { studentId, rule, reason, evidence, jobId, applicationId, refKey, source = "manual", status, actor: actor2 }) {
    const id = uid();
    const base = rule ? fromRule(rule) : null;
    const virtual = !rule;
    const row = virtual ? { rule_code: "ABSENT", title: "Absent at first step (awaiting review)", blocks: "none", scope: "placement", flags: null, debar_total: null, count_category: null } : base;
    const inserted = await t.run(
      `INSERT INTO penalty_cases (id, student_id, rule_code, title, blocks, scope, flags, debar_total, debar_used, count_category,
         status, source, reason, evidence, cycle, job_id, application_id, ref_key, created_by, created_at, decided_by, decided_at)
       VALUES (?,?,?,?,?,?,?,?,0,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT (ref_key) DO NOTHING`,
      [
        id,
        studentId,
        row.rule_code,
        row.title,
        row.blocks,
        row.scope,
        row.flags,
        row.debar_total,
        row.count_category,
        status,
        source,
        reason || null,
        evidence || null,
        currentCycle(),
        jobId || null,
        applicationId || null,
        refKey || null,
        actor2?.id ?? null,
        nowSql(),
        status === "active" ? actor2?.id ?? null : null,
        status === "active" ? nowSql() : null
      ]
    );
    if (!inserted.changes) return null;
    await addEvent(t, id, actor2, status === "active" ? "imposed" : "proposed", reason);
    if (status === "active") await notifyImposed(t, id);
    return id;
  }
  async function notifyImposed(t, caseId) {
    const c = await t.one("SELECT * FROM penalty_cases WHERE id = ?", [caseId]);
    await queueNotification(
      t,
      c.student_id,
      `Placement penalty recorded: ${c.title}`,
      `A penalty under the Placement Policy has been recorded on your account.

Rule ${c.rule_code}: ${c.title}
Reason: ${c.reason || "See the portal"}
Consequence: ${consequenceText(c)}.

You can read the details and submit an appeal from the Penalties page of the placement portal.`
    );
  }
  async function resolveAbsence(t, c) {
    if (c.rule_code !== "ABSENT") return RULE_BY_CODE[c.rule_code];
    const job = c.job_id ? await t.one("SELECT job_type, intern_6m FROM jobs WHERE id = ?", [c.job_id]) : null;
    if (job && (isInternship(job.job_type) || job.intern_6m)) {
      const s = await t.one("SELECT program, batch FROM students WHERE id = ?", [c.student_id]);
      return RULE_BY_CODE[studentGroup(s) === "prefinal_btech" ? "B2" : "B1"];
    }
    const prior = await t.one(
      `SELECT COUNT(*) AS n FROM penalty_cases WHERE student_id = ? AND cycle = ? AND rule_code IN ('A1','A2','A3') AND status IN ('active','completed')`,
      [c.student_id, c.cycle]
    );
    return RULE_BY_CODE[["A1", "A2", "A3"][Math.min(Number(prior.n), 2)]];
  }
  async function confirmCase(t, c, actor2, note) {
    const rule = await resolveAbsence(t, c);
    const r = fromRule(rule);
    await t.run(
      `UPDATE penalty_cases SET rule_code=?, title=?, blocks=?, scope=?, flags=?, debar_total=?, count_category=?,
       status='active', decided_by=?, decided_at=? WHERE id = ?`,
      [r.rule_code, r.title, r.blocks, r.scope, r.flags, r.debar_total, r.count_category, actor2?.id ?? null, nowSql(), c.id]
    );
    await addEvent(t, c.id, actor2, "confirmed", note);
    await notifyImposed(t, c.id);
    await audit(t, actor2, "penalty.confirm", "penalty", c.id, { rule: r.rule_code, studentId: c.student_id });
  }
  async function closeCase(t, c, actor2, status, note) {
    await t.run(
      "UPDATE penalty_cases SET status = ?, closed_at = ?, decided_by = ?, decided_at = ? WHERE id = ?",
      [status, nowSql(), actor2?.id ?? null, nowSql(), c.id]
    );
    await addEvent(t, c.id, actor2, status, note);
    await audit(t, actor2, `penalty.${status}`, "penalty", c.id, { studentId: c.student_id, note });
    if ((status === "lifted" || status === "dismissed") && c.status !== "pending") {
      await queueNotification(
        t,
        c.student_id,
        `Placement penalty ${status === "lifted" ? "lifted" : "withdrawn"}: ${c.title}`,
        `The penalty "${c.title}" (${c.rule_code}) on your account has been ${status === "lifted" ? "lifted" : "withdrawn"}.

Note from the placement office: ${note}`
      );
    }
  }
  async function consumeDebarments(t, job) {
    const type = job.intern_6m ? "intern_6m" : job.job_type || "fulltime";
    const cases = await t.all(
      `SELECT * FROM penalty_cases WHERE status = 'active' AND blocks = 'debar_companies' AND debar_used < debar_total`
    );
    for (const c of cases) {
      if (c.count_category && c.count_category !== job.category) continue;
      if (c.scope !== "both" && c.scope === "internship" !== isInternship(type)) continue;
      const s = await t.one("SELECT * FROM students WHERE id = ?", [c.student_id]);
      if (!s || applyBlockers(s, { ...job, status: "open" }).length) continue;
      await t.run("INSERT INTO penalty_debarred_jobs (case_id, job_id) VALUES (?,?)", [c.id, job.id]);
      const used = Number(c.debar_used) + 1;
      const done = used >= Number(c.debar_total);
      await t.run(
        "UPDATE penalty_cases SET debar_used = ?, status = ?, closed_at = ? WHERE id = ?",
        [used, done ? "completed" : "active", done ? nowSql() : null, c.id]
      );
      if (done) await addEvent(t, c.id, null, "completed", `All ${c.debar_total} companies counted`);
    }
  }
  async function flagAbsences(t, round, actor2, { create = true } = {}) {
    const rows = await t.all(
      `SELECT ar.id AS ar_id, ar.attendance, a.id AS application_id, a.student_id, a.status
     FROM application_rounds ar JOIN applications a ON a.id = ar.application_id WHERE ar.round_id = ?`,
      [round.id]
    );
    for (const x of rows) {
      const refKey = `absent:${x.ar_id}`;
      if (x.attendance === "absent" && x.status !== "withdrawn") {
        if (!create) continue;
        if (round.seq === 1) {
          await createCase(t, {
            studentId: x.student_id,
            rule: null,
            jobId: round.job_id,
            applicationId: x.application_id,
            refKey,
            source: "system",
            status: "pending",
            actor: actor2,
            reason: `Absent at the first step "${round.name}" after registering.`
          });
        } else {
          await createCase(t, {
            studentId: x.student_id,
            rule: RULE_BY_CODE.A4,
            jobId: round.job_id,
            applicationId: x.application_id,
            refKey,
            source: "system",
            status: "pending",
            actor: actor2,
            reason: `Absent at round ${round.seq} "${round.name}" after being shortlisted.`
          });
        }
      } else if (x.attendance !== "absent") {
        const open = await t.one("SELECT * FROM penalty_cases WHERE ref_key = ? AND status = 'pending'", [refKey]);
        if (open) await closeCase(t, open, actor2, "dismissed", "Attendance was corrected");
      }
    }
  }

  // rules/placement/services/attendanceClose.js
  async function closeAttendance(t, round, actor2, { markPending = true, auto = false } = {}) {
    const fresh = await t.one("SELECT * FROM job_rounds WHERE id = ?", [round.id]);
    const now = nowSql();
    await t.run("UPDATE attendance_sessions SET status = 'closed', closed_at = ? WHERE round_id = ? AND status = 'open'", [now, fresh.id]);
    let marked = 0;
    if (markPending) {
      const ids = await t.all(
        `SELECT ar.id FROM application_rounds ar JOIN applications a ON a.id = ar.application_id
       WHERE ar.round_id = ? AND ar.attendance = 'pending' AND a.status = 'active'`,
        [fresh.id]
      );
      for (const x of ids) {
        await t.run(
          "UPDATE application_rounds SET attendance = 'absent', marked_at = ?, marked_via = 'manual', marked_by = ?, note = 'Not present at close' WHERE id = ?",
          [now, actor2?.id ?? null, x.id]
        );
      }
      marked = ids.length;
    }
    await flagAbsences(t, fresh, actor2, { create: !fresh.attendance_reopened });
    await t.run("UPDATE job_rounds SET attendance_closed_at = ?, attendance_close_at = NULL WHERE id = ?", [now, fresh.id]);
    await audit(t, actor2, auto ? "attendance.auto_close" : "attendance.close_round", "round", fresh.id, { markedAbsent: marked, penalties: !fresh.attendance_reopened });
    return { markedAbsent: marked };
  }
  async function closeDueAttendance(db2) {
    const due = await db2.all(
      "SELECT id FROM job_rounds WHERE attendance_close_at IS NOT NULL AND attendance_close_at <= ? AND attendance_closed_at IS NULL AND status = 'active'",
      [nowSql()]
    );
    for (const x of due) {
      try {
        await db2.tx(async (t) => {
          const round = await t.one(`SELECT * FROM job_rounds WHERE id = ?${t.forUpdate}`, [x.id]);
          if (round && !round.attendance_closed_at && round.status === "active") await closeAttendance(t, round, null, { auto: true });
        });
      } catch (e) {
      }
    }
    return due.length;
  }

  // rules/placement/routes/students.js
  var SELECT = `SELECT id, roll_number, name, email, batch, program, branch, cgpa, backlogs,
  eligible_for_placement, ineligibility_reason, ineligibility_comment, banned, status, inactive_since, placed_at FROM students`;
  var dto = (s) => ({
    id: s.id,
    rollNo: s.roll_number,
    name: s.name,
    email: s.email,
    batch: s.batch,
    program: s.program,
    branch: s.branch,
    cgpa: Number(s.cgpa),
    backlogs: s.backlogs,
    eligible: !!s.eligible_for_placement,
    ineligibleReason: s.ineligibility_comment || s.ineligibility_reason,
    banned: !!s.banned,
    status: s.status,
    inactiveSince: s.inactive_since,
    placedAt: s.placed_at
  });
  function studentRoutes(db2) {
    const r = Router();
    r.get("/", async (req, res) => {
      const where = ["purged_at IS NULL"];
      const params = [];
      if (req.query.status === "active" || req.query.status === "inactive") {
        where.push("status = ?");
        params.push(req.query.status);
      }
      if (req.query.q) {
        where.push("(roll_number ILIKE ? OR name ILIKE ? OR email ILIKE ?)");
        const like = `%${String(req.query.q).slice(0, 60)}%`;
        params.push(like, like, like);
      }
      const rows = await db2.all(`${SELECT} WHERE ${where.join(" AND ")} ORDER BY roll_number LIMIT 2000`, params);
      res.json(rows.map(dto));
    });
    r.patch("/:id/status", async (req, res) => {
      const status = req.body?.status;
      if (!["active", "inactive"].includes(status)) throw bad("Status must be active or inactive");
      const s = await db2.one(`${SELECT} WHERE id = ? AND purged_at IS NULL`, [req.params.id]);
      if (!s) throw notFound("Student not found");
      if (s.status !== status) {
        await db2.tx(async (t) => {
          await t.run("UPDATE students SET status = ?, inactive_since = ? WHERE id = ?", [
            status,
            status === "inactive" ? nowSql() : null,
            s.id
          ]);
          await audit(t, req.user, status === "inactive" ? "student.deactivate" : "student.activate", "student", s.id);
        });
      }
      res.json(dto(await db2.one(`${SELECT} WHERE id = ?`, [s.id])));
    });
    return r;
  }

  // rules/placement/routes/resumes.js
  var dto2 = (r) => ({
    id: r.id,
    label: r.label,
    originalName: r.original_name,
    sizeBytes: r.size_bytes,
    createdAt: r.created_at,
    deleted: !!r.deleted_at
  });
  function resumeRoutes(db2, config2) {
    const dir = path.resolve(config2.storageDir, "resumes");
    fs.mkdirSync(dir, { recursive: true });
    const upload7 = upload_default({
      storage: upload_default.diskStorage({
        destination: dir,
        filename: (req, file, cb) => cb(null, `${uid()}.pdf`)
      }),
      limits: { fileSize: config2.resumeMaxBytes, files: 1 }
    });
    const r = Router();
    r.get("/mine", requireStudent, async (req, res) => {
      const rows = await db2.all(
        "SELECT * FROM resumes WHERE student_id = ? AND deleted_at IS NULL ORDER BY created_at DESC",
        [req.user.studentId]
      );
      res.json(rows.map(dto2));
    });
    r.post("/", requireStudent, upload7.single("file"), async (req, res) => {
      const file = req.file;
      if (!file) throw bad('Attach a PDF in the "file" field');
      const discard = () => fs.promises.unlink(file.path).catch(() => {
      });
      try {
        const fd = await fs.promises.open(file.path, "r");
        const head = Buffer.alloc(5);
        await fd.read(head, 0, 5, 0);
        await fd.close();
        if (head.toString("latin1") !== "%PDF-") throw bad("Only PDF files are accepted");
        const label = requiredStr(req.body?.label || file.originalname.replace(/\.pdf$/i, ""), "Label", 150);
        const id = uid();
        await db2.tx(async (t) => {
          await t.one("SELECT id FROM students WHERE id=? FOR UPDATE", [req.user.studentId]);
          const count = await t.one("SELECT COUNT(*) AS n FROM resumes WHERE student_id = ? AND deleted_at IS NULL", [
            req.user.studentId
          ]);
          if (Number(count.n) >= config2.resumeMaxPerStudent) {
            throw new ApiError(409, `You can keep at most ${config2.resumeMaxPerStudent} resumes. Delete one first.`);
          }
          await t.run(
            `INSERT INTO resumes (id, student_id, label, original_name, stored_name, size_bytes, created_at)
           VALUES (?,?,?,?,?,?,?)`,
            [id, req.user.studentId, label, file.originalname.slice(0, 255), file.filename, file.size, nowSql()]
          );
        });
        res.status(201).json(dto2(await db2.one("SELECT * FROM resumes WHERE id = ?", [id])));
      } catch (e) {
        await discard();
        throw e;
      }
    });
    r.delete("/:id", requireStudent, async (req, res) => {
      const row = await db2.one("SELECT * FROM resumes WHERE id = ? AND student_id = ?", [req.params.id, req.user.studentId]);
      if (!row || row.deleted_at) throw notFound("Resume not found");
      await db2.run("UPDATE resumes SET deleted_at = ? WHERE id = ?", [nowSql(), row.id]);
      res.json({ ok: true });
    });
    r.get("/:id/file", async (req, res) => {
      const row = await db2.one("SELECT * FROM resumes WHERE id = ?", [req.params.id]);
      if (!row) throw notFound("Resume not found");
      const isOwner = req.user.studentId === row.student_id;
      if (isOwner) {
        if (row.deleted_at) throw notFound("Resume not found");
      } else if (!ADMIN_ROLES.includes(req.user.role)) {
        throw new ApiError(403, "You do not have access to this");
      }
      const full = path.join(dir, path.basename(row.stored_name));
      if (!fs.existsSync(full)) throw notFound("File is no longer available");
      if (!isOwner) {
        await db2.tx((t) => audit(t, req.user, "resume.view", "resume", row.id, { studentId: row.student_id }));
      }
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `inline; filename="resume-${row.id.slice(0, 8)}.pdf"`);
      res.setHeader("Cache-Control", "private, no-store");
      res.sendFile(full);
    });
    return r;
  }

  // rules/placement/services/jobReport.js
  var REG = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
  var BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
  var W = 595.28;
  var H = 841.89;
  var M = 40;
  var TOP = 96;
  var BOTTOM = 52;
  var GREEN = "#047857";
  var INK = "#14201a";
  var MUTED = "#66726b";
  var SOFT = "#f3f5f3";
  var LINE = "#d3dad3";
  var latin = (s) => String(s ?? "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").replace(/\r/g, "").replace(/[^\n\x20-\x7E\xA0-\xFF]/g, "?");
  var esc = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  var tw = (s, size, bold) => {
    let t = 0;
    for (const ch of s) {
      const c = ch.charCodeAt(0);
      t += c >= 32 && c <= 126 ? (bold ? BOLD : REG)[c - 32] : 556;
    }
    return t * size / 1e3;
  };
  var hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(" ");
  var n2 = (n) => Number(n.toFixed(2));
  function wrapLines(text, maxW, size, bold) {
    const out = [];
    for (const para of latin(text).split("\n")) {
      let line = "";
      for (let word of para.split(/\s+/).filter(Boolean)) {
        while (tw(word, size, bold) > maxW) {
          let k = word.length;
          while (k > 1 && tw(word.slice(0, k), size, bold) > maxW) k--;
          if (line) {
            out.push(line);
            line = "";
          }
          out.push(word.slice(0, k));
          word = word.slice(k);
        }
        const test = line ? `${line} ${word}` : word;
        if (tw(test, size, bold) > maxW && line) {
          out.push(line);
          line = word;
        } else line = test;
      }
      out.push(line);
    }
    return out.length ? out : [""];
  }
  function buildJobReport({ title = "Training & Placement @ IIITD", sections, heading, subheading, generated, footer }) {
    const pages = [];
    let ops;
    let y;
    const newPage = () => {
      ops = [];
      pages.push(ops);
      y = TOP;
    };
    const Y = (v) => n2(H - v);
    const rect = (x, top, w, h, c) => ops.push(`${hex(c)} rg ${n2(x)} ${Y(top + h)} ${n2(w)} ${n2(h)} re f`);
    const put = (s, x, base, size, color, bold) => ops.push(`BT /${bold ? "F2" : "F1"} ${size} Tf ${hex(color)} rg ${n2(x)} ${Y(base)} Td (${esc(latin(s))}) Tj ET`);
    const need = (h) => {
      if (y + h > H - BOTTOM) newPage();
    };
    newPage();
    for (const l of wrapLines(heading, W - 2 * M, 17, true)) {
      put(l, M, y + 12, 17, INK, true);
      y += 22;
    }
    y -= 4;
    for (const l of wrapLines(subheading || "", W - 2 * M, 10.5, false)) {
      if (l) {
        put(l, M, y + 12, 10.5, MUTED, false);
        y += 15;
      }
    }
    y += 8;
    const section = (name) => {
      need(60);
      rect(M, y, W - 2 * M, 20, GREEN);
      put(name.toUpperCase(), M + 8, y + 14, 9.5, "#ffffff", true);
      y += 28;
    };
    const KW = 150;
    const VW = W - 2 * M - KW - 16;
    const pair = (k, v, i) => {
      const lines = wrapLines(v == null || v === "" ? "-" : String(v), VW, 10, false);
      const hgt = Math.max(1, lines.length) * 13 + 8;
      need(hgt);
      if (i % 2 === 0) rect(M, y, W - 2 * M, hgt, SOFT);
      put(k, M + 8, y + 14, 9, MUTED, true);
      lines.forEach((l, j) => put(l, M + KW + 8, y + 14 + j * 13, 10, INK, false));
      y += hgt;
    };
    const table = (head, rows, widths) => {
      const total2 = widths.reduce((a, b) => a + b, 0);
      const sc = (W - 2 * M) / total2;
      const ws = widths.map((w) => w * sc);
      const cell = (cols, bold, fill, color) => {
        const wrapped = cols.map((c, i) => wrapLines(c == null || c === "" ? "-" : String(c), ws[i] - 12, 9.5, bold));
        const hgt = Math.max(...wrapped.map((l) => l.length)) * 12.5 + 8;
        need(hgt);
        if (fill) rect(M, y, W - 2 * M, hgt, fill);
        let x = M;
        wrapped.forEach((ls, i) => {
          ls.forEach((l, j) => put(l, x + 6, y + 13 + j * 12.5, 9.5, color, bold));
          x += ws[i];
        });
        y += hgt;
        ops.push(`${hex(LINE)} RG 0.5 w ${M} ${Y(y)} m ${n2(W - M)} ${Y(y)} l S`);
      };
      cell(head, true, "#e5ede8", INK);
      rows.forEach((r) => cell(r, false, null, INK));
    };
    for (const s of sections) {
      section(s.name);
      if (s.pairs) s.pairs.forEach(([k, v], i) => pair(k, v, i));
      if (s.table) table(s.table.head, s.table.rows, s.table.widths);
      if (s.text !== void 0) {
        const ls = wrapLines(s.text || "-", W - 2 * M - 16, 10, false);
        for (const l of ls) {
          need(14);
          put(l, M + 8, y + 11, 10, INK, false);
          y += 13.5;
        }
        y += 4;
      }
      y += 12;
    }
    pages.forEach((p, i) => {
      ops = p;
      const keep = ops.splice(0);
      rect(0, 0, W, 64, GREEN);
      put(title, M, 32, 15, "#ffffff", true);
      put("Job report", M, 50, 10, "#d1fae5", false);
      const g = latin(generated || "");
      put(g, W - M - tw(g, 9, false), 32, 9, "#d1fae5", false);
      const hdr = ops.splice(0);
      put(`${latin(footer || "")}`, M, H - 28, 8, MUTED, false);
      const pg = `Page ${i + 1} of ${pages.length}`;
      put(pg, W - M - tw(pg, 8, false), H - 28, 8, MUTED, false);
      const ftr = ops.splice(0);
      p.push(...hdr, ...keep, ...ftr);
    });
    const parts = [];
    const off = [];
    let len = 0;
    const push = (s) => {
      const b = Buffer.from(s, "latin1");
      parts.push(b);
      len += b.length;
    };
    const nPages = pages.length;
    const first = 5 + nPages;
    const obj = (i, body) => {
      off[i] = len;
      push(`${i} 0 obj
${body}
endobj
`);
    };
    push("%PDF-1.4\n");
    obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    obj(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${5 + i} 0 R`).join(" ")}] /Count ${nPages} >>`);
    obj(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    obj(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    pages.forEach((_, i) => obj(5 + i, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${first + i} 0 R >>`));
    pages.forEach((p, i) => {
      const body = p.join("\n");
      obj(first + i, `<< /Length ${Buffer.byteLength(body, "latin1")} >>
stream
${body}
endstream`);
    });
    const total = first + nPages;
    const xref = len;
    push(`xref
0 ${total}
0000000000 65535 f 
${Array.from({ length: total - 1 }, (_, k) => `${String(off[k + 1]).padStart(10, "0")} 00000 n 
`).join("")}`);
    push(`trailer
<< /Size ${total} /Root 1 0 R >>
startxref
${xref}
%%EOF`);
    return Buffer.concat(parts);
  }
  var CATEGORY = { A_PLUS: "A+ company", A: "A company", B: "B company", INTERN: "Intern company", DREAM: "Dream company" };
  var JOB_TYPE = { fulltime: "Full-time", internship: "Internship", intern_6m: "6-month internship", intern_6m_ft: "6-month internship + FT", dream: "Dream company" };
  var KIND = { test: "Test", interview: "Interview", ppt: "PPT", gd: "PPT", other: "Other" };
  var PROG = { BTech: "B.Tech", MTech: "M.Tech" };
  var Q_KIND = { text: "Short answer", choice: "Choose one", multi: "Choose several", file: "File upload" };
  var val = (v, suffix = "") => v == null || v === "" ? "Not set" : `${v}${suffix}`;
  function jobReportPdf(job, { fmt = (d) => String(d), generated = "", groupLabel: groupLabel2 = (c) => c } = {}) {
    const programs = job.targetPrograms?.length ? job.targetPrograms : ["BTech", "MTech"];
    const crit = (prog) => {
      const b = prog === "BTech";
      return [
        [`${PROG[prog]} minimum CGPA`, val(b ? job.minCgpaBtech ?? job.minCgpa : job.minCgpaMtech ?? job.minCgpa)],
        [`${PROG[prog]} minimum 10th %`, val(b ? job.min10thBtech : job.min10thMtech)],
        [`${PROG[prog]} minimum 12th %`, val(b ? job.min12thBtech : job.min12thMtech)],
        ...b ? [] : [["M.Tech minimum B.Tech CGPA", val(job.minBtechCgpaMtech)]],
        [`${PROG[prog]} allowed branches`, (b ? job.allowedBranchesBtech : job.allowedBranchesMtech)?.length ? (b ? job.allowedBranchesBtech : job.allowedBranchesMtech).join(", ") : "All branches"]
      ];
    };
    const sections = [
      { name: "Job", pairs: [
        ["Company", job.company],
        ["Position", job.title],
        ["Status", (job.status || "").toUpperCase()],
        ["Job type", JOB_TYPE[job.jobType] || job.jobType],
        ["Company category", CATEGORY[job.category] || "Not set"],
        ["Location", val(job.location)],
        ["Pay", val(job.ctcText)],
        ["Application deadline", job.applyDeadline ? fmt(job.applyDeadline) : "Not set"],
        ["Applicants so far", job.applicantCount == null ? "-" : job.applicantCount]
      ] },
      { name: "Who can apply", pairs: [
        ["Cycle", job.cycleName ? `${job.cycleName}${job.cycleBatch ? ` (batch ${job.cycleBatch})` : ""}` : "Not set"],
        ["Programs", programs.map((p) => PROG[p] || p).join(", ")],
        ...job.targetGroups?.length ? [["Student groups", job.targetGroups.map(groupLabel2).join(", ")]] : [],
        ["Maximum backlogs", val(job.maxBacklogs)],
        ["Disability-only job", job.disabilityOnly ? "Yes" : "No"],
        ...programs.flatMap(crit)
      ] },
      { name: "Description", text: job.description || "No description added." },
      { name: `Attachments (${job.attachments?.length || 0})`, ...job.attachments?.length ? { table: { head: ["File", "Size"], rows: job.attachments.map((a) => [a.name, `${Math.max(1, Math.round(a.size / 1024))} KB`]), widths: [4, 1] } } : { text: "None" } },
      { name: `Additional questions (${job.questions?.length || 0})`, ...job.questions?.length ? { table: { head: ["#", "Question", "Type", "Required", "Options"], rows: job.questions.map((q, i) => [i + 1, q.label, Q_KIND[q.kind] || q.kind, q.required ? "Yes" : "No", (q.options || []).join(", ")]), widths: [0.5, 4, 1.5, 1.2, 3.5] } } : { text: "None" } },
      { name: `Rounds (${job.rounds?.length || 0})`, ...job.rounds?.length ? { table: { head: ["#", "Round", "Type", "Date and time", "Venue", "Status"], rows: job.rounds.map((r) => [r.seq, r.name, KIND[r.kind] || r.kind, r.scheduledAt ? fmt(r.scheduledAt) : "Not set", r.venue || "Not set", r.status]), widths: [0.5, 3, 1.3, 2.4, 2.4, 1.2] } } : { text: "No rounds added yet." } }
    ];
    return buildJobReport({
      heading: `${job.title} - ${job.company}`,
      subheading: [JOB_TYPE[job.jobType], job.location].filter(Boolean).join("  |  "),
      sections,
      generated,
      footer: `${job.company} / ${job.title}`
    });
  }

  // rules/placement/routes/jobs.js
  var GROUP_LABELS = Object.fromEntries(GROUPS.map((g) => [g.code, g.label]));
  var ROUND_KINDS = ["test", "interview", "ppt", "other"];
  function readGroups(v) {
    if (v === void 0 || v === null || v === "") return null;
    const list = Array.isArray(v) ? v : String(v).split(",");
    const codes = [...new Set(list.map((x) => String(x).trim()).filter(Boolean))];
    const unknown = codes.find((c) => !GROUP_CODES.includes(c));
    if (unknown) throw bad(`Unknown student group: ${unknown}`);
    return codes.length ? codes.join(",") : null;
  }
  var CATEGORIES = ["A_PLUS", "A", "B", "INTERN", "DREAM"];
  var JOB_TYPES = ["fulltime", "internship", "intern_6m", "intern_6m_ft", "dream"];
  var SIX_MONTH = ["intern_6m", "intern_6m_ft"];
  var flag = (v) => v === true || v === 1 || v === "1" || v === "true" ? 1 : 0;
  function readPolicy(b) {
    const category = b.category === void 0 || b.category === null || b.category === "" ? null : String(b.category);
    if (category && !CATEGORIES.includes(category)) throw bad("Category must be A+, A, B, Intern or Dream");
    let jobType = b.jobType === void 0 || b.jobType === "" ? "fulltime" : String(b.jobType);
    if (!JOB_TYPES.includes(jobType)) throw bad("Type must be full-time, internship, 6-month internship, 6-month internship + full-time or dream company");
    if (jobType === "internship" && flag(b.intern6m)) jobType = "intern_6m";
    const withdrawMinutes = num(b.withdrawMinutes, "Withdrawal window", { min: 0, max: 1440, int: true });
    return { category, jobType, withdrawMinutes: withdrawMinutes ?? 60, disabilityOnly: flag(b.disabilityOnly), intern6m: SIX_MONTH.includes(jobType) ? 1 : 0 };
  }
  var MARKS = { min10thBtech: "min_10th_btech", min12thBtech: "min_12th_btech", min10thMtech: "min_10th_mtech", min12thMtech: "min_12th_mtech", minBtechCgpaMtech: "min_btech_cgpa_mtech" };
  var MARK_LABEL = { min10thBtech: "10th marks (B.Tech)", min12thBtech: "12th marks (B.Tech)", min10thMtech: "10th marks (M.Tech)", min12thMtech: "12th marks (M.Tech)", minBtechCgpaMtech: "B.Tech CGPA (M.Tech)" };
  var readMarks = (b) => Object.fromEntries(Object.entries(MARKS).map(([k, col]) => [col, num(b[k], MARK_LABEL[k], { min: 0, max: k === "minBtechCgpaMtech" ? 10 : 100 })]));
  var branchList = (v, program) => {
    const raw = Array.isArray(v) ? v : String(v ?? "").split(",");
    const out = [];
    for (const item of raw.map((x) => String(x).trim()).filter(Boolean)) {
      const exact = canonicalBranch(item, program);
      if (!exact) throw bad(`Unknown branch${program ? ` for ${program === "BTech" ? "B.Tech" : "M.Tech"}` : ""}: ${item}`);
      if (!out.includes(exact)) out.push(exact);
    }
    return out.length ? out.join(",") : null;
  };
  function readPay(b, old = {}) {
    const pick = (key, col, label, opts) => b[key] !== void 0 ? num(b[key], label, opts) : old[col] == null ? null : Number(old[col]);
    const out = {
      ctc_min: pick("ctcMin", "ctc_min", "CTC", { min: 0, max: 1e3 }),
      ctc_max: pick("ctcMax", "ctc_max", "CTC", { min: 0, max: 1e3 }),
      stipend_min: pick("stipendMin", "stipend_min", "Stipend", { min: 0, max: 1e7, int: true }),
      stipend_max: pick("stipendMax", "stipend_max", "Stipend", { min: 0, max: 1e7, int: true })
    };
    if (out.ctc_min == null) out.ctc_max = null;
    if (out.stipend_min == null) out.stipend_max = null;
    if (out.ctc_max != null && out.ctc_max < out.ctc_min) throw bad("The highest CTC cannot be lower than the lowest");
    if (out.stipend_max != null && out.stipend_max < out.stipend_min) throw bad("The highest stipend cannot be lower than the lowest");
    return out;
  }
  var payChanged = (b) => ["ctcMin", "ctcMax", "stipendMin", "stipendMax"].some((k) => b[k] !== void 0);
  var textFromPay = (p) => payText({ ctcMin: p.ctc_min, ctcMax: p.ctc_max, stipendMin: p.stipend_min, stipendMax: p.stipend_max });
  var jobDto = (r) => ({
    id: r.id,
    companyId: r.company_id,
    company: r.company_name,
    title: r.title,
    description: r.description,
    location: r.location,
    ctcText: r.ctc_text,
    ctcMin: r.ctc_min == null ? null : Number(r.ctc_min),
    ctcMax: r.ctc_max == null ? null : Number(r.ctc_max),
    stipendMin: r.stipend_min == null ? null : Number(r.stipend_min),
    stipendMax: r.stipend_max == null ? null : Number(r.stipend_max),
    min10thBtech: r.min_10th_btech == null ? null : Number(r.min_10th_btech),
    min12thBtech: r.min_12th_btech == null ? null : Number(r.min_12th_btech),
    min10thMtech: r.min_10th_mtech == null ? null : Number(r.min_10th_mtech),
    min12thMtech: r.min_12th_mtech == null ? null : Number(r.min_12th_mtech),
    minBtechCgpaMtech: r.min_btech_cgpa_mtech == null ? null : Number(r.min_btech_cgpa_mtech),
    minCgpaBtech: r.min_cgpa_btech == null ? null : Number(r.min_cgpa_btech),
    minCgpaMtech: r.min_cgpa_mtech == null ? null : Number(r.min_cgpa_mtech),
    allowedBranchesBtech: parseList(r.allowed_branches_btech),
    allowedBranchesMtech: parseList(r.allowed_branches_mtech),
    attachments: r.attachments || [],
    questions: r.questions || [],
    minCgpa: r.min_cgpa == null ? null : Number(r.min_cgpa),
    maxBacklogs: r.max_backlogs == null ? null : Number(r.max_backlogs),
    allowedBranches: r.allowed_branches ? r.allowed_branches.split(",").map((s) => s.trim()).filter(Boolean) : [],
    batch: r.batch,
    targetGroups: parseGroups(r.target_groups),
    applyDeadline: r.apply_deadline,
    category: r.category || null,
    jobType: r.job_type === "intern_6m_ft" ? "intern_6m_ft" : r.intern_6m ? "intern_6m" : r.job_type || "fulltime",
    withdrawMinutes: r.withdraw_minutes == null ? 60 : Number(r.withdraw_minutes),
    cycleId: r.cycle_id || null,
    cycleName: r.cycle_name || null,
    cycleBatch: r.cycle_batch == null ? null : Number(r.cycle_batch),
    targetPrograms: parseList(r.target_programs),
    disabilityOnly: !!r.disability_only,
    intern6m: !!r.intern_6m,
    status: r.status,
    createdAt: r.created_at
  });
  var roundDto = (r) => ({
    id: r.id,
    jobId: r.job_id,
    seq: r.seq,
    name: r.name,
    kind: r.kind,
    scheduledAt: r.scheduled_at,
    venue: r.venue,
    status: r.status
  });
  var JOB_SELECT = `SELECT j.*, c.name AS company_name, cy.name AS cycle_name FROM jobs j JOIN companies c ON c.id = j.company_id LEFT JOIN placement_cycles cy ON cy.id = j.cycle_id`;
  var QUESTION_KINDS = ["text", "choice", "multi", "file"];
  var ANSWER_FILE_EXT = /* @__PURE__ */ new Set([".pdf", ".png", ".jpg", ".jpeg", ".doc", ".docx"]);
  var questionDto = (x) => ({ id: x.id, label: x.label, kind: x.kind, options: x.options ? JSON.parse(x.options) : [], required: !!x.required });
  function readQuestions(v) {
    if (v === void 0) return void 0;
    if (!Array.isArray(v)) throw bad("Questions must be a list");
    if (v.length > 15) throw bad("At most 15 additional questions");
    return v.map((x, i) => {
      const label = requiredStr(x.label, `Question ${i + 1}`, 300);
      const kind = QUESTION_KINDS.includes(x.kind) ? x.kind : "text";
      let options = null;
      if (kind === "choice" || kind === "multi") {
        options = [...new Set((Array.isArray(x.options) ? x.options : String(x.options || "").split("\n")).map((o) => String(o).trim()).filter(Boolean))];
        if (options.length < 2) throw bad(`Question ${i + 1}: add at least two options`);
        if (options.length > 20 || options.some((o) => o.length > 100)) throw bad(`Question ${i + 1}: at most 20 options of 100 characters`);
      }
      return { id: x.id && typeof x.id === "string" ? x.id : null, label, kind, options, required: x.required === false ? 0 : 1 };
    });
  }
  async function syncQuestions(t, jobId, list) {
    const have = new Set((await t.all("SELECT id FROM placement_job_questions WHERE job_id = ?", [jobId])).map((x) => x.id));
    const keep = /* @__PURE__ */ new Set();
    for (let i = 0; i < list.length; i++) {
      const x = list[i];
      const opts = x.options ? JSON.stringify(x.options) : null;
      if (x.id && have.has(x.id)) {
        keep.add(x.id);
        await t.run("UPDATE placement_job_questions SET seq = ?, label = ?, kind = ?, options = ?, required = ? WHERE id = ?", [i + 1, x.label, x.kind, opts, x.required, x.id]);
      } else {
        await t.run("INSERT INTO placement_job_questions (id, job_id, seq, label, kind, options, required) VALUES (?,?,?,?,?,?,?)", [uid(), jobId, i + 1, x.label, x.kind, opts, x.required]);
      }
    }
    for (const id of have) if (!keep.has(id)) await t.run("DELETE FROM placement_job_questions WHERE id = ?", [id]);
  }
  async function loadAttachments(q, jobs) {
    if (!jobs.length) return jobs;
    const rows = await q.all(`SELECT id, job_id, file_name, size_bytes FROM placement_job_attachments WHERE job_id IN (${placeholders(jobs)}) ORDER BY created_at, file_name`, jobs.map((j) => j.id));
    const qs = await q.all(`SELECT * FROM placement_job_questions WHERE job_id IN (${placeholders(jobs)}) ORDER BY seq`, jobs.map((j) => j.id));
    return jobs.map((j) => ({
      ...j,
      attachments: rows.filter((a) => a.job_id === j.id).map((a) => ({ id: a.id, name: a.file_name, size: Number(a.size_bytes) })),
      questions: qs.filter((x) => x.job_id === j.id).map(questionDto)
    }));
  }
  function readRound(input, i) {
    const kind = input.kind || "test";
    if (!ROUND_KINDS.includes(kind)) throw bad(`Round ${i + 1}: kind must be one of ${ROUND_KINDS.join(", ")}`);
    return {
      name: requiredStr(input.name, `Round ${i + 1} name`, 200),
      kind,
      scheduledAt: toSql(input.scheduledAt),
      venue: str(input.venue, 200)
    };
  }
  function hiddenReasons(student, job) {
    const why = [];
    if (job.status !== "open") why.push(job.status === "draft" ? "The job is still a draft. Open it from the job page." : "The job is closed. Reopen it from the job page.");
    if (job.cycle_id) {
      const mism = cycleBlockers(student, job);
      if (mism.length) why.push(`The job is in the "${job.cycle_name}" cycle (batch ${job.cycle_batch}, ${parseList(job.cycle_programs).join(" + ")}); this student is ${student.program} batch ${student.batch}.`);
    } else {
      const groups = parseGroups(job.target_groups);
      const mine = studentGroup(student);
      if (groups.length && !groups.includes(mine)) {
        why.push(`The job is for ${groups.map((g) => GROUP_LABELS[g] || g).join(" / ")}; this student is in "${GROUP_LABELS[mine]}" (${student.program} batch ${student.batch}, final year is ${finalYear()}).`);
      }
      if (job.batch != null && Number(student.batch) !== Number(job.batch)) why.push(`The job is only for the ${job.batch} batch.`);
    }
    if (job.disability_only && !student.is_disabled) why.push("The job is only for specially abled candidates; this student is not marked as one.");
    return why;
  }
  async function resolveCycle(q, { cycleId, targetPrograms }, { required = false } = {}) {
    if (!cycleId) {
      if (required && Number((await q.one("SELECT COUNT(*) AS n FROM placement_cycles")).n) > 0) throw bad("Choose a cycle for this job");
      return { cycle_id: null, cycle_batch: null, cycle_programs: null, target_programs: null };
    }
    const cycle = await q.one("SELECT * FROM placement_cycles WHERE id = ?", [cycleId]);
    if (!cycle) throw bad("Unknown cycle");
    const own = parseList(cycle.programs);
    const picked = [...new Set((Array.isArray(targetPrograms) ? targetPrograms : parseList(targetPrograms)).map(String))];
    if (picked.some((p) => !own.includes(p))) throw bad(`This cycle only covers ${own.join(" and ")}`);
    return {
      cycle_id: cycle.id,
      cycle_batch: Number(cycle.batch),
      cycle_programs: cycle.programs,
      target_programs: picked.length && picked.length < own.length ? picked.join(",") : null
    };
  }
  function jobRoutes(db2, config2 = {}, mailer2 = null, findAdminEmails2 = null) {
    const r = Router();
    const attDir = path.resolve(config2.storageDir || "./storage", "job-attachments");
    fs.mkdirSync(attDir, { recursive: true });
    const attMax = config2.jobAttachmentMaxBytes || 10 * 1024 * 1024;
    const attUpload = upload_default({
      storage: upload_default.diskStorage({ destination: attDir, filename: (req, file, cb) => cb(null, crypto.randomUUID()) }),
      limits: { fileSize: attMax, files: 10 }
    });
    const dropFile = (name) => name ? fs.promises.unlink(path.join(attDir, path.basename(name))).catch(() => {
    }) : Promise.resolve();
    r.get("/meta", requireRoles(...ADMIN_ROLES), (req, res) => {
      res.json({ finalYear: finalYear(), groups: groupOptions() });
    });
    r.get("/final-year", (req, res) => res.json({ finalYear: finalYear() }));
    r.get("/companies", requireRoles(...ADMIN_ROLES), async (req, res) => {
      res.json(await db2.all("SELECT id, name, website FROM companies ORDER BY name"));
    });
    r.get("/", requireStudent, async (req, res) => {
      {
        const student = await db2.one(
          "SELECT id, status, eligible_for_placement, banned, cgpa, backlogs, branch, batch, program, is_disabled, eligible_6m_intern, tenth_percent, twelfth_percent, btech_cgpa FROM students WHERE id = ?",
          [req.user.studentId]
        );
        const mine = await db2.all("SELECT job_id, status, withdrawn_by_student FROM applications WHERE student_id = ?", [student.id]);
        const applied = new Map(mine.map((a) => [a.job_id, a.status]));
        const reopenable = new Set(mine.filter((a) => a.status === "withdrawn" && a.withdrawn_by_student).map((a) => a.job_id));
        const jobs = (await loadAttachments(db2, await db2.all(`${JOB_SELECT} WHERE j.status = 'open' ORDER BY j.created_at DESC`))).filter((j) => applied.has(j.id) || hiddenReasons(student, j).length === 0);
        const roundRows = jobs.length ? await db2.all(
          `SELECT * FROM job_rounds WHERE job_id IN (${placeholders(jobs)}) ORDER BY seq`,
          jobs.map((j) => j.id)
        ) : [];
        const penaltiesFor = await studentPenaltyLookup(db2, student.id);
        return res.json(
          await Promise.all(jobs.map(async (j) => {
            const taken = applied.has(j.id) && !reopenable.has(j.id);
            const blockers = taken ? [] : applyBlockers(student, j);
            if (!taken && !blockers.length) blockers.push(...penaltiesFor(j));
            return {
              ...jobDto(j),
              rounds: roundRows.filter((x) => x.job_id === j.id).map(roundDto),
              applicationStatus: applied.get(j.id) || null,
              canApply: !taken && blockers.length === 0,
              blockers
            };
          }))
        );
      }
    });
    r.get("/manage", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const scope = await cycleScope(db2, req.query);
      const jobs = await db2.all(`${JOB_SELECT} WHERE 1 = 1${scope.jobSql} ORDER BY j.created_at DESC`, scope.jobArgs);
      const counts = await db2.all("SELECT job_id, COUNT(*) AS n FROM applications GROUP BY job_id");
      const cm = new Map(counts.map((c) => [c.job_id, Number(c.n)]));
      res.json(jobs.map((j) => ({ ...jobDto(j), applicantCount: cm.get(j.id) || 0 })));
    });
    r.post("/", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const b = req.body || {};
      const title = requiredStr(b.title, "Title", 200);
      const companyName = str(b.companyName, 200);
      if (!companyName && !b.companyId) throw bad("Company is required");
      if (!Array.isArray(b.rounds) || b.rounds.length === 0) throw bad("Add at least one round");
      if (b.rounds.length > 12) throw bad("At most 12 rounds");
      const rounds = b.rounds.map(readRound);
      const questions = readQuestions(b.questions);
      const cyc = await resolveCycle(db2, b, { required: true });
      const fields = {
        description: str(b.description, 2e4),
        location: str(b.location, 200),
        ...readPay(b),
        ctcText: payChanged(b) ? textFromPay(readPay(b)) : str(b.ctcText, 100),
        minCgpa: num(b.minCgpa, "Minimum CGPA", { min: 0, max: 10 }),
        minCgpaBtech: num(b.minCgpaBtech, "Minimum CGPA (B.Tech)", { min: 0, max: 10 }),
        minCgpaMtech: num(b.minCgpaMtech, "Minimum CGPA (M.Tech)", { min: 0, max: 10 }),
        allowedBranchesBtech: branchList(b.allowedBranchesBtech, "BTech"),
        allowedBranchesMtech: branchList(b.allowedBranchesMtech, "MTech"),
        ...readMarks(b),
        allowedBranches: branchList(b.allowedBranches),
        maxBacklogs: num(b.maxBacklogs, "Maximum backlogs", { min: 0, max: 50, int: true }),
        // Inside a cycle the cycle decides who can apply, so the older group list is not used.
        targetGroups: cyc.cycle_id ? null : readGroups(b.targetGroups),
        applyDeadline: toSql(b.applyDeadline),
        ...readPolicy(b)
      };
      const jobId = uid();
      await db2.tx(async (t) => {
        let companyId = b.companyId;
        if (companyName) {
          const existing = await t.one("SELECT id FROM companies WHERE name = ?", [companyName]);
          if (existing) companyId = existing.id;
          else {
            companyId = uid();
            await t.run("INSERT INTO companies (id, name, created_at) VALUES (?,?,?)", [companyId, companyName, nowSql()]);
          }
        } else if (!await t.one("SELECT id FROM companies WHERE id = ?", [companyId])) {
          throw bad("Unknown company");
        }
        await t.run(
          `INSERT INTO jobs (id, company_id, title, description, location, ctc_text, min_cgpa, max_backlogs, allowed_branches,
                           target_groups, apply_deadline, category, job_type, withdraw_minutes, disability_only, intern_6m,
                           cycle_id, cycle_batch, cycle_programs, target_programs,
                           min_cgpa_btech, min_cgpa_mtech, allowed_branches_btech, allowed_branches_mtech,
                           min_10th_btech, min_12th_btech, min_10th_mtech, min_12th_mtech, min_btech_cgpa_mtech,
                           ctc_min, ctc_max, stipend_min, stipend_max, status, created_by, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'draft',?,?)`,
          [
            jobId,
            companyId,
            title,
            fields.description,
            fields.location,
            fields.ctcText,
            fields.minCgpa,
            fields.maxBacklogs,
            fields.allowedBranches,
            fields.targetGroups,
            fields.applyDeadline,
            fields.category,
            fields.jobType,
            fields.withdrawMinutes,
            fields.disabilityOnly,
            fields.intern6m,
            cyc.cycle_id,
            cyc.cycle_batch,
            cyc.cycle_programs,
            cyc.target_programs,
            fields.minCgpaBtech,
            fields.minCgpaMtech,
            fields.allowedBranchesBtech,
            fields.allowedBranchesMtech,
            fields.min_10th_btech,
            fields.min_12th_btech,
            fields.min_10th_mtech,
            fields.min_12th_mtech,
            fields.min_btech_cgpa_mtech,
            fields.ctc_min,
            fields.ctc_max,
            fields.stipend_min,
            fields.stipend_max,
            req.user.id,
            nowSql()
          ]
        );
        for (let i = 0; i < rounds.length; i++) {
          const x = rounds[i];
          await t.run(
            `INSERT INTO job_rounds (id, job_id, seq, name, kind, scheduled_at, venue, status) VALUES (?,?,?,?,?,?,?,?)`,
            [uid(), jobId, i + 1, x.name, x.kind, x.scheduledAt, x.venue, i === 0 ? "active" : "pending"]
          );
        }
        if (questions?.length) await syncQuestions(t, jobId, questions);
        await audit(t, req.user, "job.create", "job", jobId, { title });
      });
      res.status(201).json(jobDto(await db2.one(`${JOB_SELECT} WHERE j.id = ?`, [jobId])));
    });
    const jobDetail = async (job) => {
      const rounds = await db2.all("SELECT * FROM job_rounds WHERE job_id = ? ORDER BY seq", [job.id]);
      const stats = await db2.all(
        `SELECT ar.round_id, ar.attendance, ar.outcome, COUNT(*) AS n
       FROM application_rounds ar JOIN applications a ON a.id = ar.application_id
       WHERE a.job_id = ? AND a.status <> 'withdrawn' GROUP BY ar.round_id, ar.attendance, ar.outcome`,
        [job.id]
      );
      const applicantCount = Number((await db2.one("SELECT COUNT(*) AS n FROM applications WHERE job_id = ? AND status <> 'withdrawn'", [job.id])).n);
      return {
        ...jobDto((await loadAttachments(db2, [job]))[0]),
        applicantCount,
        rounds: rounds.map((x) => {
          const mine = stats.filter((s) => s.round_id === x.id);
          const sum = (f) => mine.filter(f).reduce((a, s) => a + Number(s.n), 0);
          return {
            ...roundDto(x),
            participants: sum(() => true),
            present: sum((s) => s.attendance === "present"),
            shortlisted: sum((s) => s.outcome === "shortlisted")
          };
        })
      };
    };
    r.get("/:id", requireRoles(...STAFF_ROLES), async (req, res) => {
      const job = await db2.one(`${JOB_SELECT} WHERE j.id = ?`, [req.params.id]);
      if (!job) throw notFound("Job not found");
      if (job.status === "draft" && !ADMIN_ROLES.includes(req.user.role)) throw notFound("Job not found");
      res.json(await jobDetail(job));
    });
    const reportFile = async (job) => {
      const detail = await jobDetail(job);
      const pdf = jobReportPdf(detail, { fmt: fmtIst, generated: fmtIst(nowSql()), groupLabel: (c) => GROUP_LABELS[c] || c });
      const name = `job-report-${`${job.company_name}-${job.title}`.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80)}.pdf`;
      return { pdf, name };
    };
    r.get("/:id/report.pdf", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const job = await db2.one(`${JOB_SELECT} WHERE j.id = ?`, [req.params.id]);
      if (!job) throw notFound("Job not found");
      const { pdf, name } = await reportFile(job);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${name}"`);
      res.send(pdf);
    });
    r.patch("/:id", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const job = await db2.one(`${JOB_SELECT} WHERE j.id = ?`, [req.params.id]);
      if (!job) throw notFound("Job not found");
      const b = req.body || {};
      const questions = readQuestions(b.questions);
      let opened = false;
      await db2.tx(async (t) => {
        if (b.status !== void 0) {
          if (!["draft", "open", "closed"].includes(b.status)) throw bad("Invalid status");
          if (b.status === "draft" && job.status !== "draft") throw conflict("A published job cannot go back to draft");
          const willHaveCycle = b.cycleId !== void 0 ? !!b.cycleId : !!job.cycle_id;
          if (b.status === "open" && !willHaveCycle && Number((await t.one("SELECT COUNT(*) AS n FROM placement_cycles")).n) > 0) {
            throw conflict("Put this job in a cycle before opening it.");
          }
          if (b.status === "open" && job.status === "closed") {
            const done = await t.one("SELECT COUNT(*) AS n FROM job_rounds WHERE job_id = ? AND status = 'done'", [job.id]);
            if (Number(done.n) > 0) throw conflict("Applications cannot reopen once a round has been finalised");
          }
          opened = b.status === "open" && job.status === "draft";
          await t.run("UPDATE jobs SET status = ? WHERE id = ?", [b.status, job.id]);
          await audit(t, req.user, `job.${b.status}`, "job", job.id);
        }
        const map = {
          title: () => requiredStr(b.title, "Title", 200),
          description: () => str(b.description, 2e4),
          location: () => str(b.location, 200),
          ctc_text: () => str(b.ctcText, 100),
          min_cgpa: () => num(b.minCgpa, "Minimum CGPA", { min: 0, max: 10 }),
          max_backlogs: () => num(b.maxBacklogs, "Maximum backlogs", { min: 0, max: 50, int: true }),
          target_groups: () => readGroups(b.targetGroups),
          apply_deadline: () => toSql(b.applyDeadline),
          category: () => readPolicy({ category: b.category }).category,
          min_cgpa_btech: () => num(b.minCgpaBtech, "Minimum CGPA (B.Tech)", { min: 0, max: 10 }),
          min_cgpa_mtech: () => num(b.minCgpaMtech, "Minimum CGPA (M.Tech)", { min: 0, max: 10 }),
          ...Object.fromEntries(Object.entries(MARKS).map(([k, col]) => [col, () => readMarks(b)[col]])),
          withdraw_minutes: () => readPolicy({ withdrawMinutes: b.withdrawMinutes }).withdrawMinutes,
          disability_only: () => flag(b.disabilityOnly)
        };
        const present = {
          title: "title",
          description: "description",
          location: "location",
          ctc_text: "ctcText",
          min_cgpa: "minCgpa",
          max_backlogs: "maxBacklogs",
          target_groups: "targetGroups",
          apply_deadline: "applyDeadline",
          category: "category",
          withdraw_minutes: "withdrawMinutes",
          min_cgpa_btech: "minCgpaBtech",
          min_cgpa_mtech: "minCgpaMtech",
          ...Object.fromEntries(Object.entries(MARKS).map(([k, col]) => [col, k])),
          disability_only: "disabilityOnly"
        };
        for (const [col, key] of Object.entries(present)) {
          if (b[key] !== void 0) await t.run(`UPDATE jobs SET ${col} = ? WHERE id = ?`, [map[col](), job.id]);
        }
        const extra = [];
        if (b.jobType !== void 0 || b.intern6m !== void 0) {
          const oldType = job.job_type === "intern_6m_ft" ? "intern_6m_ft" : job.intern_6m ? "intern_6m" : job.job_type || "fulltime";
          let nextType = b.jobType !== void 0 ? b.jobType : oldType;
          if (b.intern6m !== void 0 && b.jobType === void 0) nextType = flag(b.intern6m) ? "intern_6m" : SIX_MONTH.includes(oldType) ? "internship" : oldType;
          const pol = readPolicy({ jobType: nextType, intern6m: b.jobType === void 0 ? void 0 : b.intern6m });
          await t.run("UPDATE jobs SET job_type = ?, intern_6m = ? WHERE id = ?", [pol.jobType, pol.intern6m, job.id]);
          if (pol.jobType !== oldType) extra.push("jobType");
        }
        if (payChanged(b)) {
          const p = readPay(b, job);
          await t.run(
            "UPDATE jobs SET ctc_min = ?, ctc_max = ?, stipend_min = ?, stipend_max = ?, ctc_text = ? WHERE id = ?",
            [p.ctc_min, p.ctc_max, p.stipend_min, p.stipend_max, textFromPay(p), job.id]
          );
          extra.push("pay");
        }
        for (const [col, key, prog] of [["allowed_branches_btech", "allowedBranchesBtech", "BTech"], ["allowed_branches_mtech", "allowedBranchesMtech", "MTech"]]) {
          if (b[key] !== void 0) {
            await t.run(`UPDATE jobs SET ${col} = ? WHERE id = ?`, [branchList(b[key], prog), job.id]);
            extra.push(key);
          }
        }
        if (b.allowedBranches !== void 0) {
          await t.run("UPDATE jobs SET allowed_branches = ? WHERE id = ?", [branchList(b.allowedBranches), job.id]);
        }
        if (b.cycleId !== void 0 || b.targetPrograms !== void 0) {
          const nextCycle = b.cycleId !== void 0 ? b.cycleId || null : job.cycle_id;
          if (b.cycleId !== void 0 && nextCycle !== (job.cycle_id || null)) {
            if (!nextCycle) throw bad("A job has to stay in a cycle");
            const apps = await t.all("SELECT a.id, s.batch, s.program, s.roll_number FROM applications a JOIN students s ON s.id = a.student_id WHERE a.job_id = ?", [job.id]);
            if (job.cycle_id && apps.length) throw conflict("This job already has applicants, so it cannot move to another cycle.");
            const target = await t.one("SELECT * FROM placement_cycles WHERE id = ?", [nextCycle]);
            if (!target) throw bad("Unknown cycle");
            const outside = apps.filter((a) => !inCycle(a, target));
            if (outside.length) throw conflict(`${outside.length} applicant(s) are not in the "${target.name}" cycle (for example ${outside[0].roll_number}), so the job cannot be moved there.`);
          }
          const cyc = await resolveCycle(t, { cycleId: nextCycle, targetPrograms: b.targetPrograms !== void 0 ? b.targetPrograms : parseList(job.target_programs) });
          await t.run(
            "UPDATE jobs SET cycle_id = ?, cycle_batch = ?, cycle_programs = ?, target_programs = ? WHERE id = ?",
            [cyc.cycle_id, cyc.cycle_batch, cyc.cycle_programs, cyc.target_programs, job.id]
          );
          if (cyc.cycle_id) await t.run("UPDATE jobs SET target_groups = NULL, batch = NULL WHERE id = ?", [job.id]);
        }
        if (questions) await syncQuestions(t, job.id, questions);
        const changed = [...Object.entries(present).filter(([, key]) => b[key] !== void 0).map(([, key]) => key), ...extra];
        if (b.allowedBranches !== void 0) changed.push("allowedBranches");
        if (b.cycleId !== void 0) changed.push("cycleId");
        if (questions) changed.push("questions");
        if (b.targetPrograms !== void 0) changed.push("targetPrograms");
        if (changed.length) await audit(t, req.user, "job.update", "job", job.id, { fields: changed });
        if (opened) {
          const fresh = await t.one(`${JOB_SELECT} WHERE j.id = ?`, [job.id]);
          const pool2 = await t.all(
            `SELECT s.id, s.status, s.eligible_for_placement, s.banned, s.cgpa, s.backlogs, s.branch, s.batch, s.program, s.is_disabled, s.eligible_6m_intern, s.tenth_percent, s.twelfth_percent, s.btech_cgpa
           FROM students s WHERE s.purged_at IS NULL`
          );
          await consumeDebarments(t, fresh);
          const penalised = await loadPenaltyIndex(t, fresh);
          const eligible = pool2.filter((st) => applyBlockers(st, { ...fresh, status: "open" }).length === 0 && penalised(st.id).length === 0);
          for (const s of eligible) {
            await queueNotification(
              t,
              s.id,
              `New opening: ${job.title} at ${job.company_name}`,
              `${job.company_name} is hiring for ${job.title}. Sign in to the placement portal to apply.`
            );
          }
        }
      });
      res.json(jobDto(await db2.one(`${JOB_SELECT} WHERE j.id = ?`, [job.id])));
      if (opened) {
        try {
          const to = findAdminEmails2 ? await findAdminEmails2() : [];
          if (mailer2?.sendMail && to.length) {
            const fresh = await db2.one(`${JOB_SELECT} WHERE j.id = ?`, [job.id]);
            const { pdf, name } = await reportFile(fresh);
            await mailer2.sendMail(
              to,
              `Job opened: ${fresh.title} at ${fresh.company_name}`,
              `${fresh.title} at ${fresh.company_name} is now open for students. ${req.user.email ? `Opened by ${req.user.email}. ` : ""}The full job report is attached.`,
              [{ filename: name, content: pdf, contentType: "application/pdf" }]
            );
          }
        } catch (e) {
        }
      }
    });
    r.post("/:id/attachments", requireRoles(...ADMIN_ROLES), attUpload.array("files", 10), async (req, res) => {
      const files = req.files || [];
      const dropAll = () => Promise.all(files.map((f) => dropFile(f.filename)));
      const job = await db2.one("SELECT id FROM jobs WHERE id = ?", [req.params.id]);
      if (!files.length) throw bad('Attach one or more files in the "files" field');
      if (!job) {
        await dropAll();
        throw notFound("Job not found");
      }
      const have = Number((await db2.one("SELECT COUNT(*) AS n FROM placement_job_attachments WHERE job_id = ?", [job.id])).n);
      if (have + files.length > 10) {
        await dropAll();
        throw conflict(`A job can have at most 10 attachments (it has ${have}).`);
      }
      const added = [];
      await db2.tx(async (t) => {
        for (const f of files) {
          const name = (Buffer.from(f.originalname, "latin1").toString("utf8") || "attachment").replace(/[\\/\r\n"]/g, "_").slice(0, 200);
          const id = uid();
          await t.run("INSERT INTO placement_job_attachments (id, job_id, file_name, stored_name, size_bytes, created_at) VALUES (?,?,?,?,?,?)", [id, job.id, name, f.filename, f.size, nowSql()]);
          added.push({ id, name, size: f.size });
        }
        await audit(t, req.user, "job.attachment", "job", job.id, { files: added.map((a) => a.name) });
      });
      res.status(201).json(added);
    });
    r.delete("/:id/attachments/:attId", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const a = await db2.one("SELECT * FROM placement_job_attachments WHERE id = ? AND job_id = ?", [req.params.attId, req.params.id]);
      if (!a) throw notFound("Attachment not found");
      await db2.tx(async (t) => {
        await t.run("DELETE FROM placement_job_attachments WHERE id = ?", [a.id]);
        await audit(t, req.user, "job.attachment_remove", "job", a.job_id, { name: a.file_name });
      });
      await dropFile(a.stored_name);
      res.json({ ok: true });
    });
    r.post("/:id/answer-file", requireStudent, attUpload.single("file"), async (req, res) => {
      const file = req.file;
      try {
        if (!file) throw bad("Choose a file to upload");
        const original = path.basename(String(file.originalname || "file")).slice(0, 255);
        if (!ANSWER_FILE_EXT.has(path.extname(original).toLowerCase())) throw bad("Upload a PDF, image (PNG or JPG) or Word file");
        const job = await db2.one("SELECT id FROM jobs WHERE id = ? AND status = ?", [req.params.id, "open"]);
        if (!job) throw notFound("This job is not open");
        const id = crypto.randomUUID();
        await db2.run(
          "INSERT INTO placement_answer_files (id, job_id, student_id, file_name, stored_name, size_bytes, created_at) VALUES (?,?,?,?,?,?,?)",
          [id, job.id, req.user.studentId, original, file.filename, file.size, nowSql()]
        );
        res.status(201).json({ id, name: original, size: file.size });
      } catch (e) {
        await dropFile(file?.filename);
        throw e;
      }
    });
    r.get("/:id/answer-files/:fileId", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const f = await db2.one("SELECT * FROM placement_answer_files WHERE id = ? AND job_id = ?", [req.params.fileId, req.params.id]);
      if (!f) throw notFound("No such file");
      const full = path.join(attDir, path.basename(f.stored_name));
      if (!fs.existsSync(full)) throw notFound("The file is missing");
      const enc = encodeURIComponent(f.file_name || "answer");
      res.setHeader("Content-Type", "application/octet-stream");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Disposition", `attachment; filename="${enc}"; filename*=UTF-8''${enc}`);
      res.sendFile(full);
    });
    r.get("/:id/attachments/:attId", async (req, res) => {
      const a = await db2.one("SELECT * FROM placement_job_attachments WHERE id = ? AND job_id = ?", [req.params.attId, req.params.id]);
      const job = a && await db2.one(`${JOB_SELECT} WHERE j.id = ?`, [req.params.id]);
      if (!a || !job) throw notFound("No attachment");
      if (!ADMIN_ROLES.includes(req.user.role)) {
        if (!req.user.studentId) throw notFound("No attachment");
        const student = await db2.one(
          "SELECT id, status, eligible_for_placement, banned, cgpa, backlogs, branch, batch, program, is_disabled, eligible_6m_intern, tenth_percent, twelfth_percent, btech_cgpa FROM students WHERE id = ?",
          [req.user.studentId]
        );
        const applied = await db2.one("SELECT id FROM applications WHERE job_id = ? AND student_id = ?", [job.id, req.user.studentId]);
        if (!student || !applied && hiddenReasons(student, job).length) throw notFound("No attachment");
      }
      const full = path.join(attDir, path.basename(a.stored_name));
      if (!fs.existsSync(full)) throw notFound("The attachment file is missing");
      const enc = encodeURIComponent(a.file_name || "attachment");
      res.setHeader("Content-Type", "application/octet-stream");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Disposition", `attachment; filename="${enc}"; filename*=UTF-8''${enc}`);
      res.sendFile(full);
    });
    r.delete("/:id", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const job = await db2.one(`${JOB_SELECT} WHERE j.id = ?`, [req.params.id]);
      if (!job) throw notFound("Job not found");
      const applicants = Number((await db2.one("SELECT COUNT(*) AS n FROM applications WHERE job_id = ?", [job.id])).n);
      const accepted = Number((await db2.one("SELECT COUNT(*) AS n FROM offers WHERE job_id = ? AND status = 'accepted'", [job.id])).n);
      if (accepted > 0) throw conflict("A student has accepted an offer for this job. Rescind that offer before deleting the job.");
      if (applicants > 0 && req.query.force !== "1") throw conflict(`This job has ${applicants} application(s). Confirm to delete them too.`);
      const stored = (await db2.all("SELECT stored_name FROM placement_job_attachments WHERE job_id = ?", [job.id])).map((x) => x.stored_name);
      await db2.tx(async (t) => {
        await t.run("DELETE FROM placement_job_attachments WHERE job_id = ?", [job.id]);
        await t.run("DELETE FROM placement_job_questions WHERE job_id = ?", [job.id]);
        await t.run("UPDATE penalty_cases SET application_id = NULL WHERE application_id IN (SELECT id FROM applications WHERE job_id = ?)", [job.id]);
        await t.run("UPDATE penalty_cases SET job_id = NULL WHERE job_id = ?", [job.id]);
        await t.run("DELETE FROM penalty_debarred_jobs WHERE job_id = ?", [job.id]);
        await t.run("DELETE FROM application_rounds WHERE application_id IN (SELECT id FROM applications WHERE job_id = ?)", [job.id]);
        await t.run("DELETE FROM offers WHERE job_id = ?", [job.id]);
        await t.run("DELETE FROM applications WHERE job_id = ?", [job.id]);
        await t.run("DELETE FROM attendance_attempts WHERE session_id IN (SELECT s.id FROM attendance_sessions s JOIN job_rounds r ON r.id = s.round_id WHERE r.job_id = ?)", [job.id]);
        await t.run("DELETE FROM attendance_sessions WHERE round_id IN (SELECT id FROM job_rounds WHERE job_id = ?)", [job.id]);
        await t.run("UPDATE duties SET round_id = NULL WHERE round_id IN (SELECT id FROM job_rounds WHERE job_id = ?)", [job.id]);
        await t.run("DELETE FROM job_rounds WHERE job_id = ?", [job.id]);
        await t.run("DELETE FROM jobs WHERE id = ?", [job.id]);
        await audit(t, req.user, "job.delete", "job", job.id, { title: job.title, company: job.company_name, applications: applicants });
      });
      await Promise.all(stored.map(dropFile));
      res.json({ ok: true });
    });
    r.patch("/rounds/:roundId", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const round = await db2.one("SELECT * FROM job_rounds WHERE id = ?", [req.params.roundId]);
      if (!round) throw notFound("Round not found");
      const b = req.body || {};
      const sets = [];
      const vals = [];
      if (b.name !== void 0) {
        sets.push("name = ?");
        vals.push(requiredStr(b.name, "Name", 200));
      }
      if (b.kind !== void 0) {
        if (!ROUND_KINDS.includes(b.kind)) throw bad(`Type must be one of ${ROUND_KINDS.join(", ")}`);
        sets.push("kind = ?");
        vals.push(b.kind);
      }
      if (b.scheduledAt !== void 0) {
        sets.push("scheduled_at = ?");
        vals.push(toSql(b.scheduledAt));
      }
      if (b.venue !== void 0) {
        sets.push("venue = ?");
        vals.push(str(b.venue, 200));
      }
      if (sets.length) {
        const whenChanged = b.scheduledAt !== void 0 && (toSql(b.scheduledAt) || null) !== (round.scheduled_at || null);
        const venueChanged = b.venue !== void 0 && (str(b.venue, 200) || null) !== (round.venue || null);
        await db2.tx(async (t) => {
          await t.run(`UPDATE job_rounds SET ${sets.join(", ")} WHERE id = ?`, [...vals, round.id]);
          await audit(t, req.user, "round.update", "job", round.job_id, { roundId: round.id, fields: Object.keys(b) });
          if ((whenChanged || venueChanged) && round.status !== "done") {
            const info = await t.one("SELECT j.title, c.name AS company FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = ?", [round.job_id]);
            const fresh = await t.one("SELECT * FROM job_rounds WHERE id = ?", [round.id]);
            const people = await t.all("SELECT DISTINCT student_id FROM applications WHERE job_id = ? AND status = 'active'", [round.job_id]);
            for (const p of people) {
              await queueNotification(
                t,
                p.student_id,
                `Schedule update: ${info.company} - ${fresh.name}`,
                `${info.company} (${info.title}), ${fresh.name}: ${fresh.scheduled_at ? `now on ${fmtIst(fresh.scheduled_at)}` : "date to be announced"}${fresh.venue ? `, venue ${fresh.venue}` : ""}.`
              );
            }
          }
        });
      }
      res.json(roundDto(await db2.one("SELECT * FROM job_rounds WHERE id = ?", [round.id])));
    });
    r.post("/:id/rounds", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const job = await db2.one("SELECT * FROM jobs WHERE id = ?", [req.params.id]);
      if (!job) throw notFound("Job not found");
      const x = readRound(req.body || {}, 0);
      const id = uid();
      await db2.tx(async (t) => {
        const last = await t.one("SELECT seq, status FROM job_rounds WHERE job_id = ? ORDER BY seq DESC LIMIT 1", [job.id]);
        if (last && last.status === "done") throw conflict("The last round is already finalised");
        await t.run(
          `INSERT INTO job_rounds (id, job_id, seq, name, kind, scheduled_at, venue, status) VALUES (?,?,?,?,?,?,?,'pending')`,
          [id, job.id, (last?.seq || 0) + 1, x.name, x.kind, x.scheduledAt, x.venue]
        );
        await audit(t, req.user, "round.add", "job", job.id, { name: x.name });
      });
      res.status(201).json(roundDto(await db2.one("SELECT * FROM job_rounds WHERE id = ?", [id])));
    });
    r.get("/:id/eligible", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const job = await db2.one(`${JOB_SELECT} WHERE j.id = ?`, [req.params.id]);
      if (!job) throw notFound("Job not found");
      const probe = { ...job, status: "open", apply_deadline: null };
      const pool2 = await db2.all(
        `SELECT s.id, s.roll_number, s.name, s.email, s.status, s.eligible_for_placement, s.banned, s.cgpa, s.backlogs, s.branch, s.batch, s.program,
              s.is_disabled, s.eligible_6m_intern, s.tenth_percent, s.twelfth_percent, s.btech_cgpa
       FROM students s WHERE s.purged_at IS NULL ORDER BY s.roll_number`
      );
      const penalised = await loadPenaltyIndex(db2, probe);
      const applied = new Map((await db2.all("SELECT student_id, status FROM applications WHERE job_id = ?", [job.id])).map((a) => [a.student_id, a.status]));
      const rows = pool2.filter((st) => applyBlockers(st, probe).length === 0 && penalised(st.id).length === 0).map((st) => ({
        id: st.id,
        rollNo: st.roll_number,
        name: st.name,
        email: st.email,
        branch: st.branch,
        program: st.program,
        batch: st.batch,
        cgpa: st.cgpa == null ? null : Number(st.cgpa),
        applicationStatus: applied.get(st.id) || null
      }));
      res.json(rows);
    });
    r.get("/:id/applications", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const rows = await db2.all(
        `SELECT a.id, a.status, a.current_round_seq, a.applied_at, a.resume_id, a.withdraw_comment, a.answers,
              s.id AS student_id, s.roll_number, s.branch, s.cgpa, s.name, s.email
       FROM applications a JOIN students s ON s.id = a.student_id
       WHERE a.job_id = ? ORDER BY s.roll_number`,
        [req.params.id]
      );
      const ars = await db2.all(
        `SELECT ar.application_id, ar.round_id, ar.attendance, ar.outcome FROM application_rounds ar
       JOIN applications a ON a.id = ar.application_id WHERE a.job_id = ?`,
        [req.params.id]
      );
      res.json(
        rows.map((a) => ({
          id: a.id,
          status: a.status,
          currentRoundSeq: a.current_round_seq,
          appliedAt: a.applied_at,
          resumeId: a.resume_id,
          withdrawComment: a.withdraw_comment,
          answers: a.answers ? JSON.parse(a.answers) : [],
          student: {
            id: a.student_id,
            rollNo: a.roll_number,
            name: a.name,
            email: a.email,
            branch: a.branch,
            cgpa: a.cgpa == null ? null : Number(a.cgpa)
          },
          rounds: ars.filter((x) => x.application_id === a.id).map((x) => ({ roundId: x.round_id, attendance: x.attendance, outcome: x.outcome }))
        }))
      );
    });
    return r;
  }

  // rules/placement/routes/tabular.js
  var upload4 = upload_default({ storage: upload_default.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
  function tabularRoutes() {
    const r = Router();
    r.post("/csv", requireRoles(...ADMIN_ROLES), upload4.single("file"), (req, res) => {
      if (!req.file) throw bad('Attach a file in the "file" field');
      if (!isXlsx(req.file.buffer, req.file.originalname)) throw bad("That is not an .xlsx file");
      try {
        res.json({ csv: toCsvBuffer(req.file.buffer, req.file.originalname).toString("utf8") });
      } catch (e) {
        throw bad(e.message);
      }
    });
    return r;
  }

  // rules/placement/routes/applications.js
  async function checkAnswers(db2, questions, given, enforce, studentId) {
    const out = [];
    for (const q of questions) {
      let v = given?.[q.id];
      if (q.kind === "file") {
        const f = v ? await db2.one("SELECT id, file_name FROM placement_answer_files WHERE id = ? AND job_id = ? AND student_id = ?", [String(v), q.job_id, studentId]) : null;
        if (v && !f) throw bad(`Upload the file again for "${q.label}"`);
        if (!f && q.required && enforce) throw bad(`Please attach a file: ${q.label}`);
        if (f) out.push({ questionId: q.id, question: q.label, answer: f.file_name, fileId: f.id });
        continue;
      }
      const options = q.options ? JSON.parse(q.options) : [];
      if (q.kind === "multi") {
        const list = Array.isArray(v) ? v.map(String) : [];
        if (list.some((x) => !options.includes(x))) throw bad(`Pick only from the listed options for "${q.label}"`);
        v = list.join(", ");
      } else {
        v = String(v ?? "").trim();
        if (q.kind === "choice" && v && !options.includes(v)) throw bad(`Pick one of the listed options for "${q.label}"`);
        if (v.length > 1e3) throw bad(`"${q.label}" is too long`);
      }
      if (!v && q.required && enforce) throw bad(`Please answer: ${q.label}`);
      if (v) out.push({ questionId: q.id, question: q.label, answer: v });
    }
    return out.length ? JSON.stringify(out) : null;
  }
  function studentMayWithdraw(j) {
    return j.job_status === "open" && (!j.apply_deadline || j.apply_deadline >= nowSql());
  }
  function applicationRoutes(db2) {
    const r = Router();
    r.post("/jobs/:jobId/apply", async (req, res) => {
      const onBehalf = ADMIN_ROLES.includes(req.user.role) && req.body?.studentId;
      const studentId = onBehalf ? Number(req.body.studentId) : req.user.studentId;
      if (!studentId) throw bad("studentId is required");
      let appId = uid();
      await db2.tx(async (t) => {
        const student = await t.one(`SELECT * FROM students WHERE id = ?${t.forUpdate}`, [studentId]);
        if (!student) throw notFound("Student not found");
        const job = await t.one("SELECT j.*, cy.name AS cycle_name FROM jobs j LEFT JOIN placement_cycles cy ON cy.id = j.cycle_id WHERE j.id = ? FOR SHARE OF j", [req.params.jobId]);
        if (!job) throw notFound("Job not found");
        const blockers = applyBlockers(student, job);
        if (!blockers.length) blockers.push(...(await loadPenaltyIndex(t, job, student.id))(student.id));
        if (blockers.length) throw new ApiError(422, blockers[0], { reasons: blockers });
        const resumeId = req.body?.resumeId;
        if (!resumeId) throw bad("Choose a resume");
        const resume = await t.one("SELECT * FROM resumes WHERE id = ? AND student_id = ? AND deleted_at IS NULL", [
          resumeId,
          student.id
        ]);
        if (!resume) throw bad("That resume was not found");
        const round1 = await t.one("SELECT id FROM job_rounds WHERE job_id = ? AND seq = 1", [job.id]);
        if (!round1) throw conflict("This job has no rounds yet");
        const questions = await t.all("SELECT * FROM placement_job_questions WHERE job_id = ? ORDER BY seq", [job.id]);
        const answers = await checkAnswers(t, questions, req.body?.answers, !onBehalf, student.id);
        const prev = await t.one("SELECT id, status, withdrawn_by_student FROM applications WHERE job_id = ? AND student_id = ?", [job.id, student.id]);
        if (prev) {
          if (prev.status !== "withdrawn") throw conflict("You have already applied to this job");
          if (!prev.withdrawn_by_student) throw conflict("Your application was withdrawn by the placement cell. Please contact them to apply again.");
          await t.run("DELETE FROM application_rounds WHERE application_id = ?", [prev.id]);
          await t.run(
            `UPDATE applications SET status = 'active', current_round_seq = 1, resume_id = ?, applied_by = ?, applied_at = ?,
                  withdraw_comment = NULL, withdrawn_at = NULL, withdrawn_by_student = 0, answers = ? WHERE id = ?`,
            [resume.id, req.user.id, nowSql(), answers, prev.id]
          );
          await t.run(
            `INSERT INTO application_rounds (id, application_id, round_id, attendance, outcome) VALUES (?,?,?,'pending','pending')`,
            [uid(), prev.id, round1.id]
          );
          await audit(t, req.user, "application.reapply", "application", prev.id, { jobId: job.id, studentId: student.id });
          appId = prev.id;
          return;
        }
        try {
          await t.run(
            `INSERT INTO applications (id, job_id, student_id, resume_id, status, current_round_seq, applied_by, applied_at, answers)
           VALUES (?,?,?,?,'active',1,?,?,?)`,
            [appId, job.id, student.id, resume.id, req.user.id, nowSql(), answers]
          );
        } catch (e) {
          if (e.code === "DUP") throw conflict("You have already applied to this job");
          throw e;
        }
        await t.run(
          `INSERT INTO application_rounds (id, application_id, round_id, attendance, outcome) VALUES (?,?,?,'pending','pending')`,
          [uid(), appId, round1.id]
        );
        await audit(
          t,
          req.user,
          onBehalf ? "application.create_for_student" : "application.create",
          "application",
          appId,
          { jobId: job.id, studentId: student.id }
        );
      });
      res.status(201).json({ id: appId });
    });
    r.get("/applications/mine", async (req, res) => {
      if (!req.user.studentId) throw notFound();
      const apps = await db2.all(
        `SELECT a.id, a.status, a.current_round_seq, a.applied_at, a.job_id, a.withdraw_comment, j.title, j.ctc_text, j.status AS job_status, j.apply_deadline, c.name AS company
       FROM applications a JOIN jobs j ON j.id = a.job_id JOIN companies c ON c.id = j.company_id
       WHERE a.student_id = ? ORDER BY a.applied_at DESC`,
        [req.user.studentId]
      );
      const rounds = await db2.all(
        `SELECT jr.id, jr.job_id, jr.seq, jr.name, jr.kind, jr.scheduled_at, jr.venue, jr.status,
              ar.application_id, ar.attendance, ar.outcome, ar.marked_at,
              (SELECT s.id FROM attendance_sessions s WHERE s.round_id = jr.id AND s.status = 'open'
                 AND (s.kind = 'dynamic' OR ((s.starts_at IS NULL OR s.starts_at <= ?) AND (s.ends_at IS NULL OR s.ends_at > ?))) LIMIT 1) AS open_session
       FROM application_rounds ar
       JOIN applications a ON a.id = ar.application_id
       JOIN job_rounds jr ON jr.id = ar.round_id
       WHERE a.student_id = ? ORDER BY jr.seq`,
        [nowSql(), nowSql(), req.user.studentId]
      );
      const allRounds = apps.length ? await db2.all(
        `SELECT id, job_id, seq, name, kind, scheduled_at, venue FROM job_rounds
           WHERE job_id IN (${apps.map(() => "?").join(",")}) ORDER BY seq`,
        apps.map((a) => a.job_id)
      ) : [];
      res.json(
        apps.map((a) => ({
          id: a.id,
          withdrawComment: a.withdraw_comment,
          applyDeadline: a.apply_deadline,
          canWithdraw: a.status === "active" && studentMayWithdraw(a),
          jobId: a.job_id,
          title: a.title,
          company: a.company,
          ctcText: a.ctc_text,
          status: a.status,
          appliedAt: a.applied_at,
          rounds: allRounds.filter((x) => x.job_id === a.job_id).map((x) => {
            const mine = rounds.find((y) => y.id === x.id && y.application_id === a.id);
            return {
              id: x.id,
              seq: x.seq,
              name: x.name,
              kind: x.kind,
              scheduledAt: x.scheduled_at,
              venue: x.venue,
              reached: !!mine,
              attendance: mine?.attendance || null,
              outcome: mine?.outcome || null,
              attendanceOpen: !!(mine && mine.open_session && mine.attendance === "pending" && a.status === "active")
            };
          })
        }))
      );
    });
    r.post("/applications/:id/withdraw", async (req, res) => {
      await db2.tx(async (t) => {
        const owner = await t.one("SELECT student_id,job_id FROM applications WHERE id=?", [req.params.id]);
        if (!owner) throw notFound("Application not found");
        if (!ADMIN_ROLES.includes(req.user.role) && owner.student_id !== req.user.studentId) throw new ApiError(403, "You can only withdraw your own application");
        const job = await t.one("SELECT status AS job_status, apply_deadline FROM jobs WHERE id=? FOR SHARE", [owner.job_id]);
        const a = await t.one("SELECT * FROM applications WHERE id = ? FOR UPDATE", [req.params.id]);
        if (!a) throw notFound("Application not found");
        if (!["active", "selected"].includes(a.status)) {
          throw conflict(a.status === "offered" ? "Decline the offer first" : `Cannot withdraw an application that is ${a.status}`);
        }
        const isAdmin = ADMIN_ROLES.includes(req.user.role);
        let comment;
        if (isAdmin) {
          comment = requiredStr(req.body?.comment, "A comment", 500);
          if (comment.length < 3) throw bad("Add a short comment");
        } else {
          if (!req.user.studentId || a.student_id !== req.user.studentId) throw new ApiError(403, "You can only withdraw your own application");
          if (a.status !== "active") throw conflict("Only an active application can be withdrawn");
          const j = job;
          if (!j || !studentMayWithdraw(j)) throw conflict("The apply deadline has passed. Please contact the placement cell to withdraw.");
          comment = String(req.body?.comment || "").trim().slice(0, 500) || "Withdrawn by the student";
        }
        await t.run("UPDATE applications SET status = 'withdrawn', withdraw_comment = ?, withdrawn_at = ?, withdrawn_by_student = ? WHERE id = ?", [comment, nowSql(), isAdmin ? 0 : 1, a.id]);
        await audit(t, req.user, "application.withdraw", "application", a.id, { comment, by: isAdmin ? "admin" : "student" });
      });
      res.json({ ok: true });
    });
    return r;
  }

  // rules/placement/services/attendance.js
  var STEP_MS = 5e3;
  var stepAt = (now = Date.now()) => Math.floor(now / STEP_MS);
  var sign = (secret, sessionId, step) => crypto.createHmac("sha256", secret).update(`${sessionId}:${step}`).digest("hex").slice(0, 20);
  function makePayload(session, now = Date.now()) {
    const step = stepAt(now);
    return `${session.id}.${step}.${sign(session.secret, session.id, step)}`;
  }
  function parsePayload(payload) {
    if (typeof payload !== "string") return null;
    const parts = payload.trim().split(".");
    if (parts.length !== 3) return null;
    const [sid, step, sig] = parts;
    if (!/^[0-9a-f-]{36}$/i.test(sid) || !/^\d{1,12}$/.test(step) || !/^[0-9a-f]{20}$/.test(sig)) return null;
    return { sid, step: Number(step), sig };
  }
  function verifyPayload(parsed, session, now = Date.now()) {
    const current = stepAt(now);
    if (parsed.step !== current && parsed.step !== current - 1) return { ok: false, reason: "expired" };
    const expected = Buffer.from(sign(session.secret, session.id, parsed.step));
    const given = Buffer.from(parsed.sig);
    if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) {
      return { ok: false, reason: "invalid" };
    }
    return { ok: true };
  }

  // rules/placement/services/shortlist.js
  var ROLL_RE = /roll|regist|reg_?no|enrol|usn|student.?id/i;
  var EMAIL_RE = /mail/i;
  var NAME_RE = /name/i;
  var normRoll = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  var normEmail = (s) => String(s || "").trim().toLowerCase();
  var normName = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
  function classifyCell(v) {
    if (v.includes("@")) return "email";
    if (/[a-z]/i.test(v) && /\d/.test(v) && !/\s/.test(v)) return "roll";
    if (/^\d{4,}$/.test(v)) return "roll";
    return "name";
  }
  function parseShortlist(buffer) {
    const records = parse(buffer, {
      bom: true,
      skip_empty_lines: true,
      relax_column_count: true,
      trim: true
    });
    if (!records.length) return { rows: [], columns: [] };
    const first = records[0];
    const headerCols = { roll: -1, email: -1, name: -1 };
    first.forEach((h, i) => {
      if (headerCols.email < 0 && EMAIL_RE.test(h)) headerCols.email = i;
      else if (headerCols.roll < 0 && ROLL_RE.test(h)) headerCols.roll = i;
      else if (headerCols.name < 0 && NAME_RE.test(h)) headerCols.name = i;
    });
    const hasHeader = Object.values(headerCols).some((i) => i >= 0);
    const rows = [];
    const dataRows = hasHeader ? records.slice(1) : records;
    dataRows.forEach((rec, idx) => {
      const rowNo = idx + (hasHeader ? 2 : 1);
      const row = { rowNo, roll: "", email: "", name: "" };
      if (hasHeader) {
        if (headerCols.roll >= 0) row.roll = rec[headerCols.roll] || "";
        if (headerCols.email >= 0) row.email = rec[headerCols.email] || "";
        if (headerCols.name >= 0) row.name = rec[headerCols.name] || "";
      } else {
        for (const cell of rec) {
          if (!cell) continue;
          const kind = classifyCell(cell);
          if (!row[kind]) row[kind] = cell;
        }
      }
      if (row.roll || row.email || row.name) rows.push(row);
    });
    const columns = hasHeader ? Object.entries(headerCols).filter(([, i]) => i >= 0).map(([k]) => k) : ["auto-detected"];
    return { rows, columns };
  }
  function matchRows(rows, participants, everyone = []) {
    const byRoll = new Map(participants.map((p) => [normRoll(p.rollNo), p]));
    const byEmail = new Map(participants.filter((p) => p.email).map((p) => [normEmail(p.email), p]));
    const byName = /* @__PURE__ */ new Map();
    for (const p of participants) {
      const k = normName(p.name);
      if (!k) continue;
      byName.set(k, [...byName.get(k) || [], p]);
    }
    const everyRoll = new Set(everyone.map((p) => normRoll(p.rollNo)));
    const everyEmail = new Set(everyone.filter((p) => p.email).map((p) => normEmail(p.email)));
    const seen = /* @__PURE__ */ new Map();
    return rows.map((row) => {
      const out = { ...row, status: "not_found", matchedBy: null, student: null, candidates: [], warning: null };
      let hit = null;
      if (row.roll && byRoll.has(normRoll(row.roll))) {
        hit = byRoll.get(normRoll(row.roll));
        out.matchedBy = "roll";
      } else if (row.email && byEmail.has(normEmail(row.email))) {
        hit = byEmail.get(normEmail(row.email));
        out.matchedBy = "email";
      } else if (row.name) {
        const list = byName.get(normName(row.name)) || [];
        if (list.length === 1) {
          hit = list[0];
          out.matchedBy = "name";
        } else if (list.length > 1) {
          out.status = "ambiguous";
          out.candidates = list;
          return out;
        }
      }
      if (!hit) {
        const known = row.roll && everyRoll.has(normRoll(row.roll)) || row.email && everyEmail.has(normEmail(row.email));
        if (known) out.status = "not_in_round";
        return out;
      }
      out.student = hit;
      if (row.name && out.matchedBy !== "name" && normName(row.name) !== normName(hit.name)) {
        out.warning = `Name in file ("${row.name}") differs from "${hit.name}"`;
      }
      if (seen.has(hit.studentId)) {
        out.status = "duplicate";
        out.warning = `Same student as row ${seen.get(hit.studentId)}`;
        return out;
      }
      seen.set(hit.studentId, row.rowNo);
      out.status = "matched";
      return out;
    });
  }

  // rules/placement/routes/rounds.js
  var PASS_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  var newPasscode = () => Array.from({ length: 8 }, () => PASS_CHARS[crypto.randomInt(PASS_CHARS.length)]).join("");
  var normCode = (v) => String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  var upload5 = upload_default({ storage: upload_default.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });
  var PARTICIPANTS_SQL = `
  SELECT ar.id AS ar_id, ar.attendance, ar.outcome, ar.marked_at, ar.marked_via, ar.note,
         a.id AS application_id, a.status AS app_status,
         s.id AS student_id, s.roll_number, s.branch, s.name, s.email
  FROM application_rounds ar
  JOIN applications a ON a.id = ar.application_id
  JOIN students s ON s.id = a.student_id
  WHERE ar.round_id = ? AND a.status <> 'withdrawn'
  ORDER BY s.roll_number`;
  var participantDto = (p) => ({
    arId: p.ar_id,
    studentId: p.student_id,
    rollNo: p.roll_number,
    name: p.name,
    email: p.email,
    branch: p.branch,
    attendance: p.attendance,
    outcome: p.outcome,
    markedAt: p.marked_at,
    markedVia: p.marked_via,
    note: p.note,
    applicationStatus: p.app_status
  });
  async function loadRound(db2, id) {
    const round = await db2.one(
      `SELECT jr.*, j.title, j.status AS job_status, c.name AS company
     FROM job_rounds jr JOIN jobs j ON j.id = jr.job_id JOIN companies c ON c.id = j.company_id WHERE jr.id = ?`,
      [id]
    );
    if (!round) throw notFound("Round not found");
    return round;
  }
  var roundDto2 = (x) => ({
    id: x.id,
    jobId: x.job_id,
    seq: x.seq,
    name: x.name,
    kind: x.kind,
    scheduledAt: x.scheduled_at,
    venue: x.venue,
    status: x.status,
    attendanceClosedAt: x.attendance_closed_at || null,
    attendanceCloseAt: x.attendance_close_at || null,
    attendanceReopened: !!x.attendance_reopened,
    jobTitle: x.title,
    company: x.company
  });
  function roundRoutes(db2, config2, mailer2) {
    const r = Router();
    const staff = requireRoles(...STAFF_ROLES);
    const dutyRounds = async (user) => {
      if (!user.studentId) return [];
      const rows = await db2.all(
        "SELECT DISTINCT round_id FROM duties WHERE assigned_to_student_id = ? AND status = 'assigned' AND round_id IS NOT NULL",
        [user.studentId]
      );
      return rows.map((x) => x.round_id);
    };
    const assertCanRun = async (user, roundId) => {
      if (user.role !== "placecom") return;
      if (!(await dutyRounds(user)).includes(roundId)) throw new ApiError(403, "You are not assigned the duty for this round");
    };
    const assertNotLocked = (user, round) => {
      if (round.attendance_closed_at && !ADMIN_ROLES.includes(user.role)) {
        throw new ApiError(403, "Attendance for this round is closed. Only an admin can reopen it.");
      }
    };
    const assertNotClosed = (round) => {
      if (round.attendance_closed_at) throw conflict("Attendance for this round is closed. An admin has to reopen it first.");
    };
    r.get("/rounds", staff, async (req, res) => {
      await closeDueAttendance(db2);
      const past = req.query.view === "past";
      const sc = await cycleScope(db2, req.query);
      const rows = await db2.all(
        `SELECT jr.*, j.title, c.name AS company,
        (SELECT id FROM attendance_sessions WHERE round_id=jr.id AND status='open' AND kind='dynamic' ORDER BY starts_at DESC LIMIT 1) AS active_session,
        counts.total, counts.present FROM job_rounds jr
        CROSS JOIN LATERAL (
          SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE ar.attendance='present') AS present
          FROM application_rounds ar JOIN applications a ON a.id=ar.application_id
          WHERE ar.round_id=jr.id AND a.status<>'withdrawn'
        ) counts
       JOIN jobs j ON j.id = jr.job_id JOIN companies c ON c.id = j.company_id
       WHERE j.status <> 'draft'${sc.jobSql} AND ${past ? "(jr.status = 'done' OR jr.archived_at IS NOT NULL)" : "jr.status IN ('active', 'pending') AND jr.archived_at IS NULL"}
       ORDER BY ${past ? "jr.scheduled_at DESC" : "jr.scheduled_at"}, c.name, jr.job_id, jr.seq`,
        sc.jobArgs
      );
      const mine = req.user.role === "placecom" ? await dutyRounds(req.user) : null;
      const out = [];
      for (const x of rows) {
        if (mine && !mine.includes(x.id)) continue;
        const c = x;
        if (Number(c.total) === 0 && x.status === "active") continue;
        out.push({ ...roundDto2(x), openSessionId: x.active_session || null, total: Number(c.total), present: Number(c.present || 0), archived: !!x.archived_at });
      }
      res.json(out);
    });
    const setArchived = (archive) => async (req, res) => {
      const round = await loadRound(db2, req.params.id);
      await assertCanRun(req.user, round.id);
      if (archive) {
        const open = await db2.all("SELECT id, kind FROM attendance_sessions WHERE round_id = ? AND status = 'open'", [round.id]);
        if (open.some((s) => s.kind === "static") && !ADMIN_ROLES.includes(req.user.role)) {
          throw new ApiError(403, "Only an admin can move a round that has a static code switched on");
        }
      }
      await db2.tx(async (t) => {
        if (archive) await t.run("UPDATE attendance_sessions SET status = 'closed', closed_at = ? WHERE round_id = ? AND status = 'open'", [nowSql(), round.id]);
        await t.run("UPDATE job_rounds SET archived_at = ? WHERE id = ?", [archive ? nowSql() : null, round.id]);
        await audit(t, req.user, archive ? "round.archive" : "round.unarchive", "round", round.id);
      });
      res.json({ ok: true });
    };
    r.post("/rounds/:id/archive", staff, setArchived(true));
    r.post("/rounds/:id/unarchive", staff, setArchived(false));
    r.get("/rounds/:id", staff, async (req, res) => {
      await closeDueAttendance(db2);
      const round = await loadRound(db2, req.params.id);
      await assertCanRun(req.user, round.id);
      const rows = await db2.all(PARTICIPANTS_SQL, [round.id]);
      const sess = await db2.one("SELECT id, opened_at FROM attendance_sessions WHERE round_id = ? AND status = 'open' AND kind = 'dynamic'", [round.id]);
      res.json({ ...roundDto2(round), openSessionId: sess?.id || null, participants: rows.map(participantDto) });
    });
    r.post("/rounds/:id/sessions", staff, async (req, res) => {
      const round = await loadRound(db2, req.params.id);
      await assertCanRun(req.user, round.id);
      if (round.status !== "active") throw conflict("This round is not active");
      assertNotClosed(round);
      if (round.archived_at) throw conflict("This round was moved to Past. Move it back to live to start attendance.");
      const jobRow = await db2.one("SELECT status FROM jobs WHERE id = ?", [round.job_id]);
      if (jobRow?.status === "draft") throw conflict("The job is still a draft. Finalise it first.");
      const existing = await db2.one("SELECT id FROM attendance_sessions WHERE round_id = ? AND status = 'open' AND kind = 'dynamic'", [round.id]);
      if (existing) return res.json({ id: existing.id });
      const id = uid();
      await db2.tx(async (t) => {
        await t.run(
          `INSERT INTO attendance_sessions (id, round_id, secret, status, opened_by, opened_at) VALUES (?,?,?,'open',?,?)`,
          [id, round.id, crypto.randomBytes(32).toString("hex"), req.user.id, nowSql()]
        );
        await audit(t, req.user, "attendance.open", "round", round.id, { sessionId: id });
      });
      res.status(201).json({ id });
    });
    r.post("/sessions/:id/close", staff, async (req, res) => {
      const s = await db2.one("SELECT * FROM attendance_sessions WHERE id = ?", [req.params.id]);
      if (!s) throw notFound("Session not found");
      if (s.kind === "static" && !ADMIN_ROLES.includes(req.user.role)) throw new ApiError(403, "Only an admin can turn off a static code");
      await assertCanRun(req.user, s.round_id);
      await db2.tx(async (t) => {
        await t.run("UPDATE attendance_sessions SET status = 'closed', closed_at = ? WHERE id = ? AND status = 'open'", [nowSql(), s.id]);
        await audit(t, req.user, "attendance.close", "round", s.round_id, { sessionId: s.id });
      });
      res.json({ ok: true });
    });
    r.get("/sessions/:id/token", staff, async (req, res) => {
      const s = await db2.one("SELECT * FROM attendance_sessions WHERE id = ?", [req.params.id]);
      if (!s) throw notFound("Session not found");
      if (s.kind !== "dynamic") throw conflict("A static code does not change");
      await assertCanRun(req.user, s.round_id);
      if (s.status !== "open") throw conflict("This session is closed");
      const now = Date.now();
      const c = await db2.one(
        `SELECT COUNT(*) AS total, SUM(CASE WHEN ar.attendance = 'present' THEN 1 ELSE 0 END) AS present
       FROM application_rounds ar JOIN applications a ON a.id = ar.application_id
       WHERE ar.round_id = ? AND a.status <> 'withdrawn'`,
        [s.round_id]
      );
      res.setHeader("Cache-Control", "no-store");
      res.json({
        payload: makePayload(s, now),
        expiresInMs: STEP_MS - now % STEP_MS,
        stepMs: STEP_MS,
        present: Number(c.present || 0),
        total: Number(c.total)
      });
    });
    const markPresent = async (session, studentId, via, wantedRoundId) => {
      const info = await loadRound(db2, session.round_id);
      const label = `${info.company} - ${info.title} - ${info.name}`;
      if (wantedRoundId && wantedRoundId !== session.round_id) {
        throw conflict(`This code is for ${label}, not the process you selected`);
      }
      const row = await db2.one(
        `SELECT ar.id, ar.attendance FROM application_rounds ar JOIN applications a ON a.id = ar.application_id
       WHERE ar.round_id = ? AND a.student_id = ? AND a.status = 'active'`,
        [session.round_id, studentId]
      );
      if (!row) throw new ApiError(403, "You are not on the list for this round");
      if (row.attendance === "present") return { ok: true, already: true, round: label };
      await db2.run(
        "UPDATE application_rounds SET attendance = 'present', marked_at = ?, marked_via = ?, marked_by = NULL, note = NULL WHERE id = ?",
        [nowSql(), via, row.id]
      );
      return { ok: true, round: label };
    };
    r.get("/attendance/options", requireStudent, async (req, res) => {
      const now = nowSql();
      const rows = await db2.all(
        `SELECT ar.round_id AS "roundId", ar.attendance, ar.marked_at AS "markedAt", jr.name AS round, j.title, c.name AS company
       FROM application_rounds ar
       JOIN applications a ON a.id = ar.application_id AND a.student_id = ? AND a.status = 'active'
       JOIN job_rounds jr ON jr.id = ar.round_id AND jr.status = 'active'
       JOIN jobs j ON j.id = jr.job_id
       JOIN companies c ON c.id = j.company_id
       WHERE EXISTS (SELECT 1 FROM attendance_sessions s WHERE s.round_id = ar.round_id AND s.status = 'open'
                     AND (s.kind = 'dynamic' OR ((s.starts_at IS NULL OR s.starts_at <= ?) AND (s.ends_at IS NULL OR s.ends_at > ?))))
       ORDER BY c.name, jr.seq`,
        [req.user.studentId, now, now]
      );
      res.json(rows.map((x) => ({ roundId: x.roundId, label: `${x.company} - ${x.title} - ${x.round}`, present: x.attendance === "present", markedAt: x.markedAt })));
    });
    r.post("/attendance/mark", requireStudent, async (req, res) => {
      const parsed = parsePayload(req.body?.payload);
      if (!parsed) throw bad("That is not an attendance code");
      const session = await db2.one("SELECT * FROM attendance_sessions WHERE id = ? AND kind = 'dynamic'", [parsed.sid]);
      if (!session) throw bad("That is not an attendance code");
      if (session.status !== "open") throw conflict("Attendance for this round is closed");
      const check = verifyPayload(parsed, session);
      if (!check.ok) throw bad(check.reason === "expired" ? "That code has expired. Scan the screen again." : "Invalid code");
      res.json(await markPresent(session, req.user.studentId, "qr", req.body?.roundId));
    });
    r.post("/attendance/code", requireStudent, async (req, res) => {
      const code = normCode(req.body?.code);
      if (!code) throw bad("Enter the passcode");
      const session = await db2.one("SELECT * FROM attendance_sessions WHERE kind = 'static' AND passcode = ?", [code]);
      if (!session) throw bad("That passcode is not valid");
      if (session.status !== "open") throw conflict("This passcode has been turned off");
      const now = nowSql();
      if (session.starts_at && session.starts_at > now) throw conflict("Attendance has not started yet", { startsAt: session.starts_at });
      if (session.ends_at && session.ends_at <= now) throw conflict("This passcode has expired", { endsAt: session.ends_at });
      const round = await loadRound(db2, session.round_id);
      if (round.status !== "active") throw conflict("Attendance for this round is closed");
      res.json(await markPresent(session, req.user.studentId, "code", req.body?.roundId));
    });
    const staticDto = async (s) => {
      const n = await db2.one("SELECT COUNT(*) AS n FROM application_rounds WHERE round_id = ? AND marked_via = 'code'", [s.round_id]);
      return { id: s.id, passcode: s.passcode, startsAt: s.starts_at, endsAt: s.ends_at, createdAt: s.opened_at, markedCount: Number(n.n) };
    };
    r.get("/rounds/:id/static-code", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const s = await db2.one("SELECT * FROM attendance_sessions WHERE round_id = ? AND kind = 'static' AND status = 'open'", [req.params.id]);
      res.json(s ? await staticDto(s) : null);
    });
    r.post("/rounds/:id/static-code", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const round = await loadRound(db2, req.params.id);
      if (round.status !== "active") throw conflict("This round is not active");
      assertNotClosed(round);
      if (round.job_status === "draft") throw conflict("The job is still a draft. Finalise it first.");
      const startsAt = toSql(req.body?.startsAt);
      const endsAt = toSql(req.body?.endsAt);
      if (endsAt && endsAt <= nowSql()) throw bad("The end time is in the past");
      if (startsAt && endsAt && endsAt <= startsAt) throw bad("The end time must be after the start time");
      const id = uid();
      let passcode;
      await db2.tx(async (t) => {
        await t.run("UPDATE attendance_sessions SET status = 'closed', closed_at = ? WHERE round_id = ? AND kind = 'static' AND status = 'open'", [nowSql(), round.id]);
        for (let attempt = 0; ; attempt++) {
          passcode = newPasscode();
          const taken = await t.one("SELECT id FROM attendance_sessions WHERE passcode = ?", [passcode]);
          if (!taken) break;
          if (attempt > 20) throw new ApiError(500, "Could not generate a passcode");
        }
        await t.run(
          `INSERT INTO attendance_sessions (id, round_id, secret, status, opened_by, opened_at, kind, passcode, starts_at, ends_at)
         VALUES (?,?,?,'open',?,?,'static',?,?,?)`,
          [id, round.id, crypto.randomBytes(32).toString("hex"), req.user.id, nowSql(), passcode, startsAt, endsAt]
        );
        await audit(t, req.user, "attendance.static_create", "round", round.id, { sessionId: id, startsAt, endsAt });
      });
      res.status(201).json(await staticDto(await db2.one("SELECT * FROM attendance_sessions WHERE id = ?", [id])));
    });
    r.post("/rounds/:id/attendance", staff, async (req, res) => {
      const round = await loadRound(db2, req.params.id);
      await assertCanRun(req.user, round.id);
      if (round.status !== "active") throw conflict("This round is not active");
      assertNotLocked(req.user, round);
      const { studentId, attendance } = req.body || {};
      if (!["present", "absent", "pending"].includes(attendance)) throw bad("attendance must be present, absent or pending");
      const note = requiredStr(req.body?.note, "A reason", 255);
      if (note.length < 3) throw bad("Give a short reason");
      const row = await db2.one(
        `SELECT ar.id FROM application_rounds ar JOIN applications a ON a.id = ar.application_id
       WHERE ar.round_id = ? AND a.student_id = ? AND a.status = 'active'`,
        [round.id, studentId]
      );
      if (!row) throw notFound("That student is not on this round");
      await db2.tx(async (t) => {
        await t.run(
          "UPDATE application_rounds SET attendance = ?, marked_at = ?, marked_via = ?, marked_by = ?, note = ? WHERE id = ?",
          [attendance, attendance === "pending" ? null : nowSql(), attendance === "pending" ? null : "manual", req.user.id, note, row.id]
        );
        await audit(t, req.user, "attendance.manual", "round", round.id, { studentId, attendance, note });
        if (round.attendance_closed_at) await flagAbsences(t, round, req.user, { create: !round.attendance_reopened });
      });
      res.json({ ok: true });
    });
    r.post("/rounds/:id/attendance/mark-remaining-absent", staff, async (req, res) => {
      const round = await loadRound(db2, req.params.id);
      await assertCanRun(req.user, round.id);
      if (round.status !== "active") throw conflict("This round is not active");
      assertNotLocked(req.user, round);
      let n = 0;
      await db2.tx(async (t) => {
        const ids = await t.all(
          `SELECT ar.id FROM application_rounds ar JOIN applications a ON a.id = ar.application_id
         WHERE ar.round_id = ? AND ar.attendance = 'pending' AND a.status = 'active'`,
          [round.id]
        );
        for (const x of ids) {
          await t.run(
            "UPDATE application_rounds SET attendance = 'absent', marked_at = ?, marked_via = 'manual', marked_by = ?, note = 'Not present at close' WHERE id = ?",
            [nowSql(), req.user.id, x.id]
          );
        }
        n = ids.length;
        await audit(t, req.user, "attendance.mark_remaining_absent", "round", round.id, { count: n });
        if (round.attendance_closed_at) await flagAbsences(t, round, req.user, { create: !round.attendance_reopened });
      });
      res.json({ marked: n });
    });
    r.post("/rounds/:id/attendance/close", staff, async (req, res) => {
      const round = await loadRound(db2, req.params.id);
      await assertCanRun(req.user, round.id);
      if (round.status !== "active") throw conflict("This round is not active");
      if (round.attendance_closed_at) throw conflict("Attendance is already closed");
      const open = await db2.all("SELECT kind FROM attendance_sessions WHERE round_id = ? AND status = 'open'", [round.id]);
      if (open.some((s) => s.kind === "static") && !ADMIN_ROLES.includes(req.user.role)) {
        throw new ApiError(403, "Only an admin can close a round that has a static code switched on");
      }
      let out;
      await db2.tx(async (t) => {
        out = await closeAttendance(t, round, req.user);
      });
      res.json({ ok: true, ...out });
    });
    r.post("/rounds/:id/attendance/schedule-close", staff, async (req, res) => {
      const round = await loadRound(db2, req.params.id);
      await assertCanRun(req.user, round.id);
      if (round.status !== "active") throw conflict("This round is not active");
      assertNotClosed(round);
      const at = req.body?.at ? toSql(req.body.at) : null;
      if (req.body?.at && !at) throw bad("That is not a valid date and time");
      if (at && at <= nowSql()) throw bad("The closing time is in the past");
      await db2.tx(async (t) => {
        await t.run("UPDATE job_rounds SET attendance_close_at = ? WHERE id = ?", [at, round.id]);
        await audit(t, req.user, at ? "attendance.schedule_close" : "attendance.unschedule_close", "round", round.id, { at });
      });
      res.json({ ok: true, closeAt: at });
    });
    r.post("/rounds/:id/attendance/reopen", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const round = await loadRound(db2, req.params.id);
      if (round.status !== "active") throw conflict("This round is already finalised");
      if (!round.attendance_closed_at) throw conflict("Attendance is not closed");
      await db2.tx(async (t) => {
        await t.run("UPDATE job_rounds SET attendance_closed_at = NULL, attendance_close_at = NULL, attendance_reopened = 1 WHERE id = ?", [round.id]);
        await audit(t, req.user, "attendance.reopen", "round", round.id);
      });
      res.json({ ok: true });
    });
    r.post("/rounds/:id/shortlist/preview", requireRoles(...ADMIN_ROLES), upload5.single("file"), async (req, res) => {
      const round = await loadRound(db2, req.params.id);
      if (!["active", "done"].includes(round.status)) throw conflict("This round has not started");
      if (!req.file) throw bad('Attach a CSV or Excel file in the "file" field');
      let parsed;
      try {
        parsed = parseShortlist(toCsvBuffer(req.file.buffer, req.file.originalname));
      } catch (e) {
        throw bad(`Could not read the file: ${e.message}`);
      }
      if (!parsed.rows.length) throw bad("The file has no usable rows");
      if (parsed.rows.length > 5e3) throw bad("Too many rows");
      const rows = await db2.all(PARTICIPANTS_SQL, [round.id]);
      const participants = rows.filter((p) => (round.status === "done" ? ["active", "rejected", "selected"] : ["active"]).includes(p.app_status)).map((p) => ({ studentId: p.student_id, rollNo: p.roll_number, email: p.email, name: p.name, attendance: p.attendance }));
      const everyone = await db2.all(
        'SELECT id AS "studentId", roll_number AS "rollNo", email, name FROM students WHERE purged_at IS NULL'
      );
      const matched = matchRows(parsed.rows, participants, everyone).map((m) => ({
        ...m,
        student: m.student && { studentId: m.student.studentId, rollNo: m.student.rollNo, name: m.student.name, attendance: m.student.attendance },
        candidates: m.candidates.map((c) => ({ studentId: c.studentId, rollNo: c.rollNo, name: c.name, attendance: c.attendance }))
      }));
      const summary = {
        matched: matched.filter((m) => m.status === "matched").length,
        ambiguous: matched.filter((m) => m.status === "ambiguous").length,
        notFound: matched.filter((m) => m.status === "not_found").length,
        notInRound: matched.filter((m) => m.status === "not_in_round").length,
        duplicate: matched.filter((m) => m.status === "duplicate").length,
        absentButShortlisted: matched.filter((m) => m.status === "matched" && m.student.attendance !== "present").length,
        participants: participants.length
      };
      res.json({ columns: parsed.columns, rows: matched, summary });
    });
    r.post("/rounds/:id/shortlist/confirm", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const ids = req.body?.studentIds;
      const none = req.body?.noSelection === true;
      if (none && Array.isArray(ids) && ids.length) throw bad("Either choose students or close the process with no selection, not both");
      if (!none && (!Array.isArray(ids) || ids.length === 0)) throw bad("Select at least one student to shortlist");
      const comment = none ? String(req.body?.comment || "").trim().slice(0, 500) : "";
      const wanted = new Set((ids || []).map(String));
      let summary;
      await db2.tx(async (t) => {
        await t.one("SELECT id FROM jobs WHERE id=(SELECT job_id FROM job_rounds WHERE id=?) FOR UPDATE", [req.params.id]);
        const round = await t.one("SELECT * FROM job_rounds WHERE id = ? FOR UPDATE", [req.params.id]);
        if (!round) throw notFound("Round not found");
        if (round.status !== "active") throw conflict("This round is already finalised");
        const job = await t.one(
          "SELECT j.id, j.title, c.name AS company FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = ?",
          [round.job_id]
        );
        const parts = await t.all(
          `SELECT ar.id AS ar_id, a.id AS application_id, s.id AS student_id
         FROM application_rounds ar JOIN applications a ON a.id = ar.application_id JOIN students s ON s.id = a.student_id
         WHERE ar.round_id = ? AND a.status = 'active'`,
          [round.id]
        );
        const known = new Set(parts.map((p) => String(p.student_id)));
        const stray = [...wanted].filter((id) => !known.has(id));
        if (stray.length) throw bad("Some selected students are not active participants of this round");
        const next = none ? null : await t.one("SELECT * FROM job_rounds WHERE job_id = ? AND seq = ?", [round.job_id, round.seq + 1]);
        let shortlisted = 0;
        for (const p of parts) {
          if (wanted.has(String(p.student_id))) {
            shortlisted++;
            await t.run("UPDATE application_rounds SET outcome = 'shortlisted' WHERE id = ?", [p.ar_id]);
            if (next) {
              await t.run(
                `INSERT INTO application_rounds (id, application_id, round_id, attendance, outcome) VALUES (?,?,?,'pending','pending')`,
                [uid(), p.application_id, next.id]
              );
              await t.run("UPDATE applications SET current_round_seq = ? WHERE id = ?", [next.seq, p.application_id]);
              await queueNotification(
                t,
                p.student_id,
                `Shortlisted: ${job.company} - ${job.title}`,
                `You have been shortlisted from "${round.name}" and are in "${next.name}".` + (next.scheduled_at ? ` Scheduled: ${fmtIst(next.scheduled_at)}.` : "") + (next.venue ? ` Venue: ${next.venue}.` : "")
              );
            } else {
              await t.run("UPDATE applications SET status = 'selected' WHERE id = ?", [p.application_id]);
              await queueNotification(
                t,
                p.student_id,
                `Selected: ${job.company} - ${job.title}`,
                "You cleared every round. The placement cell will share the offer details with you."
              );
            }
          } else {
            await t.run("UPDATE application_rounds SET outcome = 'rejected' WHERE id = ?", [p.ar_id]);
            await t.run("UPDATE applications SET status = 'rejected' WHERE id = ?", [p.application_id]);
            await queueNotification(
              t,
              p.student_id,
              `Update: ${job.company} - ${job.title}`,
              none ? `The process for this job has ended and nobody was shortlisted after "${round.name}". Thank you for taking part.${comment ? ` Note from the placement cell: ${comment}` : ""}` : `You were not shortlisted after "${round.name}". Thank you for taking part.`
            );
          }
        }
        if (none) {
          const inRound = new Set(parts.map((p) => String(p.application_id)));
          const others = (await t.all("SELECT id, student_id FROM applications WHERE job_id = ?", [round.job_id])).filter((a) => !inRound.has(String(a.id)));
          for (const a of others) {
            await queueNotification(
              t,
              a.student_id,
              `Update: ${job.company} - ${job.title}`,
              `The process for this job has ended and nobody was selected. Thank you for applying.${comment ? ` Note from the placement cell: ${comment}` : ""}`
            );
          }
        }
        if (!round.attendance_closed_at) await closeAttendance(t, round, req.user, { markPending: false });
        await t.run("UPDATE job_rounds SET status = 'done' WHERE id = ?", [round.id]);
        if (next) await t.run("UPDATE job_rounds SET status = 'active' WHERE id = ?", [next.id]);
        if (round.seq === 1 || none) await t.run("UPDATE jobs SET status = 'closed' WHERE id = ? AND status = 'open'", [job.id]);
        if (none) await t.run("UPDATE job_rounds SET status = 'done' WHERE job_id = ? AND seq > ?", [round.job_id, round.seq]);
        await audit(t, req.user, none ? "round.no_selection" : "round.finalise", "round", round.id, { shortlisted, rejected: parts.length - shortlisted, ...comment ? { comment } : {} });
        summary = { shortlisted, rejected: parts.length - shortlisted, nextRound: next ? next.name : null, processClosed: none };
      });
      res.json(summary);
    });
    r.post("/rounds/:id/shortlist/update", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const ids = req.body?.studentIds;
      if (!Array.isArray(ids)) throw bad("Send the list of students who should be shortlisted");
      const wanted = new Set(ids.map(String));
      let summary;
      await db2.tx(async (t) => {
        const round = await t.one(`SELECT * FROM job_rounds WHERE id = ?${t.forUpdate}`, [req.params.id]);
        if (!round) throw notFound("Round not found");
        if (round.status !== "done") throw conflict("This round is not finalised yet. Use Confirm shortlist instead.");
        const job = await t.one("SELECT j.id, j.title, c.name AS company FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = ?", [round.job_id]);
        const next = await t.one("SELECT * FROM job_rounds WHERE job_id = ? AND seq = ?", [round.job_id, round.seq + 1]);
        if (next && next.status === "done") throw conflict("The next round is already finalised, so this shortlist can no longer change.");
        const parts = await t.all(
          `SELECT ar.id AS ar_id, ar.outcome, a.id AS application_id, a.status AS app_status, s.id AS student_id, s.roll_number, s.name
         FROM application_rounds ar JOIN applications a ON a.id = ar.application_id JOIN students s ON s.id = a.student_id
         WHERE ar.round_id = ? AND a.status <> 'withdrawn'`,
          [round.id]
        );
        const known = new Set(parts.map((p) => String(p.student_id)));
        if ([...wanted].some((id) => !known.has(id))) throw bad("Some selected students are not participants of this round");
        const added = [];
        const removed = [];
        const blocked = [];
        for (const p of parts) {
          const isIn = wanted.has(String(p.student_id));
          const wasIn = p.outcome === "shortlisted";
          const label = `${p.roll_number} ${p.name}`;
          if (isIn && !wasIn) {
            if (p.app_status !== "rejected") {
              blocked.push(`${label}: cannot be added (application is ${p.app_status})`);
              continue;
            }
            await t.run("UPDATE application_rounds SET outcome = 'shortlisted' WHERE id = ?", [p.ar_id]);
            if (next) {
              const has = await t.one("SELECT id FROM application_rounds WHERE application_id = ? AND round_id = ?", [p.application_id, next.id]);
              if (!has) await t.run("INSERT INTO application_rounds (id, application_id, round_id, attendance, outcome) VALUES (?,?,?,'pending','pending')", [uid(), p.application_id, next.id]);
              await t.run("UPDATE applications SET status = 'active', current_round_seq = ? WHERE id = ?", [next.seq, p.application_id]);
              await queueNotification(
                t,
                p.student_id,
                `Shortlisted: ${job.company} - ${job.title}`,
                `The shortlist for "${round.name}" was corrected and you are now in "${next.name}".` + (next.scheduled_at ? ` Scheduled: ${fmtIst(next.scheduled_at)}.` : "") + (next.venue ? ` Venue: ${next.venue}.` : "")
              );
            } else {
              await t.run("UPDATE applications SET status = 'selected' WHERE id = ?", [p.application_id]);
              await queueNotification(t, p.student_id, `Selected: ${job.company} - ${job.title}`, "The shortlist was corrected and you are now selected. The placement cell will share the offer details with you.");
            }
            added.push(label);
          } else if (!isIn && wasIn) {
            if (["offered", "placed"].includes(p.app_status)) {
              blocked.push(`${label}: has an offer. Rescind it first`);
              continue;
            }
            if (next) {
              const nar = await t.one("SELECT id, attendance, outcome FROM application_rounds WHERE application_id = ? AND round_id = ?", [p.application_id, next.id]);
              if (nar && (nar.attendance !== "pending" || nar.outcome !== "pending")) {
                blocked.push(`${label}: already marked in "${next.name}"`);
                continue;
              }
              if (nar) await t.run("DELETE FROM application_rounds WHERE id = ?", [nar.id]);
            }
            await t.run("UPDATE application_rounds SET outcome = 'rejected' WHERE id = ?", [p.ar_id]);
            await t.run("UPDATE applications SET status = 'rejected', current_round_seq = ? WHERE id = ?", [round.seq, p.application_id]);
            await queueNotification(
              t,
              p.student_id,
              `Update: ${job.company} - ${job.title}`,
              `The shortlist for "${round.name}" was corrected and you are no longer on it. Thank you for taking part.`
            );
            removed.push(label);
          }
        }
        if (blocked.length) throw conflict(`Nothing was changed. ${blocked.join("; ")}.`);
        await audit(t, req.user, "round.shortlist_update", "round", round.id, { added, removed });
        summary = { added: added.length, removed: removed.length, shortlisted: wanted.size };
      });
      res.json(summary);
    });
    return r;
  }

  // rules/placement/routes/notifications.js
  function notificationRoutes(db2) {
    const r = Router();
    r.get("/", requireStudent, async (req, res) => {
      const items = await db2.all(
        `SELECT id, subject, body, created_at, read_at FROM placement_notifications
       WHERE student_id = ? ORDER BY created_at DESC, id DESC LIMIT 30`,
        [req.user.studentId]
      );
      const unread = await db2.one("SELECT COUNT(*) AS n FROM placement_notifications WHERE student_id = ? AND read_at IS NULL", [req.user.studentId]);
      res.setHeader("Cache-Control", "no-store");
      res.json({
        unread: Number(unread.n),
        items: items.map((n) => ({ id: n.id, subject: n.subject, body: n.body, createdAt: n.created_at, read: !!n.read_at }))
      });
    });
    r.post("/read-all", requireStudent, async (req, res) => {
      await db2.run("UPDATE placement_notifications SET read_at = ? WHERE student_id = ? AND read_at IS NULL", [nowSql(), req.user.studentId]);
      res.json({ ok: true });
    });
    r.post("/:id/read", requireStudent, async (req, res) => {
      const row = await db2.one("SELECT id FROM placement_notifications WHERE id = ? AND student_id = ?", [req.params.id, req.user.studentId]);
      if (!row) throw notFound("Notification not found");
      await db2.run("UPDATE placement_notifications SET read_at = COALESCE(read_at, ?) WHERE id = ?", [nowSql(), row.id]);
      res.json({ ok: true });
    });
    return r;
  }

  // rules/placement/routes/offers.js
  var OFFER_SELECT = `
  SELECT o.*, j.title, c.name AS company, s.roll_number, s.name AS student_name
  FROM offers o
  JOIN jobs j ON j.id = o.job_id JOIN companies c ON c.id = j.company_id
  JOIN students s ON s.id = o.student_id`;
  var dto3 = (o) => ({
    id: o.id,
    applicationId: o.application_id,
    studentId: o.student_id,
    studentName: o.student_name,
    rollNo: o.roll_number,
    jobId: o.job_id,
    title: o.title,
    company: o.company,
    ctcText: o.ctc_text,
    note: o.note,
    status: o.status,
    createdAt: o.created_at,
    respondedAt: o.responded_at
  });
  function offerRoutes(db2, mailer2) {
    const r = Router();
    r.get("/mine", requireStudent, async (req, res) => {
      const rows = await db2.all(`${OFFER_SELECT} WHERE o.student_id = ? ORDER BY o.created_at DESC`, [req.user.studentId]);
      res.json(rows.map(dto3));
    });
    r.get("/", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const sc = await cycleScope(db2, req.query);
      const rows = await db2.all(`${OFFER_SELECT} WHERE 1 = 1${sc.jobSql} ORDER BY o.created_at DESC LIMIT 1000`, sc.jobArgs);
      res.json(rows.map(dto3));
    });
    r.post("/", requireRoles(...ADMIN_ROLES), async (req, res) => {
      const applicationId = req.body?.applicationId;
      if (!applicationId) throw bad("applicationId is required");
      const id = uid();
      await db2.tx(async (t) => {
        await t.one("SELECT id FROM students WHERE id=(SELECT student_id FROM applications WHERE id=?) FOR UPDATE", [applicationId]);
        const a = await t.one(`SELECT * FROM applications WHERE id = ?${t.forUpdate}`, [applicationId]);
        if (!a) throw notFound("Application not found");
        if (a.status !== "selected") throw conflict("Only students who cleared every round can receive an offer");
        const s = await t.one("SELECT id, placed_at FROM students WHERE id = ?", [a.student_id]);
        if (s.placed_at) throw conflict("This student has already accepted an offer");
        const job = await t.one("SELECT j.title, j.ctc_text, c.name AS company FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = ?", [a.job_id]);
        const ctc = str(req.body?.ctcText, 100) || job.ctc_text;
        await t.run(
          `INSERT INTO offers (id, application_id, student_id, job_id, ctc_text, note, status, created_by, created_at)
         VALUES (?,?,?,?,?,?,'pending',?,?)`,
          [id, a.id, a.student_id, a.job_id, ctc, str(req.body?.note, 500), req.user.id, nowSql()]
        );
        await t.run("UPDATE applications SET status = 'offered' WHERE id = ?", [a.id]);
        await queueNotification(
          t,
          s.id,
          `Offer: ${job.company} - ${job.title}`,
          `You have an offer from ${job.company} for ${job.title}${ctc ? ` (${ctc})` : ""}. Sign in to accept or decline.
Note: accepting an offer ends your participation in placements and withdraws your other applications.`
        );
        await audit(t, req.user, "offer.create", "offer", id, { applicationId: a.id });
      });
      res.status(201).json(dto3(await db2.one(`${OFFER_SELECT} WHERE o.id = ?`, [id])));
    });
    r.post("/:id/accept", requireStudent, async (req, res) => {
      const studentId = req.user.studentId;
      await db2.tx(async (t) => {
        await t.one("SELECT id FROM students WHERE id=? FOR UPDATE", [req.user.studentId]);
        const o = await t.one(`SELECT * FROM offers WHERE id = ? AND student_id = ?${t.forUpdate}`, [req.params.id, studentId]);
        if (!o) throw notFound("Offer not found");
        if (o.status !== "pending") throw conflict(`This offer is already ${o.status}`);
        const now = nowSql();
        try {
          await t.run("UPDATE offers SET status = 'accepted', accepted_key = 1, responded_at = ? WHERE id = ?", [now, o.id]);
        } catch (e) {
          if (e.code === "DUP") throw conflict("You have already accepted another offer");
          throw e;
        }
        await t.run(
          "UPDATE offers SET status = 'rescinded', responded_at = ? WHERE student_id = ? AND status = 'pending' AND id <> ?",
          [now, studentId, o.id]
        );
        await t.run("UPDATE applications SET status = 'placed' WHERE id = ?", [o.application_id]);
        await t.run(
          "UPDATE applications SET status = 'withdrawn' WHERE student_id = ? AND id <> ? AND status IN ('active','selected','offered')",
          [studentId, o.application_id]
        );
        await t.run(
          "UPDATE students SET eligible_for_placement = 0, ineligibility_reason = 'Other', ineligibility_comment = 'Accepted an offer', placed_at = ? WHERE id = ?",
          [now, studentId]
        );
        await audit(t, req.user, "offer.accept", "offer", o.id, { studentId });
      });
      res.json({ ok: true });
    });
    r.post("/:id/decline", requireStudent, async (req, res) => {
      await db2.tx(async (t) => {
        await t.one("SELECT id FROM students WHERE id=? FOR UPDATE", [req.user.studentId]);
        const o = await t.one(`SELECT * FROM offers WHERE id = ? AND student_id = ?${t.forUpdate}`, [req.params.id, req.user.studentId]);
        if (!o) throw notFound("Offer not found");
        if (o.status !== "pending") throw conflict(`This offer is already ${o.status}`);
        await t.run("UPDATE offers SET status = 'declined', responded_at = ? WHERE id = ?", [nowSql(), o.id]);
        await t.run("UPDATE applications SET status = 'selected' WHERE id = ? AND status = 'offered'", [o.application_id]);
        await audit(t, req.user, "offer.decline", "offer", o.id);
      });
      res.json({ ok: true });
    });
    r.post("/:id/rescind", requireRoles(...ADMIN_ROLES), async (req, res) => {
      await db2.tx(async (t) => {
        await t.one("SELECT id FROM students WHERE id=(SELECT student_id FROM offers WHERE id=?) FOR UPDATE", [req.params.id]);
        const o = await t.one(`SELECT * FROM offers WHERE id = ?${t.forUpdate}`, [req.params.id]);
        if (!o) throw notFound("Offer not found");
        if (!["pending", "accepted"].includes(o.status)) throw conflict(`This offer is already ${o.status}`);
        await t.run("UPDATE offers SET status = 'rescinded', accepted_key = NULL, responded_at = ? WHERE id = ?", [nowSql(), o.id]);
        await t.run("UPDATE applications SET status = 'selected' WHERE id = ? AND status IN ('offered','placed')", [o.application_id]);
        if (o.status === "accepted") {
          await t.run("UPDATE students SET placed_at = NULL WHERE id = ?", [o.student_id]);
          await t.run(
            "UPDATE students SET eligible_for_placement = 1, ineligibility_reason = NULL, ineligibility_comment = NULL WHERE id = ? AND ineligibility_comment = 'Accepted an offer' AND banned = 0",
            [o.student_id]
          );
        }
        await audit(t, req.user, "offer.rescind", "offer", o.id, { wasAccepted: o.status === "accepted" });
      });
      res.json({ ok: true });
    });
    return r;
  }

  // rules/placement/routes/admin.js
  function adminRoutes(db2) {
    const r = Router();
    r.get("/stats", async (req, res) => {
      const sc = await cycleScope(db2, req.query);
      const one = async (sql, args = []) => Number((await db2.one(sql, args)).n);
      const stu = (where) => one(`SELECT COUNT(*) AS n FROM students s WHERE ${where}${sc.studentSql}`, sc.studentArgs);
      res.json({
        students: await stu("s.purged_at IS NULL"),
        activeStudents: await stu("s.status = 'active' AND s.purged_at IS NULL"),
        placed: await stu("s.placed_at IS NOT NULL"),
        eligible: await stu("s.eligible_for_placement = 1 AND s.banned = 0 AND s.status = 'active' AND s.purged_at IS NULL"),
        openJobs: await one(`SELECT COUNT(*) AS n FROM jobs j WHERE j.status = 'open'${sc.jobSql}`, sc.jobArgs),
        applications: await one(`SELECT COUNT(*) AS n FROM applications a JOIN jobs j ON j.id = a.job_id WHERE a.status <> 'withdrawn'${sc.jobSql}`, sc.jobArgs),
        pendingOffers: await one(`SELECT COUNT(*) AS n FROM offers o JOIN jobs j ON j.id = o.job_id WHERE o.status = 'pending'${sc.jobSql}`, sc.jobArgs)
      });
    });
    r.get("/audit", async (req, res) => {
      const limit = Math.min(Number(req.query.limit) || 200, 1e3);
      const rows = await db2.all(
        `SELECT id, actor_email, action, entity, entity_id, detail, created_at
       FROM placement_audit_log ORDER BY created_at DESC LIMIT ${limit}`
      );
      res.json(rows.map((x) => ({ ...x, detail: x.detail ? JSON.parse(x.detail) : null })));
    });
    return r;
  }

  // rules/placement/routes/penalties.js
  var SELECT2 = `SELECT p.*, s.roll_number, s.name AS student_name, s.email AS student_email, j.title AS job_title, c.name AS company
  FROM penalty_cases p JOIN students s ON s.id = p.student_id
  LEFT JOIN jobs j ON j.id = p.job_id LEFT JOIN companies c ON c.id = j.company_id`;
  var dto4 = (p, withStudent) => ({
    id: p.id,
    ...withStudent ? { student: { id: p.student_id, rollNo: p.roll_number, name: p.student_name, email: p.student_email } } : {},
    ruleCode: p.rule_code,
    title: p.title,
    blocks: p.blocks,
    scope: p.scope,
    flags: String(p.flags || "").split(",").filter(Boolean),
    debarTotal: p.debar_total,
    debarUsed: p.debar_used,
    status: p.status,
    source: p.source,
    reason: p.reason,
    evidence: p.evidence,
    cycle: p.cycle,
    jobId: p.job_id,
    jobTitle: p.job_title ? `${p.job_title} at ${p.company}` : null,
    consequence: consequenceText(p),
    appealText: p.appeal_text,
    appealAt: p.appeal_at,
    escalationStep: p.escalation_step,
    escalationLabel: ESCALATION[p.escalation_step] || null,
    createdAt: p.created_at,
    decidedAt: p.decided_at,
    closedAt: p.closed_at
  });
  function penaltyRoutes(db2, mailer2, findAdminEmails2) {
    const r = Router();
    const admin = requireRoles(...ADMIN_ROLES);
    r.get("/rules", admin, (req, res) => res.json({ cycle: currentCycle(), rules: RULES.map((x) => ({ ...x, auto: void 0 })) }));
    r.get("/mine", requireStudent, async (req, res) => {
      const rows = await db2.all(`${SELECT2} WHERE p.student_id = ? ORDER BY p.created_at DESC`, [req.user.studentId]);
      res.json(rows.map((p) => dto4(p, false)));
    });
    r.post("/:id/appeal", requireStudent, async (req, res) => {
      const p = await db2.one("SELECT * FROM penalty_cases WHERE id = ? AND student_id = ?", [req.params.id, req.user.studentId]);
      if (!p) throw notFound("Penalty not found");
      if (!["active", "completed", "pending"].includes(p.status)) throw conflict("This penalty is closed");
      const text = requiredStr(req.body?.text, "Your appeal", 2e3);
      if (text.length < 10) throw bad("Explain your appeal in a few words");
      await db2.tx(async (t) => {
        await t.run("UPDATE penalty_cases SET appeal_text = ?, appeal_at = ? WHERE id = ?", [text, (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " "), p.id]);
        await addEvent(t, p.id, req.user, "appeal", text);
        await audit(t, req.user, "penalty.appeal", "penalty", p.id);
      });
      res.json({ ok: true });
      try {
        const who = await db2.one("SELECT name, roll_number, email FROM students WHERE id = ?", [req.user.studentId]);
        const to = findAdminEmails2 ? await findAdminEmails2() : [];
        if (mailer2?.sendMail && to.length) {
          await mailer2.sendMail(
            to,
            `Penalty appeal: ${who?.name || "a student"} (${who?.roll_number || ""})`,
            `${who?.name || "A student"} (${who?.roll_number || ""}, ${who?.email || ""}) has appealed a placement penalty.

Penalty: ${p.rule_code} - ${p.title}

Appeal:
${text}

Review it in the placement portal under Penalties.`
          );
        }
      } catch (e) {
      }
    });
    r.get("/", admin, async (req, res) => {
      const where = [];
      const args = [];
      if (req.query.status && req.query.status !== "all") {
        where.push("p.status = ?");
        args.push(String(req.query.status));
      }
      if (req.query.q) {
        where.push("(s.roll_number ILIKE ? OR s.name ILIKE ? OR s.email ILIKE ?)");
        const q = `%${String(req.query.q).trim()}%`;
        args.push(q, q, q);
      }
      if (req.query.appealed === "1") where.push("p.appeal_at IS NOT NULL");
      const rows = await db2.all(`${SELECT2}${where.length ? ` WHERE ${where.join(" AND ")}` : ""} ORDER BY p.created_at DESC LIMIT 300`, args);
      res.json(rows.map((p) => dto4(p, true)));
    });
    r.get("/:id", admin, async (req, res) => {
      const p = await db2.one(`${SELECT2} WHERE p.id = ?`, [req.params.id]);
      if (!p) throw notFound("Penalty not found");
      const events = await db2.all("SELECT action, actor_email, note, created_at FROM penalty_events WHERE case_id = ? ORDER BY created_at, id", [p.id]);
      res.json({ ...dto4(p, true), events: events.map((e) => ({ action: e.action, actor: e.actor_email, note: e.note, at: e.created_at })) });
    });
    r.post("/", admin, async (req, res) => {
      const b = req.body || {};
      const rule = RULE_BY_CODE[b.ruleCode];
      if (!rule) throw bad("Choose a rule");
      const reason = requiredStr(b.reason, "A reason", 1e3);
      const s = b.studentId ? await db2.one("SELECT id FROM students WHERE id = ? AND purged_at IS NULL", [Number(b.studentId)]) : await db2.one("SELECT id FROM students WHERE roll_number = ? AND purged_at IS NULL", [String(b.rollNumber || "").trim()]);
      if (!s) throw notFound("Student not found");
      let jobId = null;
      if (b.jobId) {
        if (!await db2.one("SELECT id FROM jobs WHERE id = ?", [b.jobId])) throw notFound("Job not found");
        jobId = b.jobId;
      }
      let id;
      await db2.tx(async (t) => {
        id = await createCase(t, { studentId: s.id, rule, reason, evidence: str(b.evidence, 2e3), jobId, status: "active", actor: req.user });
        await audit(t, req.user, "penalty.create", "penalty", id, { rule: rule.code, studentId: s.id });
      });
      res.status(201).json({ id });
    });
    const load = async (id) => {
      const p = await db2.one("SELECT * FROM penalty_cases WHERE id = ?", [id]);
      if (!p) throw notFound("Penalty not found");
      return p;
    };
    r.post("/:id/confirm", admin, async (req, res) => {
      const p = await load(req.params.id);
      if (p.status !== "pending") throw conflict("Only a pending case can be confirmed");
      await db2.tx((t) => confirmCase(t, p, req.user, str(req.body?.note, 500)));
      res.json({ ok: true });
    });
    r.post("/:id/dismiss", admin, async (req, res) => {
      const p = await load(req.params.id);
      if (!["pending", "active"].includes(p.status)) throw conflict("This case is already closed");
      const note = requiredStr(req.body?.note, "A note", 500);
      await db2.tx((t) => closeCase(t, p, req.user, "dismissed", note));
      res.json({ ok: true });
    });
    r.post("/:id/lift", admin, async (req, res) => {
      const p = await load(req.params.id);
      if (!["active", "completed"].includes(p.status)) throw conflict("Only an active penalty can be lifted");
      const note = requiredStr(req.body?.note, "A note", 500);
      await db2.tx(async (t) => {
        await closeCase(t, p, req.user, "lifted", note);
        await t.run("DELETE FROM penalty_debarred_jobs WHERE case_id = ?", [p.id]);
      });
      res.json({ ok: true });
    });
    r.post("/:id/escalate", admin, async (req, res) => {
      const p = await load(req.params.id);
      if (!p.appeal_at) throw conflict("There is no appeal on this case");
      if (p.escalation_step >= 3) throw conflict("Already with the Director");
      const note = requiredStr(req.body?.note, "A note", 1e3);
      await db2.tx(async (t) => {
        await t.run("UPDATE penalty_cases SET escalation_step = ? WHERE id = ?", [p.escalation_step + 1, p.id]);
        await addEvent(t, p.id, req.user, "escalated", `${ESCALATION[p.escalation_step + 1]}: ${note}`);
        await audit(t, req.user, "penalty.escalate", "penalty", p.id, { step: p.escalation_step + 1 });
      });
      res.json({ ok: true });
    });
    return r;
  }

  // rules/placement/services/cgpaSheet.js
  var ROLL_H = /roll|regist|enrol|reg_?no|student.?id|usn/i;
  var NAME_H = /name/i;
  var CG_H = /cgpa|cpi|gpa|\bcg\b|grade/i;
  function parseCgpaSheet(buffer) {
    const records = parse(buffer, { bom: true, skip_empty_lines: true, relax_column_count: true, trim: true });
    if (!records.length) return { rows: [] };
    const cols = { roll: -1, name: -1, cg: -1 };
    records[0].forEach((h, i) => {
      if (cols.cg < 0 && CG_H.test(h)) cols.cg = i;
      else if (cols.roll < 0 && ROLL_H.test(h)) cols.roll = i;
      else if (cols.name < 0 && NAME_H.test(h)) cols.name = i;
    });
    const hasHeader = cols.cg >= 0 && cols.roll >= 0;
    const body = hasHeader ? records.slice(1) : records;
    const offset = hasHeader ? 2 : 1;
    const rows = body.map((cells, idx) => {
      let roll = "", name = "", cgRaw = "";
      if (hasHeader) {
        roll = cells[cols.roll] || "";
        name = cols.name >= 0 ? cells[cols.name] || "" : "";
        cgRaw = cells[cols.cg] ?? "";
      } else {
        for (const c of cells) {
          if (/^\d{1,2}([.,]\d+)?$/.test(c) && Number(c.replace(",", ".")) <= 10 && !cgRaw) cgRaw = c;
          else if (/^\d{4,}$/.test(c) || /[a-z]/i.test(c) && /\d/.test(c) && !/\s/.test(c)) roll = roll || c;
          else name = name || c;
        }
      }
      const cg = String(cgRaw).trim().replace(",", ".");
      return { line: idx + offset, roll: roll.trim(), name: name.trim(), cgRaw: String(cgRaw).trim(), cg: cg === "" ? NaN : Number(cg) };
    });
    return { rows, hasHeader };
  }

  // rules/placement/routes/cgpa.js
  var upload6 = upload_default({ storage: upload_default.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });
  var MAX_ROWS = 5e3;
  var POLICY_MIN = { BTech: 6, MTech: 6.5 };
  var BIG_CHANGE = 1;
  var round2 = (n) => Math.round(n * 100) / 100;
  var CG_REASON = "CGPA < required";
  function eligibilityAfter(s, cg) {
    const min = POLICY_MIN[s.program];
    if (min == null || s.banned) return null;
    if (cg >= min && !s.eligible_for_placement && s.ineligibility_reason === CG_REASON) return "eligible";
    if (cg < min && s.eligible_for_placement) return "ineligible";
    return null;
  }
  function cgpaRoutes(db2) {
    const r = Router();
    r.use(requireRoles(...ADMIN_ROLES));
    r.post("/preview", upload6.single("file"), async (req, res) => {
      if (!req.file) throw bad("Attach the CSV or Excel file");
      let parsed;
      try {
        parsed = parseCgpaSheet(toCsvBuffer(req.file.buffer, req.file.originalname));
      } catch (e) {
        throw bad(/xlsx|spreadsheet|sheet/i.test(e.message) ? e.message : "That file could not be read as CSV or Excel");
      }
      if (!parsed.rows.length) throw bad("The file is empty");
      if (parsed.rows.length > MAX_ROWS) throw bad(`At most ${MAX_ROWS} rows at a time`);
      const students = await db2.all("SELECT id, roll_number, name, cgpa, program, banned, eligible_for_placement, ineligibility_reason FROM students WHERE purged_at IS NULL");
      const byRoll = new Map(students.map((s) => [normRoll(s.roll_number), s]));
      const seen = /* @__PURE__ */ new Map();
      const rows = parsed.rows.map((x) => {
        const out = { line: x.line, roll: x.roll, name: x.name, cgpa: Number.isFinite(x.cg) ? round2(x.cg) : null, status: "update", warnings: [] };
        if (!x.roll) return { ...out, status: "invalid", note: "No roll number" };
        if (!Number.isFinite(x.cg) || x.cg < 0 || x.cg > 10) return { ...out, status: "invalid", note: `CGPA "${x.cgRaw}" is not a number from 0 to 10` };
        const s = byRoll.get(normRoll(x.roll));
        if (!s) return { ...out, status: "not_found", note: "No student with this roll number" };
        if (seen.has(s.id)) return { ...out, status: "duplicate", note: `Same student as row ${seen.get(s.id)}`, studentId: s.id };
        seen.set(s.id, x.line);
        const current = s.cgpa == null ? null : Number(s.cgpa);
        Object.assign(out, { studentId: s.id, systemName: s.name, current, program: s.program });
        if (current != null && Math.abs(current - out.cgpa) < 5e-3) return { ...out, status: "unchanged" };
        if (x.name && normName(x.name) !== normName(s.name)) out.warnings.push(`Name in the sheet is "${x.name}"`);
        if (current != null && Math.abs(current - out.cgpa) > BIG_CHANGE) out.warnings.push(`Large change (${current} to ${out.cgpa})`);
        out.eligibility = eligibilityAfter(s, out.cgpa);
        if (out.eligibility === "ineligible") out.warnings.push(`Below the policy minimum of ${POLICY_MIN[s.program]}: will be marked not eligible`);
        return out;
      });
      const count = (st) => rows.filter((x) => x.status === st).length;
      res.json({
        summary: {
          total: rows.length,
          update: count("update"),
          unchanged: count("unchanged"),
          notFound: count("not_found"),
          invalid: count("invalid"),
          duplicate: count("duplicate"),
          becomeEligible: rows.filter((x) => x.status === "update" && x.eligibility === "eligible").length,
          becomeIneligible: rows.filter((x) => x.status === "update" && x.eligibility === "ineligible").length,
          warned: rows.filter((x) => x.status === "update" && x.warnings.length).length
        },
        rows
      });
    });
    r.post("/apply", async (req, res) => {
      const list = req.body?.updates;
      if (!Array.isArray(list) || !list.length) throw bad("Nothing to update");
      if (list.length > MAX_ROWS) throw bad(`At most ${MAX_ROWS} rows at a time`);
      const clean = /* @__PURE__ */ new Map();
      for (const u of list) {
        const id = Number(u?.studentId);
        const cg = round2(Number(u?.cgpa));
        if (!Number.isInteger(id) || !Number.isFinite(cg) || cg < 0 || cg > 10) throw bad("One of the rows has an invalid CGPA");
        clean.set(id, cg);
      }
      const label = String(req.body?.label || "").trim().slice(0, 120) || null;
      const changes = [];
      let becameEligible = 0;
      let becameIneligible = 0;
      await db2.tx(async (t) => {
        for (const [id, cg] of clean) {
          const s = await t.one("SELECT id, roll_number, cgpa, program, banned, eligible_for_placement, ineligibility_reason FROM students WHERE id = ? AND purged_at IS NULL", [id]);
          if (!s) continue;
          const before = s.cgpa == null ? null : Number(s.cgpa);
          if (before != null && Math.abs(before - cg) < 5e-3) continue;
          await t.run("UPDATE students SET cgpa = ? WHERE id = ?", [cg, id]);
          const flip = eligibilityAfter(s, cg);
          if (flip === "eligible") {
            await t.run("UPDATE students SET eligible_for_placement = 1, ineligibility_reason = NULL, ineligibility_comment = NULL WHERE id = ?", [id]);
            becameEligible++;
          } else if (flip === "ineligible") {
            await t.run(
              "UPDATE students SET eligible_for_placement = 0, ineligibility_reason = ?, ineligibility_comment = ? WHERE id = ?",
              [CG_REASON, `CGPA ${cg} is below the minimum of ${POLICY_MIN[s.program]}`, id]
            );
            becameIneligible++;
          }
          changes.push([s.roll_number, before, cg, flip]);
        }
        await audit(t, req.user, "cgpa.bulk_update", "students", null, { label, updated: changes.length, becameEligible, becameIneligible, at: nowSql(), changes });
      });
      res.json({ updated: changes.length, skipped: clean.size - changes.length, becameEligible, becameIneligible });
    });
    return r;
  }

  // rules/placement/routes/cycles.js
  var dto5 = (c, extra = {}) => ({ id: c.id, name: c.name, batch: Number(c.batch), programs: parseList(c.programs), createdAt: c.created_at, ...extra });
  function cycleRoutes(db2) {
    const r = Router();
    const admin = requireRoles(...ADMIN_ROLES);
    r.get("/", admin, async (req, res) => {
      const rows = await db2.all("SELECT * FROM placement_cycles ORDER BY batch, name");
      const jobs = await db2.all("SELECT cycle_id, COUNT(*) AS n, SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open_n FROM jobs WHERE cycle_id IS NOT NULL GROUP BY cycle_id");
      const byCycle = new Map(jobs.map((j) => [j.cycle_id, j]));
      const unassigned = Number((await db2.one("SELECT COUNT(*) AS n FROM jobs WHERE cycle_id IS NULL")).n);
      const out = [];
      for (const c of rows) {
        const progs = parseList(c.programs);
        const students = Number((await db2.one(
          `SELECT COUNT(*) AS n FROM students WHERE purged_at IS NULL AND batch = ? AND program IN (${progs.map(() => "?").join(",")})`,
          [c.batch, ...progs]
        )).n);
        out.push(dto5(c, { jobs: Number(byCycle.get(c.id)?.n || 0), openJobs: Number(byCycle.get(c.id)?.open_n || 0), students }));
      }
      res.json({ cycles: out, unassignedJobs: unassigned, finalYear: finalYear() });
    });
    r.post("/", admin, async (req, res) => {
      const b = req.body || {};
      const name = requiredStr(b.name, "Name", 100);
      const batch = Number(b.batch);
      if (!Number.isInteger(batch) || batch < 2e3 || batch > 2100) throw bad("Batch must be a year like 2027");
      const programs = [...new Set((Array.isArray(b.programs) ? b.programs : []).map(String))];
      if (!programs.length || programs.some((p) => !PROGRAMS.includes(p))) throw bad("Choose B.Tech, M.Tech or both");
      if (await db2.one("SELECT id FROM placement_cycles WHERE name = ?", [name])) throw conflict("A cycle with this name already exists");
      const clash = (await db2.all("SELECT name, programs FROM placement_cycles WHERE batch = ?", [batch])).find((c) => parseList(c.programs).some((p) => programs.includes(p)));
      if (clash) throw conflict(`"${clash.name}" already covers batch ${batch} for ${parseList(clash.programs).join(" / ")}. A student can only be in one cycle.`);
      const id = uid();
      await db2.tx(async (t) => {
        await t.run("INSERT INTO placement_cycles (id, name, batch, programs, created_at) VALUES (?,?,?,?,?)", [id, name, batch, programs.join(","), nowSql()]);
        await audit(t, req.user, "cycle.create", "cycle", id, { name, batch, programs });
      });
      res.status(201).json(dto5(await db2.one("SELECT * FROM placement_cycles WHERE id = ?", [id]), { jobs: 0, openJobs: 0 }));
    });
    r.patch("/:id", admin, async (req, res) => {
      const c = await db2.one("SELECT * FROM placement_cycles WHERE id = ?", [req.params.id]);
      if (!c) throw notFound("Cycle not found");
      const name = requiredStr(req.body?.name, "Name", 100);
      if (await db2.one("SELECT id FROM placement_cycles WHERE name = ? AND id <> ?", [name, c.id])) throw conflict("A cycle with this name already exists");
      await db2.tx(async (t) => {
        await t.run("UPDATE placement_cycles SET name = ? WHERE id = ?", [name, c.id]);
        await audit(t, req.user, "cycle.rename", "cycle", c.id, { from: c.name, to: name });
      });
      res.json(dto5({ ...c, name }));
    });
    r.delete("/:id", admin, async (req, res) => {
      const c = await db2.one("SELECT * FROM placement_cycles WHERE id = ?", [req.params.id]);
      if (!c) throw notFound("Cycle not found");
      const n = Number((await db2.one("SELECT COUNT(*) AS n FROM jobs WHERE cycle_id = ?", [c.id])).n);
      if (n > 0) throw new ApiError(409, `This cycle has ${n} job(s). Delete or move them first.`);
      await db2.tx(async (t) => {
        await t.run("DELETE FROM placement_cycles WHERE id = ?", [c.id]);
        await audit(t, req.user, "cycle.delete", "cycle", c.id, { name: c.name });
      });
      res.json({ ok: true });
    });
    return r;
  }

  // rules/placement/services/statistics.js
  var STUDENT_COLS = `s.id, s.roll_number, s.name, s.email, s.status, s.eligible_for_placement, s.banned, s.cgpa, s.backlogs, s.branch, s.batch, s.program,
  s.is_disabled, s.eligible_6m_intern, s.tenth_percent, s.twelfth_percent, s.btech_cgpa, s.placed_at`;
  var num2 = (v) => Number(v || 0);
  async function loadStats(db2, query = {}, { studentIds = null } = {}) {
    const sc = await cycleScope(db2, query);
    const jobs = await db2.all(
      `SELECT j.*, c.name AS company_name, cy.name AS cycle_name FROM jobs j JOIN companies c ON c.id = j.company_id
     LEFT JOIN placement_cycles cy ON cy.id = j.cycle_id WHERE j.status <> 'draft'${sc.jobSql} ORDER BY j.created_at`,
      sc.jobArgs
    );
    const idSql = studentIds ? ` AND s.id IN (${studentIds.map(() => "?").join(",")})` : "";
    const students = studentIds && !studentIds.length ? [] : await db2.all(
      `SELECT ${STUDENT_COLS} FROM students s WHERE s.purged_at IS NULL${sc.studentSql}${idSql} ORDER BY s.roll_number`,
      [...sc.studentArgs, ...studentIds || []]
    );
    const jobIds = new Set(jobs.map((j) => j.id));
    const ids = new Set(students.map((s) => s.id));
    const apps = (await db2.all("SELECT id, job_id, student_id, status, applied_at, withdraw_comment, withdrawn_by_student FROM applications")).filter((a) => jobIds.has(a.job_id) && ids.has(a.student_id));
    const rounds = (await db2.all("SELECT id, job_id, seq, name, kind, status FROM job_rounds ORDER BY job_id, seq")).filter((r) => jobIds.has(r.job_id));
    const appIds = new Set(apps.map((a) => a.id));
    const results = (await db2.all("SELECT application_id, round_id, attendance, outcome FROM application_rounds")).filter((x) => appIds.has(x.application_id));
    const offers = (await db2.all("SELECT application_id, student_id, job_id, status FROM offers")).filter((o) => jobIds.has(o.job_id) && ids.has(o.student_id));
    const cases = (await db2.all(
      `SELECT id, student_id, rule_code, title, blocks, scope, status, job_id, created_at FROM penalty_cases WHERE status IN ('pending','active','completed')`
    )).filter((c) => ids.has(c.student_id));
    const appliedKey = new Set(apps.map((a) => `${a.student_id}|${a.job_id}`));
    const state = new Map(students.map((s) => [s.id, /* @__PURE__ */ new Map()]));
    for (const job of jobs) {
      const probe = { ...job, status: "open", apply_deadline: null };
      const penalised = await loadPenaltyIndex(db2, probe, studentIds && studentIds.length === 1 ? studentIds[0] : null);
      for (const st of students) {
        const sRow = st.placed_at ? { ...st, eligible_for_placement: 1 } : st;
        const applied = appliedKey.has(`${st.id}|${job.id}`);
        if (st.placed_at && !applied && job.created_at && String(job.created_at) > String(st.placed_at)) {
          state.get(st.id).set(job.id, "no");
          continue;
        }
        if (applyBlockers(sRow, probe).length) {
          state.get(st.id).set(job.id, applied ? "eligible" : "no");
          continue;
        }
        state.get(st.id).set(job.id, !applied && penalised(st.id).length ? "blocked" : "eligible");
      }
    }
    return { jobs, students, apps, rounds, results, offers, cases, state };
  }
  function summarise(data) {
    const { students, apps, rounds, results, offers, cases, state } = data;
    const roundsByJob = /* @__PURE__ */ new Map();
    for (const r of rounds) {
      if (!roundsByJob.has(r.job_id)) roundsByJob.set(r.job_id, []);
      roundsByJob.get(r.job_id).push(r);
    }
    const appById = new Map(apps.map((a) => [a.id, a]));
    const per = new Map(students.map((s) => [s.id, {
      eligible: 0,
      blocked: 0,
      applied: 0,
      withdrawn: 0,
      roundsAttended: 0,
      roundsAbsent: 0,
      roundsShortlisted: 0,
      selected: 0,
      offers: 0,
      placed: !!s.placed_at,
      penalties: 0
    }]));
    for (const s of students) {
      const p = per.get(s.id);
      for (const v of state.get(s.id).values()) {
        if (v === "eligible") p.eligible++;
        else if (v === "blocked") p.blocked++;
      }
    }
    for (const a of apps) {
      const p = per.get(a.student_id);
      if (a.status === "withdrawn") p.withdrawn++;
      else p.applied++;
      if (["selected", "offered", "placed"].includes(a.status)) p.selected++;
      if (a.status === "placed") p.placed = true;
    }
    for (const x of results) {
      const a = appById.get(x.application_id);
      if (!a) continue;
      const p = per.get(a.student_id);
      if (x.attendance === "present") p.roundsAttended++;
      if (x.attendance === "absent") p.roundsAbsent++;
      if (x.outcome === "shortlisted") p.roundsShortlisted++;
    }
    for (const o of offers) if (o.status !== "rescinded") per.get(o.student_id).offers++;
    for (const c of cases) if (c.status !== "pending") per.get(c.student_id).penalties++;
    return per;
  }
  var rate = (a, b) => b ? Math.round(a / b * 1e3) / 10 : 0;
  var avg = (a, b) => b ? Math.round(a / b * 10) / 10 : 0;
  function overview(data) {
    const per = summarise(data);
    const { students, jobs, apps, results, offers } = data;
    const sum = (list, f) => list.reduce((a, s) => a + f(per.get(s.id)), 0);
    const row = (list) => {
      const n = list.length;
      const applicants = list.filter((s) => per.get(s.id).applied > 0).length;
      const placed = list.filter((s) => per.get(s.id).placed).length;
      return {
        students: n,
        placed,
        placedRate: rate(placed, n),
        applicants,
        applicationsTotal: sum(list, (p) => p.applied),
        avgApplications: avg(sum(list, (p) => p.applied), n),
        avgEligible: avg(sum(list, (p) => p.eligible), n),
        eligibleTotal: sum(list, (p) => p.eligible),
        blockedTotal: sum(list, (p) => p.blocked),
        roundsAttended: sum(list, (p) => p.roundsAttended),
        roundsAbsent: sum(list, (p) => p.roundsAbsent),
        shortlisted: sum(list, (p) => p.roundsShortlisted),
        selected: list.filter((s) => per.get(s.id).selected > 0).length,
        offers: sum(list, (p) => p.offers),
        withPenalty: list.filter((s) => per.get(s.id).penalties > 0).length
      };
    };
    const tally = (key) => {
      const m = {};
      for (const j of jobs) {
        const k = key(j);
        m[k] = (m[k] || 0) + 1;
      }
      return m;
    };
    const groups = /* @__PURE__ */ new Map();
    for (const s of students) {
      const k = `${s.program}|${s.branch}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(s);
    }
    const branches = [...groups.entries()].map(([k, list]) => {
      const [program, branch] = k.split("|");
      return { program, branch, ...row(list) };
    }).sort((a, b) => a.program.localeCompare(b.program) || a.branch.localeCompare(b.branch));
    return {
      totals: {
        ...row(students),
        jobs: jobs.length,
        jobsOpen: jobs.filter((j) => j.status === "open").length,
        companies: new Set(jobs.map((j) => j.company_id)).size,
        applicationsAll: apps.length,
        roundsRecords: results.length,
        offersAll: offers.length,
        offersAccepted: offers.filter((o) => o.status === "accepted").length
      },
      jobTypes: tally((j) => j.job_type === "intern_6m_ft" ? "intern_6m_ft" : j.intern_6m ? "intern_6m" : j.job_type || "fulltime"),
      categories: tally((j) => j.category || "none"),
      branches
    };
  }
  function profile(data, studentId) {
    const s = data.students.find((x) => x.id === studentId);
    if (!s) return null;
    const per = summarise(data).get(s.id);
    const roundsOf = (jobId) => data.rounds.filter((r) => r.job_id === jobId);
    const jobs = data.jobs.map((j) => {
      const st = data.state.get(s.id).get(j.id);
      const a = data.apps.find((x) => x.job_id === j.id && x.student_id === s.id);
      const rs = roundsOf(j.id);
      const mine = a ? data.results.filter((x) => x.application_id === a.id) : [];
      const offer = a ? data.offers.find((o) => o.application_id === a.id && o.status !== "rescinded") : null;
      return {
        jobId: j.id,
        company: j.company_name,
        title: j.title,
        jobType: j.job_type,
        category: j.category || null,
        jobStatus: j.status,
        eligibility: st === "eligible" ? "eligible" : st === "blocked" ? "blocked_by_penalty" : "not_eligible",
        applied: !!a,
        applicationStatus: a?.status || null,
        appliedAt: a?.applied_at || null,
        withdrawnBy: a?.status === "withdrawn" ? a.withdrawn_by_student ? "student" : "placement cell" : null,
        roundsTotal: rs.length,
        roundsAttended: mine.filter((x) => x.attendance === "present").length,
        roundsAbsent: mine.filter((x) => x.attendance === "absent").length,
        rounds: rs.map((r) => {
          const x = mine.find((m) => m.round_id === r.id);
          return { seq: r.seq, name: r.name, kind: r.kind, attendance: x?.attendance || null, outcome: x?.outcome || null };
        }),
        offer: offer ? offer.status : null
      };
    });
    const rel = jobs.filter((j) => j.eligibility !== "not_eligible" || j.applied);
    return {
      student: { id: s.id, rollNo: s.roll_number, name: s.name, email: s.email, program: s.program, branch: s.branch, batch: s.batch, cgpa: s.cgpa == null ? null : Number(s.cgpa), backlogs: num2(s.backlogs), placedAt: s.placed_at || null, status: s.status },
      summary: {
        eligibleJobs: per.eligible,
        blockedByPenalty: per.blocked,
        applied: per.applied,
        withdrawn: per.withdrawn,
        roundsAttended: per.roundsAttended,
        roundsAbsent: per.roundsAbsent,
        roundsShortlisted: per.roundsShortlisted,
        selected: per.selected,
        offers: per.offers,
        placed: per.placed,
        penalties: per.penalties,
        applyRate: rate(per.applied, per.eligible)
      },
      penalties: data.cases.filter((c) => c.student_id === s.id).map((c) => ({ id: c.id, ruleCode: c.rule_code, title: c.title, status: c.status, blocks: c.blocks, createdAt: c.created_at })),
      jobs: rel
    };
  }

  // rules/placement/routes/statistics.js
  function statisticsRoutes(db2) {
    const r = Router();
    r.get("/overview", async (req, res) => {
      res.json(overview(await loadStats(db2, req.query)));
    });
    r.get("/students", async (req, res) => {
      const q = String(req.query.q || "").trim();
      if (q.length < 2) return res.json([]);
      const like = `%${q.replace(/[%_]/g, "")}%`;
      const rows = await db2.all(
        `SELECT id, roll_number, name, email, program, branch, batch, cgpa FROM students
       WHERE purged_at IS NULL AND (roll_number ILIKE ? OR name ILIKE ? OR email ILIKE ?) ORDER BY roll_number LIMIT 30`,
        [like, like, like]
      );
      res.json(rows.map((s) => ({ id: s.id, rollNo: s.roll_number, name: s.name, email: s.email, program: s.program, branch: s.branch, batch: s.batch, cgpa: s.cgpa == null ? null : Number(s.cgpa) })));
    });
    r.get("/students/:id", async (req, res) => {
      const id = Number(req.params.id);
      const probe = await db2.one("SELECT id FROM students WHERE id = ? AND purged_at IS NULL", [id]);
      if (!probe) throw notFound("Student not found");
      const out = profile(await loadStats(db2, {}, { studentIds: [id] }), id);
      res.json(out);
    });
    return r;
  }

  // rules/main.js
  globalThis.Buffer = import_buffer2.Buffer;
  var db = createPlacementDb();
  var config = { storageDir: "storage", resumeMaxBytes: 2097152, resumeMaxPerStudent: 5, jobAttachmentMaxBytes: 10485760 };
  var mailer = createMailer(db, process.env.SMTP_HOST ? {} : null);
  var findAdminEmails = async () => (await db.all("SELECT email FROM users WHERE role='admin' AND email IS NOT NULL")).map((x) => x.email);
  var actor = loadActor(db, (id) => db.one("SELECT id,email,role FROM users WHERE id=?", [id]));
  var endpoints = [];
  function mount(prefix, router4, ...guards) {
    for (const r of router4.routes) {
      const path2 = (prefix + r.path).replaceAll("//", "/").replace(/\/$/, "");
      endpoints.push({ ...r, path: path2, parts: path2.split("/"), steps: [...guards, ...r.steps] });
    }
  }
  mount("/api/admin", admin_route_default);
  mount("/api/duties", duty_route_default);
  mount("/api/students", student_route_default);
  var me = { routes: [{ method: "GET", path: "/me", steps: [(req, res) => res.json({ user: req.user })] }] };
  mount("/api/placement", me, actor);
  mount("/api/placement/students", studentRoutes(db), actor, requireRoles(...ADMIN_ROLES));
  mount("/api/placement/resumes", resumeRoutes(db, config), actor);
  mount("/api/placement/jobs", jobRoutes(db, config, mailer, findAdminEmails), actor);
  mount("/api/placement/offers", offerRoutes(db, mailer), actor);
  mount("/api/placement/notifications", notificationRoutes(db), actor);
  mount("/api/placement/penalties", penaltyRoutes(db, mailer, findAdminEmails), actor);
  mount("/api/placement/cgpa", cgpaRoutes(db), actor);
  mount("/api/placement/tabular", tabularRoutes(), actor);
  mount("/api/placement/cycles", cycleRoutes(db), actor);
  mount("/api/placement/statistics", statisticsRoutes(db), actor, requireRoles(...ADMIN_ROLES));
  mount("/api/placement/admin", adminRoutes(db), actor, requireRoles(...ADMIN_ROLES));
  mount("/api/placement/", applicationRoutes(db), actor);
  mount("/api/placement/", roundRoutes(db, config, mailer), actor);
  endpoints.sort((a, b) => a.path.split(":").length - b.path.split(":").length);
  function inventory() {
    return JSON.stringify(endpoints.map((e) => e.method + " " + e.path));
  }
  async function dispatch(req) {
    if (req.task === "close") return closeDueAttendance(db);
    const parts = req.path.replace(/\/$/, "").split("/");
    const match = endpoints.find((r) => r.method === req.method && r.parts.length === parts.length && r.parts.every((v, i) => v.startsWith(":") || v === parts[i]));
    if (!match) return { status: 404, body: { error: "Not found" } };
    req.params = {};
    match.parts.forEach((v, i) => {
      if (v.startsWith(":")) req.params[v.slice(1)] = parts[i];
    });
    const out = { status: 200, headers: {} };
    const res = {
      status(n) {
        out.status = n;
        return this;
      },
      setHeader(k, v) {
        out.headers[k] = v;
      },
      json(obj) {
        out.body = obj;
      },
      send(buf) {
        out.binary = buf.toString("base64");
      },
      sendFile(path2) {
        out.file = path2;
      }
    };
    for (const step of match.steps) {
      let advance = false;
      await step(req, res, (err) => {
        if (err) throw err;
        advance = true;
      });
      if (!advance) break;
    }
    if (!("body" in out || out.file || out.binary)) throw Error("Missing response");
    return out;
  }
  function invoke(json) {
    globalThis.result = null;
    dispatch(JSON.parse(json)).then((r) => {
      globalThis.result = JSON.stringify(r ?? {});
    }).catch((e) => {
      if (e instanceof ApiError) globalThis.result = JSON.stringify({ status: e.status, body: { error: e.message, ...e.extra } });
      else {
        host.failure(String(e.stack || e).split("\n").slice(1, 4).join(" ").slice(0, 240));
        globalThis.result = JSON.stringify({ status: 500, body: { error: "Internal server error" } });
      }
    });
  }
  return __toCommonJS(main_exports);
})();
/*! Bundled license information:

ieee754/index.js:
  (*! ieee754. BSD-3-Clause License. Feross Aboukhadijeh <https://feross.org/opensource> *)

buffer/index.js:
  (*!
   * The buffer module from node.js, for the browser.
   *
   * @author   Feross Aboukhadijeh <https://feross.org>
   * @license  MIT
   *)
*/
