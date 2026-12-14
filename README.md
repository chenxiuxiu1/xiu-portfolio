# 秀秀的作品集

用浏览器打开 dist/index.html 就能看到完整作品集。页面包含全部图片与样式，可离线浏览。只有点击作品卡片时才会在新标签页打开对应网站。

## 问候和天气

问候语按时间段分七档（凌晨、早、上午、中午、下午、傍晚、深夜），每档三句轮换，按当天日期固定选一句，同一天刷新不会跳。选定城市并拿到天气后，问候语会多一句当天的关照：下雨、下雪、打雷、高温、低温、降水概率偏高时都会提醒。

问候、星期、日期和时钟使用访客设备的本地时间。点「看看天气」选择或搜索城市，面板里显示实况温度、体感、当日高低温、降水概率、湿度、风速与更新时间。

首访没有手动选过城市时，页面会直接按网络出口地址推测所在地并显示天气：先问 [ipwho.is](https://ipwho.is/)，失败再用 [ipinfo.io](https://ipinfo.io/)，拿到经纬度后用 [BigDataCloud](https://www.bigdatacloud.net/) 反查中文城市名（去「市/都」等后缀）。推测结果只缓存 2 小时，开关代理后能较快纠正；城市本身不写入「手动选择」的存储。全程不申请定位权限，也不需要 HTTPS 的 `navigator.geolocation`。

**境外出口不采信**：如果设备时区是北京时间（Asia/Shanghai 等），而 IP 定位给出的国家不是 CN，页面不显示这个城市，改为提示「网络出口在境外，可能还开着代理」，按钮变成「选择城市」，并把杭州排在城市列表第一位。用户仍可点面板里的「按网络重新定位」主动采用当前网络结果。这样避免开着代理时在杭州看到东京的天气。

面板里注明「城市是按网络出口大致判断的」，选中「清除城市」后写入 `xiu-weather-off`，以后不再自动推测。

注意：IP 定位跟着网络出口走，用了代理/VPN 时一定偏离实际位置，这也是上面那道校验存在的原因。把 `src/app.js` 里的 `const autoLocate=true` 改成 `false` 即可完全回到手动选城市。

天气与城市搜索由 [Open-Meteo](https://open-meteo.com/) 提供，免费且无需 API Key。离线时仍可浏览作品集。

天气结果缓存 15 分钟（含城市），白天每 15 秒检查一次是否需要刷新，页面切回前台时也会检查。请求失败时保留未过期的缓存，并显示「天气暂缺 · 重试」。

## 更新作品

页脚的「管理作品」可以添加、修改或删除项目。新增时填写完整网址即可。标题留空时自动显示「小作品」和序号。可以添加一句介绍，选择内置插画或上传封面。网址仅在编辑表单中显示，访客可通过浏览器查看链接目标。

编辑内容保存在当前浏览器，和旧版草稿分开。点击「导出网页」可将当前作品保存为独立展示版，展示版隐藏管理入口。需要发布时把展示版命名为 index.html 并放到静态站点目录。保留原编辑版以便继续维护。

## 修改源码

- src/index.html 包含首页结构与 portfolio-data 中的初始作品「地球之旅」「理财大师」「岛屿来信」。插画是独立设计的封面。
- src/app.js 包含中英文文案、作品列表和编辑逻辑。src/style.css 负责布局。
- 在此目录运行 `node build.cjs` 即可重新生成 dist/index.html，无需安装第三方依赖。修改初始作品后可更新 portfolio-data 的 version，使浏览器改用新默认内容。
- 升级 version 时会把新默认数据里新增的作品补进浏览器草稿，只补一次；用户之后删掉的作品不会被复活。

## 部署

线上地址：**http://113.31.103.136/folio/**

> 这台服务器的完整部署手册在 `D:/全栈项目/new/DEPLOY.md`（服务器档案、已占路径、通用脚本、排查表）。新增别的项目先读它。

| 项 | 值 |
| --- | --- |
| 服务器 | 113.31.103.136（nginx 1.20.1，默认站点 `finance.conf` 监听 80） |
| 登录 | `root`，密钥 `~/.ssh/finance_tunnel_ed25519`（即 strata-world-archive 的数据库隧道密钥） |
| 站点目录 | `/var/www/folio/`，只放一个自包含的 `index.html` |
| 挂载 | `/etc/nginx/snippets/folio-location.conf`，由 `finance.conf` 里 include，和 `/vol` 同一套路 |
| 缓存 | 入口文件 `Cache-Control: no-cache`，更新后立即生效；全站 gzip，首屏实测 0.33 s / 743 KB |

一条命令更新：

```bash
cd /d/全栈项目/new/atelier
HOST=113.31.103.136 REMOTE_USER=root DEST=/var/www/folio \
KEY=~/.ssh/finance_tunnel_ed25519 PATH_HINT=/folio/ bash deploy.sh
```

脚本先传 `.index.html.new` 再原子 `mv`，旧版留 `index.html.bak`；首次部署加 `NGINX=1` 会顺带装片段、挂 include、`nginx -t` 通过才 reload，配置本身先备份成 `finance.conf.bak.<时间戳>`。

回滚：服务器上 `cp /var/www/folio/index.html.bak /var/www/folio/index.html`；撤销挂载则删掉 `finance.conf` 里那行 include（或用备份覆盖）后 `nginx -t && systemctl reload nginx`。

注意站点是纯 http。浏览器在非安全上下文下禁用 `navigator.geolocation`，所以定位只能走 IP 推测；要精确到街区得先给域名配证书上 HTTPS。

