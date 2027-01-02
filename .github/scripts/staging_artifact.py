#!/usr/bin/env python3
"""Prepare, verify, and safely synchronize a Staging preview artifact."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import stat
import sys
import tempfile
from pathlib import Path, PurePosixPath
from typing import Any


METADATA_NAME = "metadata.json"
MANIFEST_NAME = "manifest.json"
DEPLOYMENT_MARKER = ".staging-deployment.json"
PRODUCTION_VERIFICATION_FILE = "googlec984ac85ad85e73f.html"
EXCLUDED_DIRECTORIES = {".git", ".github"}
MANAGED_ROOTS = {
    "assets",
    "css",
    "games",
    "index.html",
    "js",
    "manifest.json",
    "sitemap.xml",
    "suggestion.html",
    "sw.js",
}
MAX_FILES = 100_000
MAX_TOTAL_BYTES = 512 * 1024 * 1024
SHA_PATTERN = re.compile(r"^(?:[0-9a-f]{40}|[0-9a-f]{64})$")


class ArtifactError(ValueError):
    """Raised when an artifact or target tree fails closed validation."""


def _require_directory(path: Path, label: str) -> Path:
    if path.is_symlink() or not path.is_dir():
        raise ArtifactError(f"{label} must be a real directory")
    return path.resolve()


def _safe_relative_path(raw_path: Any) -> PurePosixPath:
    if not isinstance(raw_path, str) or not raw_path:
        raise ArtifactError("Artifact contains an invalid file path")
    path = PurePosixPath(raw_path)
    if (
        path.is_absolute()
        or path.as_posix() != raw_path
        or "\\" in raw_path
        or ":" in path.parts[0]
        or any(ord(character) < 32 for character in raw_path)
        or any(part in {"", ".", ".."} for part in path.parts)
        or any(part in EXCLUDED_DIRECTORIES for part in path.parts)
    ):
        raise ArtifactError("Artifact contains an unsafe file path")
    return path


def _iter_regular_files(root: Path) -> list[tuple[str, Path, int]]:
    files: list[tuple[str, Path, int]] = []
    total_bytes = 0
    for current, directories, filenames in os.walk(root, followlinks=False):
        current_path = Path(current)
        directories[:] = sorted(
            name for name in directories if name not in EXCLUDED_DIRECTORIES
        )
        for name in directories:
            path = current_path / name
            if path.is_symlink() or not path.is_dir():
                raise ArtifactError("Site contains a symbolic link or special directory")
        for name in sorted(filenames):
            path = current_path / name
            relative = path.relative_to(root).as_posix()
            raw_parts = PurePosixPath(relative).parts
            if any(part in EXCLUDED_DIRECTORIES for part in raw_parts):
                continue
            safe_path = _safe_relative_path(relative)
            if relative == PRODUCTION_VERIFICATION_FILE:
                continue
            mode = path.lstat().st_mode
            if not stat.S_ISREG(mode):
                raise ArtifactError("Site contains a symbolic link or special file")
            size = path.stat().st_size
            total_bytes += size
            if total_bytes > MAX_TOTAL_BYTES:
                raise ArtifactError("Site exceeds the supported artifact size")
            files.append((relative, path, size))
            if len(files) > MAX_FILES:
                raise ArtifactError("Site contains too many files")
    return files


def _copy_site(source: Path, destination: Path) -> None:
    source = _require_directory(source, "Source site")
    if destination.exists() or destination.is_symlink():
        raise ArtifactError("Destination already exists")
    destination.mkdir(parents=True)

    for relative, source_file, _ in _iter_regular_files(source):
        relative_path = _safe_relative_path(relative)
        target = destination.joinpath(*relative_path.parts)
        target.parent.mkdir(parents=True, exist_ok=True)
        if target.is_symlink():
            raise ArtifactError("Destination contains a symbolic link")
        with source_file.open("rb") as source_stream, target.open("xb") as target_stream:
            shutil.copyfileobj(source_stream, target_stream)


def _sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as file_stream:
        for chunk in iter(lambda: file_stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def _manifest_for(site: Path) -> dict[str, Any]:
    files = [
        {
            "path": relative,
            "sha256": _sha256_file(path),
            "size": size,
        }
        for relative, path, size in _iter_regular_files(site)
    ]
    files.sort(key=lambda item: item["path"])
    return {"version": 1, "files": files}


def _canonical_json(value: Any) -> bytes:
    return (
        json.dumps(
            value,
            ensure_ascii=False,
            sort_keys=True,
            separators=(",", ":"),
        )
        + "\n"
    ).encode("utf-8")


def _validate_metadata(metadata: Any) -> dict[str, Any]:
    if not isinstance(metadata, dict):
        raise ArtifactError("Artifact metadata must be a JSON object")
    required_strings = (
        "source_repository",
        "source_head_sha",
        "source_base_sha",
        "tested_commit_sha",
        "tested_tree_sha",
        "pull_request_url",
        "artifact_content_sha256",
    )
    for key in required_strings:
        if not isinstance(metadata.get(key), str) or not metadata[key]:
            raise ArtifactError(f"Artifact metadata is missing {key}")
    if not re.fullmatch(
        r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+",
        metadata["source_repository"],
    ):
        raise ArtifactError("Artifact metadata has an invalid source repository")
    for key in (
        "source_head_sha",
        "source_base_sha",
        "tested_commit_sha",
        "tested_tree_sha",
    ):
        if not SHA_PATTERN.fullmatch(metadata[key]):
            raise ArtifactError(f"Artifact metadata has an invalid {key}")
    if not re.fullmatch(r"[0-9a-f]{64}", metadata["artifact_content_sha256"]):
        raise ArtifactError("Artifact metadata has an invalid content digest")
    if (
        isinstance(metadata.get("pull_request_number"), bool)
        or not isinstance(metadata.get("pull_request_number"), int)
        or metadata["pull_request_number"] <= 0
    ):
        raise ArtifactError("Artifact metadata has an invalid pull request number")
    if (
        isinstance(metadata.get("workflow_run_id"), bool)
        or not isinstance(metadata.get("workflow_run_id"), int)
        or metadata["workflow_run_id"] <= 0
    ):
        raise ArtifactError("Artifact metadata has an invalid workflow run ID")
    if (
        isinstance(metadata.get("workflow_run_attempt"), bool)
        or not isinstance(metadata.get("workflow_run_attempt"), int)
        or metadata["workflow_run_attempt"] <= 0
    ):
        raise ArtifactError("Artifact metadata has an invalid workflow run attempt")
    expected_url = (
        "https://github.com/nekoshiba-trio/honeycat-arcade/pull/"
        f"{metadata['pull_request_number']}"
    )
    if metadata["pull_request_url"] != expected_url:
        raise ArtifactError("Artifact metadata has an invalid pull request URL")
    return metadata


def _read_and_verify_artifact(
    artifact_root: Path,
    expected_run_id: int | None = None,
    expected_repository: str | None = None,
) -> tuple[dict[str, Any], dict[str, Any], Path]:
    artifact_root = _require_directory(artifact_root, "Artifact")
    expected_names = {METADATA_NAME, MANIFEST_NAME, "site"}
    actual_names = {entry.name for entry in artifact_root.iterdir()}
    if actual_names != expected_names:
        raise ArtifactError("Artifact contains unexpected or missing top-level entries")

    metadata_path = artifact_root / METADATA_NAME
    manifest_path = artifact_root / MANIFEST_NAME
    site = _require_directory(artifact_root / "site", "Artifact site")
    if metadata_path.is_symlink() or manifest_path.is_symlink():
        raise ArtifactError("Artifact metadata files cannot be symbolic links")
    try:
        metadata = _validate_metadata(
            json.loads(metadata_path.read_text(encoding="utf-8"))
        )
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as error:
        raise ArtifactError("Artifact metadata or manifest is unreadable") from error

    if expected_run_id is not None and metadata["workflow_run_id"] != expected_run_id:
        raise ArtifactError("Artifact was produced by a different workflow run")
    if (
        expected_repository is not None
        and metadata["source_repository"] != expected_repository
    ):
        raise ArtifactError("Artifact was produced by a different repository")
    if not isinstance(manifest, dict) or manifest.get("version") != 1:
        raise ArtifactError("Artifact manifest version is unsupported")
    entries = manifest.get("files")
    if not isinstance(entries, list):
        raise ArtifactError("Artifact manifest has no file list")

    declared: dict[str, tuple[str, int]] = {}
    for entry in entries:
        if not isinstance(entry, dict):
            raise ArtifactError("Artifact manifest contains an invalid entry")
        relative = _safe_relative_path(entry.get("path")).as_posix()
        digest = entry.get("sha256")
        size = entry.get("size")
        if (
            not isinstance(digest, str)
            or not re.fullmatch(r"[0-9a-f]{64}", digest)
            or isinstance(size, bool)
            or not isinstance(size, int)
            or size < 0
            or relative in declared
        ):
            raise ArtifactError("Artifact manifest contains invalid file metadata")
        declared[relative] = (digest, size)

    actual = {
        relative: ( _sha256_file(path), size)
        for relative, path, size in _iter_regular_files(site)
    }
    if actual != declared:
        raise ArtifactError("Artifact files do not match the SHA-256 manifest")
    manifest_digest = hashlib.sha256(_canonical_json(manifest)).hexdigest()
    if metadata["artifact_content_sha256"] != manifest_digest:
        raise ArtifactError("Artifact content digest does not match its manifest")
    return metadata, manifest, site


def validate_pr_provenance(
    metadata: dict[str, Any],
    run: dict[str, Any],
    pull_request: dict[str, Any] | None,
    open_pull_requests: list[dict[str, Any]],
    tested_commit: dict[str, Any] | None,
    workflow_path: str,
) -> dict[str, Any]:
    metadata = _validate_metadata(metadata)
    if (
        run.get("event") != "pull_request_target"
        or run.get("conclusion") != "success"
        or run.get("workflow_path") != ".github/workflows/smoke-test.yml"
        or workflow_path != ".github/workflows/smoke-test.yml"
        or run.get("id") != metadata["workflow_run_id"]
        or run.get("run_attempt") != metadata["workflow_run_attempt"]
    ):
        raise ArtifactError("Workflow run provenance does not match the artifact")

    def skip(reason: str) -> dict[str, Any]:
        return {"status": "skip", "reason": reason}

    if pull_request is None or pull_request.get("state") != "open":
        return skip("The source PR is no longer open.")
    head = pull_request.get("head") or {}
    base = pull_request.get("base") or {}
    if (
        pull_request.get("number") != metadata["pull_request_number"]
        or pull_request.get("html_url") != metadata["pull_request_url"]
        or (head.get("repo") or {}).get("full_name") != metadata["source_repository"]
        or head.get("sha") != metadata["source_head_sha"]
        or base.get("sha") != metadata["source_base_sha"]
        or base.get("ref") != "main"
        or (base.get("repo") or {}).get("full_name")
        != "nekoshiba-trio/honeycat-arcade"
    ):
        return skip("The PR head, base, repository, or URL changed after testing.")

    candidates = [
        item
        for item in open_pull_requests
        if (item.get("base") or {}).get("ref") == "main"
        and (item.get("base") or {}).get("sha") == metadata["source_base_sha"]
        and ((item.get("head") or {}).get("repo") or {}).get("full_name")
        == metadata["source_repository"]
        and (item.get("head") or {}).get("sha") == metadata["source_head_sha"]
    ]
    if len(candidates) != 1:
        return skip(
            "No current open PR uniquely matches the tested head and base."
            if not candidates
            else "More than one open PR matches the tested head and base."
        )
    if candidates[0].get("number") != metadata["pull_request_number"]:
        return skip("The artifact does not identify the unique matching PR.")
    if pull_request.get("merge_commit_sha") != metadata["tested_commit_sha"]:
        return skip("The tested merge commit is no longer the PR's current merge ref.")
    if tested_commit is None:
        return skip("The tested merge commit is unavailable from GitHub.")
    parents = [parent.get("sha") for parent in tested_commit.get("parents", [])]
    if (
        tested_commit.get("sha") != metadata["tested_commit_sha"]
        or (tested_commit.get("commit") or {}).get("tree", {}).get("sha")
        != metadata["tested_tree_sha"]
        or parents != [metadata["source_base_sha"], metadata["source_head_sha"]]
    ):
        return skip("The tested commit or Git tree does not match the live PR.")
    if metadata["source_repository"] != "nekoshiba-trio/honeycat-arcade":
        return skip("Fork PR artifacts are test-only and cannot be published.")
    return {
        "status": "deploy",
        "pull_request_number": metadata["pull_request_number"],
        "source_head_sha": metadata["source_head_sha"],
        "source_base_sha": metadata["source_base_sha"],
        "tested_commit_sha": metadata["tested_commit_sha"],
        "tested_tree_sha": metadata["tested_tree_sha"],
        "workflow_run_id": metadata["workflow_run_id"],
        "workflow_run_attempt": metadata["workflow_run_attempt"],
    }


def _safe_remove_tree(path: Path) -> None:
    if path.is_symlink():
        raise ArtifactError("Managed Staging path is a symbolic link")
    if not path.exists():
        return
    if path.is_dir():
        for _, _, _ in _iter_regular_files(path):
            pass
        shutil.rmtree(path)
    elif path.is_file():
        path.unlink()
    else:
        raise ArtifactError("Managed Staging path is not a regular file or directory")


def _managed_content_manifest(root: Path) -> dict[str, tuple[str, int]]:
    result: dict[str, tuple[str, int]] = {}
    for managed_name in MANAGED_ROOTS:
        path = root / managed_name
        if not path.exists():
            continue
        if path.is_symlink():
            raise ArtifactError("Managed Staging path is a symbolic link")
        if path.is_file():
            result[managed_name] = (_sha256_file(path), path.stat().st_size)
        elif path.is_dir():
            for relative, file_path, size in _iter_regular_files(path):
                result[f"{managed_name}/{relative}"] = (
                    _sha256_file(file_path),
                    size,
                )
        else:
            raise ArtifactError("Managed Staging path is not a regular file or directory")
    return result


def sync_artifact(artifact_root: Path, target_root: Path) -> dict[str, Any]:
    metadata, _, site = _read_and_verify_artifact(artifact_root)
    target_root = _require_directory(target_root, "Staging checkout")
    marker = target_root / DEPLOYMENT_MARKER
    if marker.is_symlink():
        raise ArtifactError("Staging deployment marker is a symbolic link")
    previous_metadata: dict[str, Any] | None = None
    if marker.exists():
        try:
            previous_metadata = json.loads(marker.read_text(encoding="utf-8"))
        except (OSError, UnicodeError, json.JSONDecodeError) as error:
            raise ArtifactError("Existing Staging deployment marker is invalid") from error
        if (
            not isinstance(previous_metadata, dict)
            or isinstance(previous_metadata.get("workflow_run_id"), bool)
            or not isinstance(previous_metadata.get("workflow_run_id"), int)
            or isinstance(previous_metadata.get("workflow_run_attempt", 1), bool)
            or not isinstance(previous_metadata.get("workflow_run_attempt", 1), int)
            or previous_metadata.get("workflow_run_attempt", 1) <= 0
        ):
            raise ArtifactError("Existing Staging deployment marker is invalid")
        previous_version = (
            previous_metadata["workflow_run_id"],
            previous_metadata.get("workflow_run_attempt", 1),
        )
        current_version = (
            metadata["workflow_run_id"],
            metadata["workflow_run_attempt"],
        )
        if previous_version > current_version:
            return {
                "status": "superseded",
                "workflow_run_id": previous_version[0],
                "workflow_run_attempt": previous_version[1],
            }
        if previous_version == current_version:
            expected = {
                relative: (digest, size)
                for root in MANAGED_ROOTS
                for relative, digest, size in _manifest_under(site, root)
            }
            if (
                previous_metadata.get("artifact_content_sha256")
                == metadata["artifact_content_sha256"]
                and _managed_content_manifest(target_root) == expected
            ):
                return {
                    "status": "already-published",
                    "workflow_run_id": current_version[0],
                    "workflow_run_attempt": current_version[1],
                }
            raise ArtifactError("Staging content for this workflow run has drifted")

    for managed_name in MANAGED_ROOTS:
        _safe_remove_tree(target_root / managed_name)
        source = site / managed_name
        if not source.exists():
            continue
        if source.is_symlink():
            raise ArtifactError("Artifact contains a symbolic link")
        if source.is_file():
            shutil.copyfile(source, target_root / managed_name)
        elif source.is_dir():
            shutil.copytree(source, target_root / managed_name)
        else:
            raise ArtifactError("Artifact contains a non-regular managed path")

    verification_file = target_root / PRODUCTION_VERIFICATION_FILE
    if verification_file.is_symlink():
        verification_file.unlink()
    elif verification_file.exists():
        if not verification_file.is_file():
            raise ArtifactError("Production verification path is not a regular file")
        verification_file.unlink()

    marker_payload = _canonical_json(metadata)
    descriptor, temporary_name = tempfile.mkstemp(
        prefix=".staging-deployment-",
        dir=target_root,
    )
    try:
        with os.fdopen(descriptor, "wb") as stream:
            stream.write(marker_payload)
        os.replace(temporary_name, marker)
    finally:
        if os.path.exists(temporary_name):
            os.unlink(temporary_name)
    return {
        "status": "published",
        "workflow_run_id": metadata["workflow_run_id"],
        "pull_request_number": metadata["pull_request_number"],
    }


def _manifest_under(site: Path, root_name: str) -> list[tuple[str, str, int]]:
    root = site / root_name
    if not root.exists():
        return []
    if root.is_symlink():
        raise ArtifactError("Artifact contains a symbolic link")
    if root.is_file():
        return [(root_name, _sha256_file(root), root.stat().st_size)]
    if not root.is_dir():
        raise ArtifactError("Artifact contains a non-regular managed path")
    return [
        (f"{root_name}/{relative}", _sha256_file(path), size)
        for relative, path, size in _iter_regular_files(root)
    ]


def _prepare(source: Path, destination: Path) -> None:
    source = _require_directory(source, "Source site")
    destination_parent = destination.parent.resolve()
    if destination_parent == source or source in destination_parent.parents:
        raise ArtifactError("Prepared site must be outside the source tree")
    _copy_site(source, destination)


def _package(args: argparse.Namespace) -> None:
    source = _require_directory(Path(args.site), "Prepared Staging site")
    output = Path(args.output)
    if output.exists() or output.is_symlink():
        raise ArtifactError("Artifact output already exists")
    output.mkdir(parents=True)
    site = output / "site"
    _copy_site(source, site)
    manifest = _manifest_for(site)
    metadata = _validate_metadata(
        {
            "source_repository": args.source_repository,
            "pull_request_number": args.pull_request_number,
            "source_head_sha": args.source_head_sha,
            "source_base_sha": args.source_base_sha,
            "tested_commit_sha": args.tested_commit_sha,
            "tested_tree_sha": args.tested_tree_sha,
            "workflow_run_id": args.workflow_run_id,
            "workflow_run_attempt": args.workflow_run_attempt,
            "pull_request_url": args.pull_request_url,
            "artifact_content_sha256": hashlib.sha256(
                _canonical_json(manifest)
            ).hexdigest(),
        }
    )
    (output / MANIFEST_NAME).write_bytes(_canonical_json(manifest))
    (output / METADATA_NAME).write_bytes(_canonical_json(metadata))
    _read_and_verify_artifact(output, args.workflow_run_id, args.source_repository)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    prepare = commands.add_parser("prepare")
    prepare.add_argument("--source", required=True)
    prepare.add_argument("--destination", required=True)
    package = commands.add_parser("package")
    package.add_argument("--site", required=True)
    package.add_argument("--output", required=True)
    package.add_argument("--source-repository", required=True)
    package.add_argument("--pull-request-number", required=True, type=int)
    package.add_argument("--source-head-sha", required=True)
    package.add_argument("--source-base-sha", required=True)
    package.add_argument("--tested-commit-sha", required=True)
    package.add_argument("--tested-tree-sha", required=True)
    package.add_argument("--workflow-run-id", required=True, type=int)
    package.add_argument("--workflow-run-attempt", required=True, type=int)
    package.add_argument("--pull-request-url", required=True)
    verify = commands.add_parser("verify")
    verify.add_argument("--artifact", required=True)
    verify.add_argument("--expected-run-id", required=True, type=int)
    verify.add_argument("--expected-run-attempt", required=True, type=int)
    verify.add_argument("--expected-repository")
    validate_pr = commands.add_parser("validate-pr")
    validate_pr.add_argument("--metadata", required=True)
    validate_pr.add_argument("--state", required=True)
    sync = commands.add_parser("sync")
    sync.add_argument("--artifact", required=True)
    sync.add_argument("--target", required=True)
    args = parser.parse_args()

    try:
        if args.command == "prepare":
            _prepare(Path(args.source), Path(args.destination))
        elif args.command == "package":
            _package(args)
        elif args.command == "verify":
            metadata, manifest, _ = _read_and_verify_artifact(
                Path(args.artifact),
                args.expected_run_id,
                args.expected_repository,
            )
            if metadata["workflow_run_attempt"] != args.expected_run_attempt:
                raise ArtifactError("Artifact was produced by a different workflow run attempt")
            print(
                json.dumps(
                    {
                        "status": "verified",
                        "metadata": metadata,
                        "file_count": len(manifest["files"]),
                    },
                    ensure_ascii=False,
                )
            )
        elif args.command == "validate-pr":
            metadata = _validate_metadata(
                json.loads(Path(args.metadata).read_text(encoding="utf-8"))
            )
            state = json.loads(Path(args.state).read_text(encoding="utf-8"))
            result = validate_pr_provenance(
                metadata,
                state["run"],
                state["pull_request"],
                state["open_pull_requests"],
                state["tested_commit"],
                state["workflow_path"],
            )
            print(json.dumps(result, ensure_ascii=False))
        else:
            print(json.dumps(sync_artifact(Path(args.artifact), Path(args.target))))
        return 0
    except (ArtifactError, OSError) as error:
        print(f"Staging artifact rejected: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
