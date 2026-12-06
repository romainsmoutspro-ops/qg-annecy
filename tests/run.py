"""Lance les tests du QG dans Chrome sans fenêtre et affiche le résultat.
python tests/run.py   (code de sortie 1 si un test échoue)
"""
import html
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

ICI = pathlib.Path(__file__).resolve().parent
CHROMES = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    "google-chrome", "chromium",
]


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):
        pass
    page = (ICI / "run.html").as_uri()
    # Profil jetable : sinon Chrome rejoint la fenêtre déjà ouverte et ne rend jamais la main.
    profil = tempfile.mkdtemp(prefix="qg-tests-")
    for exe in CHROMES:
        try:
            out = subprocess.run([exe, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                                  "--user-data-dir=" + profil, "--allow-file-access-from-files",
                                  "--virtual-time-budget=5000", "--dump-dom", page],
                                 capture_output=True, text=True, encoding="utf-8", timeout=120).stdout
            break
        except (FileNotFoundError, OSError):
            continue
        finally:
            shutil.rmtree(profil, ignore_errors=True)
    else:
        print("Chrome introuvable.")
        return 2
    summary = re.search(r'<p id="summary">(.*?)</p>', out, re.S)
    print(html.unescape(summary.group(1)) if summary else "Résultat illisible.")
    for m in re.finditer(r'<li class="(ok|ko)">(.*?)</li>', out, re.S):
        text = html.unescape(re.sub(r"<[^>]+>", " ", m.group(2))).strip()
        print(("  ok   " if m.group(1) == "ok" else "  ÉCHEC ") + text)
    return 0 if summary and summary.group(1).startswith("OK") else 1


if __name__ == "__main__":
    sys.exit(main())
