/* Transport remplaçable. Aujourd'hui : mémoire (essais) ou MQTT sur WebSocket (prototype public). */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Transport = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var MQTT_URL = "wss://broker.hivemq.com:8884/mqtt";

  function encodeRemaining(length) {
    var out = [];
    var value = length;
    do {
      var digit = value % 128;
      value = Math.floor(value / 128);
      if (value > 0) digit += 128;
      out.push(digit);
    } while (value > 0);
    return out;
  }

  function encodeUtf8(text) {
    var encoded = unescape(encodeURIComponent(String(text)));
    var out = [];
    var i;
    for (i = 0; i < encoded.length; i++) out.push(encoded.charCodeAt(i));
    return out;
  }

  function decodeUtf8(bytes) {
    var text = "";
    var i;
    for (i = 0; i < bytes.length; i++) text += String.fromCharCode(bytes[i]);
    try { return decodeURIComponent(escape(text)); } catch (error) { return text; }
  }

  function encodePublish(topic, payload) {
    var topicBytes = encodeUtf8(topic);
    var body = encodeUtf8(payload);
    var variable = [0, topicBytes.length].concat(topicBytes).concat(body);
    variable[0] = (topicBytes.length >> 8) & 255;
    variable[1] = topicBytes.length & 255;
    return new Uint8Array([0x30].concat(encodeRemaining(variable.length), variable));
  }

  function createMemoryPair() {
    var hostHandlers = [];
    var guestHandlers = [];
    function deliver(handlers, message) {
      var copy = JSON.parse(JSON.stringify(message));
      handlers.forEach(function (handler) { handler(copy); });
    }
    return {
      host: {
        publish: function (message) { deliver(guestHandlers, message); },
        subscribe: function (handler) { hostHandlers.push(handler); },
        close: function () { hostHandlers = []; }
      },
      guest: {
        publish: function (message) { deliver(hostHandlers, message); },
        subscribe: function (handler) { guestHandlers.push(handler); },
        close: function () { guestHandlers = []; }
      }
    };
  }

  function readRemaining(bytes, start) {
    var multiplier = 1;
    var value = 0;
    var i = start;
    var digit;
    do {
      if (i >= bytes.length) return null;
      digit = bytes[i];
      value += (digit & 127) * multiplier;
      multiplier *= 128;
      i += 1;
    } while ((digit & 128) !== 0 && i < start + 4);
    return { value: value, next: i };
  }

  function connectMqtt(url, topic) {
    return new Promise(function (resolve, reject) {
      var WS = typeof WebSocket !== "undefined" ? WebSocket : null;
      if (!WS) {
        reject(new Error("websocket"));
        return;
      }
      var handlers = [];
      var ws = new WS(url || MQTT_URL, ["mqtt"]);
      var settled = false;
      var ping = 0;
      ws.binaryType = "arraybuffer";
      var giveUp = setTimeout(function () {
        if (settled) return;
        settled = true;
        try { ws.close(); } catch (error) { /* déjà fermé */ }
        reject(new Error("timeout"));
      }, 6000);

      function fail(error) {
        if (settled) return;
        settled = true;
        clearTimeout(giveUp);
        reject(error instanceof Error ? error : new Error("mqtt"));
      }

      function send(bytes) {
        if (ws.readyState !== 1) return;
        var packet = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
        ws.send(packet.buffer.slice(packet.byteOffset, packet.byteOffset + packet.byteLength));
      }

      ws.onerror = function () { fail(new Error("socket")); };
      ws.onclose = function () {
        clearInterval(ping);
        if (!settled) fail(new Error("ferme"));
      };
      ws.onopen = function () {
        var clientId = encodeUtf8("rth" + Math.random().toString(36).slice(2, 10));
        var body = [0, 4, 77, 81, 84, 84, 4, 2, 0, 30, 0, clientId.length].concat(clientId);
        send([16].concat(encodeRemaining(body.length), body));
      };
      ws.onmessage = function (event) {
        var bytes = new Uint8Array(event.data);
        if (!bytes.length) return;
        var type = bytes[0] >> 4;
        if (!settled && type === 2) {
          if (bytes.length > 3 && bytes[3] !== 0) {
            fail(new Error("refuse"));
            return;
          }
          var topicBytes = encodeUtf8(topic);
          var sub = [
            0x82, 0, 0, 1,
            (topicBytes.length >> 8) & 255, topicBytes.length & 255
          ].concat(topicBytes, [0]);
          sub[1] = sub.length - 2;
          send(sub);
          return;
        }
        if (!settled && type === 9) {
          settled = true;
          clearTimeout(giveUp);
          ping = setInterval(function () { send([0xC0, 0]); }, 20000);
          resolve({
            publish: function (message) {
              send(encodePublish(topic, JSON.stringify(message)));
            },
            subscribe: function (handler) { handlers.push(handler); },
            close: function () {
              clearInterval(ping);
              try { ws.close(); } catch (error) { /* déjà fermé */ }
            }
          });
          return;
        }
        if (type !== 3) return;
        var size = readRemaining(bytes, 1);
        if (!size) return;
        var topicLen = (bytes[size.next] << 8) + bytes[size.next + 1];
        var start = size.next + 2 + topicLen;
        var payload = decodeUtf8(Array.prototype.slice.call(bytes, start));
        var message;
        try { message = JSON.parse(payload); } catch (error) { return; }
        handlers.forEach(function (handler) { handler(message); });
      };
    });
  }

  return {
    MQTT_URL: MQTT_URL,
    encodeRemaining: encodeRemaining,
    encodePublish: encodePublish,
    createMemoryPair: createMemoryPair,
    connectMqtt: connectMqtt
  };
});
