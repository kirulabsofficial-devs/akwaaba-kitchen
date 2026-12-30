import { Clock, ExternalLink, MapPin, MessageCircle, Phone } from 'lucide-react';
import { RESTAURANT_CONFIG } from '../config/restaurantConfig';

export function StoryVisitFooter() {
  const hasConfiguredWa = Boolean(RESTAURANT_CONFIG.contact.whatsappNumber.replace(/[^\d]/g, ''));
  const waHref = hasConfiguredWa
    ? `https://wa.me/${RESTAURANT_CONFIG.contact.whatsappNumber.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
        `Hello ${RESTAURANT_CONFIG.name}, I would like to ask about today’s menu.`
      )}`
    : null;

  return (
    <>
      {/* Our Story */}
      <section
        id="our-story"
        aria-labelledby="story-heading"
        className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-10 py-16 sm:py-24 scroll-mt-10"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center">
          <div className="md:col-span-6">
            <div className="overflow-hidden rounded-[28px] aspect-[4/3] bg-[#E9E4DD]">
              <img
                src={RESTAURANT_CONFIG.story.image}
                alt={RESTAURANT_CONFIG.story.imageAlt}
                width={800}
                height={600}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="md:col-span-6 md:pl-4">
            <h2
              id="story-heading"
              className="heading-balance text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.1] tracking-[-0.03em] font-semibold"
            >
              <span style={{ color: 'var(--ink)' }}>{RESTAURANT_CONFIG.story.headingStart}</span>{' '}
              <span className="font-light" style={{ color: 'var(--muted-display)' }}>
                {RESTAURANT_CONFIG.story.headingEnd}
              </span>
            </h2>
            <p
              className="mt-5 text-[15.5px] sm:text-[16.5px] leading-[1.7] max-w-[54ch] copy-pretty"
              style={{ color: 'var(--muted)' }}
            >
              {RESTAURANT_CONFIG.story.body}
            </p>
          </div>
        </div>
      </section>

      {/* Visit Us */}
      <section
        id="visit-us"
        aria-labelledby="visit-heading"
        className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-10 py-14 sm:py-20 scroll-mt-10"
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-8">
          <div className="md:col-span-5">
            <h2
              id="visit-heading"
              className="heading-balance text-[clamp(1.75rem,3.4vw,2.45rem)] leading-[1.1] tracking-[-0.03em] font-semibold"
            >
              <span style={{ color: 'var(--ink)' }}>Visit us,</span>{' '}
              <span className="font-light" style={{ color: 'var(--muted-display)' }}>
                in Osu.
              </span>
            </h2>
            <p className="mt-4 text-[14.5px] leading-relaxed max-w-[40ch]" style={{ color: 'var(--muted)' }}>
              {RESTAURANT_CONFIG.location.address}. {RESTAURANT_CONFIG.location.landmark}.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={RESTAURANT_CONFIG.location.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-11 px-5 rounded-full text-[14px] font-semibold transition-colors hover:brightness-95"
                style={{ backgroundColor: 'var(--ink)', color: '#FFFDF9' }}
              >
                <MapPin className="w-4 h-4" strokeWidth={1.85} aria-hidden="true" />
                Google Maps
                <ExternalLink className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
              </a>

              <a
                href={RESTAURANT_CONFIG.contact.phoneHref}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-full text-[14px] font-semibold transition-colors hover:brightness-95"
                style={{ backgroundColor: 'var(--surface-soft)', color: 'var(--ink)' }}
              >
                <Phone className="w-4 h-4" strokeWidth={1.85} aria-hidden="true" />
                Call us
              </a>

              {waHref ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-full text-[14px] font-semibold text-[#FFFDF9] cta-glow"
                >
                  <MessageCircle className="w-4 h-4" strokeWidth={1.9} aria-hidden="true" />
                  WhatsApp
                </a>
              ) : (
                <span
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-full text-[13.5px] font-medium"
                  style={{
                    backgroundColor: 'var(--surface)',
                    color: 'var(--muted)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <MessageCircle className="w-4 h-4" strokeWidth={1.7} aria-hidden="true" />
                  WhatsApp (demo unconfigured)
                </span>
              )}
            </div>
          </div>

          <div className="md:col-span-7 md:pl-8 grid grid-cols-1 sm:grid-cols-2 gap-8">
            <div>
              <div
                className="flex items-center gap-2 text-[14px] font-semibold mb-3"
                style={{ color: 'var(--ink)' }}
              >
                <Clock className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
                Opening hours
              </div>
              <dl className="space-y-2.5 text-[14px]">
                {RESTAURANT_CONFIG.hours.schedule.map((row) => (
                  <div key={row.days} className="flex flex-col">
                    <dt className="font-medium" style={{ color: 'var(--ink)' }}>
                      {row.days}
                    </dt>
                    <dd className="tabular-price" style={{ color: 'var(--muted)' }}>
                      {row.hours}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div>
              <div
                className="flex items-center gap-2 text-[14px] font-semibold mb-3"
                style={{ color: 'var(--ink)' }}
              >
                <MapPin className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
                Delivery areas
              </div>
              <p className="text-[14px] leading-relaxed" style={{ color: 'var(--muted)' }}>
                {RESTAURANT_CONFIG.deliveryAreas.map((a) => a.name).join(', ')}.
              </p>
              <p className="mt-3 text-[13.5px]" style={{ color: 'var(--muted)' }}>
                {RESTAURANT_CONFIG.contact.phoneDisplay}
              </p>
              <p className="mt-1 text-[13.5px]" style={{ color: 'var(--muted)' }}>
                {RESTAURANT_CONFIG.contact.email}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        className="w-full py-10 px-4 sm:px-6 lg:px-10 pb-24 sm:pb-12"
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <div className="mx-auto max-w-[1160px] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5">
            <span
              className="text-[16px] font-bold tracking-[-0.02em]"
              style={{ color: 'var(--ink)' }}
              translate="no"
            >
              {RESTAURANT_CONFIG.name}
            </span>
            <span className="text-[13px]" style={{ color: 'var(--muted)' }}>
              {RESTAURANT_CONFIG.location.neighborhood}, {RESTAURANT_CONFIG.location.city}
            </span>
            <span className="text-[13px]" style={{ color: 'var(--muted)' }}>
              Fictional demo restaurant
            </span>
          </div>

          <p className="text-[13px] font-medium" style={{ color: 'var(--muted)' }}>
            {RESTAURANT_CONFIG.credit.label}{' '}
            <a
              href={RESTAURANT_CONFIG.credit.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline underline-offset-4 transition-colors"
              style={{ color: 'var(--ink)' }}
            >
              {RESTAURANT_CONFIG.credit.company}
            </a>
          </p>
        </div>
      </footer>
    </>
  );
}
