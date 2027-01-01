import { CheckCircle2, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  isValidFbPixelId,
  isValidGscToken,
  isValidGtmId,
  isValidTikTokPixelId,
} from '../../lib/crypto';

export function AdminTrackingTab() {
  const { state, updateTracking, clearTrackingLogs, trackEvent } = useStore();
  const [draft, setDraft] = useState(state.tracking);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSaved(false);

    if (!isValidGscToken(draft.gscVerificationToken)) {
      setError('Google Search Console verification token must be 8–128 alphanumeric characters, hyphens, or underscores.');
      return;
    }
    if (!isValidGtmId(draft.gtmContainerId)) {
      setError('GTM Container ID must match the format GTM-XXXXXXX.');
      return;
    }
    if (!isValidFbPixelId(draft.fbPixelId)) {
      setError('Meta (Facebook) Pixel ID must contain 10–20 digits only.');
      return;
    }
    if (!isValidTikTokPixelId(draft.tiktokPixelId)) {
      setError('TikTok Pixel ID must be 10–32 alphanumeric characters.');
      return;
    }

    updateTracking(draft);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 3000);
  };

  return (
    <form className="cms-stack" onSubmit={handleSave}>
      <div className="dash-head-row">
        <div>
          <h1 className="dash-title">SEO &amp; Visitor Tracking</h1>
          <p className="muted-caption">
            Configure Google Search Console domain verification, Tag Manager, Meta Pixel, and TikTok Pixel with safe ID validation.
          </p>
        </div>
        <button type="submit" className="btn btn-primary btn-sm">
          Save Settings
        </button>
      </div>

      {error && <div className="inline-error">{error}</div>}
      {saved && (
        <div className="inline-success">
          <CheckCircle2 size={14} /> SEO &amp; tracking settings saved and applied to document head.
        </div>
      )}

      {/* Google Search Console */}
      <div className="surface-section">
        <h2 className="section-heading-sm">Google Search Console &amp; Domain Verification</h2>
        <div className="form-row-2">
          <div className="field-group">
            <label className="field-label">Verified Domain</label>
            <input
              type="text"
              className="field-input"
              placeholder="materialflask.com"
              value={draft.gscDomain}
              onChange={(e) => setDraft({ ...draft, gscDomain: e.target.value })}
            />
          </div>
          <div className="field-group">
            <label className="field-label">HTML Meta Verification Token</label>
            <input
              type="text"
              className="field-input mono-text"
              placeholder="e.g. a1B2c3D4e5F6g7H8..."
              value={draft.gscVerificationToken}
              onChange={(e) => setDraft({ ...draft, gscVerificationToken: e.target.value })}
            />
          </div>
        </div>
        <div className="form-row-2">
          <div className="field-group">
            <label className="field-label">Sitemap Path</label>
            <input
              type="text"
              className="field-input mono-text"
              value={draft.sitemapPath}
              onChange={(e) => setDraft({ ...draft, sitemapPath: e.target.value })}
            />
          </div>
          <div className="field-group checkbox-align">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={draft.allowIndexing}
                onChange={(e) => setDraft({ ...draft, allowIndexing: e.target.checked })}
              />
              <span>Allow search engine indexing (robots index, follow)</span>
            </label>
          </div>
        </div>
        {draft.gscVerificationToken && isValidGscToken(draft.gscVerificationToken) && (
          <div className="code-preview-box mono-text">
            {`<meta name="google-site-verification" content="${draft.gscVerificationToken.trim()}" />`}
          </div>
        )}
      </div>

      {/* Google Tag Manager */}
      <div className="surface-section">
        <div className="section-head-split">
          <h2 className="section-heading-sm">Google Tag Manager</h2>
          <button
            type="button"
            className={`toggle-pill-btn${draft.gtmEnabled ? ' is-on' : ''}`}
            onClick={() => setDraft({ ...draft, gtmEnabled: !draft.gtmEnabled })}
          >
            {draft.gtmEnabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>
        <div className="field-group">
          <label className="field-label">GTM Container ID</label>
          <input
            type="text"
            className="field-input mono-text"
            placeholder="GTM-XXXXXXX"
            value={draft.gtmContainerId}
            onChange={(e) => setDraft({ ...draft, gtmContainerId: e.target.value.toUpperCase() })}
          />
        </div>
      </div>

      {/* Facebook / Meta Pixel */}
      <div className="surface-section">
        <div className="section-head-split">
          <h2 className="section-heading-sm">Facebook (Meta) Pixel</h2>
          <button
            type="button"
            className={`toggle-pill-btn${draft.fbPixelEnabled ? ' is-on' : ''}`}
            onClick={() => setDraft({ ...draft, fbPixelEnabled: !draft.fbPixelEnabled })}
          >
            {draft.fbPixelEnabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>
        <div className="field-group">
          <label className="field-label">Meta Pixel ID (10–20 digits)</label>
          <input
            type="text"
            className="field-input mono-text"
            placeholder="123456789012345"
            value={draft.fbPixelId}
            onChange={(e) => setDraft({ ...draft, fbPixelId: e.target.value })}
          />
        </div>
        <div className="checkbox-grid">
          {(
            [
              ['pageView', 'PageView'],
              ['viewContent', 'ViewContent'],
              ['addToCart', 'AddToCart'],
              ['initiateCheckout', 'InitiateCheckout'],
              ['purchase', 'Purchase'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="checkbox-label">
              <input
                type="checkbox"
                checked={draft.fbEvents[key]}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    fbEvents: { ...draft.fbEvents, [key]: e.target.checked },
                  })
                }
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* TikTok Pixel */}
      <div className="surface-section">
        <div className="section-head-split">
          <h2 className="section-heading-sm">TikTok Pixel</h2>
          <button
            type="button"
            className={`toggle-pill-btn${draft.tiktokEnabled ? ' is-on' : ''}`}
            onClick={() => setDraft({ ...draft, tiktokEnabled: !draft.tiktokEnabled })}
          >
            {draft.tiktokEnabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>
        <div className="field-group">
          <label className="field-label">TikTok Pixel ID</label>
          <input
            type="text"
            className="field-input mono-text"
            placeholder="C123456789ABCDEF"
            value={draft.tiktokPixelId}
            onChange={(e) => setDraft({ ...draft, tiktokPixelId: e.target.value })}
          />
        </div>
        <div className="checkbox-grid">
          {(
            [
              ['pageView', 'PageView'],
              ['viewContent', 'ViewContent'],
              ['addToCart', 'AddToCart'],
              ['initiateCheckout', 'InitiateCheckout'],
              ['completePayment', 'CompletePayment'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="checkbox-label">
              <input
                type="checkbox"
                checked={draft.tiktokEvents[key]}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    tiktokEvents: { ...draft.tiktokEvents, [key]: e.target.checked },
                  })
                }
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Live local event inspector */}
      <div className="surface-section">
        <div className="section-head-split">
          <h2 className="section-heading-sm">Visitor Tracking Event Log ({state.trackingLogs.length})</h2>
          <div className="row-actions">
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => trackEvent('PageView', 'Admin test event')}
            >
              Send Test Event
            </button>
            <button type="button" className="icon-btn-sm danger" onClick={clearTrackingLogs} aria-label="Clear logs">
              <Trash2 size={14} />
            </button>
          </div>
        </div>
        {state.trackingLogs.length === 0 ? (
          <p className="muted-caption">
            Enable GTM, Meta Pixel, or TikTok Pixel with a valid ID above, then browse or click "Send Test Event" to inspect dispatched tracking events safely.
          </p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Channel</th>
                  <th>Event</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {state.trackingLogs.slice(0, 15).map((log) => (
                  <tr key={log.id}>
                    <td className="mono-text tabular-nums">{new Date(log.timestamp).toLocaleTimeString()}</td>
                    <td>{log.channel}</td>
                    <td><strong>{log.eventName}</strong></td>
                    <td>{log.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </form>
  );
}
