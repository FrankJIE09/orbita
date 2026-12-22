#!/usr/bin/env bash
# Publish this existing, locally committed project to the intended GitHub account.
# Run in your own terminal with GitHub CLI signed in. Safe to rerun.
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
owner=FrankJIE09
repo=orbita
full="$owner/$repo"
remote="https://github.com/$full.git"
pages="repos/$full/pages"
export GH_HOST=github.com
command -v gh >/dev/null || { echo "需要 GitHub CLI (gh)。"; exit 1; }
command -v git >/dev/null || { echo "需要 Git。"; exit 1; }
# Check the account and network before creating or changing any remote resources.
login="$(gh api user --jq .login)" || {
  echo "无法访问 GitHub API。请检查终端网络或运行 gh auth login 后重试。"
  exit 1
}
if [[ "$(printf %s "$login" | tr '[:upper:]' '[:lower:]')" != "$(printf %s "$owner" | tr '[:upper:]' '[:lower:]')" ]]; then
  echo "当前登录账号为 $login，预期为 $owner。请切换账号。"; exit 1
fi
[[ "$(git branch --show-current)" == main ]] || { echo "请切换至 main 分支。"; exit 1; }
[[ -z "$(git status --porcelain)" ]] || { echo "项目有未提交的修改，请先检查并提交。"; exit 1; }
[[ "$(git remote get-url origin)" == "$remote" ]] || { echo "origin 与目标仓库不一致，请检查。"; exit 1; }

if ! gh repo view "$full" --json nameWithOwner >/dev/null; then
  gh repo create "$full" --public --description '星轨 · 日地月交互式三维模拟器'
fi
visibility="$(gh repo view "$full" --json visibility --jq .visibility)"
if [[ "$visibility" != PUBLIC ]]; then
  echo "目标仓库不是公开仓库，已停止，未修改可见性。"; exit 1
fi
# Use the currently authenticated gh account without altering global Git configuration.
github_git() {
  git -c credential.helper= -c credential.helper='!gh auth git-credential' "$@"
}
refs="$(github_git ls-remote --heads origin)"
if [[ -n "$refs" ]]; then
  if ! printf '%s\n' "$refs" | grep -q 'refs/heads/main$'; then
    echo "远端已存在其他分支、没有 main，已停止以保护现有仓库。"; exit 1
  fi
  github_git fetch origin main
  git merge-base --is-ancestor FETCH_HEAD HEAD || {
    echo "远端 main 存在本地未包含的提交，已停止，未覆盖任何提交。"; exit 1
  }
fi
github_git push -u origin main

# GitHub Pages branch publishing reads the checked-in index.html and .nojekyll.
if gh api "$pages" >/dev/null 2>&1; then
  source="$(gh api "$pages" --jq '[.source.branch, .source.path] | join(":")')"
  if [[ "$source" != main:/ ]]; then
    echo "Pages 已有其他发布来源 ($source)，未覆盖设置。请检查 https://github.com/$full/settings/pages"; exit 1
  fi
else
  gh api --method POST "$pages" -f 'build_type=legacy' -f 'source[branch]=main' -f 'source[path]=/' >/dev/null
fi
url="$(gh api "$pages" --jq .html_url)"
echo "仓库：https://github.com/$full"
echo "Pages：$url"
echo "等待 GitHub Pages 构建..."
for ((i=0;i<36;i++)); do
  status="$(gh api "$pages" --jq '.status // "pending"')"
  if [[ "$status" == errored ]]; then
    echo "Pages 构建失败，请查看 https://github.com/$full/actions"; exit 1
  fi
  if [[ "$status" == built ]] && curl --silent --show-error --fail --location --max-time 15 "$url" | grep -F '<title>星轨 · 日地月系统</title>' >/dev/null; then
    echo "部署完成，已验证网页可访问。"
    exit 0
  fi
  sleep 5
done
echo "Pages 已配置，构建尚未验证完成。稍后查看 $url 或 Actions。"
