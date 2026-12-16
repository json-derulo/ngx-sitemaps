# Releasing

Configure the npm trusted publisher for `ngx-sitemaps` to use the GitHub Actions workflow `release.yml` in `json-derulo/ngx-sitemaps`.

In GitHub Actions, dispatch **Release** from `main` with `patch`, `minor`, `major`, or an exact stable version higher than the latest stable Git tag. The workflow runs the checks, publishes the built package with provenance, and creates the matching GitHub tag and release. It sets the release version in the built package only.

If npm publishing succeeds and GitHub release creation fails, rerun the workflow while the same commit is still at the tip of `main`. The workflow will reuse the published version if its tarball matches.
