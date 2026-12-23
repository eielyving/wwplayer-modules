#!/usr/bin/env bash
# 部署 WWPlayer Emby 现货策展器到 Debian/Ubuntu VPS（如 ssh aws）
# 零常驻进程：安装纯标准库脚本 + 可选 curated-data 发布器 + 每日 06:00（Asia/Shanghai）自动执行退出
# 优先使用系统原生 systemd timer（零额外守护进程），无 systemd 时自动降级 /etc/cron.d
set -euo pipefail

INSTALL_DIR="/opt/emby-curator"
OUTPUT_DIR="/opt/emby-curator/output"
KEY_DIR="/etc/emby-curator"
ENV_FILE="/etc/emby-curator.env"
CRON_FILE="/etc/cron.d/emby-curator"
LOG_FILE="/var/log/emby-curator.log"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [[ "${EUID}" -ne 0 ]]; then
  echo "[ERROR] 请使用 root 权限运行本部署脚本" >&2
  exit 1
fi

command -v python3 >/dev/null 2>&1 || {
  echo "[ERROR] 未检测到 python3，请先安装 Python 3.9+" >&2
  exit 1
}

mkdir -p "${INSTALL_DIR}" "${OUTPUT_DIR}" "${KEY_DIR}"
chmod 0700 "${KEY_DIR}"
install -m 0755 "${SCRIPT_DIR}/curate_emby_hero.py" "${INSTALL_DIR}/curate_emby_hero.py"
install -m 0755 "${SCRIPT_DIR}/run_and_publish.sh" "${INSTALL_DIR}/run_and_publish.sh"

if [[ ! -f "${ENV_FILE}" ]]; then
  install -m 0600 "${SCRIPT_DIR}/emby-curator.env.example" "${ENV_FILE}"
  echo "[WARN] 已创建配置模板 ${ENV_FILE}（权限 600），请填入真实 Emby 与 TMDB 只读凭证后再跑正式任务"
else
  chmod 0600 "${ENV_FILE}"
  echo "[INFO] 检测到已有 ${ENV_FILE}，保持原配置并确保权限为 600"
fi

if command -v systemctl >/dev/null 2>&1 && [[ -d /run/systemd/system ]]; then
  rm -f "${CRON_FILE}" /etc/logrotate.d/emby-curator

  cat > /etc/systemd/system/emby-curator.service <<EOF
[Unit]
Description=WWPlayer Emby Hero Curator (oneshot, zero-daemon)
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
ExecStart=${INSTALL_DIR}/run_and_publish.sh ${ENV_FILE}
StandardOutput=journal
StandardError=journal
TimeoutStartSec=180
EOF

  cat > /etc/systemd/system/emby-curator.timer <<EOF
[Unit]
Description=Daily 06:00 CST WWPlayer Emby Hero Curator

[Timer]
OnCalendar=*-*-* 06:00:00 Asia/Shanghai
RandomizedDelaySec=60
Persistent=false
Unit=emby-curator.service

[Install]
WantedBy=timers.target
EOF

  systemctl daemon-reload
  systemctl enable --now emby-curator.timer

  echo "[OK] 部署完成（零常驻 systemd timer）："
  echo "  脚本: ${INSTALL_DIR}/curate_emby_hero.py"
  echo "  入口: ${INSTALL_DIR}/run_and_publish.sh"
  echo "  配置: ${ENV_FILE} (chmod 600)"
  echo "  定时: emby-curator.timer (每日 06:00 Asia/Shanghai，journalctl -u emby-curator.service 查看日志)"
else
  SYS_OFFSET="$(date +%z)"
  if [[ "${SYS_OFFSET}" == "+0800" ]]; then
    CRON_EXPR="0 6 * * *"
    TZ_NOTE="系统偏移 ${SYS_OFFSET} -> 每日 06:00 CST"
  elif [[ "${SYS_OFFSET}" == "+0000" || "${SYS_OFFSET}" == "-0000" ]]; then
    CRON_EXPR="0 22 * * *"
    TZ_NOTE="系统偏移 ${SYS_OFFSET} -> 每日 22:00 UTC (= 06:00 CST)"
  else
    SIGN="${SYS_OFFSET:0:1}"
    OFF_H=$((10#${SYS_OFFSET:1:2}))
    if [[ "${SIGN}" == "-" ]]; then
      TARGET_H=$(( (22 - OFF_H + 24) % 24 ))
    else
      TARGET_H=$(( (22 + OFF_H) % 24 ))
    fi
    CRON_EXPR="0 ${TARGET_H} * * *"
    TZ_NOTE="系统偏移 ${SYS_OFFSET} -> 每日 ${TARGET_H}:00 本地 (= 06:00 CST)"
  fi

  cat > "${CRON_FILE}" <<EOF
# WWPlayer Emby 现货与无字剧照每日策展任务（${TZ_NOTE}）
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
${CRON_EXPR} root ${INSTALL_DIR}/run_and_publish.sh ${ENV_FILE} >> ${LOG_FILE} 2>&1
EOF
  chmod 0644 "${CRON_FILE}"

  cat > /etc/logrotate.d/emby-curator <<EOF
${LOG_FILE} {
    weekly
    rotate 4
    compress
    missingok
    notifempty
    copytruncate
}
EOF

  echo "[OK] 部署完成（零常驻 cron）："
  echo "  脚本: ${INSTALL_DIR}/curate_emby_hero.py"
  echo "  入口: ${INSTALL_DIR}/run_and_publish.sh"
  echo "  配置: ${ENV_FILE} (chmod 600)"
  echo "  定时: ${CRON_FILE} (${TZ_NOTE})"
  echo "  日志: ${LOG_FILE}"
fi

echo "  验证命令: /usr/bin/python3 ${INSTALL_DIR}/curate_emby_hero.py --env-file ${ENV_FILE} --dry-run"
