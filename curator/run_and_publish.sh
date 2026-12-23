#!/usr/bin/env bash
# WWPlayer Emby 现货策展 + 可选 GitHub curated-data 分支发布入口（供 cron 调用，跑完即退出，零常驻）
set -euo pipefail

ENV_FILE="${1:-/etc/emby-curator.env}"
INSTALL_DIR="/opt/emby-curator"
PUBLISH_DIR="${INSTALL_DIR}/publish-repo"

if [[ -f "${ENV_FILE}" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "${ENV_FILE}"
  set +a
fi

OUTPUT_JSON_PATH="${OUTPUT_JSON_PATH:-${INSTALL_DIR}/output/hero_curated.json}"
GIT_PUBLISH_REPO="${GIT_PUBLISH_REPO:-}"
GIT_PUBLISH_BRANCH="${GIT_PUBLISH_BRANCH:-curated-data}"
GIT_DEPLOY_KEY="${GIT_DEPLOY_KEY:-/etc/emby-curator/deploy_key}"

/usr/bin/python3 "${INSTALL_DIR}/curate_emby_hero.py" --env-file "${ENV_FILE}"

if [[ -z "${GIT_PUBLISH_REPO}" ]]; then
  exit 0
fi

if [[ ! -s "${OUTPUT_JSON_PATH}" ]]; then
  echo "[WARN] 输出文件不存在或为空，跳过发布：${OUTPUT_JSON_PATH}" >&2
  exit 1
fi

if [[ ! -f "${GIT_DEPLOY_KEY}" ]]; then
  echo "[ERROR] 已配置 GIT_PUBLISH_REPO 但未找到 Deploy Key：${GIT_DEPLOY_KEY}" >&2
  exit 1
fi

export GIT_SSH_COMMAND="ssh -i ${GIT_DEPLOY_KEY} -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o BatchMode=yes"

if [[ ! -d "${PUBLISH_DIR}/.git" ]]; then
  rm -rf "${PUBLISH_DIR}"
  git clone --depth 1 --branch "${GIT_PUBLISH_BRANCH}" --single-branch "${GIT_PUBLISH_REPO}" "${PUBLISH_DIR}"
else
  git -C "${PUBLISH_DIR}" fetch --depth 1 origin "${GIT_PUBLISH_BRANCH}"
  git -C "${PUBLISH_DIR}" checkout -B "${GIT_PUBLISH_BRANCH}" "origin/${GIT_PUBLISH_BRANCH}"
fi

cp -f "${OUTPUT_JSON_PATH}" "${PUBLISH_DIR}/hero_curated.json"

git -C "${PUBLISH_DIR}" config user.name "emby-curator-bot"
git -C "${PUBLISH_DIR}" config user.email "emby-curator@local"

if git -C "${PUBLISH_DIR}" diff --quiet -- hero_curated.json && [[ -z "$(git -C "${PUBLISH_DIR}" status --porcelain -- hero_curated.json)" ]]; then
  echo "[INFO] hero_curated.json 无变化，跳过推送"
  exit 0
fi

STAMP="$(TZ=Asia/Shanghai date '+%Y-%m-%d %H:%M CST')"
git -C "${PUBLISH_DIR}" add hero_curated.json
git -C "${PUBLISH_DIR}" commit -m "chore(curated): update hero_curated.json (${STAMP})"
git -C "${PUBLISH_DIR}" push origin "${GIT_PUBLISH_BRANCH}"
echo "[OK] 已发布 hero_curated.json 至 ${GIT_PUBLISH_BRANCH} 分支"
