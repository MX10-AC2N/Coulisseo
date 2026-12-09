/**
 * Lecture du texte d'un PDF, dans le navigateur.
 *
 * Le courrier de France Travail est un PDF : l'utilisateur le dépose, et
 * l'application en lit le texte **sur son poste**. Aucun fichier n'est
 * envoyé, aucun serveur n'est appelé : c'est la règle du dossier.
 *
 * La bibliotheque (pdf.js) n'est chargee qu'au moment du depot : elle ne
 * pese rien au demarrage.
 */

/** Erreur lisible quand le PDF ne peut pas etre lu. */
export class ErreurPdf extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ErreurPdf';
  }
}

/**
 * Texte d'un PDF.
 *
 * @param fichier le PDF depose par l'utilisateur
 * @returns le texte de toutes les pages, et le nombre de pages
 */
export async function extraireTextePdf(fichier: File): Promise<{ texte: string; pages: number }> {
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

  let doc: Awaited<ReturnType<typeof pdfjs.getDocument>['promise']>;
  try {
    doc = await pdfjs.getDocument({ data: new Uint8Array(await fichier.arrayBuffer()), isEvalSupported: false }).promise;
  } catch (erreur) {
    const message = erreur instanceof Error ? erreur.message : String(erreur);
    if (/password/i.test(message)) {
      throw new ErreurPdf('Ce PDF est protégé par un mot de passe : ouvrez-le, puis collez le texte.');
    }
    throw new ErreurPdf("Ce fichier n'a pas pu être lu comme un PDF. S'il est scanné (image), collez le texte du courrier.");
  }

  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const contenu = await page.getTextContent();
    const texte = contenu.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    pages.push(texte);
  }
  const nombre = doc.numPages;
  await doc.destroy();

  const texte = pages.join(' ').replace(/\s+/g, ' ').trim();
  if (texte.length < 40) {
    throw new ErreurPdf("Aucune texte n'a pu être extrait : le PDF est probablement scanné. Collez le texte du courrier.");
  }
  return { texte: texte, pages: nombre };
}
