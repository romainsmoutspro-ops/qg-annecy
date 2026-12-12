"""Lance les tests du QG dans Chrome sans fenêtre et affiche le résultat.
python tests/run.py   (code de sortie 1 si un test échoue)
"""
import functools
import html
import http.server
import json
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import threading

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
    return max(lancer((ICI / "run.html").as_uri()), lancer_santa())


def lancer(page):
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


def lancer_santa():
    """Tests du Secret Santa : la page renvoie son résultat à un petit serveur local quand elle a fini
    (avec --dump-dom, Chrome n'attend pas la fin des calculs de chiffrement)."""
    recu, fini = [], threading.Event()

    class Serveur(http.server.SimpleHTTPRequestHandler):
        extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript"}

        def do_POST(self):
            recu.append(json.loads(self.rfile.read(int(self.headers["Content-Length"]))))
            self.send_response(204)
            self.end_headers()
            fini.set()

        def log_message(self, *a):
            pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Serveur, directory=str(ICI.parent)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = "http://127.0.0.1:%d/tests/santa.html" % srv.server_port
    profil = tempfile.mkdtemp(prefix="qg-tests-")
    proc = None
    for exe in CHROMES:
        try:
            proc = subprocess.Popen([exe, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                                     "--user-data-dir=" + profil, "--remote-debugging-port=0", url],
                                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            break
        except OSError:
            continue
    fini.wait(60)
    if proc:
        proc.terminate()
        proc.wait()
    srv.shutdown()
    shutil.rmtree(profil, ignore_errors=True)
    if not recu:
        print("Secret Santa : aucun résultat reçu.")
        return 1
    ko = [t for t in recu[0] if not t["ok"]]
    print("Secret Santa, %s : %d / %d tests passent" % ("ÉCHEC" if ko else "OK", len(recu[0]) - len(ko), len(recu[0])))
    for t in recu[0]:
        print(("  ok   " if t["ok"] else "  ÉCHEC ") + t["name"] + ("" if t["ok"] else " : " + t["err"]))
    return 1 if ko else 0


if __name__ == "__main__":
    sys.exit(main())
