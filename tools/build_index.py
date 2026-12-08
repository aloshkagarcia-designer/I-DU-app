"""Genera content/tutorials.json a partir de los archivos reales de I-DU.

Lee:
  <IDU>/tutorials/T0xx_*.mp4   -> video final, duracion real (ffprobe)
  <IDU>/t0xx/render/p*.mp4     -> partes del render, para los cortes reales
  <IDU>/t0xx/narration/*.mp3   -> cuantos pasos narro el tutorial
  tools/topics.json            -> app, categoria y frases de busqueda

No inventa tiempos: si un tutorial no tiene partes de render, se publica sin
capitulos y el buscador lo abre desde el inicio.

Uso:  python tools/build_index.py [--idu C:/Users/alosh/I-DU]
"""
import argparse
import glob
import json
import os
import re
import subprocess
import sys
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def ffprobe_duration(path):
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "csv=p=0", path],
            capture_output=True, text=True, timeout=60).stdout.strip()
        return round(float(out), 3)
    except Exception:
        return None


def strip_accents(s):
    return "".join(c for c in unicodedata.normalize("NFD", s)
                   if unicodedata.category(c) != "Mn")


def humanize(stem):
    # "T032_Menu_de_un_restaurante" -> "Menu de un restaurante"
    title = stem.split("_", 1)[1].replace("_", " ") if "_" in stem else stem
    return title[0].upper() + title[1:]


# Acentos que el nombre de archivo perdio. Solo correccion ortografica.
TITLE_FIXES = {
    "Menu de un restaurante": "Menú de un restaurante",
    "Hacer el texto mas grande": "Hacer el texto más grande",
    "Ver el espacio del iPhone": "Ver el espacio del iPhone",
    "Quien ve tu informacion": "Quién ve tu información",
    "Ayudas para oir mejor": "Ayudas para oír mejor",
    "Usar la Lupa": "Usar la Lupa",
    "Ver un lugar en Maps": "Ver un lugar en Maps",
}


def part_files(idu, tid):
    folder = os.path.join(idu, "pilot" if tid == "T001" else "t" + tid[1:])
    for sub in ("render", "output"):
        parts = sorted(glob.glob(os.path.join(folder, sub, "p*.mp4")))
        parts = [p for p in parts if re.match(r"^p\d+\.mp4$", os.path.basename(p))]
        if parts:
            return folder, parts
    return folder, []


def narration_count(folder):
    files = glob.glob(os.path.join(folder, "narration", "*step*.mp3"))
    return len(files)


def build_chapters(parts, total, steps):
    """Cortes reales: inicio de cada parte del render, acumulando duraciones."""
    if not parts:
        return []
    chapters, t = [], 0.0
    durs = []
    for p in parts:
        d = ffprobe_duration(p)
        if d is None:
            return []
        durs.append(d)
    n = len(durs)
    for i, d in enumerate(durs):
        if n >= 3 and i == 0:
            label = "Introducción"
        elif n >= 3 and i == n - 1:
            label = "Cierre"
        else:
            label = "Paso %d" % (i if n >= 3 else i + 1)
        chapters.append({"label": label, "start": round(t, 2),
                         "end": round(min(t + d, total), 2)})
        t += d
    return chapters


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--idu", default=r"C:/Users/alosh/I-DU")
    ap.add_argument("--out", default=os.path.join(ROOT, "content", "tutorials.json"))
    args = ap.parse_args()

    topics = json.load(open(os.path.join(HERE, "topics.json"), encoding="utf-8"))
    finals = sorted(glob.glob(os.path.join(args.idu, "tutorials", "T0*.mp4")))
    if not finals:
        sys.exit("No encontre videos en %s/tutorials" % args.idu)

    items, missing = [], []
    for f in finals:
        stem = os.path.splitext(os.path.basename(f))[0]
        tid = stem[:4]
        total = ffprobe_duration(f)
        if total is None:
            missing.append(tid)
            continue
        folder, parts = part_files(args.idu, tid)
        steps = narration_count(folder)
        chapters = build_chapters(parts, total, steps)
        topic = topics.get(tid, {})
        title = TITLE_FIXES.get(humanize(stem), humanize(stem))
        questions = topic.get("q", [])
        # El primer momento util: tras la introduccion, si la hay.
        start_at = chapters[1]["start"] if len(chapters) > 1 else 0
        items.append({
            "id": tid,
            "title": title,
            "question": "¿Cómo %s?" % (questions[0] if questions else title.lower()),
            "app": topic.get("app", "iPhone"),
            "category": topic.get("cat", "General"),
            "file": os.path.basename(f),
            "duration": total,
            "steps": steps,
            "startAt": start_at,
            "chapters": chapters,
            "keywords": sorted({strip_accents(w).lower()
                                for q in questions + [title]
                                for w in re.findall(r"[\wáéíóúñ]+", q.lower())
                                if len(w) > 2}),
            "questions": questions,
        })

    out = {
        "generatedAt": __import__("datetime").date.today().isoformat(),
        "source": args.idu.replace("\\", "/"),
        "count": len(items),
        "categories": sorted({i["category"] for i in items}),
        "tutorials": items,
    }
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=2)
    with_ch = sum(1 for i in items if i["chapters"])
    print("%d tutoriales -> %s" % (len(items), args.out))
    print("con capitulos reales: %d | sin capitulos: %d" % (with_ch, len(items) - with_ch))
    if missing:
        print("sin duracion legible:", ", ".join(missing))


if __name__ == "__main__":
    main()
