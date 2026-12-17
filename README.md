# yuu0402/loon

Loon 插件与脚本集合。PingMe / WeTalk 脚本已对齐上游 [ZenmoFeiShi/Qx](https://github.com/ZenmoFeiShi/Qx) **2026-12-17 新版**（自动获取 CK、5 次视频奖励、isallow 判断、邀请码回填），并保留原有 `$persistentStore` 账号库键，面板/导出照旧可用。

| 文件 | 作用 |
|---|---|
| `PingMe.js` / `WeTalk.js` | 主脚本：抓包入库（自动 CK）+ 签到 + 最多 5 次视频奖励 |
| `PingMe_Panel.js` | PingMe 网页管理面板：`http://pingme.manage/` 改备注、删号、导出 JSON |
| `WeTalk_Export.js` | WeTalk 账号导出：`http://wetalk.manage/` 查看列表、`/export` 下载 JSON |
| `PingMe.plugin` / `WeTalk.plugin` | 打包好的 Loon 插件 |

## 安装

Loon → 配置 → 插件 → 添加：

```
https://raw.githubusercontent.com/yuu0402/loon/main/PingMe.plugin
https://raw.githubusercontent.com/yuu0402/loon/main/WeTalk.plugin
```

## 2026-12-17 更新了什么

- 抓包入库端点从 `queryBalanceAndBonus` 一个扩到 **4 个**：`queryBalanceAndBonus|getProfile|getInviteCode|queryInviteInfo`，另外用 `http-response` 抓 `getInviteCode` 存邀请码。以后 App 换页面也能自动更新 CK，不需要手动导出。
- 任务逻辑与上游一致：先查余额 → `isallowcheckin` 才签到 → `isallowvideobonus` 才跑视频（不可领取时直接跳过，不发无效请求）→ 视频最多 **5 次**（间隔约 30s，WeTalk 也从 1 次升到 5 次）→ 可选 `setInviter` 回填邀请码 → 收尾查询。
- 100008（代理风控）在 QX 版会切直连；Loon 版由规则决定出口，脚本只记录。
- 账号库结构不变：PingMe 用请求指纹（`MD5(去 sign 参数后的 query).slice(0,12)`）作键、WeTalk 用邮箱作键，均存在 `$persistentStore`：`pingme_accounts_v1` / `wetalk_accounts_v1`。
- 签名为 `MD5(排序 k=v & 连接 + SECRET)`，`signDate` 为 UTC `YYYY-MM-DD HH:MM:SS`，与 App 抓包一致（沙箱已验签）。

## 用法

1. 开 MITM + 装证书（`api.pingmeapp.net` / `api.wetalkapp.com` 走 https，必须解密）
2. 打开 App 进「我的」页（PingMe / WeTalk 各一次），触发余额请求 → 收「✅ 新账号已入库」通知
3. 浏览器开 `http://pingme.manage/`、`http://wetalk.manage/` 管理/导出账号
4. 定时任务默认 **enabled=false**：签到已由 VPS 跑批（`/root/checkin/{pingme,wetalk}`，每 4 小时）接管，Loon 里只保留抓包。想在手机上也跑，把插件 `[Task]` 行的 `enabled=false` 改成 `true`。

## 沙箱实测（2026-12-17，node vm mock Loon 环境）

- 抓包入库：PingMe 指纹 `92ab0414f994`（`MD5(callpin|uniquedeviceid 去 sign 后排序).slice(0,12)` 的口径与旧版一致）、WeTalk 以邮箱为键 ✅
- 任务流：`queryBalanceAndBonus → checkIn（允许时）→ videoBonus×5 → queryBalanceAndBonus` ✅
- `isallowvideobonus=false` 时不发 videoBonus，请求数从 7 降到 2 ✅
- 视频撞「次数过多」立即停止，不再空跑剩余次数 ✅
- 签名 32 位 hex、`signDate` UTC ✅

## 已知问题

1. 多账号 + 5 次视频（约 30s 间隔）单轮约 2.5 分钟/号，Loon 任务请把 timeout 设 ≥300，账号多时建议继续交给 VPS 跑。
2. 面板写操作全是 GET，`/clear?confirm=1` 一个 `<img>` 就能触发（历史遗留）。
3. 面板 `q.msg` 被解码两次，`/?msg=100%25` 会抛 `URIError`（历史遗留）。

---

## SyncWe 会员状态改写（2026-11-29 新增）

适配 SyncWe iOS `4.3.3+2050`（`com.watch.syncwe`），原 IPA 无需修改或重装。

Loon → 配置 → 插件 → 添加：

```
https://raw.githubusercontent.com/yuu0402/loon/main/SyncWePro.lpx
```

1. 开启 Loon MITM，安装并信任 CA 证书。
2. 启用 `SyncWe 终身会员解锁` 插件，脚本通过远程 URL 自动加载。
3. 彻底结束 SyncWe 后台进程后重开，登录账号并进入「我的 / 会员中心」刷新资料。
4. 没生效时打开插件的「调试日志」，重进会员中心并在 Loon 日志筛选 `SyncWePro`。

脚本改写用户及房间成员资料中的 `is_vip`、`isVip`、字符串型 `vipType=permanent`、`member_type=SUPER_VIP` 与 `vip_expire_at`；空到期时间按终身会员处理，非空日期或时间戳保留原数据类型。`member_type` 只改写已知的会员等级值，不改变 `owner` 等房间角色。房间对象中的 `expires_at` 会清空，字符串型 `expires` 同样清空，布尔型 `is_trial / is_free / free` 关闭，布尔型 `permanent / is_permanent` 打开，使客户端按永久房处理。登录令牌里的 `expires_at` 不改。

覆盖 `/users/me`、资料更新、登录、刷新令牌、会员信息、房间列表、当前房间及社交用户响应；不含用户或房间对象的令牌、套餐和错误响应保持原样。

验证：JavaScript 语法检查通过，八种合成响应回归通过（含会员等级、房主角色、房间到期字段和令牌期限保护）。这些测试只验证 JSON 改写，不代表服务端功能已经解锁。

实测限制（2026-11-29 用户复测）：更新插件后，语音通话仍提示无会员；新建房间仍是免费体验房，并非真实永久房。`voice_join` 通过 WebSocket 由服务端复核账号权限，建房类型及有效期也由服务端保存。当前插件只能改写客户端收到的会员资料和部分显示状态，**不能解锁服务端语音权限，也不能把服务器上的体验房变成永久房**。服务器已经保存的房间到期时间及定时清理任务不受客户端补丁控制。
