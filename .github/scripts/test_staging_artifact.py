#!/usr/bin/env python3
"""Focused standard-library tests for the Staging artifact trust boundary."""

from __future__ import annotations

import argparse
import json
import tempfile
import unittest
from pathlib import Path

import staging_artifact


HEAD_SHA = "1" * 40
BASE_SHA = "2" * 40
COMMIT_SHA = "3" * 40
TREE_SHA = "4" * 40
WORKFLOW_PATH = ".github/workflows/smoke-test.yml"


def provenance_fixture() -> tuple[dict, dict, dict, list, dict]:
    metadata = {
        "source_repository": "nekoshiba-trio/honeycat-arcade",
        "pull_request_number": 123,
        "source_head_sha": HEAD_SHA,
        "source_base_sha": BASE_SHA,
        "tested_commit_sha": COMMIT_SHA,
        "tested_tree_sha": TREE_SHA,
        "workflow_run_id": 10,
        "workflow_run_attempt": 1,
        "pull_request_url": (
            "https://github.com/nekoshiba-trio/honeycat-arcade/pull/123"
        ),
        "artifact_content_sha256": "a" * 64,
    }
    pr = {
        "number": 123,
        "state": "open",
        "html_url": metadata["pull_request_url"],
        "merge_commit_sha": COMMIT_SHA,
        "head": {
            "repo": {"full_name": "nekoshiba-trio/honeycat-arcade"},
            "sha": HEAD_SHA,
        },
        "base": {
            "repo": {"full_name": "nekoshiba-trio/honeycat-arcade"},
            "ref": "main",
            "sha": BASE_SHA,
        },
    }
    run = {
        "id": 10,
        "run_attempt": 1,
        "event": "pull_request_target",
        "conclusion": "success",
        "workflow_path": WORKFLOW_PATH,
    }
    commit = {
        "sha": COMMIT_SHA,
        "commit": {"tree": {"sha": TREE_SHA}},
        "parents": [{"sha": BASE_SHA}, {"sha": HEAD_SHA}],
    }
    return metadata, run, pr, [pr], commit


class StagingArtifactTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary_directory = tempfile.TemporaryDirectory()
        self.root = Path(self.temporary_directory.name)
        self.source = self.root / "source"
        self.source.mkdir()
        (self.source / "index.html").write_text("<html>preview</html>", encoding="utf-8")
        (self.source / "assets").mkdir()
        (self.source / "assets" / "app.css").write_text("body {}", encoding="utf-8")
        (self.source / "README.md").write_text("source docs", encoding="utf-8")
        (self.source / ".github" / "workflows").mkdir(parents=True)
        (self.source / ".github" / "workflows" / "deploy.yml").write_text(
            "untrusted workflow", encoding="utf-8"
        )
        (self.source / staging_artifact.PRODUCTION_VERIFICATION_FILE).write_text(
            "production verification", encoding="utf-8"
        )
        self.prepared = self.root / "prepared"
        self.artifact = self.root / "artifact"

    def tearDown(self) -> None:
        self.temporary_directory.cleanup()

    def make_artifact(self, run_id: int = 10) -> Path:
        staging_artifact._prepare(self.source, self.prepared)
        arguments = argparse.Namespace(
            site=str(self.prepared),
            output=str(self.artifact),
            source_repository="nekoshiba-trio/honeycat-arcade",
            pull_request_number=123,
            source_head_sha=HEAD_SHA,
            source_base_sha=BASE_SHA,
            tested_commit_sha=COMMIT_SHA,
            tested_tree_sha=TREE_SHA,
            workflow_run_id=run_id,
            workflow_run_attempt=1,
            pull_request_url=(
                "https://github.com/nekoshiba-trio/honeycat-arcade/pull/123"
            ),
        )
        staging_artifact._package(arguments)
        return self.artifact

    def test_prepare_excludes_workflows_and_production_verification(self) -> None:
        staging_artifact._prepare(self.source, self.prepared)
        self.assertFalse((self.prepared / ".github").exists())
        self.assertFalse(
            (self.prepared / staging_artifact.PRODUCTION_VERIFICATION_FILE).exists()
        )
        self.assertTrue((self.prepared / "index.html").is_file())

    def test_prepare_rejects_symlinked_site_files(self) -> None:
        (self.source / "outside-link").symlink_to(self.root / "outside")
        with self.assertRaises(staging_artifact.ArtifactError):
            staging_artifact._prepare(self.source, self.prepared)

    def test_pr_provenance_requires_one_current_pr_and_exact_merge_tree(self) -> None:
        metadata, run, pr, candidates, commit = provenance_fixture()
        result = staging_artifact.validate_pr_provenance(
            metadata, run, pr, candidates, commit, WORKFLOW_PATH
        )
        self.assertEqual(result["status"], "deploy")
        self.assertEqual(result["tested_tree_sha"], TREE_SHA)

        closed_pr = {**pr, "state": "closed"}
        self.assertEqual(
            staging_artifact.validate_pr_provenance(
                metadata, run, closed_pr, candidates, commit, WORKFLOW_PATH
            )["status"],
            "skip",
        )
        changed_head = {**pr, "head": {**pr["head"], "sha": "5" * 40}}
        self.assertEqual(
            staging_artifact.validate_pr_provenance(
                metadata, run, changed_head, candidates, commit, WORKFLOW_PATH
            )["status"],
            "skip",
        )
        changed_base = {**pr, "base": {**pr["base"], "sha": "6" * 40}}
        self.assertEqual(
            staging_artifact.validate_pr_provenance(
                metadata, run, changed_base, candidates, commit, WORKFLOW_PATH
            )["status"],
            "skip",
        )
        self.assertEqual(
            staging_artifact.validate_pr_provenance(
                metadata, run, pr, [pr, {**pr, "number": 124}], commit, WORKFLOW_PATH
            )["status"],
            "skip",
        )
        changed_tree = {**commit, "commit": {"tree": {"sha": "7" * 40}}}
        self.assertEqual(
            staging_artifact.validate_pr_provenance(
                metadata, run, pr, candidates, changed_tree, WORKFLOW_PATH
            )["status"],
            "skip",
        )
        fork_metadata = {
            **metadata,
            "source_repository": "someone/fork",
            "pull_request_url": metadata["pull_request_url"],
        }
        fork_pr = {
            **pr,
            "head": {
                **pr["head"],
                "repo": {"full_name": "someone/fork"},
            },
        }
        self.assertEqual(
            staging_artifact.validate_pr_provenance(
                fork_metadata, run, fork_pr, [fork_pr], commit, WORKFLOW_PATH
            )["reason"],
            "Fork PR artifacts are test-only and cannot be published.",
        )

    def test_pr_provenance_rejects_wrong_run_identity(self) -> None:
        metadata, run, pr, candidates, commit = provenance_fixture()
        wrong_attempt = {**run, "run_attempt": 2}
        with self.assertRaises(staging_artifact.ArtifactError):
            staging_artifact.validate_pr_provenance(
                metadata, wrong_attempt, pr, candidates, commit, WORKFLOW_PATH
            )

    def test_verifier_rejects_tampered_content_and_traversal(self) -> None:
        self.make_artifact()
        (self.artifact / "site" / "index.html").write_text("changed", encoding="utf-8")
        with self.assertRaises(staging_artifact.ArtifactError):
            staging_artifact._read_and_verify_artifact(self.artifact, 10)

        manifest_path = self.artifact / staging_artifact.MANIFEST_NAME
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        manifest["files"][0]["path"] = "../outside"
        manifest_path.write_text(json.dumps(manifest), encoding="utf-8")
        with self.assertRaises(staging_artifact.ArtifactError):
            staging_artifact._read_and_verify_artifact(self.artifact, 10)

    def test_sync_preserves_staging_workflows_and_rejects_older_runs(self) -> None:
        self.make_artifact(run_id=10)
        target = self.root / "staging"
        (target / ".github" / "workflows").mkdir(parents=True)
        (target / ".github" / "workflows" / "staging-pages.yml").write_text(
            "staging-owned workflow", encoding="utf-8"
        )
        (target / ".nojekyll").write_text("", encoding="utf-8")
        (target / "README.md").write_text("staging-owned docs", encoding="utf-8")
        (target / staging_artifact.PRODUCTION_VERIFICATION_FILE).write_text(
            "old production verification", encoding="utf-8"
        )

        result = staging_artifact.sync_artifact(self.artifact, target)
        self.assertEqual(result["status"], "published")
        self.assertEqual(
            (target / ".github" / "workflows" / "staging-pages.yml").read_text(
                encoding="utf-8"
            ),
            "staging-owned workflow",
        )
        self.assertTrue((target / ".nojekyll").is_file())
        self.assertEqual(
            (target / "README.md").read_text(encoding="utf-8"),
            "staging-owned docs",
        )
        self.assertFalse(
            (target / staging_artifact.PRODUCTION_VERIFICATION_FILE).exists()
        )

        older_artifact = self.root / "older-artifact"
        older_prepared = self.root / "older-prepared"
        staging_artifact._prepare(self.source, older_prepared)
        arguments = argparse.Namespace(
            site=str(older_prepared),
            output=str(older_artifact),
            source_repository="nekoshiba-trio/honeycat-arcade",
            pull_request_number=123,
            source_head_sha=HEAD_SHA,
            source_base_sha=BASE_SHA,
            tested_commit_sha=COMMIT_SHA,
            tested_tree_sha=TREE_SHA,
            workflow_run_id=9,
            workflow_run_attempt=1,
            pull_request_url=(
                "https://github.com/nekoshiba-trio/honeycat-arcade/pull/123"
            ),
        )
        staging_artifact._package(arguments)
        old_result = staging_artifact.sync_artifact(older_artifact, target)
        self.assertEqual(old_result["status"], "superseded")
        self.assertEqual(
            (target / "index.html").read_text(encoding="utf-8"),
            "<html>preview</html>",
        )


class WorkflowSecurityTests(unittest.TestCase):
    def test_pr_workflow_runs_only_trusted_drivers_without_staging_secrets(self) -> None:
        workflow = (
            Path(__file__).resolve().parents[1] / "workflows" / "smoke-test.yml"
        ).read_text(encoding="utf-8")
        self.assertIn("pull_request_target:", workflow)
        self.assertIn("refs/pull/{0}/merge", workflow)
        self.assertIn("trusted/.github/scripts/smoke_test.py", workflow)
        self.assertIn("trusted/.github/scripts/generate_seo_pages.py", workflow)
        self.assertIn("HONEYCAT_TRUSTED_REPO_ROOT", workflow)
        self.assertNotIn("STAGING_REPO_TOKEN", workflow)
        self.assertEqual(workflow.count("persist-credentials: false"), 2)
        self.assertNotIn("python3 source/.github/scripts/", workflow)

    def test_publisher_binds_artifact_to_api_and_protects_staging_workflows(self) -> None:
        workflow = (
            Path(__file__).resolve().parents[1]
            / "workflows"
            / "deploy-staging-pr.yml"
        ).read_text(encoding="utf-8")
        helper = Path(__file__).with_name("staging_artifact.py").read_text(
            encoding="utf-8"
        )
        self.assertIn("workflow_run:", workflow)
        self.assertIn("listWorkflowRunArtifacts", workflow)
        self.assertIn("validate-pr", workflow)
        self.assertNotIn("workflow_run.pull_requests[0]", workflow)
        self.assertIn("STAGING_REPO_TOKEN", workflow)
        self.assertIn('".github/workflows/smoke-test.yml"', helper)
        self.assertIn('".github"', helper)
        self.assertIn("workflow_run_id", helper)
        self.assertIn("artifact_content_sha256", helper)
        self.assertIn("staging-pr-sync", workflow)


if __name__ == "__main__":
    unittest.main()
