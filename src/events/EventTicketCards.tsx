import { EATS_COPY } from '../eats/dictionary';
import type { Lang } from '../yoyo';
import { formatEventDateTimeDouala, stripDemoLabel } from './eventLogic';
import type { EventIssuedTicketDoc } from './types';

interface EventTicketCardsProps {
  lang: Lang;
  tickets: EventIssuedTicketDoc[];
  qrMap: Record<string, string>;
}

/**
 * Renders customer QR ticket cards:
 * - Large sand card (border-radius: 28px)
 * - QR code on an off-white rounded block with generous padding (encodes ONLY the 10-char ticketCode)
 * - Short code in large Plus Jakarta Sans weight 700
 * - Filled status shapes (no lines or outlines)
 */
export function EventTicketCards({ lang, tickets, qrMap }: EventTicketCardsProps) {
  const dict = EATS_COPY[lang];

  if (tickets.length === 0) return null;

  return (
    <section className="ev-ticket-stack" aria-label={dict.ev_ticket_title}>
      <h2 className="bk-admin-section-title">{dict.ev_ticket_title}</h2>

      {tickets.map((ticket) => {
        const isVoid = ticket.status === 'void';
        const isUsed = ticket.status === 'used';
        const qrSrc = qrMap[ticket.ticketCode] || '';
        const statusLabel = isVoid
          ? dict.ev_door_invalid
          : isUsed
            ? dict.ev_ticket_used
            : dict.ev_door_valid;
        const statusClass = isVoid
          ? 'ev-ticket-status ev-ticket-status-void'
          : isUsed
            ? 'ev-ticket-status ev-ticket-status-used'
            : 'ev-ticket-status ev-ticket-status-valid';

        return (
          <article key={ticket.ticketCode} className="ev-ticket-card">
            <div className="ev-ticket-top">
              <span className="ev-ticket-tier">{ticket.ticketTypeName}</span>
              <span className={statusClass}>{statusLabel}</span>
            </div>

            {!isVoid ? (
              <div className="ev-ticket-qr-wrap">
                <div className="ev-ticket-qr-box">
                  {qrSrc ? (
                    <img
                      src={qrSrc}
                      alt={`${dict.ev_ticket_code} ${ticket.ticketCode}`}
                      className="ev-ticket-qr-img"
                      width={220}
                      height={220}
                    />
                  ) : (
                    <div className="ev-ticket-qr-placeholder" aria-hidden="true" />
                  )}
                </div>
                <p className="ev-ticket-hint">{dict.ev_ticket_show}</p>
              </div>
            ) : (
              <div className="ev-ticket-void-block">
                <p className="ev-ticket-void-text">{dict.ev_door_invalid}</p>
              </div>
            )}

            <div className="ev-ticket-code-block">
              <span className="ev-ticket-code-label">{dict.ev_ticket_code}</span>
              <span className="ev-ticket-code">{ticket.ticketCode}</span>
            </div>

            <div className="ev-ticket-details">
              <p className="ev-ticket-event-title">{stripDemoLabel(ticket.eventTitle)}</p>
              <p className="ev-ticket-meta">
                {formatEventDateTimeDouala(ticket.eventStartsAt.toMillis(), lang)}
              </p>
              <p className="ev-ticket-meta">{stripDemoLabel(ticket.eventVenue)}</p>
              <p className="ev-ticket-holder">{ticket.holderName}</p>
            </div>

            {isUsed && ticket.usedAt && (
              <p className="ev-ticket-note">
                {dict.ev_door_used.replace(
                  '{time}',
                  formatEventDateTimeDouala(ticket.usedAt.toMillis(), lang)
                )}
              </p>
            )}

            {!isVoid && (
              <p className="ev-ticket-note">{dict.ev_ticket_offline_note}</p>
            )}
          </article>
        );
      })}
    </section>
  );
}
