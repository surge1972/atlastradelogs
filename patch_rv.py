#!/usr/bin/env python3
"""Patch reality_verification.py to add new methods."""
import sys

rv_path = "/var/www/aitrading/ai-engine/atlas_org/agents/reality_verification.py"
patch_path = "/tmp/rv_new_methods.py"

with open(rv_path, "r") as f:
    content = f.read()

if "verify_price_prediction" in content:
    print("Already patched")
    sys.exit(0)

with open(patch_path, "r") as f:
    patch = f.read()

# Insert before the "# Demo" section
marker = "\n# ---------------------------------------------------------------------------\n# Demo\n"
if marker not in content:
    # Try alternate
    marker = "\ndef demo():"
    if marker not in content:
        print("ERROR: Could not find insertion point")
        sys.exit(1)

content = content.replace(marker, patch + marker)

with open(rv_path, "w") as f:
    f.write(content)

print("Patched successfully")
