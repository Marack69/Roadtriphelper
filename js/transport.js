/* Transport remplaçable. Aujourd'hui : mémoire (essais) ou MQTT sur WebSocket (prototype public). */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.Transport = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var BROKERS = [
    { id: "hivemq", url: "wss://broker.hivemq.com:8884/mqtt" },
    { id: "emqx", url: "wss://broker.emqx.io:8084/mqtt" },
    { id: "mosquitto", url: "wss://test.mosquitto.org:8081" }
  ];
  var MQTT_URL = BROKERS[0].url;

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

  function note(options, event) {
    if (options && typeof options.onEvent === "function") options.onEvent(event);
  }

  function closeError(code, reason) {
    var shown = code || 0;
    var err = new Error("Courtier injoignable (code " + shown + ")");
    err.code = shown;
    err.reason = reason || "";
    return err;
  }

  function connectMqtt(url, topic, options) {
    options = options || {};
    var address = url || MQTT_URL;
    var limit = typeof options.timeout === "number" ? options.timeout : 6000;
    return new Promise(function (resolve, reject) {
      var WS = options.WebSocket || (typeof WebSocket !== "undefined" ? WebSocket : null);
      if (!WS) {
        note(options, { step: "absent", url: address, readyState: null });
        reject(new Error("WebSocket absent"));
        return;
      }
      var handlers = [];
      var ws;
      var settled = false;
      var ping = 0;
      var sawMessage = false;
      var started = Date.now();
      try {
        ws = new WS(address, ["mqtt"]);
      } catch (error) {
        note(options, { step: "constructeur", url: address, erreur: error.message || String(error) });
        reject(error instanceof Error ? error : new Error("websocket"));
        return;
      }
      ws.binaryType = "arraybuffer";
      note(options, { step: "ouverture", url: address, readyState: ws.readyState, delai: limit });
      var giveUp = setTimeout(function () {
        if (settled) return;
        settled = true;
        note(options, { step: "timeout", url: address, readyState: ws.readyState, ms: Date.now() - started });
        try { ws.close(); } catch (error) { /* déjà fermé */ }
        var err = new Error("timeout");
        err.code = 0;
        reject(err);
      }, limit);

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

      ws.onerror = function () {
        note(options, { step: "erreur", url: address, readyState: ws.readyState, ms: Date.now() - started });
      };
      ws.onclose = function (event) {
        clearInterval(ping);
        var code = event && event.code ? event.code : 0;
        var reason = event && event.reason ? event.reason : "";
        note(options, {
          step: "fermeture",
          url: address,
          readyState: ws.readyState,
          code: code,
          raison: reason,
          ms: Date.now() - started
        });
        if (!settled) fail(closeError(code, reason));
      };
      ws.onopen = function () {
        note(options, { step: "ouvert", url: address, readyState: ws.readyState, ms: Date.now() - started });
        var clientId = encodeUtf8("rth" + Math.random().toString(36).slice(2, 10));
        var body = [0, 4, 77, 81, 84, 84, 4, 2, 0, 30, 0, clientId.length].concat(clientId);
        note(options, { step: "CONNECT", url: address });
        send([16].concat(encodeRemaining(body.length), body));
      };
      ws.onmessage = function (event) {
        var bytes = new Uint8Array(event.data);
        if (!bytes.length) return;
        var type = bytes[0] >> 4;
        if (!settled && type === 2) {
          var returnCode = bytes.length > 3 ? bytes[3] : 0;
          note(options, { step: "CONNACK", url: address, code: returnCode, ms: Date.now() - started });
          if (returnCode !== 0) {
            fail(closeError(returnCode, "CONNACK"));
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
          note(options, { step: "SUBACK", url: address, ms: Date.now() - started });
          ping = setInterval(function () { send([0xC0, 0]); }, 20000);
          resolve({
            url: address,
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
        if (!sawMessage) {
          sawMessage = true;
          note(options, { step: "message", url: address, ms: Date.now() - started });
        }
        handlers.forEach(function (handler) { handler(message); });
      };
    });
  }

  function brokerList(prefer, only) {
    var all = BROKERS.slice();
    var i;
    var first = [];
    var rest = [];
    if (only) {
      for (i = 0; i < all.length; i++) if (all[i].id === only) return [all[i]];
      return all;
    }
    if (!prefer) return all;
    for (i = 0; i < all.length; i++) {
      if (all[i].id === prefer) first.push(all[i]);
      else rest.push(all[i]);
    }
    return first.concat(rest);
  }

  function chooseBroker(topic, options) {
    options = options || {};
    var brokers = brokerList(options.prefer, options.only);
    var timeout = typeof options.timeout === "number" ? options.timeout : 6000;
    var errors = [];
    var index = 0;
    function next() {
      if (index >= brokers.length) {
        var last = errors.length ? errors[errors.length - 1] : null;
        var err = new Error(last ? last.message : "Courtier injoignable");
        err.code = last ? last.code : 0;
        err.attempts = errors;
        return Promise.reject(err);
      }
      var broker = brokers[index];
      index += 1;
      var started = Date.now();
      note(options, { step: "essai", broker: broker.id, url: broker.url });
      return connectMqtt(broker.url, topic, {
        timeout: timeout,
        WebSocket: options.WebSocket,
        onEvent: function (event) {
          event.broker = broker.id;
          note(options, event);
        }
      }).then(function (link) {
        link.broker = broker;
        return { link: link, broker: broker, attempts: errors };
      }, function (error) {
        errors.push({
          id: broker.id,
          url: broker.url,
          message: error && error.message ? error.message : "mqtt",
          code: error && error.code ? error.code : 0,
          ms: Date.now() - started
        });
        note(options, { step: "relance", broker: broker.id, code: error && error.code ? error.code : 0 });
        return next();
      });
    }
    return next();
  }

  function essaiConnexion(url, options) {
    options = options || {};
    var topic = options.topic || ("roadtriphelper/essai/" + Math.random().toString(36).slice(2, 10));
    var mark = "essai-" + Math.random().toString(36).slice(2, 8);
    var started = Date.now();
    return connectMqtt(url, topic, options).then(function (link) {
      return new Promise(function (resolve, reject) {
        var done = false;
        var timer = setTimeout(function () {
          if (done) return;
          done = true;
          try { link.close(); } catch (error) { /* fermé */ }
          var err = new Error("timeout");
          err.code = 0;
          reject(err);
        }, typeof options.timeout === "number" ? options.timeout : 6000);
        link.subscribe(function (message) {
          if (done || !message || message.mark !== mark) return;
          done = true;
          clearTimeout(timer);
          try { link.close(); } catch (error) { /* fermé */ }
          resolve({ url: url, ms: Date.now() - started });
        });
        link.publish({ type: "essai", mark: mark });
      });
    });
  }

  return {
    MQTT_URL: MQTT_URL,
    BROKERS: BROKERS,
    encodeRemaining: encodeRemaining,
    encodePublish: encodePublish,
    createMemoryPair: createMemoryPair,
    connectMqtt: connectMqtt,
    chooseBroker: chooseBroker,
    essaiConnexion: essaiConnexion,
    brokerList: brokerList
  };
});
