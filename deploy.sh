#!/usr/bin/env bash
# 把 dist/index.html 发布到线上服务器（单文件站点），可选挂载 nginx 子路径
#
# 用法：
#   HOST=113.31.103.136 REMOTE_USER=root DEST=/var/www/folio \
#   KEY=~/.ssh/finance_tunnel_ed25519 PATH_HINT=/folio/ NGINX=1 bash deploy.sh
#
# 变量：
#   HOST         服务器地址或 IP
#   REMOTE_USER  SSH 用户名
#   DEST         站点目录（脚本会创建）
#   PORT         SSH 端口，默认 22
#   KEY          私钥路径，可选；不填则用 ssh 默认配置
#   PATH_HINT    访问路径，默认 /；用于最后 curl 校验
#   NGINX=1      同时安装 /etc/nginx/snippets/folio-location.conf 并校验 reload
#   CONF         被挂 include 的站点配置，默认 /etc/nginx/conf.d/finance.conf
set -euo pipefail

: "${HOST:?请设置 HOST}"
: "${REMOTE_USER:?请设置 REMOTE_USER}"
: "${DEST:?请设置 DEST}"
PORT="${PORT:-22}"
KEY="${KEY:-}"
PATH_HINT="${PATH_HINT:-/}"
NGINX="${NGINX:-0}"
CONF="${CONF:-/etc/nginx/conf.d/finance.conf}"

cd "$(dirname "$0")"
[ -f dist/index.html ] || { echo "缺少 dist/index.html，先运行 node build.cjs"; exit 1; }

BASE_OPTS=(-o ConnectTimeout=10 -o StrictHostKeyChecking=accept-new)
[ -n "$KEY" ] && BASE_OPTS+=(-i "$KEY" -o IdentitiesOnly=yes)
# scp 的端口参数是大写 -P，ssh 是小写 -p；混用会把 22 当成文件名
SSH_OPTS=(-p "$PORT" "${BASE_OPTS[@]}")
SCP_OPTS=(-P "$PORT" "${BASE_OPTS[@]}")

remote() { ssh "${SSH_OPTS[@]}" "$REMOTE_USER@$HOST" "$@"; }

echo "→ 建目录 $DEST"
remote "mkdir -p '$DEST'"

echo "→ 上传（先写临时名，再原子替换，旧文件留 .bak）"
scp "${SCP_OPTS[@]}" dist/index.html "$REMOTE_USER@$HOST:$DEST/.index.html.new"
remote "cd '$DEST' && [ -f index.html ] && cp -f index.html index.html.bak; mv -f .index.html.new index.html && ls -l index.html"

if [ "$NGINX" = "1" ]; then
  echo "→ 安装 nginx 片段并挂 include（幂等）"
  scp "${SCP_OPTS[@]}" nginx/folio-location.conf "$REMOTE_USER@$HOST:/etc/nginx/snippets/folio-location.conf"
  remote "set -u
BAK='$CONF.bak.'\$(date +%Y%m%d-%H%M%S)
if ! grep -q 'snippets/folio-location.conf' '$CONF'; then
  cp -a '$CONF' \"\$BAK\"
  sed -i '/include \/etc\/nginx\/snippets\/world-archive-location.conf;/a\\    include /etc/nginx/snippets/folio-location.conf;' '$CONF'
  echo \"  已写入 include，配置备份: \$BAK\"
else
  echo '  include 已存在，跳过'
fi
if nginx -t; then systemctl reload nginx && echo '  nginx 已 reload'; else
  echo '  配置校验失败，回滚'
  [ -f \"\${BAK:-/nonexistent}\" ] && cp -a \"\$BAK\" '$CONF'
  exit 1
fi"
fi

echo "→ 校验访问"
URL="http://$HOST$PATH_HINT"
curl -s -o /dev/null -w "HTTP %{http_code}  %{size_download}B  $URL\n" "$URL"
