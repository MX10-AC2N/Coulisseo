import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Contraste des textes (WCAG 2.2 AA).
 *
 * Le theme sombre repose sur un halo lumineux : les surfaces ne sont pas
 * toutes aussi sombres. Un texte peut donc passer sur le fond principal et
 * echouer dans la zone eclairee. Ce test verrouille les valeurs : un
 * changement de couleur qui casse le contraste echoue ici, avant la revue
 * visuelle.
 *
 * La palette est lue dans tailwind.config.js (source de verite) ; les fonds
 * sont reconstitues a partir de src/index.css (voile du body et surfaces
 * translucides), la transparence etant composee sur le fond de page.
 */

type Rgb = [number, number, number];

const CONFIG = readFileSync(fileURLToPath(new URL('../../tailwind.config.js', import.meta.url)), 'utf8');

/** Extrait les couleurs hexadecimales d'un bloc du fichier de configuration. */
function bloc(nom: string): Record<string, string> {
  const m = CONFIG.match(new RegExp(nom + ':\\s*\\{([^}]*)\\}'));
  if (!m) throw new Error('bloc introuvable dans tailwind.config.js : ' + nom);
  const couleurs: Record<string, string> = {};
  for (const entree of m[1].split(',')) {
    const p = entree.match(/([A-Za-z0-9]+):\s*'(#[0-9a-fA-F]{6})'/);
    if (p) couleurs[p[1]] = p[2];
  }
  return couleurs;
}

const hex = (s: string): Rgb => [
  parseInt(s.slice(1, 3), 16),
  parseInt(s.slice(3, 5), 16),
  parseInt(s.slice(5, 7), 16),
];

/** Compose une couleur translucide sur un fond (rgba + fond). */
const over = (fg: Rgb, alpha: number, bg: Rgb): Rgb =>
  fg.map((c, i) => c * alpha + bg[i] * (1 - alpha)) as Rgb;

const luminance = ([r, g, b]: Rgb): number => {
  const f = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

/** Rapport de contraste WCAG, de 1 (identique) a 21 (noir sur blanc). */
export function ratio(a: Rgb, b: Rgb): number {
  const la = luminance(a);
  const lb = luminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

const canvas = hex(bloc('canvas').DEFAULT);
const brand = bloc('brand');
const lime = bloc('lime');
const ink = bloc('ink');

/**
 * Fonds possibles d'un texte : le fond de page, le halo lumineux du body
 * (trois nappes, cf. index.css) et les surfaces translucides posees dessus.
 */
const FONDS: { nom: string; rgb: Rgb }[] = (() => {
  const voiles: [string, string, number][] = [
    ['marque', '#2a7d72', 0.22],
    ['tilleul', '#a3cc4f', 0.1],
    ['bas', '#1c4a46', 0.16],
  ];
  const liste: { nom: string; rgb: Rgb }[] = [{ nom: 'canvas', rgb: canvas }];
  for (const [nom, couleur, alpha] of voiles) {
    const base = over(hex(couleur), alpha, canvas);
    liste.push({ nom: 'voile ' + nom, rgb: base });
    liste.push({ nom: 'voile ' + nom + ' / carte', rgb: over([255, 255, 255], 0.045, base) });
    liste.push({ nom: 'voile ' + nom + ' / surface', rgb: over([255, 255, 255], 0.075, base) });
    liste.push({ nom: 'voile ' + nom + ' / barre', rgb: over(hex(brand['950']), 0.6, base) });
  }
  liste.push({ nom: 'carte', rgb: over([255, 255, 255], 0.045, canvas) });
  liste.push({ nom: 'surface', rgb: over([255, 255, 255], 0.075, canvas) });
  liste.push({ nom: 'barre laterale', rgb: over(hex(brand['950']), 0.6, canvas) });
  return liste;
})();

describe('contraste du theme', () => {
  it('les textes de base tiennent 4,5:1 sur tous les fonds', () => {
    const echecs: string[] = [];
    for (const nom of ['DEFAULT', 'strong', 'muted', 'faint', 'dim']) {
      const couleur = hex(ink[nom]);
      for (const fond of FONDS) {
        const r = ratio(couleur, fond.rgb);
        if (r < 4.5) echecs.push('ink.' + nom + ' sur ' + fond.nom + ' : ' + r.toFixed(2) + ':1');
      }
    }
    expect(echecs).toEqual([]);
  });

  it('les textes d accent et les boutons restent lisibles', () => {
    const cas: [string, Rgb, Rgb][] = [
      ['lime 400 sur canvas', hex(lime['400']), canvas],
      ['lime 300 sur canvas', hex(lime['300']), canvas],
      ['brand 300 sur barre laterale', hex(brand['300']), over(hex(brand['950']), 0.6, canvas)],
      ['blanc sur bouton principal', [255, 255, 255], hex(brand['600'])],
      ['brand 950 sur bouton tilleul', hex(brand['950']), hex(lime['400'])],
    ];
    const echecs: string[] = [];
    for (const [nom, fg, bg] of cas) {
      const r = ratio(fg, bg);
      if (r < 4.5) echecs.push(nom + ' : ' + r.toFixed(2) + ':1');
    }
    expect(echecs).toEqual([]);
  });
});
