#!/usr/bin/env python3
"""External collaborator task helper and preview frame integrity checker."""
from __future__ import annotations

import argparse
import hashlib
import json
import struct
import sys
import zlib
from pathlib import Path
from typing import Any

from check import ROOT, is_forbidden_path, is_text_file, load_json, scan_text_for_leaks

CATALOG_PATH = ROOT / "tasks" / "catalog.json"
PNG_SIG = b"\x89PNG\r\n\x1a\n"
DISALLOWED_SUBMISSION_EXTS = {".py", ".sh", ".zsh", ".command", ".js", ".mjs", ".exe", ".app", ".dmg", ".zip", ".blend"}
IDENTITY_KEYS = {"email", "phone", "realname", "real_name", "ip", "hostname", "username", "wechat", "qq"}


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def validate_png(path: Path) -> list[str]:
    errors: list[str] = []
    if not path.is_file():
        return ["file does not exist"]
    data = path.read_bytes()
    if len(data) < 45:
        return ["PNG too short or empty"]
    if not data.startswith(PNG_SIG):
        return ["invalid PNG signature"]
    pos = 8
    saw_ihdr = False
    saw_iend = False
    while pos + 8 <= len(data):
        length, ctype = struct.unpack_from(">I4s", data, pos)
        pos += 8
        if pos + length + 4 > len(data):
            errors.append(f"truncated chunk {ctype!r}")
            break
        payload = data[pos:pos + length]
        expected_crc = struct.unpack_from(">I", data, pos + length)[0]
        actual_crc = zlib.crc32(ctype + payload) & 0xFFFFFFFF
        if expected_crc != actual_crc:
            errors.append(f"CRC mismatch in chunk {ctype!r}")
        if ctype == b"IHDR":
            if length != 13:
                errors.append("invalid IHDR length")
            else:
                w, h = struct.unpack_from(">II", payload, 0)
                if w == 0 or h == 0:
                    errors.append("zero PNG dimension")
            saw_ihdr = True
        elif ctype == b"IEND":
            saw_iend = True
            pos += length + 4
            break
        pos += length + 4
    if not saw_ihdr:
        errors.append("missing IHDR chunk")
    if not saw_iend:
        errors.append("missing IEND chunk (truncated render?)")
    return errors


def check_frames(
    directory: Path,
    pattern: str = "*.png",
    expected_count: int | None = None,
    dep_hash: str | None = None,
    state_path: Path | None = None,
) -> dict[str, Any]:
    if not directory.is_dir():
        return {"ok": False, "errors": [f"directory not found: {directory}"], "corrupt": [], "stale": [], "valid": 0}
    files = sorted(p for p in directory.glob(pattern) if p.is_file())
    state = load_json(state_path) if state_path and state_path.is_file() else {}
    errors: list[str] = []
    corrupt: list[str] = []
    stale: list[str] = []
    valid = 0

    for f in files:
        if f.suffix.lower() == ".png":
            issues = validate_png(f)
        else:
            issues = ["empty file"] if f.stat().st_size == 0 else []
        if issues:
            corrupt.append(f.name)
            errors.append(f"{f.name}: {'; '.join(issues)}")
            continue
        if dep_hash and state.get(f.name) != dep_hash:
            stale.append(f.name)
        valid += 1

    if expected_count is not None and len(files) < expected_count:
        errors.append(f"missing frames: expected {expected_count}, found {len(files)}")

    return {
        "ok": len(errors) == 0 and len(stale) == 0,
        "found": len(files),
        "valid": valid,
        "corrupt": corrupt,
        "stale": stale,
        "errors": errors,
    }


def _check_identity_keys(obj: Any, path: str, errors: list[str]) -> None:
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k.lower() in IDENTITY_KEYS:
                errors.append(f"identity field not allowed in submission: {path}{k}")
            _check_identity_keys(v, f"{path}{k}.", errors)
    elif isinstance(obj, list):
        for i, item in enumerate(obj):
            _check_identity_keys(item, f"{path}[{i}].", errors)


def verify_submission(sub_dir: Path, catalog_path: Path = CATALOG_PATH) -> dict[str, Any]:
    errors: list[str] = []
    warnings: list[str] = []
    if not sub_dir.is_dir():
        return {"ok": False, "errors": [f"submission dir not found: {sub_dir}"], "warnings": []}

    result_path = sub_dir / "result.json"
    if not result_path.is_file():
        return {"ok": False, "errors": ["missing result.json"], "warnings": []}

    try:
        meta = load_json(result_path)
    except Exception as exc:
        return {"ok": False, "errors": [f"invalid result.json: {exc}"], "warnings": []}

    for req in ("taskId", "schemaVersion", "toolVersions", "platform", "outputs"):
        if req not in meta:
            errors.append(f"result.json missing required field '{req}'")
    if meta.get("schemaVersion") != 1:
        errors.append(f"unsupported submission schemaVersion: {meta.get('schemaVersion')}")

    catalog = load_json(catalog_path)
    valid_tasks = {t["id"]: t for t in catalog.get("tasks", [])}
    task_id = meta.get("taskId")
    if task_id not in valid_tasks:
        errors.append(f"unknown taskId '{task_id}' (expected one of {sorted(valid_tasks)})")

    _check_identity_keys(meta, "", errors)
    errors.extend(scan_text_for_leaks(result_path.read_text(encoding="utf-8", errors="replace"), "result.json"))

    if task_id in valid_tasks:
        expected_blender = valid_tasks[task_id].get("expectedBlender")
        got_blender = (meta.get("toolVersions") or {}).get("blender")
        if expected_blender and got_blender and expected_blender not in str(got_blender):
            warnings.append(
                f"Blender version mismatch ({got_blender} vs {expected_blender}); keep under a separate versioned folder"
            )

    declared: set[str] = set()
    outputs = meta.get("outputs", [])
    if not isinstance(outputs, list):
        errors.append("result.json 'outputs' must be a list")
        outputs = []

    for item in outputs:
        rel = str(item.get("path", "")).replace("\\", "/")
        if not rel or rel.startswith("/") or ".." in Path(rel).parts:
            errors.append(f"invalid output path: {rel!r}")
            continue
        declared.add(rel)
        fpath = sub_dir / rel
        if not fpath.is_file():
            errors.append(f"declared output missing: {rel}")
            continue
        if fpath.stat().st_size == 0:
            errors.append(f"declared output is empty: {rel}")
            continue
        if fpath.suffix.lower() == ".png":
            for issue in validate_png(fpath):
                errors.append(f"{rel}: {issue}")
        elif fpath.suffix.lower() == ".json":
            try:
                load_json(fpath)
            except Exception as exc:
                errors.append(f"{rel}: invalid JSON ({exc})")
        want_hash = item.get("sha256")
        if want_hash:
            got_hash = sha256_file(fpath)
            if got_hash != want_hash:
                errors.append(f"{rel}: sha256 mismatch (declared {want_hash[:12]}, got {got_hash[:12]})")

    for required in valid_tasks.get(task_id, {}).get("expectedOutputs", []):
        if required not in declared:
            errors.append(f"required output not declared: {required}")

    for p in sub_dir.rglob("*"):
        if not p.is_file():
            continue
        rel = str(p.relative_to(sub_dir)).replace("\\", "/")
        if is_forbidden_path(rel):
            errors.append(f"forbidden file in submission: {rel}")
        if p.suffix.lower() in DISALLOWED_SUBMISSION_EXTS:
            errors.append(f"disallowed file type in submission: {rel}")
        if rel != "result.json" and is_text_file(p) and p.stat().st_size <= 2 * 1024 * 1024:
            errors.extend(scan_text_for_leaks(p.read_text(encoding="utf-8", errors="replace"), rel))
        if rel != "result.json" and rel not in declared:
            warnings.append(f"undeclared extra file in submission: {rel}")

    return {"ok": len(errors) == 0, "errors": errors, "warnings": warnings}


def cmd_tasks() -> int:
    catalog = load_json(CATALOG_PATH)
    for t in catalog.get("tasks", []):
        print(f"- {t['id']}: {t['title']}")
        print(f"  command: {t['command']}")
        print(f"  outputs: {', '.join(t['expectedOutputs'])}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Collaborator task & frame checker.")
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("tasks", help="List pre-reviewed collaborator tasks.")

    p_frames = sub.add_parser("frames", help="Check PNG/render sequence integrity and staleness.")
    p_frames.add_argument("directory", type=Path)
    p_frames.add_argument("--pattern", default="*.png")
    p_frames.add_argument("--expected-count", type=int, default=None)
    p_frames.add_argument("--dep-hash", default=None)
    p_frames.add_argument("--state", type=Path, default=None)

    p_ver = sub.add_parser("verify", help="Validate a collaborator submission directory.")
    p_ver.add_argument("submission_dir", type=Path)

    args = parser.parse_args()
    if args.cmd == "tasks":
        return cmd_tasks()
    if args.cmd == "frames":
        res = check_frames(args.directory, args.pattern, args.expected_count, args.dep_hash, args.state)
        print(json.dumps(res, ensure_ascii=False, indent=2))
        return 0 if res["ok"] else 1
    if args.cmd == "verify":
        res = verify_submission(args.submission_dir)
        print(json.dumps(res, ensure_ascii=False, indent=2))
        return 0 if res["ok"] else 1
    return 2


if __name__ == "__main__":
    sys.exit(main())
