#!/usr/bin/env bash
set -euo pipefail

project_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
dist_root="$project_root/dist"

rm -rf "$dist_root"
mkdir -p "$dist_root/server" "$dist_root/.openai"
node - "$project_root" <<'NODE'
const fs=require('fs'),p=process.argv[2];
const files=['question-keys.js','coin-exam.js','training-grade.js','subscription.js','quiz-tasks.js','quiz.js','prize-product.js','index.js'];
fs.writeFileSync(p+'/dist/server/index.js',files.map(f=>fs.readFileSync(p+'/worker/'+f,'utf8').replace(/^import .*;\n/gm,'')).join('\n'));
NODE
cp "$project_root/.openai/hosting.json" "$dist_root/.openai/hosting.json"

echo "Built $dist_root"
