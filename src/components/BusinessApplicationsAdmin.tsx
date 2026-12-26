import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { formatDoualaDateTime } from '../booking/bookingLogic';
import {
  BUSINESS_APP_LIMITS,
  BUSINESS_TYPE_OPTIONS,
  fetchBusinessApplicationDocs,
  formatBytesShort,
  getBusinessDocLabel,
  getBusinessStatusLabel,
  getBusinessTypeLabel,
  getIdDocTypeLabel,
  type BusinessApplicationDoc,
  type BusinessApplicationDocumentRecord,
  type BusinessApplicationStatus,
  type BusinessApplicationType,
} from '../businessApplications';
import {
  EatsBottomPanel,
  EatsButton,
  EatsCard,
  EatsChip,
  EatsSkeleton,
} from '../eats/components/BaseUi';
import { db, handleFirestoreError, OperationType } from '../eats/firebase';
import type { Lang } from '../yoyo';

interface BusinessApplicationsAdminProps {
  lang: Lang;
  onNotify?: (msg: string) => void;
  onAddToBusinesses?: (app: BusinessApplicationDoc) => void;
}

type StatusFilter = 'all' | BusinessApplicationStatus;
type TypeFilter = 'all' | BusinessApplicationType;

const STATUS_FILTERS: ReadonlyArray<StatusFilter> = [
  'new',
  'contacted',
  'approved',
  'declined',
  'all',
];

const ADMIN_COPY = {
  en: {
    title: 'Business applications',
    subtitle: 'Requests submitted from the Join as a business form (/join).',
    refreshBtn: 'Refresh',
    empty: 'No business applications match this filter.',
    newCount: (n: number) => `${n} new`,
    allFilter: 'All',
    typeFilterLabel: 'Filter by type',
    ownerLabel: 'Owner',
    phoneLabel: 'Phone',
    emailLabel: 'Email',
    areaLabel: 'Area',
    receivedLabel: 'Received',
    messageLabel: 'Details',
    noteLabel: 'Internal note',
    notePlaceholder: 'Add follow-up notes for the team',
    saveNoteBtn: 'Save note',
    noteSaved: 'Note saved.',
    callBtn: 'Call',
    waBtn: 'WhatsApp',
    markContactedBtn: 'Mark contacted',
    approveBtn: 'Approve',
    declineBtn: 'Decline',
    reopenBtn: 'Move to new',
    addToBusinessesBtn: 'Add to businesses',
    deleteBtn: 'Delete',
    deleteConfirmTitle: 'Delete application?',
    deleteConfirmText: (name: string) =>
      `Remove the application from ${name}? This cannot be undone.`,
    cancelBtn: 'Cancel',
    deletingBtn: 'Deleting...',
    deletedMsg: 'Application deleted.',
    statusUpdatedMsg: 'Application status updated.',
    loadError: 'Could not load business applications right now.',
    waGreeting: (ownerName: string, businessName: string) =>
      `Hello ${ownerName}, thank you for applying to join YoYo with ${businessName}. We would love to discuss next steps.`,
    idTypeLabel: 'ID document',
    viewDocsBtn: 'View documents',
    docsSheetTitle: (name: string) => `Documents — ${name}`,
    docsLoading: 'Loading verification documents...',
    docsEmpty: 'No verification documents were attached to this application.',
    docsLoadError: 'Could not load documents right now.',
    downloadBtn: 'Download',
    closeDocsBtn: 'Close',
  },
  fr: {
    title: 'Demandes d’entreprises',
    subtitle:
      'Demandes envoyées depuis le formulaire Rejoindre comme entreprise (/join).',
    refreshBtn: 'Actualiser',
    empty: 'Aucune demande d’entreprise pour ce filtre.',
    newCount: (n: number) => `${n} nouvelle${n > 1 ? 's' : ''}`,
    allFilter: 'Tout',
    typeFilterLabel: 'Filtrer par activité',
    ownerLabel: 'Responsable',
    phoneLabel: 'Téléphone',
    emailLabel: 'Email',
    areaLabel: 'Quartier',
    receivedLabel: 'Reçue le',
    messageLabel: 'Détails',
    noteLabel: 'Note interne',
    notePlaceholder: 'Ajouter une note de suivi pour l’équipe',
    saveNoteBtn: 'Enregistrer la note',
    noteSaved: 'Note enregistrée.',
    callBtn: 'Appeler',
    waBtn: 'WhatsApp',
    markContactedBtn: 'Contacté',
    approveBtn: 'Approuver',
    declineBtn: 'Refuser',
    reopenBtn: 'Remettre en nouveau',
    addToBusinessesBtn: 'Ajouter aux entreprises',
    deleteBtn: 'Supprimer',
    deleteConfirmTitle: 'Supprimer cette demande ?',
    deleteConfirmText: (name: string) =>
      `Retirer la demande et les documents de ${name} ? Cette action est définitive.`,
    cancelBtn: 'Annuler',
    deletingBtn: 'Suppression...',
    deletedMsg: 'Demande supprimée.',
    statusUpdatedMsg: 'Statut mis à jour.',
    loadError: 'Impossible de charger les demandes d’entreprises.',
    waGreeting: (ownerName: string, businessName: string) =>
      `Bonjour ${ownerName}, merci pour votre demande d’inscription sur YoYo avec ${businessName}. Parlons des prochaines étapes.`,
    idTypeLabel: 'Pièce d’identité',
    viewDocsBtn: 'Voir les documents',
    docsSheetTitle: (name: string) => `Documents — ${name}`,
    docsLoading: 'Chargement des documents...',
    docsEmpty: 'Aucun document de vérification n’est joint à cette demande.',
    docsLoadError: 'Impossible de charger les documents pour le moment.',
    downloadBtn: 'Télécharger',
    closeDocsBtn: 'Fermer',
  },
} as const;

function statusVariant(status: BusinessApplicationStatus) {
  if (status === 'approved') return 'green' as const;
  if (status === 'new') return 'lime' as const;
  if (status === 'declined') return 'muted' as const;
  return 'sand' as const;
}

export function BusinessApplicationsAdmin({
  lang,
  onNotify,
  onAddToBusinesses,
}: BusinessApplicationsAdminProps) {
  const copy = ADMIN_COPY[lang];

  const [applications, setApplications] = useState<BusinessApplicationDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('new');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BusinessApplicationDoc | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [docsTarget, setDocsTarget] = useState<BusinessApplicationDoc | null>(null);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsError, setDocsError] = useState<string | null>(null);
  const [docsRecords, setDocsRecords] = useState<BusinessApplicationDocumentRecord[]>([]);
  const [zoomDoc, setZoomDoc] = useState<BusinessApplicationDocumentRecord | null>(null);

  const notify = useCallback(
    (msg: string) => {
      onNotify?.(msg);
    },
    [onNotify]
  );

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const snap = await getDocs(
        query(collection(db, 'businessApplications'), orderBy('createdAt', 'desc'), limit(100))
      );
      const rows = snap.docs.map((item) => ({
        id: item.id,
        ...(item.data() as Omit<BusinessApplicationDoc, 'id'>),
      }));
      setApplications(rows);
      setNoteDrafts((prev) => {
        const next: Record<string, string> = {};
        rows.forEach((row) => {
          next[row.id] = prev[row.id] ?? row.adminNote ?? '';
        });
        return next;
      });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, 'businessApplications');
      } catch {
        // Structured error logged
      }
      setErrorMsg(copy.loadError);
    } finally {
      setLoading(false);
    }
  }, [copy.loadError]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const newCount = useMemo(
    () => applications.filter((item) => item.status === 'new').length,
    [applications]
  );

  const filteredApps = useMemo(() => {
    return applications.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (typeFilter !== 'all' && item.businessType !== typeFilter) return false;
      return true;
    });
  }, [applications, statusFilter, typeFilter]);

  const handleStatusChange = async (
    app: BusinessApplicationDoc,
    nextStatus: BusinessApplicationStatus
  ) => {
    setBusyId(app.id);
    setErrorMsg(null);
    try {
      await updateDoc(doc(db, 'businessApplications', app.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setApplications((prev) =>
        prev.map((item) => (item.id === app.id ? { ...item, status: nextStatus } : item))
      );
      notify(copy.statusUpdatedMsg);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, `businessApplications/${app.id}`);
      } catch {
        // Logged
      }
      setErrorMsg(copy.loadError);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveNote = async (app: BusinessApplicationDoc) => {
    const cleanNote = (noteDrafts[app.id] ?? '').trim().slice(0, BUSINESS_APP_LIMITS.adminNoteMax);
    setBusyId(app.id);
    setErrorMsg(null);
    try {
      await updateDoc(doc(db, 'businessApplications', app.id), {
        adminNote: cleanNote,
        updatedAt: serverTimestamp(),
      });
      setApplications((prev) =>
        prev.map((item) => (item.id === app.id ? { ...item, adminNote: cleanNote } : item))
      );
      setNoteDrafts((prev) => ({ ...prev, [app.id]: cleanNote }));
      notify(copy.noteSaved);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, `businessApplications/${app.id}`);
      } catch {
        // Logged
      }
      setErrorMsg(copy.loadError);
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenDocs = async (app: BusinessApplicationDoc) => {
    setDocsTarget(app);
    setDocsRecords([]);
    setDocsError(null);
    setDocsLoading(true);
    try {
      const records = await fetchBusinessApplicationDocs(app.id);
      setDocsRecords(records);
    } catch {
      setDocsError(copy.docsLoadError);
    } finally {
      setDocsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      const docsSnap = await getDocs(
        collection(db, 'businessApplications', deleteTarget.id, 'documents')
      );
      const batch = writeBatch(db);
      docsSnap.docs.forEach((docSnap) => {
        batch.delete(docSnap.ref);
      });
      batch.delete(doc(db, 'businessApplications', deleteTarget.id));
      await batch.commit();

      setApplications((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      notify(copy.deletedMsg);
    } catch (error) {
      try {
        handleFirestoreError(
          error,
          OperationType.DELETE,
          `businessApplications/${deleteTarget.id}`
        );
      } catch {
        // Logged
      }
      setErrorMsg(copy.loadError);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <EatsCard variant="sand" className="bk-admin-card biz-app-section">
      <div className="bk-admin-section-row">
        <div className="biz-app-heading">
          <h2 className="bk-admin-section-title">{copy.title}</h2>
          {newCount > 0 && <EatsChip variant="lime">{copy.newCount(newCount)}</EatsChip>}
        </div>
        <EatsButton variant="off-white" onClick={() => void loadApplications()} disabled={loading}>
          {copy.refreshBtn}
        </EatsButton>
      </div>
      <p className="bk-admin-muted">{copy.subtitle}</p>

      <div className="biz-app-filters">
        <div className="biz-app-filter-row" role="group" aria-label={copy.title}>
          {STATUS_FILTERS.map((filter) => {
            const active = statusFilter === filter;
            const label = filter === 'all' ? copy.allFilter : getBusinessStatusLabel(filter, lang);
            return (
              <button
                key={filter}
                type="button"
                className={`biz-app-filter-chip ${active ? 'is-active' : ''}`}
                aria-pressed={active}
                onClick={() => setStatusFilter(filter)}
              >
                {label}
              </button>
            );
          })}
        </div>

        <label className="biz-app-type-filter">
          <span className="bk-hint">{copy.typeFilterLabel}</span>
          <select
            className="bk-input"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
          >
            <option value="all">{copy.allFilter}</option>
            {BUSINESS_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {lang === 'fr' ? option.fr : option.en}
              </option>
            ))}
          </select>
        </label>
      </div>

      {errorMsg && (
        <div className="bk-admin-alert" role="alert">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="biz-app-list">
          <EatsSkeleton height="120px" />
          <EatsSkeleton height="120px" />
        </div>
      ) : filteredApps.length === 0 ? (
        <p className="bk-admin-muted">{copy.empty}</p>
      ) : (
        <div className="biz-app-list">
          {filteredApps.map((app) => {
            const isBusy = busyId === app.id;
            const waText = encodeURIComponent(copy.waGreeting(app.ownerName, app.businessName));
            const waUrl = `https://wa.me/${app.phone}?text=${waText}`;
            const createdLabel = app.createdAt
              ? formatDoualaDateTime(app.createdAt.toDate())
              : '—';
            const draftNote = noteDrafts[app.id] ?? '';
            const noteDirty = draftNote.trim() !== (app.adminNote ?? '').trim();

            return (
              <article key={app.id} className="biz-app-card">
                <div className="biz-app-card-top">
                  <div className="biz-app-identity">
                    <p className="bk-biz-name">{app.businessName}</p>
                    <p className="bk-biz-meta">
                      {copy.ownerLabel}: {app.ownerName}
                    </p>
                  </div>
                  <div className="bk-biz-chips">
                    <EatsChip variant="sand">{getBusinessTypeLabel(app.businessType, lang)}</EatsChip>
                    <EatsChip variant={statusVariant(app.status)}>
                      {getBusinessStatusLabel(app.status, lang)}
                    </EatsChip>
                  </div>
                </div>

                <div className="biz-app-meta-grid">
                  <span>
                    {copy.phoneLabel}: +{app.phone}
                  </span>
                  <span>
                    {copy.areaLabel}: {app.neighbourhood}
                  </span>
                  {app.email && (
                    <span>
                      {copy.emailLabel}: {app.email}
                    </span>
                  )}
                  <span>
                    {copy.receivedLabel}: {createdLabel}
                  </span>
                  {app.idDocType && (
                    <span>
                      {copy.idTypeLabel}: {getIdDocTypeLabel(app.idDocType, lang)}
                    </span>
                  )}
                </div>

                {app.message && (
                  <p className="biz-app-message">
                    {copy.messageLabel}: {app.message}
                  </p>
                )}

                <div className="biz-app-note-box">
                  <label className="bk-field">
                    <span className="bk-label">{copy.noteLabel}</span>
                    <textarea
                      className="bk-input bk-input-sand bk-textarea"
                      rows={2}
                      maxLength={BUSINESS_APP_LIMITS.adminNoteMax}
                      value={draftNote}
                      placeholder={copy.notePlaceholder}
                      disabled={isBusy}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [app.id]: e.target.value }))
                      }
                    />
                  </label>
                  {noteDirty && (
                    <EatsButton
                      variant="off-white"
                      disabled={isBusy}
                      onClick={() => void handleSaveNote(app)}
                    >
                      {copy.saveNoteBtn}
                    </EatsButton>
                  )}
                </div>

                <div className="biz-app-actions">
                  <a href={`tel:+${app.phone}`} className="yoyo-btn yoyo-btn-off-white biz-app-link">
                    {copy.callBtn}
                  </a>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="yoyo-btn yoyo-btn-off-white biz-app-link"
                  >
                    {copy.waBtn}
                  </a>
                  {(app.documentKeys?.length ?? 0) > 0 && (
                    <EatsButton
                      variant="primary"
                      disabled={isBusy}
                      onClick={() => void handleOpenDocs(app)}
                    >
                      {copy.viewDocsBtn}
                    </EatsButton>
                  )}
                  {app.status !== 'contacted' && app.status !== 'approved' && (
                    <EatsButton
                      variant="off-white"
                      disabled={isBusy}
                      onClick={() => void handleStatusChange(app, 'contacted')}
                    >
                      {copy.markContactedBtn}
                    </EatsButton>
                  )}
                  {app.status !== 'approved' && (
                    <EatsButton
                      variant="deep-green"
                      disabled={isBusy}
                      onClick={() => void handleStatusChange(app, 'approved')}
                    >
                      {copy.approveBtn}
                    </EatsButton>
                  )}
                  {app.status !== 'declined' && (
                    <EatsButton
                      variant="secondary"
                      disabled={isBusy}
                      onClick={() => void handleStatusChange(app, 'declined')}
                    >
                      {copy.declineBtn}
                    </EatsButton>
                  )}
                  {app.status !== 'new' && (
                    <EatsButton
                      variant="off-white"
                      disabled={isBusy}
                      onClick={() => void handleStatusChange(app, 'new')}
                    >
                      {copy.reopenBtn}
                    </EatsButton>
                  )}
                  {onAddToBusinesses && app.businessType !== 'restaurant' && (
                    <EatsButton
                      variant="primary"
                      disabled={isBusy}
                      onClick={() => onAddToBusinesses(app)}
                    >
                      {copy.addToBusinessesBtn}
                    </EatsButton>
                  )}
                  <EatsButton
                    variant="off-white"
                    disabled={isBusy}
                    onClick={() => setDeleteTarget(app)}
                  >
                    {copy.deleteBtn}
                  </EatsButton>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <EatsBottomPanel
        open={deleteTarget !== null}
        title={copy.deleteConfirmTitle}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      >
        <p className="bk-admin-muted">
          {deleteTarget ? copy.deleteConfirmText(deleteTarget.businessName) : ''}
        </p>
        <div className="bk-admin-sheet-actions bk-admin-sheet-actions-top">
          <EatsButton
            variant="off-white"
            onClick={() => setDeleteTarget(null)}
            disabled={deleting}
          >
            {copy.cancelBtn}
          </EatsButton>
          <EatsButton variant="deep-green" onClick={() => void handleDelete()} disabled={deleting}>
            {deleting ? copy.deletingBtn : copy.deleteBtn}
          </EatsButton>
        </div>
      </EatsBottomPanel>

      <EatsBottomPanel
        open={docsTarget !== null}
        title={docsTarget ? copy.docsSheetTitle(docsTarget.businessName) : ''}
        onClose={() => {
          setDocsTarget(null);
          setDocsRecords([]);
          setDocsError(null);
          setZoomDoc(null);
        }}
      >
        <div className="biz-app-docs-viewer">
          {docsLoading ? (
            <div className="biz-app-list">
              <EatsSkeleton height="180px" />
              <EatsSkeleton height="180px" />
            </div>
          ) : docsError ? (
            <div className="bk-admin-alert" role="alert">
              {docsError}
            </div>
          ) : docsRecords.length === 0 ? (
            <p className="bk-admin-muted">{copy.docsEmpty}</p>
          ) : zoomDoc ? (
            <div className="biz-app-zoom-wrap">
              <button
                type="button"
                className="biz-app-zoom-back"
                onClick={() => setZoomDoc(null)}
              >
                {copy.closeDocsBtn}
              </button>
              <img
                src={zoomDoc.dataUrl}
                alt={getBusinessDocLabel(zoomDoc.docType, lang)}
                className="biz-app-zoom-img"
              />
              <p className="biz-app-doc-label">{getBusinessDocLabel(zoomDoc.docType, lang)}</p>
            </div>
          ) : (
            <div className="biz-app-docs-grid">
              {docsRecords.map((item) => {
                const label = getBusinessDocLabel(item.docType, lang);
                const filename = `${(docsTarget?.businessName ?? 'applicant')
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, '-')}-${item.docType}.jpg`;
                return (
                  <figure key={item.docType} className="biz-app-doc-card">
                    <button
                      type="button"
                      className="biz-app-doc-img-wrap"
                      onClick={() => setZoomDoc(item)}
                      aria-label={label}
                    >
                      <img src={item.dataUrl} alt={label} className="biz-app-doc-img" />
                    </button>
                    <figcaption className="biz-app-doc-meta">
                      <span className="biz-app-doc-label">{label}</span>
                      <span className="bk-admin-muted">{formatBytesShort(item.sizeBytes)}</span>
                      <a
                        href={item.dataUrl}
                        download={filename}
                        className="yoyo-btn yoyo-btn-off-white biz-app-doc-dl"
                      >
                        {copy.downloadBtn}
                      </a>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          )}

          <div className="bk-admin-sheet-actions bk-admin-sheet-actions-top">
            <EatsButton
              variant="deep-green"
              onClick={() => {
                setDocsTarget(null);
                setDocsRecords([]);
                setDocsError(null);
                setZoomDoc(null);
              }}
            >
              {copy.closeDocsBtn}
            </EatsButton>
          </div>
        </div>
      </EatsBottomPanel>
    </EatsCard>
  );
}
