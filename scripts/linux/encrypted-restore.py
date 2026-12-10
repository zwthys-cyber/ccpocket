#!/usr/bin/env python3
"""Decrypt into a NEW staging directory, never into the live home or workspace."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import tarfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--identity', required=True)
parser.add_argument('--archive', required=True)
parser.add_argument('--destination', required=True)
args = parser.parse_args()
os.umask(0o077)
root = Path(args.destination).absolute()
# Must not overwrite a live installation, even an existing empty directory.
root.mkdir(mode=0o700, parents=False, exist_ok=False)
root = root.resolve()
process = subprocess.Popen(['age', '--decrypt', '--identity', args.identity, args.archive], stdout=subprocess.PIPE)
try:
    with tarfile.open(fileobj=process.stdout, mode='r|gz') as archive:
        for member in archive:
            relative = Path(member.name)
            if relative.is_absolute() or '..' in relative.parts:
                raise ValueError('Unsafe archive member path')
            target = root / relative
            resolved = target.resolve()
            if resolved != root and root not in resolved.parents:
                raise ValueError('Archive member escapes destination')
            if member.isdir():
                target.mkdir(mode=0o700, parents=True, exist_ok=True)
            elif member.isfile():
                target.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
                # Exclusive creation also protects against duplicate archive entries.
                with archive.extractfile(member) as source, target.open('xb') as output:
                    shutil.copyfileobj(source, output)
                target.chmod(member.mode & 0o700)
            elif member.issym():
                # Only preserve links whose eventual destination stays in staging.
                link = Path(member.linkname)
                resolved_link = (target.parent / link).resolve()
                if link.is_absolute() or (resolved_link != root and root not in resolved_link.parents):
                    raise ValueError('Archive contains an external symlink; restore it manually after review')
                target.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
                target.symlink_to(link)
            else:
                raise ValueError('Unsupported archive entry (device, FIFO or hard link)')
    process.stdout.close()
    if process.wait() != 0:
        raise RuntimeError('age authentication/decryption failed')
except BaseException:
    process.kill()
    process.wait()
    # Leave staging for inspection. Never present a partial restore as successful.
    raise
print('Restore complete in staging. Verify history and configuration before moving data into place.')
