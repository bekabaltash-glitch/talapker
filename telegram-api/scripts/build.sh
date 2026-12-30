#!/usr/bin/env bash
set -euo pipefail

project_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
dist_root="$project_root/dist"

if [[ ! -f "$project_root/worker/private-assessment-bank.js" ]]; then
  python3 "$project_root/../scripts/question_bank_v3/generate_private_assessments.py"
fi

rm -rf "$dist_root"
mkdir -p "$dist_root/server" "$dist_root/.openai"
node - "$project_root" <<'NODE'
const fs=require('fs'),p=process.argv[2];
const files=['../../miniapp/specification-2026.js','../../miniapp/profile-combinations.js','../../miniapp/model.js','../../miniapp/study-rewards.js','../../miniapp/arena-journey.js','../../miniapp/competition-model.js','../../miniapp/game-limits.js','../../miniapp/payment-model.js','../../miniapp/telegram-config.js','../../functions/competition-awards.js','competition-cron.js','admin-login.js','question-keys.js','coin-exam.js','training-grade.js','subscription.js','quiz-tasks.js','arena-deck.js','quiz.js','prize-product.js','private-assessment-bank.js','assessment.js','support-reply.js','../../miniapp/reminder-model.js','reminders.js','family.js','unt-news.js','index.js'];
fs.writeFileSync(p+'/dist/server/index.js',files.map(f=>fs.readFileSync(p+'/worker/'+f,'utf8').replace(/^(?:import .*|export \{[^}]+\});\n/gm,'')).join('\n'));
NODE
cp "$project_root/.openai/hosting.json" "$dist_root/.openai/hosting.json"

echo "Built $dist_root"
