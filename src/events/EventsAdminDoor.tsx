import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import jsQR from 'jsqr';
import {
  EatsButton,
  EatsCard,
  EatsChip,
  EatsSkeleton,
} from '../eats/components/BaseUi';
import { EATS_COPY } from '../eats/dictionary';
import { db } from '../eats/firebase';
import type { Lang } from '../yoyo';
import { formatEventDateShortDouala, normalizeTicketCode, stripDemoLabel } from './eventLogic';
import {
  checkInTicketAtomic,
  fetchEventTicketsForDoorSearch,
  type CheckInResult,
} from './ticketActions';
import type { EventDoc, EventTicketDoc } from './types';

interface EventsAdminDoorProps {
  lang: Lang;
  onNotify: (msg: string) => void;
}

function formatDoualaTimeOnly(ms: number | null | undefined, lang: Lang): string {
  if (!ms) return '--:--';
  return new Intl.DateTimeFormat(lang === 'fr' ? 'fr-CM' : 'en-GB', {
    timeZone: 'Africa/Douala',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(ms));
}

function ValidResultIcon() {
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">
      <circle cx="36" cy="36" r="34" fill="#BFEA7C" />
      <rect
        x="21.5"
        y="36"
        width="18"
        height="7"
        rx="3.5"
        transform="rotate(45 21.5 36)"
        fill="#0B3D24"
      />
      <rect
        x="27.5"
        y="44"
        width="30"
        height="7"
        rx="3.5"
        transform="rotate(-45 27.5 44)"
        fill="#0B3D24"
      />
    </svg>
  );
}

function UsedResultIcon() {
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">
      <circle cx="36" cy="36" r="34" fill="#F6F4EC" />
      <rect x="32.5" y="19" width="7" height="20" rx="3.5" fill="#181814" />
      <rect x="32.5" y="34" width="16" height="7" rx="3.5" fill="#181814" />
    </svg>
  );
}

function InvalidResultIcon() {
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">
      <circle cx="36" cy="36" r="34" fill="#F6F4EC" />
      <rect
        x="24.5"
        y="20.5"
        width="34"
        height="7"
        rx="3.5"
        transform="rotate(45 24.5 20.5)"
        fill="#7A2E1D"
      />
      <rect
        x="20"
        y="44.5"
        width="34"
        height="7"
        rx="3.5"
        transform="rotate(-45 20 44.5)"
        fill="#7A2E1D"
      />
    </svg>
  );
}

function WrongEventResultIcon() {
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">
      <circle cx="36" cy="36" r="34" fill="#F6F4EC" />
      <rect x="32" y="18" width="8" height="23" rx="4" fill="#7A2E1D" />
      <circle cx="36" cy="50" r="4.5" fill="#7A2E1D" />
    </svg>
  );
}

export function EventsAdminDoor({ lang, onNotify }: EventsAdminDoorProps) {
  const isFr = lang === 'fr';
  const commonDict = EATS_COPY[lang];

  const [loadingEvents, setLoadingEvents] = useState(true);
  const [events, setEvents] = useState<EventDoc[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Camera scanner state
  const [scannerActive, setScannerActive] = useState(false);
  const [cameraPermissionAsked, setCameraPermissionAsked] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const resumeCameraAfterResultRef = useRef(false);

  // Manual code entry & search state
  const [codeInput, setCodeInput] = useState('');
  const [checking, setChecking] = useState(false);
  const checkingRef = useRef(false);
  const [result, setResult] = useState<CheckInResult | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchTickets, setSearchTickets] = useState<EventTicketDoc[]>([]);
  const [searchLoadedFor, setSearchLoadedFor] = useState<string>('');
  const [loadingSearch, setLoadingSearch] = useState(false);

  const labels = isFr
    ? {
        title: 'Entrée',
        onlineNote: 'Le contrôle d’entrée nécessite une connexion internet.',
        offlineBanner:
          'Pas de connexion internet. Reconnectez-vous avant de contrôler les billets.',
        selectEvent: 'Choisir l’événement',
        noEvents: 'Aucun événement disponible pour le moment.',
        refresh: 'Actualiser',
        cameraTitle: 'Scanner avec la caméra',
        cameraAsk:
          'Autorisez l’accès à la caméra arrière pour lire le code QR du billet.',
        cameraStart: 'Ouvrir la caméra',
        cameraStop: 'Fermer la caméra',
        cameraDenied:
          'Caméra refusée ou indisponible. Entrez le code ou cherchez par nom.',
        cameraHint: 'Pointez la caméra vers le code QR.',
        manualTitle: 'Saisir le code',
        checkBtn: 'Vérifier',
        checking: 'Vérification…',
        searchTitle: 'Chercher par nom ou téléphone',
        searchPlaceholder: 'Nom ou numéro (ex. 670...)',
        loadList: 'Charger la liste',
        refreshList: 'Mettre à jour',
        searchEmpty: 'Aucun billet trouvé.',
        checkInBtn: 'Valider l’entrée',
        statusValid: 'Valide',
        statusUsed: 'Utilisé',
        statusVoid: 'Non valide',
        reasonNotFound: 'Aucun billet ne correspond à ce code.',
        reasonBadCode: 'Le code doit contenir 10 caractères valides.',
        reasonVoid: 'Ce billet a été annulé ou remboursé.',
        reasonOffline: 'Connexion internet requise pour vérifier.',
        otherEventLabel: 'Événement du billet',
        nextGuest: 'Billet suivant',
      }
    : {
        title: 'Door',
        onlineNote: 'Door checking needs a working internet connection.',
        offlineBanner:
          'No internet connection. Reconnect before checking tickets.',
        selectEvent: 'Choose event',
        noEvents: 'No events available yet.',
        refresh: 'Refresh',
        cameraTitle: 'Scan with phone camera',
        cameraAsk:
          'Allow access to your back camera so YoYo can read the ticket QR code.',
        cameraStart: 'Start camera',
        cameraStop: 'Stop camera',
        cameraDenied:
          'Camera permission denied or unavailable. Type the code or search by name instead.',
        cameraHint: 'Point the camera at the ticket QR code.',
        manualTitle: 'Type ticket code',
        checkBtn: 'Check ticket',
        checking: 'Checking…',
        searchTitle: 'Search by name or phone',
        searchPlaceholder: 'Guest name or phone number',
        loadList: 'Search guest list',
        refreshList: 'Refresh list',
        searchEmpty: 'No matching tickets found.',
        checkInBtn: 'Check in',
        statusValid: 'Valid',
        statusUsed: 'Used',
        statusVoid: 'Not valid',
        reasonNotFound: 'No ticket matches this code.',
        reasonBadCode: 'Code must be 10 valid letters or numbers.',
        reasonVoid: 'This ticket was cancelled or refunded.',
        reasonOffline: 'Internet connection is needed to check tickets.',
        otherEventLabel: 'Ticket is for',
        nextGuest: 'Check next ticket',
      };

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const loadEvents = useCallback(async () => {
    setLoadingEvents(true);
    try {
      const snap = await getDocs(query(collection(db, 'events'), limit(100)));
      const list = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<EventDoc, 'id'>),
        }))
        .sort((a, b) => {
          if (a.status === 'approved' && b.status !== 'approved') return -1;
          if (b.status === 'approved' && a.status !== 'approved') return 1;
          return a.startsAt.toMillis() - b.startsAt.toMillis();
        });
      setEvents(list);
      setSelectedEventId((prev) => {
        if (prev && list.some((e) => e.id === prev)) return prev;
        return list[0]?.id || '';
      });
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setLoadingEvents(false);
    }
  }, [commonDict.error_generic, onNotify]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setScannerActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || null,
    [events, selectedEventId]
  );

  const runCheckIn = useCallback(
    async (rawValue: string, fromCamera = false) => {
      if (!selectedEventId || checkingRef.current) return;
      checkingRef.current = true;
      setChecking(true);

      if (fromCamera) {
        resumeCameraAfterResultRef.current = true;
        stopCamera();
      } else {
        resumeCameraAfterResultRef.current = false;
      }

      try {
        const checkResult = await checkInTicketAtomic(selectedEventId, rawValue);
        setResult(checkResult);

        if (checkResult.outcome === 'valid') {
          if (typeof checkResult.nextEnteredCount === 'number') {
            setEvents((prev) =>
              prev.map((ev) =>
                ev.id === selectedEventId
                  ? {
                      ...ev,
                      totalEnteredCount: checkResult.nextEnteredCount!,
                    }
                  : ev
              )
            );
          }
          setSearchTickets((prev) =>
            prev.map((t) =>
              t.ticketCode === checkResult.code
                ? { ...t, status: 'used' }
                : t
            )
          );
          setCodeInput('');
        } else if (checkResult.outcome === 'used') {
          setSearchTickets((prev) =>
            prev.map((t) =>
              t.ticketCode === checkResult.code
                ? { ...t, status: 'used' }
                : t
            )
          );
        }
      } catch {
        setResult({
          outcome: 'invalid',
          code: normalizeTicketCode(rawValue),
          reason: navigator.onLine ? 'not_found' : 'offline',
        });
      } finally {
        setChecking(false);
        checkingRef.current = false;
      }
    },
    [selectedEventId, stopCamera]
  );

  const startCamera = useCallback(async () => {
    setCameraPermissionAsked(true);
    setCameraError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraError(labels.cameraDenied);
      return;
    }

    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setScannerActive(true);

      window.setTimeout(() => {
        const video = videoRef.current;
        if (!video || !streamRef.current) return;
        video.srcObject = stream;
        void video.play().catch(() => {
          // Autoplay might wait a frame on some browsers
        });

        let lastScanMs = 0;
        const scanFrame = (now: number) => {
          if (!streamRef.current) return;
          if (
            video.readyState === video.HAVE_ENOUGH_DATA &&
            !checkingRef.current &&
            now - lastScanMs > 180
          ) {
            lastScanMs = now;
            const canvas = canvasRef.current;
            if (canvas) {
              const width = video.videoWidth;
              const height = video.videoHeight;
              if (width > 0 && height > 0) {
                const maxSide = 540;
                const scale = Math.min(1, maxSide / Math.max(width, height));
                canvas.width = Math.round(width * scale);
                canvas.height = Math.round(height * scale);
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                if (ctx) {
                  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
                  const decoded = jsQR(img.data, img.width, img.height, {
                    inversionAttempts: 'dontInvert',
                  });
                  if (decoded?.data) {
                    void runCheckIn(decoded.data, true);
                    return;
                  }
                }
              }
            }
          }
          rafRef.current = window.requestAnimationFrame(scanFrame);
        };

        rafRef.current = window.requestAnimationFrame(scanFrame);
      }, 60);
    } catch {
      stopCamera();
      setCameraError(labels.cameraDenied);
    }
  }, [labels.cameraDenied, runCheckIn, stopCamera]);

  const handleSelectEvent = (nextId: string) => {
    stopCamera();
    setSelectedEventId(nextId);
    setResult(null);
    setSearchQuery('');
    setSearchTickets([]);
    setSearchLoadedFor('');
    setCameraError(null);
  };

  const handleManualSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!codeInput.trim()) return;
    void runCheckIn(codeInput, false);
  };

  const loadGuestList = async () => {
    if (!selectedEventId) return;
    setLoadingSearch(true);
    try {
      const list = await fetchEventTicketsForDoorSearch(selectedEventId);
      setSearchTickets(list);
      setSearchLoadedFor(selectedEventId);
    } catch {
      onNotify(commonDict.error_generic);
    } finally {
      setLoadingSearch(false);
    }
  };

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const digits = searchQuery.replace(/\D/g, '');
    if (!q) return searchTickets.slice(0, 20);
    return searchTickets.filter((t) => {
      const nameMatch = t.holderName.toLowerCase().includes(q);
      const codeMatch = t.ticketCode.toLowerCase().includes(q);
      const phoneMatch = digits.length >= 3 && t.holderPhone.includes(digits);
      return nameMatch || codeMatch || phoneMatch;
    });
  }, [searchQuery, searchTickets]);

  const handleDismissResult = () => {
    const shouldResume = resumeCameraAfterResultRef.current;
    resumeCameraAfterResultRef.current = false;
    setResult(null);
    if (shouldResume && selectedEventId) {
      void startCamera();
    }
  };

  if (loadingEvents) {
    return (
      <div className="bk-admin-stack">
        <EatsSkeleton height="44px" width="40%" />
        <EatsSkeleton height="120px" />
        <EatsSkeleton height="180px" />
      </div>
    );
  }

  return (
    <div className="bk-admin-stack">
      <div className="bk-admin-section-row">
        <h1 className="bk-space-title">{labels.title}</h1>
        <EatsButton variant="off-white" onClick={() => void loadEvents()}>
          {labels.refresh}
        </EatsButton>
      </div>

      {/* Clear round-one online requirement notice */}
      <EatsCard variant={isOnline ? 'sand' : 'lime'} className="bk-admin-card">
        <p className="bk-admin-muted">
          {isOnline ? labels.onlineNote : labels.offlineBanner}
        </p>
      </EatsCard>

      {events.length === 0 ? (
        <EatsCard variant="sand" className="bk-space-empty">
          <p className="bk-space-empty-text">{labels.noEvents}</p>
        </EatsCard>
      ) : (
        <>
          {/* Event picker & entry counter */}
          <EatsCard variant="lime" className="bk-admin-card">
            <label className="bk-field">
              <span className="bk-label">{labels.selectEvent}</span>
              <select
                className="bk-input"
                value={selectedEventId}
                onChange={(e) => handleSelectEvent(e.target.value)}
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {stripDemoLabel(ev.title)} —{' '}
                    {formatEventDateShortDouala(ev.startsAt.toMillis(), lang)}
                  </option>
                ))}
              </select>
            </label>

            {selectedEvent && (
              <div className="ev-door-counter-box">
                <p className="ev-door-counter-text">
                  {commonDict.ev_door_count
                    .replace('{entered}', String(selectedEvent.totalEnteredCount))
                    .replace('{sold}', String(selectedEvent.totalSoldCount))}
                </p>
                <p className="bk-biz-meta">{stripDemoLabel(selectedEvent.venue)}</p>
              </div>
            )}
          </EatsCard>

          {/* 1. Camera QR scanner */}
          <EatsCard variant="sand" className="bk-admin-card">
            <h2 className="bk-admin-section-title">{commonDict.ev_door_scan}</h2>

            {!scannerActive ? (
              <div className="bk-admin-stack">
                <p className="bk-admin-muted">
                  {cameraPermissionAsked && cameraError ? cameraError : labels.cameraAsk}
                </p>
                <EatsButton
                  variant="deep-green"
                  fullWidth
                  onClick={() => void startCamera()}
                  disabled={!selectedEventId || checking}
                >
                  {labels.cameraStart}
                </EatsButton>
              </div>
            ) : (
              <div className="bk-admin-stack">
                <div className="ev-door-camera-box">
                  <video
                    ref={videoRef}
                    className="ev-door-video"
                    playsInline
                    muted
                  />
                  <canvas ref={canvasRef} className="ev-door-canvas-hidden" />
                </div>
                <p className="bk-hint">{labels.cameraHint}</p>
                <EatsButton variant="off-white" fullWidth onClick={stopCamera}>
                  {labels.cameraStop}
                </EatsButton>
              </div>
            )}
          </EatsCard>

          {/* 2. Manual code entry */}
          <EatsCard variant="sand" className="bk-admin-card">
            <h2 className="bk-admin-section-title">{labels.manualTitle}</h2>
            <form className="bk-admin-form" onSubmit={handleManualSubmit} noValidate>
              <label className="bk-field">
                <span className="bk-label">{commonDict.ev_door_enter_code}</span>
                <input
                  type="text"
                  className="bk-input ev-door-code-input"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  maxLength={14}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="ABCD2345EF"
                />
              </label>
              <EatsButton
                type="submit"
                variant="deep-green"
                fullWidth
                disabled={!selectedEventId || !codeInput.trim() || checking}
              >
                {checking ? labels.checking : labels.checkBtn}
              </EatsButton>
            </form>
          </EatsCard>

          {/* 3. Search by holder name or phone number */}
          <EatsCard variant="sand" className="bk-admin-card">
            <div className="bk-admin-section-row">
              <h2 className="bk-admin-section-title">{labels.searchTitle}</h2>
              <EatsButton
                variant="off-white"
                onClick={() => void loadGuestList()}
                disabled={!selectedEventId || loadingSearch}
              >
                {searchLoadedFor === selectedEventId ? labels.refreshList : labels.loadList}
              </EatsButton>
            </div>

            {searchLoadedFor === selectedEventId && (
              <div className="bk-admin-stack">
                <input
                  type="search"
                  className="bk-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={labels.searchPlaceholder}
                />

                {loadingSearch ? (
                  <EatsSkeleton height="64px" />
                ) : filteredTickets.length === 0 ? (
                  <p className="bk-admin-muted">{labels.searchEmpty}</p>
                ) : (
                  <div className="bk-biz-list">
                    {filteredTickets.map((ticket) => (
                      <div key={ticket.ticketCode} className="ev-door-guest-row">
                        <div className="ev-door-guest-info">
                          <div className="bk-biz-chips">
                            <EatsChip
                              variant={
                                ticket.status === 'valid'
                                  ? 'green'
                                  : ticket.status === 'used'
                                    ? 'lime'
                                    : 'muted'
                              }
                            >
                              {ticket.status === 'valid'
                                ? labels.statusValid
                                : ticket.status === 'used'
                                  ? labels.statusUsed
                                  : labels.statusVoid}
                            </EatsChip>
                            <EatsChip variant="sand">{ticket.ticketTypeName}</EatsChip>
                          </div>
                          <p className="bk-biz-name">{ticket.holderName}</p>
                          <p className="bk-biz-meta">
                            +{ticket.holderPhone} · {ticket.ticketCode}
                          </p>
                        </div>

                        {ticket.status === 'valid' && (
                          <EatsButton
                            variant="deep-green"
                            disabled={checking}
                            onClick={() => void runCheckIn(ticket.ticketCode, false)}
                          >
                            {labels.checkInBtn}
                          </EatsButton>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </EatsCard>
        </>
      )}

      {/* Full-screen filled color result overlay */}
      {result && (
        <div
          className={`ev-door-result ev-door-result-${result.outcome}`}
          role="dialog"
          aria-modal="true"
        >
          <div className="ev-door-result-inner">
            <div className="ev-door-result-icon">
              {result.outcome === 'valid' && <ValidResultIcon />}
              {result.outcome === 'used' && <UsedResultIcon />}
              {result.outcome === 'invalid' && <InvalidResultIcon />}
              {result.outcome === 'wrong_event' && <WrongEventResultIcon />}
            </div>

            <h2 className="ev-door-result-word">
              {result.outcome === 'valid' && commonDict.ev_door_valid}
              {result.outcome === 'used' &&
                commonDict.ev_door_used.replace(
                  '{time}',
                  formatDoualaTimeOnly(result.usedAtMs, lang)
                )}
              {result.outcome === 'invalid' && commonDict.ev_door_invalid}
              {result.outcome === 'wrong_event' && commonDict.ev_door_wrong_event}
            </h2>

            {result.code && (
              <p className="ev-door-result-code">{result.code}</p>
            )}

            {result.holderName && (
              <p className="ev-door-result-meta">
                {result.holderName}
                {result.ticketTypeName ? ` · ${result.ticketTypeName}` : ''}
              </p>
            )}

            {result.outcome === 'wrong_event' && result.ticketEventTitle && (
              <p className="ev-door-result-sub">
                {labels.otherEventLabel}: {stripDemoLabel(result.ticketEventTitle)}
              </p>
            )}

            {result.outcome === 'invalid' && result.reason && (
              <p className="ev-door-result-sub">
                {result.reason === 'not_found'
                  ? labels.reasonNotFound
                  : result.reason === 'bad_code'
                    ? labels.reasonBadCode
                    : result.reason === 'void'
                      ? labels.reasonVoid
                      : labels.reasonOffline}
              </p>
            )}

            <button
              type="button"
              className="ev-door-result-btn"
              onClick={handleDismissResult}
            >
              {labels.nextGuest}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
