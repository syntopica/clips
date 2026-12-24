"""Git in a synthetic test repository, stopping the test when it fails."""

import subprocess


def run_git(repository, *arguments):
    done = subprocess.run(
        ["git", "-C", str(repository), *arguments],
        check=True,
        capture_output=True,
        text=True,
    )
    return done.stdout.strip()
