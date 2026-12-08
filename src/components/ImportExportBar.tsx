import React, { useRef } from 'react';
import { useIntermittence, IMPORT_MAX_OCTETS } from '../context/IntermittenceContext';
import { Upload, Download, RotateCcw, Save } from 'lucide-react';

/**
 * Date du dernier export, en clair pour l'utilisateur.
 *
 * Tout reste dans ce navigateur : un nettoyage du cache efface tout. Cette
 * date dit quand la dernière sauvegarde a été faite, pour que l'utilisateur
 * sache s'il doit exporter à nouveau.
 */
const formatDernierExport = (iso?: string): string | null => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
};

/** Actions sur les données (export / import JSON, réinitialisation), affichées dans la barre latérale. */
const ImportExportBar: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const { data, exportData, importData, resetData } = useIntermittence();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dernierExport = formatDernierExport(data.dernierExport);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > IMPORT_MAX_OCTETS) {
      alert("Ce fichier est trop volumineux pour être un export de Coulisseo.");
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) importData(content);
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const cls = compact
    ? 'btn-icon flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-200 hover:bg-white/10 hover:text-white'
    : 'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-brand-200 hover:bg-white/10 hover:text-white';

  return (
    <div className={compact ? 'flex gap-1' : 'flex flex-col gap-0.5'}>
      <button onClick={exportData} className={cls} title="Télécharger vos données (JSON)" data-testid={compact ? undefined : 'exporter-donnees'}>
        <Download className="h-4 w-4" />
        <span className={compact ? 'hidden sm:inline' : ''}>Exporter</span>
      </button>
      <button onClick={() => fileInputRef.current?.click()} className={cls} title="Charger un fichier JSON">
        <Upload className="h-4 w-4" />
        <span className={compact ? 'hidden sm:inline' : ''}>Importer</span>
      </button>
      <button onClick={resetData} className={cls} title="Effacer toutes les données">
        <RotateCcw className="h-4 w-4" />
        <span className={compact ? 'hidden sm:inline' : ''}>Réinitialiser</span>
      </button>
      <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleFileChange} className="hidden" />
      {!compact && (
        <p
          className="mt-1.5 flex items-start gap-1.5 px-3 text-[11px] leading-relaxed text-ink-faint"
          data-testid="dernier-export"
        >
          <Save className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
          {dernierExport ? (
            <span>
              Dernier export : <span className="num">{dernierExport}</span>
            </span>
          ) : (
            <span>Aucun export à ce jour.</span>
          )}
        </p>
      )}
      {compact && (
        <span className="sr-only" data-testid="dernier-export-mobile">
          {dernierExport ? 'Dernier export : ' + dernierExport : 'Aucun export à ce jour'}
        </span>
      )}
    </div>
  );
};

export default ImportExportBar;
