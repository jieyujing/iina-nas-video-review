## Agent skills

### Issue tracker

Issues for this repo live in GitHub Issues; use the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the canonical labels `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, and `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

This is a single-context repo using root `CONTEXT.md` and `docs/adr/`. See `docs/agents/domain.md`.

## Single mainline development and release policy

`origin/main` is the authoritative integration and release baseline. Before any code change, fetch `origin` and confirm the local branch and remote history; start temporary feature or fix branches from the current `origin/main`, not an old release branch or a divergent local `main`.

Integrate completed changes back into `main` through a reviewed and validated merge or fast-forward before tagging and publishing a plugin release. Release tags must identify commits reachable from `origin/main`; never publish a new release from an unmerged, independent history. Keep previously published tags immutable. Do not force-push or rewrite published `main` history. After verifying the merged history and retained tags, remove redundant temporary branches. Before declaring delivery complete, confirm `main` and `origin/main` agree, the worktree is clean, and the release tag is an ancestor of `origin/main`. If the remote has diverged or integration is blocked, stop publication and report the blocker rather than creating another divergent release branch.

## Build and release requirement

Any change that adds a feature or fixes a bug must be packaged as an IINA plugin and released before the task is considered complete.

After the implementation and tests pass:

1. Build the plugin from `viewer-fork/` using the repository's documented build and packaging workflow.
2. Verify the generated `.iinaplgz` artifact and its packaged contents.
3. Create or update the corresponding GitHub Release and attach the plugin artifact.
4. Report the release tag, artifact name, and verification result in the handoff.

Source-only changes are not complete unless the user explicitly asks to defer packaging or release.

## Mandatory delivery and human IINA acceptance

For every completed code change, **commit, push, package the `.iinaplgz` plugin, and publish a GitHub Release** after automated validation. Do not stop at an uncommitted patch or a successful build. Verify the commit, pushed remote ref, archive contents, release tag, and uploaded asset before reporting completion. Never force-push or overwrite divergent remote history; resolve safely or report the blocker.

The user is the human IINA acceptance tester. The agent must provide precise, reproducible manual testing steps with expected results, including relevant normal and failure cases. Do not claim real IINA playback or multi-instance behavior was verified until the user actually reports the result. Distinguish automated test/build/release completion from pending human acceptance. If any push, package, or release operation is blocked, report its exact status rather than claiming completion.
