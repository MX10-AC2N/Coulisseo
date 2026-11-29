#!/usr/bin/env python3
"""Détecte les écarts entre les barèmes du code et les sources officielles.

Principe : cet outil ne modifie **jamais** le code. Il lit les valeurs
actuelles dans `src/lib/calculs.ts`, va chercher les montants publiés par les
sources officielles, compare, et produit :

  * un rapport Markdown (`--markdown`) pour la CI et l'issue GitHub ;
  * un résumé JSON (`--json`) pour les usages programmatiques.

La mise à jour reste une décision humaine : les montants d'un droit social
ne se patchent pas automatiquement.

Usage :
    python3 scripts/verification-barèmes.py --markdown
    python3 scripts/verification-barèmes.py --json
"""
from __future__ import annotations

import argparse
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from datetime import date, datetime, timezone

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CODE = os.path.join(RACINE, "src", "lib", "calculs.ts")
CONFIG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "baremes.json")

UA = "Coulisseo/2.0 (verification des baremes; contact: depot GitHub MX10-AC2N/Coulisseo)"
MOIS = {
    "janvier": 1, "fevrier": 2, "mars": 3, "avril": 4, "mai": 5, "juin": 6,
    "juillet": 7, "aout": 8, "septembre": 9, "octobre": 10, "novembre": 11, "decembre": 12,
}


# --------------------------------------------------------------------------
# Récupération des sources
# --------------------------------------------------------------------------
def telecharger(url: str, timeout: int = 45) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "fr"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def html_vers_texte(data: bytes) -> str:
    txt = data.decode("utf-8", errors="ignore")
    txt = re.sub(r"(?is)<(script|style|head)[^>]*>.*?</\1>", " ", txt)
    txt = re.sub(r"(?i)<br\s*/?>|</(p|div|li|tr|h\d)>", "\n", txt)
    txt = re.sub(r"(?i)</t[dh]>", "\t", txt)
    txt = re.sub(r"<[^>]+>", " ", txt)
    txt = html.unescape(txt)
    txt = txt.replace("\u202f", " ").replace("\xa0", " ")
    txt = re.sub(r"[ \t]+", " ", txt)
    txt = re.sub(r"\n\s*\n+", "\n", txt)
    return txt


def pdf_vers_texte(data: bytes) -> str:
    """pdftotext s'il existe, sinon pypdf, sinon échec explicite."""
    with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as f:
        f.write(data)
        chemin = f.name
    try:
        if shutil.which("pdftotext"):
            out = subprocess.run(
                ["pdftotext", "-layout", chemin, "-"], capture_output=True, timeout=90
            )
            if out.returncode == 0:
                return out.stdout.decode("utf-8", errors="ignore")
        try:
            import pypdf  # type: ignore

            lecteur = pypdf.PdfReader(chemin)
            return "\n".join((p.extract_text() or "") for p in lecteur.pages)
        except ImportError:
            pass
        raise RuntimeError("ni pdftotext ni pypdf disponibles")
    finally:
        os.unlink(chemin)


def texte_source(source: dict) -> str:
    """Récupère le texte utile d'une source (HTML direct ou lien PDF à résoudre)."""
    if source.get("type") == "html-pdf":
        page = html_vers_texte(telecharger(source["url"]))
        motif = source.get("pdf_link_regex", r'href="([^"]*\.pdf)"')
        liens = re.findall(motif, telecharger(source["url"]).decode("utf-8", errors="ignore"))
        if not liens:
            raise RuntimeError("aucun lien PDF trouvé sur la page")
        url_pdf = liens[0]
        if url_pdf.startswith("/"):
            base = source.get("base", "")
            url_pdf = base.rstrip("/") + url_pdf
        return pdf_vers_texte(telecharger(url_pdf))
    data = telecharger(source["url"])
    if source.get("type") == "pdf":
        return pdf_vers_texte(data)
    return html_vers_texte(data)


# --------------------------------------------------------------------------
# Extraction
# --------------------------------------------------------------------------
def nombre(brut: str) -> float:
    """'4 005' / '181,18' / '..........31.96' -> float.

    Les points de conduite des PDF ('........') sont supprimes, les points
    decimaux (precedes d'un chiffre) sont conserves.
    """
    s = brut.replace("\u202f", " ").replace("\xa0", " ").strip()
    s = re.sub(r"(?<!\d)\.", "", s)
    s = s.replace(" ", "")
    if "," in s:
        s = s.replace(",", ".")
    return float(s)


def extraire(source: dict, texte: str):
    """Renvoie la valeur lue dans la source, ou None."""
    if source.get("kind") == "smic_table":
        return smic_latest(texte)
    for motif in source.get("patterns", []):
        m = re.search(motif, texte, re.I | re.S)
        if m:
            return nombre(m.group(1))
    return None


def smic_latest(texte: str):
    """Dernière valeur du tableau SMIC (date + montant)."""
    trouves = []
    motif = r"(\d{1,2}\s*(?:er\s+)?(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\s+(\d{4}))\s+([\d\s.,]+)\s*€"
    for m in re.finditer(motif, texte, re.I):
        jour_txt, annee_txt, val = m.group(1), m.group(2), m.group(3)
        mois_txt = re.sub(r"^\d{1,2}\s*(?:er\s+)?", "", jour_txt, flags=re.I).split()[0]
        mois = MOIS.get(mois_txt.lower())
        if not mois:
            continue
        try:
            valeur = nombre(val)
        except ValueError:
            continue
        trouves.append((date(int(annee_txt), mois, 1), valeur, jour_txt.strip()))
    if not trouves:
        return None
    trouves.sort(key=lambda t: t[0])
    return trouves[-1][1]


# --------------------------------------------------------------------------
# Lecture des valeurs actuelles dans le code
# --------------------------------------------------------------------------
def lire_code() -> dict:
    src = open(CODE, encoding="utf-8").read()
    valeurs = {}

    m = re.search(r"export const AJ_MIN\s*=\s*([\d.]+)", src)
    if m:
        valeurs["aj_min"] = float(m.group(1))

    m = re.search(r"export const AJ_MAX\s*=\s*([\d.]+)", src)
    if m:
        valeurs["aj_max"] = float(m.group(1))

    m = re.search(r"export const PLANCHER[^=]*=\s*\{\s*A8:\s*([\d.]+)\s*,\s*A10:\s*([\d.]+)", src)
    if m:
        valeurs["plancher_a8"] = float(m.group(1))
        valeurs["plancher_a10"] = float(m.group(2))

    pmss = dict((int(y), float(v)) for y, v in re.findall(r"(\d{4}):\s*([\d.]+)", src.split("export const PMSS", 1)[1].split("};", 1)[0]))
    if pmss:
        annee = max(pmss)
        valeurs["pmss"] = pmss[annee]
        valeurs["pmss_annee"] = annee

    bloc = src.split("export const SMIC_HORAIRE", 1)[1].split("];", 1)[0]
    entrees = re.findall(r"depuis:\s*'(\d{4}-\d{2}-\d{2})',\s*horaire:\s*([\d.]+)", bloc)
    if entrees:
        valeurs["smic_horaire"] = float(entrees[-1][1])
        valeurs["smic_depuis"] = entrees[-1][0]

    return valeurs


# --------------------------------------------------------------------------
# Contrôle
# --------------------------------------------------------------------------
def controler() -> dict:
    config = json.load(open(CONFIG, encoding="utf-8"))
    code = lire_code()
    resultats = []

    for param in config["parametres"]:
        trouvees = []
        erreurs = []
        for source in param["sources"]:
            try:
                texte = texte_source(source)
                valeur = extraire(source, texte)
                if valeur is None:
                    erreurs.append(f"{source['nom']} : montant non trouvé dans la page")
                else:
                    trouvees.append({"source": source["nom"], "url": source["url"], "valeur": valeur})
            except (urllib.error.URLError, urllib.error.HTTPError, RuntimeError, TimeoutError, OSError) as e:
                erreurs.append(f"{source['nom']} : source injoignable ({e})")

        attendu = code.get(param["cle"])
        # Une source peut être en retard sur le code (page non encore mise a jour) :
        # dans ce cas, ce n'est pas un ecart, c'est une information.
        retards = []
        ecarts = []
        for t in trouvees:
            if attendu is None or abs(t["valeur"] - attendu) <= 0.001:
                continue
            source = next((s for s in param["sources"] if s["nom"] == t["source"]), {})
            if source.get("obsolete_si_inferieur") and t["valeur"] < attendu:
                retards.append(t)
            else:
                ecarts.append(t)
        # Les sources en retard ne creent pas de divergence : elles sont en avance, pas en conflit.
        significatives = [t for t in trouvees if t not in retards]
        valeurs_uniques = sorted({round(t["valeur"], 4) for t in significatives})
        divergence = len(valeurs_uniques) > 1
        ecart = bool(ecarts)
        resultats.append(
            {
                "id": param["id"],
                "libelle": param["libelle"],
                "cle": param["cle"],
                "attendu": attendu,
                "trouvees": trouvees,
                "retards": retards,
                "ecarts": ecarts,
                "valeurs_uniques": valeurs_uniques,
                "divergence": divergence,
                "ecart": bool(ecart),
                "erreurs": erreurs,
                "indice": param.get("indice"),
            }
        )

    return {
        "date": datetime.now(timezone.utc).astimezone().strftime("%Y-%m-%d %H:%M %Z"),
        "code": os.path.relpath(CODE, RACINE),
        "resultats": resultats,
    }


def markdown(rapport: dict) -> str:
    lignes = [
        "# Contrôle des barèmes",
        "",
        f"Contrôle automatique du {rapport['date']} — source des valeurs : `{rapport['code']}`.",
        "",
        "| Paramètre | Valeur dans le code | Valeur publiée | Sources | État |",
        "|---|---|---|---|---|",
    ]
    for r in rapport["resultats"]:
        trouvees = ", ".join(f"{t['valeur']:g}".replace(".", ",") + " €" for t in r["trouvees"]) or "—"
        if r["divergence"]:
            etat = "⚠️ **divergence entre sources**"
        elif r["ecart"]:
            etat = "🔴 **écart**"
        elif not r["trouvees"]:
            etat = "⚪ source illisible"
        elif r.get("retards"):
            etat = "ℹ️ source en retard (code à jour)"
        else:
            etat = "✅ à jour"
        code_v = f"{r['attendu']:g}".replace(".", ",") if r["attendu"] is not None else "—"
        lignes.append(f"| {r['libelle']} | {code_v} | {trouvees} | {len(r['trouvees'])} | {etat} |")

    problemes = [r for r in rapport["resultats"] if r["ecart"] or r["divergence"]]
    if problemes:
        lignes += ["", "## À vérifier", ""]
        for r in problemes:
            lignes.append(f"### {r['libelle']}")
            lignes.append("")
            if r["indice"]:
                lignes.append(r["indice"])
                lignes.append("")
            for t in r["trouvees"]:
                lignes.append(f"- **{t['valeur']:g} €** — [{t['source']}]({t['url']})")
            lignes.append("")
            lignes.append(f"Valeur currently in the code: **{r['attendu']:g} €**.".replace("currently in the code", "actuellement dans le code"))
            lignes.append("")

    illisibles = [r for r in rapport["resultats"] if r["erreurs"] and not r["trouvees"]]
    if illisibles:
        lignes += ["", "## Sources non relues", ""]
        for r in illisibles:
            for e in r["erreurs"]:
                lignes.append(f"- {r['libelle']} — {e}")
        lignes.append("")

    lignes += [
        "",
        "---",
        "",
        "*Ce rapport est généré automatiquement : il signale, il ne modifie rien. "
        "Toute modification d'un barème doit être validée à la main, source officielle à l'appui, "
        "puis accompagnée d'un test.*",
    ]
    return "\n".join(lignes)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--markdown", action="store_true")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--ecarts", action="store_true", help="n'affiche que le nombre de valeurs à vérifier")
    args = ap.parse_args()

    rapport = controler()
    ecarts = [r for r in rapport["resultats"] if r["ecart"] or r["divergence"]]
    if args.ecarts:
        print(len(ecarts))
    elif args.json:
        print(json.dumps(rapport, indent=2, ensure_ascii=False))
    else:
        print(markdown(rapport))
    return 0


if __name__ == "__main__":
    sys.exit(main())
