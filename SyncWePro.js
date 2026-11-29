/*
 * SyncWe 4.3.3+2050 Pro / Lifetime
 * Response patch for api.syncwe.top user-profile responses.
 */

(function () {
  var DEBUG = false;
  if (typeof $argument !== "undefined") {
    var arg = typeof $argument === "string" ? $argument : JSON.stringify($argument);
    DEBUG = /(^|[,&{])\s*"?debug"?\s*[:=]\s*"?true"?([,&}]|$)/i.test(arg);
  }

  function log(message) {
    if (DEBUG) console.log("[SyncWePro] " + message);
  }

  if (typeof $response === "undefined" || !$response.body) {
    $done({});
    return;
  }

  var status = Number($response.status || $response.statusCode || 200);
  if (status < 200 || status >= 300) {
    log("skip HTTP " + status);
    $done({});
    return;
  }

  var original = $response.body;
  try {
    var root = JSON.parse(original);
    var patched = 0;
    var hasOwn = Object.prototype.hasOwnProperty;

    function own(object, key) {
      return hasOwn.call(object, key);
    }

    function isMembershipType(value) {
      return typeof value === "string" && /^(NORMAL|NONE|FREE|Z_VIP|EXP_SVIP|SUPER_VIP)$/i.test(value);
    }

    function looksLikeUser(object) {
      if (own(object, "is_vip") || own(object, "vip_expire_at") || own(object, "isVip")) return true;
      if (own(object, "member_type") && isMembershipType(object.member_type)) return true;
      var identity = own(object, "email") || own(object, "username") || own(object, "userName");
      return identity && (own(object, "id") || own(object, "user_id") || own(object, "nickname"));
    }

    function unlock(object, force) {
      if (!object || typeof object !== "object" || Array.isArray(object)) return;
      if (!force && !looksLikeUser(object)) return;

      var before = JSON.stringify({
        is_vip: object.is_vip,
        vip_expire_at: object.vip_expire_at,
        isVip: object.isVip,
        vipType: object.vipType,
        member_type: object.member_type
      });

      object.is_vip = true;
      object.isVip = true;
      if (typeof object.vipType === "string" || (own(object, "vipType") && object.vipType === null)) {
        object.vipType = "permanent";
      }
      if (own(object, "member_type") && (object.member_type === null || isMembershipType(object.member_type))) {
        object.member_type = "SUPER_VIP";
      }

      // SyncWe represents a lifetime account with an empty VIP expiry.
      // Preserve non-empty response types so DateTime/integer parsers keep working.
      var expiry = object.vip_expire_at;
      if (typeof expiry === "number" && isFinite(expiry)) {
        object.vip_expire_at = expiry > 100000000000 ? 4102415999000 : 4102415999;
      } else if (typeof expiry === "string" && expiry.length > 0) {
        object.vip_expire_at = "2099-12-31T23:59:59.000Z";
      } else {
        object.vip_expire_at = null;
      }

      patched += 1;
      log("before=" + before + "; after=" + JSON.stringify({
        is_vip: object.is_vip,
        vip_expire_at: object.vip_expire_at,
        isVip: object.isVip,
        vipType: object.vipType,
        member_type: object.member_type
      }));
    }

    function walk(value) {
      if (!value || typeof value !== "object") return;
      if (Array.isArray(value)) {
        for (var i = 0; i < value.length; i += 1) walk(value[i]);
        return;
      }
      unlock(value, false);
      Object.keys(value).forEach(function (key) {
        var child = value[key];
        if (child && typeof child === "object") walk(child);
      });
    }

    walk(root);

    // Minimal /users/me payloads may contain no identifying field yet.
    if (!patched && root && typeof root === "object" && !Array.isArray(root)) {
      var url = typeof $request !== "undefined" && $request.url ? $request.url : "";
      if (/\/users\/me(?:\/profile)?(?:\?|$)/.test(url)) {
        if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
          unlock(root.data, true);
        } else if (root.user && typeof root.user === "object" && !Array.isArray(root.user)) {
          unlock(root.user, true);
        } else {
          unlock(root, true);
        }
      }
    }

    if (!patched) {
      log("no user object found; original response preserved");
      $done({});
      return;
    }

    $done({ body: JSON.stringify(root) });
  } catch (error) {
    console.log("[SyncWePro] parse error: " + error);
    $done({ body: original });
  }
})();
