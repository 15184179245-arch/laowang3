"""Validate SKILL.md structure and consistency with MCP server."""
import json, os, re, sys, traceback, urllib.request

SKILL_PATH = "/root/.openclaw/plugin-skills/laowang3-hardware/SKILL.md"
MCP_URL = "http://127.0.0.1:18766/mcp"
MCP_TIMEOUT = 5

errors = []
warnings = []

def err(msg):
    errors.append(msg)
    print(f"  ERROR: {msg}")

def warn(msg):
    warnings.append(msg)
    print(f"  WARNING: {msg}")

def ok(msg):
    print(f"  OK: {msg}")


def read_skill():
    with open(SKILL_PATH, "r", encoding="utf-8") as f:
        return f.read()


def extract_tool_names(text):
    tool_start = text.find("## 33个MCP工具详解")
    if tool_start == -1:
        err("Section '## 33个MCP工具详解' not found")
        return []

    rest = text[tool_start + 1:]
    m = re.search(r'\n## (?!33个MCP工具详解)', rest)
    tool_end = tool_start + 1 + m.start() if m else len(text)

    section = text[tool_start:tool_end]
    tool_names = re.findall(r'`(\w+)\s*\(', section)
    return tool_names

    section = text[tool_start:tool_end]
    tool_names = re.findall(r'`(\w+)\s*\(', section)
    return tool_names


def fetch_mcp_tools():
    try:
        init_body = json.dumps({
            "jsonrpc": "2.0", "id": 1, "method": "initialize",
            "params": {
                "protocolVersion": "2024-11-05",
                "capabilities": {},
                "clientInfo": {"name": "validate-skill", "version": "1.0"}
            }
        }).encode()
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream"
        }
        req = urllib.request.Request(MCP_URL, data=init_body, headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=MCP_TIMEOUT) as resp:
            init_data = resp.read().decode()
            session_id = resp.headers.get("mcp-session-id", "")

        list_body = json.dumps({"jsonrpc": "2.0", "id": 2, "method": "tools/list"}).encode()
        headers["mcp-session-id"] = session_id
        req = urllib.request.Request(MCP_URL, data=list_body, headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=MCP_TIMEOUT) as resp:
            list_data = resp.read().decode()

        m = re.search(r'data: (\{.*\})', list_data, re.DOTALL)
        if m:
            result = json.loads(m.group(1))
            return [t["name"] for t in result.get("result", {}).get("tools", [])]

        try:
            result = json.loads(list_data)
            return [t["name"] for t in result.get("result", {}).get("tools", [])]
        except json.JSONDecodeError:
            err(f"Cannot parse MCP response: {list_data[:200]}")
            return None
    except Exception as e:
        warn(f"MCP server unreachable ({e}), skipping tool name check")
        return None


def check_tools_consistency(skill_names, mcp_names):
    if mcp_names is None:
        return
    skill_set = set(skill_names)
    mcp_set = set(mcp_names)
    missing_in_mcp = skill_set - mcp_set
    extra_in_mcp = mcp_set - skill_set
    if missing_in_mcp:
        err(f"Tools in SKILL.md but missing from MCP server: {sorted(missing_in_mcp)}")
    if extra_in_mcp:
        warn(f"Tools in MCP server but missing from SKILL.md: {sorted(extra_in_mcp)}")
    if not missing_in_mcp and not extra_in_mcp:
        ok(f"All {len(skill_names)} tools in SKILL.md match MCP server")


def count_templates(text):
    template_start = text.find("## 回复模板（老师傅语气）")
    if template_start == -1:
        return [], ""

    rest = text[template_start + 1:]
    m = re.search(r'\n## (?!回复模板)', rest)
    if m:
        next_section = template_start + 1 + m.start()
    else:
        next_section = len(text)

    section = text[template_start:next_section]
    headings = re.findall(r'^### (.+)$', section, re.MULTILINE)
    return headings, section


def check_template_content(headings, template_section):
    for h in headings:
        pattern = r'### ' + re.escape(h) + r'\s*\n(.*?)(?=\n### |\Z)'
        m = re.search(pattern, template_section, re.DOTALL)
        if m:
            content = m.group(1).strip()
            if content:
                ok(f"Template '{h}' has content ({len(content)} chars)")
            else:
                err(f"Template '{h}' is empty")
        else:
            err(f"Cannot find content for template '{h}'")


def check_json_blocks(text):
    json_blocks = re.findall(r'```json\s*\n(.*?)```', text, re.DOTALL)
    if not json_blocks:
        warn("No JSON code blocks found in SKILL.md")
        return
    for i, block in enumerate(json_blocks):
        try:
            json.loads(block.strip())
            ok(f"JSON block #{i + 1} is valid")
        except json.JSONDecodeError as e:
            err(f"JSON block #{i + 1} is invalid: {e}")


def check_broken_tables(text):
    lines = text.split("\n")
    in_table = False
    table_rows = []
    for line in lines:
        stripped = line.strip()
        if stripped.startswith("|") and stripped.endswith("|"):
            in_table = True
            table_rows.append(stripped)
        else:
            if in_table and len(table_rows) > 1:
                col_counts = [r.count("|") for r in table_rows]
                if len(set(col_counts)) > 1:
                    err(f"Broken table: inconsistent | count {col_counts} near:\n  {table_rows[0][:80]}")
            in_table = False
            table_rows = []

    if in_table and len(table_rows) > 1:
        col_counts = [r.count("|") for r in table_rows]
        if len(set(col_counts)) > 1:
            err(f"Broken table: inconsistent | count {col_counts} near last table")


def main():
    print(f"Validating {SKILL_PATH}")
    print()

    text = read_skill()
    ok(f"SKILL.md is readable ({len(text)} chars)")

    print()
    print("--- Tool Name Extraction ---")
    skill_names = extract_tool_names(text)
    if skill_names:
        ok(f"Extracted {len(skill_names)} tool names from tables")
    print(f"  Tools: {', '.join(skill_names)}")

    print()
    print("--- MCP Server Consistency ---")
    mcp_names = fetch_mcp_tools()
    check_tools_consistency(skill_names, mcp_names)

    print()
    print("--- Template Check ---")
    headings, template_section = count_templates(text)
    if headings:
        ok(f"Found {len(headings)} templates: {', '.join(headings)}")
    else:
        err("No templates found")
    check_template_content(headings, template_section)

    print()
    print("--- JSON Code Blocks ---")
    check_json_blocks(text)

    print()
    print("--- Table Integrity ---")
    check_broken_tables(text)

    print()
    summary = []
    if errors:
        summary.append(f"{len(errors)} ERROR(S)")
    if warnings:
        summary.append(f"{len(warnings)} WARNING(S)")
    if not errors and not warnings:
        summary.append("ALL CHECKS PASSED")
    print("Summary: " + ", ".join(summary) if summary else "No issues found")

    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
