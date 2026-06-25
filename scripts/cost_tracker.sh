#!/bin/bash
SINCE="${2:-7 days ago}"
if [ "$1" = "--since" ]; then
  [ -n "$2" ] && SINCE="$2"
fi

LOGS=$(journalctl -u openclaw --since "$SINCE" --no-pager 2>/dev/null)
if [ $? -ne 0 ]; then
  echo "Error: journalctl failed (OpenClaw may not be running as a systemd service)"
  exit 0
fi

DATA=$(echo "$LOGS" | grep -oP 'model=[^ ]+(?:\s+[^=]+=[^ ]+)*\s+prompt_tokens=\d+\s+completion_tokens=\d+' | \
  awk '{
    for (i=1; i<=NF; i++) {
      split($i, kv, "=");
      if (kv[1] == "model") m=kv[2];
      if (kv[1] == "prompt_tokens") pt=kv[2];
      if (kv[1] == "completion_tokens") ct=kv[2];
    }
    if (m != "" && pt != "" && ct != "") print m, pt, ct
  }')

if [ -z "$DATA" ]; then
  DATA=$(echo "$LOGS" | grep -oP '"model"\s*:\s*"[^"]+"[^}]*"prompt_tokens"\s*:\s*\d+[^}]*"completion_tokens"\s*:\s*\d+' | \
    awk -F'"' '{
      for (i=1; i<=NF; i++) {
        if ($i == "model") m=$(i+2);
        if ($i == "prompt_tokens") pt=$(i+2);
        if ($i == "completion_tokens") ct=$(i+2);
      }
      gsub(/[^a-zA-Z0-9\/_.-]/, "", m);
      if (m != "" && pt != "" && ct != "") print m, pt+0, ct+0
    }')
fi

if [ -z "$DATA" ]; then
  echo "No token data found (OpenClaw 未开启 token 日志, 需在 provider 配置中启用 token_count)"
  exit 0
fi

echo "$DATA" | awk '{
  model = $1;
  sub(/.*\//, "", model);
  sub(/-35B-A3B.*/, "", model);
  if (model ~ /DeepSeek-V4-Flash/) model_name = "DeepSeek V4 Flash";
  else if (model ~ /Qwen3/) model_name = "Qwen3.6";
  else if (model ~ /mimo-v2/) model_name = "MiMo V2.5";
  else model_name = model;
  pt_sum[model_name] += $2;
  ct_sum[model_name] += $3;
}
END {
  for (m in pt_sum) {
    pt = pt_sum[m]; ct = ct_sum[m];
    if (m == "DeepSeek V4 Flash") cost = pt/1000000*1 + ct/1000000*2;
    else if (m == "Qwen3.6") cost = pt/1000000*0.5 + ct/1000000*0.5;
    else if (m == "MiMo V2.5") cost = pt/1000000*2 + ct/1000000*8;
    else cost = 0;
    pt_k = pt/1000; ct_k = ct/1000;
    if (pt_k >= 1000) pt_disp = sprintf("%.0fM", pt_k/1000); else pt_disp = (pt_k >= 1 ? sprintf("%.0fK", pt_k) : "<1K");
    if (ct_k >= 1000) ct_disp = sprintf("%.0fM", ct_k/1000); else ct_disp = (ct_k >= 1 ? sprintf("%.0fK", ct_k) : "<1K");
    printf "%s: %s in / %s out = ¥%.2f\n", m, pt_disp, ct_disp, cost;
  }
}'
