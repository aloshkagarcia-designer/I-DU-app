"""Copia los 45 MP4 a una carpeta lista para publicar (no van en el repo).

  python tools/export_videos.py --dest C:/Users/alosh/I-DU-app/public/videos

Luego publique esa carpeta en cualquier hosting estatico (Cloudflare R2,
Backblaze B2, S3, Firebase Storage) y ponga su URL base en
EXPO_PUBLIC_VIDEO_BASE_URL o en extra.videoBaseUrl de app.json.
"""
import argparse
import glob
import json
import os
import shutil

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--idu", default=r"C:/Users/alosh/I-DU/tutorials")
    ap.add_argument("--dest", default=os.path.join(ROOT, "public", "videos"))
    args = ap.parse_args()

    index_path = os.path.join(ROOT, "content", "tutorials.json")
    wanted = {t["file"] for t in json.load(open(index_path, encoding="utf-8"))["tutorials"]}

    os.makedirs(args.dest, exist_ok=True)
    copied = skipped = 0
    for src in sorted(glob.glob(os.path.join(args.idu, "*.mp4"))):
        name = os.path.basename(src)
        if name not in wanted:
            continue
        dst = os.path.join(args.dest, name)
        if os.path.exists(dst) and os.path.getsize(dst) == os.path.getsize(src):
            skipped += 1
            continue
        shutil.copy2(src, dst)
        copied += 1
    total = sum(os.path.getsize(os.path.join(args.dest, f))
                for f in os.listdir(args.dest) if f.endswith(".mp4"))
    print("copiados: %d | ya estaban: %d | total %.1f MB en %s"
          % (copied, skipped, total / 1e6, args.dest))
    faltan = wanted - set(os.listdir(args.dest))
    if faltan:
        print("FALTAN:", ", ".join(sorted(faltan)))


if __name__ == "__main__":
    main()
