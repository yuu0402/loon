//2026/12/17 Loon 适配版 —— 对齐上游 ZenMoFeiShi pingme.js 2026-12-17 新版逻辑
/*
@Name：PingMe 每日签到与视频奖励（Loon）
@Author：怎么肥事 / yuu0402（基于 TG@ZenMoFiShi）

[Script]
http-request ^https:\/\/api\.pingmeapp\.net\/app\/(queryBalanceAndBonus|getProfile|getInviteCode|queryInviteInfo) script-path=pingme.js, requires-body=false, timeout=60, tag=PingMe抓包
http-response ^https:\/\/api\.pingmeapp\.net\/app\/getInviteCode script-path=pingme.js, requires-body=true, timeout=60, tag=PingMe邀请码
cron "25 8 * * *" script-path=pingme.js, timeout=300, tag=PingMe签到

[MitM]
hostname = api.pingmeapp.net
*/

const scriptName = 'PingMe';
const storeKey = 'pingme_accounts_v1';        // 与旧版/面板共用
const inviterKey = 'pingme_inviter';
const SECRET = '0fOiukQq7jXZV2GRi9LGlO';
const API_HOST = 'https://api.pingmeapp.net/app/';
const MAX_VIDEO = 5;
const VIDEO_GAP = 30000;
const ACCOUNT_GAP = 3000;
const NETWORK_RETRIES = 3;

const IOS_VERSIONS = ['17.5.1','17.6.1','17.4.1','17.2.1','16.7.8','17.6','17.3.1','18.0.1','17.1.2','16.6.1'];
const IOS_SCALES   = ['2.00','3.00','3.00','2.00','3.00'];
const IPHONE_MODELS= ['iPhone14,3','iPhone13,3','iPhone15,3','iPhone16,1','iPhone14,7','iPhone13,2','iPhone15,2','iPhone12,1'];
const CFN_VERS     = ['1410.0.3','1494.0.7','1568.100.1','1209.1','1474.0.4','1568.200.2'];
const DARWIN_VERS  = ['22.6.0','23.5.0','23.6.0','24.0.0','22.4.0'];

function MD5(string) {
  function RotateLeft(lValue, iShiftBits) { return (lValue << iShiftBits) | (lValue >>> (32 - iShiftBits)); }
  function AddUnsigned(lX, lY) {
    const lX4 = lX & 0x40000000, lY4 = lY & 0x40000000, lX8 = lX & 0x80000000, lY8 = lY & 0x80000000;
    const lResult = (lX & 0x3FFFFFFF) + (lY & 0x3FFFFFFF);
    if (lX4 & lY4) return lResult ^ 0x80000000 ^ lX8 ^ lY8;
    if (lX4 | lY4) return (lResult & 0x40000000) ? (lResult ^ 0xC0000000 ^ lX8 ^ lY8) : (lResult ^ 0x40000000 ^ lX8 ^ lY8);
    return lResult ^ lX8 ^ lY8;
  }
  function F(x, y, z) { return (x & y) | ((~x) & z); }
  function G(x, y, z) { return (x & z) | (y & (~z)); }
  function H(x, y, z) { return x ^ y ^ z; }
  function I(x, y, z) { return y ^ (x | (~z)); }
  function FF(a, b, c, d, x, s, ac) { a = AddUnsigned(a, AddUnsigned(AddUnsigned(F(b, c, d), x), ac)); return AddUnsigned(RotateLeft(a, s), b); }
  function GG(a, b, c, d, x, s, ac) { a = AddUnsigned(a, AddUnsigned(AddUnsigned(G(b, c, d), x), ac)); return AddUnsigned(RotateLeft(a, s), b); }
  function HH(a, b, c, d, x, s, ac) { a = AddUnsigned(a, AddUnsigned(AddUnsigned(H(b, c, d), x), ac)); return AddUnsigned(RotateLeft(a, s), b); }
  function II(a, b, c, d, x, s, ac) { a = AddUnsigned(a, AddUnsigned(AddUnsigned(I(b, c, d), x), ac)); return AddUnsigned(RotateLeft(a, s), b); }
  function ConvertToWordArray(str) {
    const lMessageLength = str.length;
    const lNumberOfWords_temp1 = lMessageLength + 8;
    const lNumberOfWords_temp2 = (lNumberOfWords_temp1 - (lNumberOfWords_temp1 % 64)) / 64;
    const lNumberOfWords = (lNumberOfWords_temp2 + 1) * 16;
    const lWordArray = Array(lNumberOfWords - 1).fill(0);
    let lBytePosition = 0, lByteCount = 0;
    while (lByteCount < lMessageLength) {
      const lWordCount = (lByteCount - (lByteCount % 4)) / 4;
      lBytePosition = (lByteCount % 4) * 8;
      lWordArray[lWordCount] |= str.charCodeAt(lByteCount) << lBytePosition;
      lByteCount++;
    }
    const lWordCount = (lByteCount - (lByteCount % 4)) / 4;
    lBytePosition = (lByteCount % 4) * 8;
    lWordArray[lWordCount] |= 0x80 << lBytePosition;
    lWordArray[lNumberOfWords - 2] = lMessageLength << 3;
    lWordArray[lNumberOfWords - 1] = lMessageLength >>> 29;
    return lWordArray;
  }
  function WordToHex(lValue) {
    let WordToHexValue = '';
    for (let lCount = 0; lCount <= 3; lCount++) {
      const lByte = (lValue >>> (lCount * 8)) & 255;
      const WordToHexValue_temp = '0' + lByte.toString(16);
      WordToHexValue += WordToHexValue_temp.substr(WordToHexValue_temp.length - 2, 2);
    }
    return WordToHexValue;
  }
  const x = ConvertToWordArray(string);
  let a = 0x67452301, b = 0xEFCDAB89, c = 0x98BADCFE, d = 0x10325476;
  const S11 = 7, S12 = 12, S13 = 17, S14 = 22, S21 = 5, S22 = 9, S23 = 14, S24 = 20;
  const S31 = 4, S32 = 11, S33 = 16, S34 = 23, S41 = 6, S42 = 10, S43 = 15, S44 = 21;
  for (let k = 0; k < x.length; k += 16) {
    const AA = a, BB = b, CC = c, DD = d;
    a = FF(a,b,c,d,x[k+0],S11,0xD76AA478); d = FF(d,a,b,c,x[k+1],S12,0xE8C7B756); c = FF(c,d,a,b,x[k+2],S13,0x242070DB); b = FF(b,c,d,a,x[k+3],S14,0xC1BDCEEE);
    a = FF(a,b,c,d,x[k+4],S11,0xF57C0FAF); d = FF(d,a,b,c,x[k+5],S12,0x4787C62A); c = FF(c,d,a,b,x[k+6],S13,0xA8304613); b = FF(b,c,d,a,x[k+7],S14,0xFD469501);
    a = FF(a,b,c,d,x[k+8],S11,0x698098D8); d = FF(d,a,b,c,x[k+9],S12,0x8B44F7AF); c = FF(c,d,a,b,x[k+10],S13,0xFFFF5BB1); b = FF(b,c,d,a,x[k+11],S14,0x895CD7BE);
    a = FF(a,b,c,d,x[k+12],S11,0x6B901122); d = FF(d,a,b,c,x[k+13],S12,0xFD987193); c = FF(c,d,a,b,x[k+14],S13,0xA679438E); b = FF(b,c,d,a,x[k+15],S14,0x49B40821);
    a = GG(a,b,c,d,x[k+1],S21,0xF61E2562); d = GG(d,a,b,c,x[k+6],S22,0xC040B340); c = GG(c,d,a,b,x[k+11],S23,0x265E5A51); b = GG(b,c,d,a,x[k+0],S24,0xE9B6C7AA);
    a = GG(a,b,c,d,x[k+5],S21,0xD62F105D); d = GG(d,a,b,c,x[k+10],S22,0x02441453); c = GG(c,d,a,b,x[k+15],S23,0xD8A1E681); b = GG(b,c,d,a,x[k+4],S24,0xE7D3FBC8);
    a = GG(a,b,c,d,x[k+9],S21,0x21E1CDE6); d = GG(d,a,b,c,x[k+14],S22,0xC33707D6); c = GG(c,d,a,b,x[k+3],S23,0xF4D50D87); b = GG(b,c,d,a,x[k+8],S24,0x455A14ED);
    a = GG(a,b,c,d,x[k+13],S21,0xA9E3E905); d = GG(d,a,b,c,x[k+2],S22,0xFCEFA3F8); c = GG(c,d,a,b,x[k+7],S23,0x676F02D9); b = GG(b,c,d,a,x[k+12],S24,0x8D2A4C8A);
    a = HH(a,b,c,d,x[k+5],S31,0xFFFA3942); d = HH(d,a,b,c,x[k+8],S32,0x8771F681); c = HH(c,d,a,b,x[k+11],S33,0x6D9D6122); b = HH(b,c,d,a,x[k+14],S34,0xFDE5380C);
    a = HH(a,b,c,d,x[k+1],S31,0xA4BEEA44); d = HH(d,a,b,c,x[k+4],S32,0x4BDECFA9); c = HH(c,d,a,b,x[k+7],S33,0xF6BB4B60); b = HH(b,c,d,a,x[k+10],S34,0xBEBFBC70);
    a = HH(a,b,c,d,x[k+13],S31,0x289B7EC6); d = HH(d,a,b,c,x[k+0],S32,0xEAA127FA); c = HH(c,d,a,b,x[k+3],S33,0xD4EF3085); b = HH(b,c,d,a,x[k+6],S34,0x04881D05);
    a = HH(a,b,c,d,x[k+9],S31,0xD9D4D039); d = HH(d,a,b,c,x[k+12],S32,0xE6DB99E5); c = HH(c,d,a,b,x[k+15],S33,0x1FA27CF8); b = HH(b,c,d,a,x[k+2],S34,0xC4AC5665);
    a = II(a,b,c,d,x[k+0],S41,0xF4292244); d = II(d,a,b,c,x[k+7],S42,0x432AFF97); c = II(c,d,a,b,x[k+14],S43,0xAB9423A7); b = II(b,c,d,a,x[k+5],S44,0xFC93A039);
    a = II(a,b,c,d,x[k+12],S41,0x655B59C3); d = II(d,a,b,c,x[k+3],S42,0x8F0CCC92); c = II(c,d,a,b,x[k+10],S43,0xFFEFF47D); b = II(b,c,d,a,x[k+1],S44,0x85845DD1);
    a = II(a,b,c,d,x[k+8],S41,0x6FA87E4F); d = II(d,a,b,c,x[k+15],S42,0xFE2CE6E0); c = II(c,d,a,b,x[k+6],S43,0xA3014314); b = II(b,c,d,a,x[k+13],S44,0x4E0811A1);
    a = II(a,b,c,d,x[k+4],S41,0xF7537E82); d = II(d,a,b,c,x[k+11],S42,0xBD3AF235); c = II(c,d,a,b,x[k+2],S43,0x2AD7D2BB); b = II(b,c,d,a,x[k+9],S44,0xEB86D391);
    a = AddUnsigned(a,AA); b = AddUnsigned(b,BB); c = AddUnsigned(c,CC); d = AddUnsigned(d,DD);
  }
  return (WordToHex(a) + WordToHex(b) + WordToHex(c) + WordToHex(d)).toLowerCase();
}

function getUTCSignDate() {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${now.getUTCFullYear()}-${pad(now.getUTCMonth()+1)}-${pad(now.getUTCDate())} ${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())}`;
}

function pick(arr, seed) { return arr[seed % arr.length]; }

function buildUA(baseUA, seed) {
  const ios = pick(IOS_VERSIONS, seed), scale = pick(IOS_SCALES, seed+1);
  const model = pick(IPHONE_MODELS, seed+2), cfn = pick(CFN_VERS, seed+3);
  const darwin = pick(DARWIN_VERS, seed+4);
  if (baseUA) {
    let ua = baseUA;
    ua = ua.replace(/iOS \d+(\.\d+){0,2}/, `iOS ${ios}`);
    ua = ua.replace(/Scale\/\d+(\.\d+)?/, `Scale/${scale}`);
    ua = ua.replace(/iPhone\d+,\d+/, model);
    ua = ua.replace(/CFNetwork\/[\d.]+/, `CFNetwork/${cfn}`);
    ua = ua.replace(/Darwin\/[\d.]+/, `Darwin/${darwin}`);
    return ua;
  }
  return `PingMe/1.0.0 (${model}; iOS ${ios}; Scale/${scale}) CFNetwork/${cfn} Darwin/${darwin}`;
}

function normalizeHeaderNameMap(headers) {
  const out = {};
  Object.keys(headers || {}).forEach(k => out[k] = headers[k]);
  return out;
}

function parseRawQuery(url, body) {
  let query;
  if (String(url).indexOf('?') >= 0) {
    query = String(url).split('?')[1].split('#')[0];
  } else {
    query = String(body || '').split('#')[0];
  }
  const rawMap = {};
  query.split('&').forEach(pair => {
    if (!pair) return;
    const idx = pair.indexOf('=');
    if (idx < 0) return;
    rawMap[pair.slice(0, idx)] = pair.slice(idx + 1);
  });
  return rawMap;
}

function safeDecode(v) {
  try { return decodeURIComponent(String(v || '').replace(/\+/g, ' ')); } catch (e) { return String(v || ''); }
}

function fingerprintOf(paramsRaw) {
  const drop = { sign:1, signDate:1, timestamp:1, ts:1, nonce:1, random:1, reqTime:1, reqId:1, requestId:1 };
  const base = Object.keys(paramsRaw || {}).filter(k => !drop[k]).sort().map(k => `${k}=${paramsRaw[k]}`).join('&');
  return MD5(base).slice(0, 12);
}

function loadStore() {
  const raw = $persistentStore.read(storeKey);
  if (!raw) return { version: 1, accounts: {}, order: [] };
  try {
    const obj = JSON.parse(raw);
    if (!obj.accounts) obj.accounts = {};
    if (!Array.isArray(obj.order)) obj.order = Object.keys(obj.accounts);
    return obj;
  } catch (e) {
    return { version: 1, accounts: {}, order: [] };
  }
}

function saveStore(store) {
  $persistentStore.write(JSON.stringify(store), storeKey);
}

function notify(title, body) {
  console.log(`【${scriptName} 通知】${title}\n${body}`);
  $notification.post(scriptName, title, body || '');
}

function bizLog(msg) {
  console.log(`【${scriptName}】${msg}`);
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function signedParams(capture, extra) {
  const params = {};
  Object.keys(capture.paramsRaw || {}).forEach(k => {
    if (k !== 'sign' && k !== 'signDate') params[k] = capture.paramsRaw[k];
  });
  Object.keys(extra || {}).forEach(k => { params[k] = extra[k]; });
  params.signDate = getUTCSignDate();
  const signBase = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&');
  params.sign = MD5(signBase + SECRET);
  return params;
}

function buildUrl(path, capture, extra) {
  const params = signedParams(capture, extra);
  const qs = Object.keys(params).sort().map(k => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`).join('&');
  return `${API_HOST}${path}?${qs}`;
}

function buildHeaders(capture, ua) {
  const headers = {};
  Object.keys(capture.headers || {}).forEach(k => {
    const lk = k.toLowerCase();
    if (['content-length','host',':authority',':method',':path',':scheme','connection','proxy-connection','keep-alive','accept-encoding','user-agent'].indexOf(lk) >= 0) return;
    headers[k] = capture.headers[k];
  });
  headers['Host'] = 'api.pingmeapp.net';
  if (!Object.keys(headers).some(k => k.toLowerCase() === 'accept')) headers['Accept'] = 'application/json';
  headers['Accept-Encoding'] = 'identity';
  headers['User-Agent'] = ua;
  return headers;
}

function httpGet(url, headers) {
  return new Promise((resolve, reject) => {
    $httpClient.get({ url, headers }, (error, response, data) => {
      if (error) return reject(error);
      resolve({ statusCode: response && response.status, headers: response && response.headers, body: data });
    });
  });
}

// 请求并解析；非 0 retcode 抛错（带 code）
async function api(capture, headers, path, extra) {
  let body = null;
  for (let attempt = 1; attempt <= NETWORK_RETRIES; attempt++) {
    try {
      body = (await httpGet(buildUrl(path, capture, extra), headers)).body;
      break;
    } catch (err) {
      lastErr = err;
      const m = String(err && (err.error || err));
      if (attempt < NETWORK_RETRIES && /SSL|timeout|timed out|reset|connection|network|stream closed|closed|EOF/i.test(m)) {
        await sleep(1500);
        continue;
      }
      throw err;
    }
  }
  let obj;
  try { obj = JSON.parse(body || '{}'); } catch (e) { throw new Error('响应不是 JSON'); }
  if (obj.retcode !== undefined && obj.retcode !== 0) {
    const error = new Error(obj.retmsg || '业务请求失败');
    error.code = obj.retcode;
    throw error;
  }
  return obj.result !== undefined ? obj.result : obj;
}

function amountOf(result, fallback) {
  if (result.bonus !== undefined) return result.bonus;
  if (result.checkinbonus !== undefined) return result.checkinbonus;
  if (result.videobonus !== undefined) return result.videobonus;
  return fallback;
}

async function runAccount(acc, index, total) {
  const tag = `[账号${index+1}/${total} ${acc.alias || acc.id}]`;
  const ua = buildUA(acc.baseUA, acc.uaSeed);
  const headers = buildHeaders(acc.capture || {}, ua);
  const capture = acc.capture || {};
  const msgs = [tag];
  bizLog(`👤 ${tag} 开始`);

  const before = await api(capture, headers, 'queryBalanceAndBonus');
  bizLog(`💰 ${tag} 余额：${before.balance} Coins`);
  msgs.push(`💰 余额：${before.balance} Coins`);

  if (before.isallowcheckin) {
    try {
      const r = await api(capture, headers, 'checkIn');
      const text = `签到成功，+${amountOf(r, before.checkinbonus)} Coins`;
      bizLog(`✅ ${tag} ${text}`);
      msgs.push(`✅ ${text}`);
    } catch (e) {
      bizLog(`⚠️ ${tag} 签到：${e.message}`);
      msgs.push(`⚠️ 签到：${e.message}`);
    }
  } else {
    bizLog(`⏭️ ${tag} 签到：${before.notallowcheckinreason || '今日已完成'}`);
    msgs.push(`⏭️ 签到：${before.notallowcheckinreason || '今日已完成'}`);
  }

  let videoOK = 0, videoCoins = 0;
  if (before.isallowvideobonus === false) {
    bizLog(`⏭️ ${tag} 视频：${before.notallowvideobonusreason || '当前不可领取，跳过'}`);
    msgs.push(`⏭️ 视频：${before.notallowvideobonusreason || '当前不可领取，跳过'}`);
  } else {
    for (let i = 1; i <= MAX_VIDEO; i++) {
      if (i > 1) await sleep(VIDEO_GAP);
      else await sleep(1500);
      try {
        const r = await api(capture, headers, 'videoBonus');
        const amount = Number(amountOf(r, before.videobonus)) || 0;
        videoOK++; videoCoins += amount;
        bizLog(`🎬 ${tag} 视频 ${i}/${MAX_VIDEO}：+${amount} Coins`);
        msgs.push(`🎬 视频 ${i}/${MAX_VIDEO}：+${amount} Coins`);
      } catch (e) {
        bizLog(`⏸️ ${tag} 视频 ${i}/${MAX_VIDEO}：${e.message}`);
        msgs.push(`⏸ 视频 ${i}/${MAX_VIDEO}：${e.message}`);
        break;
      }
    }
    msgs.push(`📊 视频合计：成功 ${videoOK}/${MAX_VIDEO}，+${videoCoins.toFixed(4)} Coins`);
  }

  const code = $persistentStore.read(inviterKey) || '';
  if (before.canSetInviter && code) {
    try {
      await api(capture, headers, 'setInviter', { inviteCode: code });
      msgs.push('🎁 邀请码：回填成功');
    } catch (e) {
      msgs.push(`🎁 邀请码：${e.message}`);
    }
  }

  try {
    const after = await api(capture, headers, 'queryBalanceAndBonus');
    const delta = Number(after.balance) - Number(before.balance);
    bizLog(`🏁 ${tag} 完成：${after.balance} Coins（${delta >= 0 ? '+' : ''}${delta.toFixed(4)}）`);
    const bal = Number(after.balance);
    msgs.push(`💰 最新余额：${Number.isFinite(bal) ? bal.toFixed(4) : after.balance} Coins（${delta >= 0 ? '+' : ''}${Number(delta || 0).toFixed(4)}）`);
  } catch (e) {
    bizLog(`❌ ${tag} 收尾查询失败：${e.message}`);
  }
  return msgs.join('\n');
}

async function runTask() {
  const store = loadStore();
  const ids = (store.order || []).filter(id => store.accounts[id]);
  if (!ids.length) {
    notify('⚠️ 未抓到任何账号', '打开 PingMe App 进入「我的」页，等待余额加载完成以获取 CK');
    return;
  }
  const output = [];
  for (let i = 0; i < ids.length; i++) {
    const acc = store.accounts[ids[i]];
    try {
      output.push(await runAccount(acc, i, ids.length));
    } catch (e) {
      output.push(`[账号${i+1}/${ids.length} ${acc.alias || acc.id}]\n❌ 失败：${e.message}\n请冷启动 App 并重新进入「我的」页更新 CK`);
    }
    if (i + 1 < ids.length) await sleep(ACCOUNT_GAP);
  }
  notify(`执行完成（${ids.length} 个账号）`, output.join('\n——————\n'));
}

if (typeof $response !== 'undefined' && $response) {
  try {
    const obj = JSON.parse($response.body || '{}');
    const code = obj && obj.result && obj.result.inviteCode;
    if (code && $persistentStore.read(inviterKey) !== code) {
      $persistentStore.write(code, inviterKey);
      notify('邀请码已保存', '允许绑定邀请人的账号会在任务中自动回填');
    }
  } catch (e) { console.log(`[PingMe] 邀请码解析失败：${e}`); }
  $done({});
} else if (typeof $request !== 'undefined' && $request) {
  try {
    const paramsRaw = parseRawQuery($request.url, $request.body);
    const headersMap = normalizeHeaderNameMap($request.headers || {});
    let baseUA = '';
    Object.keys(headersMap).forEach(k => { if (k.toLowerCase() === 'user-agent') baseUA = headersMap[k]; });
    const email = safeDecode(paramsRaw.email || '');
    if (!paramsRaw.callpin || !paramsRaw.uniquedeviceid || !email) throw new Error('缺少账号、设备或邮箱参数');
    const store = loadStore();
    const fp = fingerprintOf(paramsRaw);
    const existed = !!store.accounts[fp];
    const uaSeed = existed ? (store.accounts[fp].uaSeed || 0) : Object.keys(store.accounts).length;
    const alias = existed ? (store.accounts[fp].alias || email) : email;
    const now = Date.now();
    store.accounts[fp] = {
      id: fp,
      alias,
      email,
      uaSeed,
      baseUA,
      capture: { url: $request.url, paramsRaw, headers: headersMap },
      createdAt: existed ? store.accounts[fp].createdAt : now,
      updatedAt: now
    };
    if (!existed) store.order.push(fp);
    saveStore(store);
    notify(existed ? '🔄 CK 已更新' : '✅ 新账号已入库', `${alias}\n账号数：${store.order.length}\n原始请求头：已保存`);
  } catch (e) {
    notify('CK 获取失败', e.message || String(e));
  }
  $done({});
} else {
  runTask().then(() => $done(), () => $done());
}
