#!/usr/bin/env python3
"""Append Observer V2 endpoints to main.py."""

path = "/var/www/aitrading/ai-engine/main.py"

with open(path, "r") as f:
    content = f.read()

if "/api/atlas/observer/traces" in content:
    print("Already patched")
    import sys; sys.exit(0)

with open("/tmp/observer_endpoints.py", "r") as f:
    endpoints = f.read()

content = content.rstrip() + "\n" + endpoints + "\n"

with open(path, "w") as f:
    f.write(content)

print("main.py patched with Observer V2 endpoints")
