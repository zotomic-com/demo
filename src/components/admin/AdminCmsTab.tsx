import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ImageField } from '../ImageField';
import { useStore } from '../../context/StoreContext';
import { generateId } from '../../lib/crypto';
import type { FooterLinkItem, NavMenuItem, SocialLinkItem } from '../../types/store';

interface AdminCmsTabProps {
  section: 'landing' | 'header' | 'footer';
}

export function AdminCmsTab({ section }: AdminCmsTabProps) {
  const { state, updateLandingCms, resetLandingCms, updateHeaderCms, updateFooterCms } =
    useStore();
  const [savedNote, setSavedNote] = useState('');

  const flashSaved = (msg: string) => {
    setSavedNote(msg);
    window.setTimeout(() => setSavedNote(''), 2200);
  };

  if (section === 'landing') {
    const cms = state.landingCms;

    const addSlide = () => {
      updateLandingCms({
        showcaseSlides: [
          ...cms.showcaseSlides,
          {
            id: generateId('stage'),
            src: '',
            alt: 'New showcase angle',
            title: 'New Angle',
            sub: 'Describe this product angle',
          },
        ],
      });
      flashSaved('Slide added.');
    };

    const moveSlide = (idx: number, dir: -1 | 1) => {
      const next = [...cms.showcaseSlides];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return;
      [next[idx], next[target]] = [next[target], next[idx]];
      updateLandingCms({ showcaseSlides: next });
    };

    const addSpecRow = () => {
      updateLandingCms({
        orderSpecs: [...cms.orderSpecs, { key: 'Feature', value: 'Specification detail' }],
      });
    };

    return (
      <div className="cms-stack">
        <div className="dash-head-row">
          <div>
            <h1 className="dash-title">Landing Page Content</h1>
            <p className="muted-caption">
              Upload, edit, or delete every landing page image and text block live.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={() => {
              resetLandingCms();
              flashSaved('Landing page reset to defaults.');
            }}
          >
            <RotateCcw size={14} /> Reset Defaults
          </button>
        </div>
        {savedNote && <div className="inline-success">{savedNote}</div>}

        {/* Hero */}
        <div className="surface-section">
          <h2 className="section-heading-sm">Hero Section</h2>
          <div className="form-row-2">
            <div className="field-group">
              <label className="field-label">Headline</label>
              <input
                type="text"
                className="field-input"
                value={cms.heroTitle}
                onChange={(e) => updateLandingCms({ heroTitle: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Primary Button Text</label>
              <input
                type="text"
                className="field-input"
                value={cms.heroPrimaryCta}
                onChange={(e) => updateLandingCms({ heroPrimaryCta: e.target.value })}
              />
            </div>
          </div>
          <div className="form-row-2">
            <div className="field-group">
              <label className="field-label">Secondary Button Text</label>
              <input
                type="text"
                className="field-input"
                value={cms.heroSecondaryCta}
                onChange={(e) => updateLandingCms({ heroSecondaryCta: e.target.value })}
              />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">Subtitle</label>
            <textarea
              className="field-input field-textarea"
              rows={2}
              value={cms.heroSub}
              onChange={(e) => updateLandingCms({ heroSub: e.target.value })}
            />
          </div>
          <ImageField
            label="Hero Product Image"
            value={cms.heroImage}
            onChange={(url) => updateLandingCms({ heroImage: url })}
          />
        </div>

        {/* Showcase Slides */}
        <div className="surface-section">
          <div className="section-head-split">
            <h2 className="section-heading-sm">Pinned Showcase Slides ({cms.showcaseSlides.length})</h2>
            <button type="button" className="btn btn-primary btn-xs" onClick={addSlide}>
              <Plus size={14} /> Add Slide
            </button>
          </div>

          <div className="cms-list">
            {cms.showcaseSlides.map((slide, idx) => (
              <div key={slide.id} className="cms-item-block">
                <div className="cms-item-head">
                  <strong>Slide {idx + 1}</strong>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="icon-btn-sm"
                      disabled={idx === 0}
                      onClick={() => moveSlide(idx, -1)}
                      aria-label="Move slide up"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn-sm"
                      disabled={idx === cms.showcaseSlides.length - 1}
                      onClick={() => moveSlide(idx, 1)}
                      aria-label="Move slide down"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn-sm danger"
                      onClick={() =>
                        updateLandingCms({
                          showcaseSlides: cms.showcaseSlides.filter((s) => s.id !== slide.id),
                        })
                      }
                      aria-label="Delete slide"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="field-group">
                    <label className="field-label">Title</label>
                    <input
                      type="text"
                      className="field-input"
                      value={slide.title}
                      onChange={(e) => {
                        const next = cms.showcaseSlides.map((s) =>
                          s.id === slide.id ? { ...s, title: e.target.value } : s
                        );
                        updateLandingCms({ showcaseSlides: next });
                      }}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Caption</label>
                    <input
                      type="text"
                      className="field-input"
                      value={slide.sub}
                      onChange={(e) => {
                        const next = cms.showcaseSlides.map((s) =>
                          s.id === slide.id ? { ...s, sub: e.target.value } : s
                        );
                        updateLandingCms({ showcaseSlides: next });
                      }}
                    />
                  </div>
                </div>
                <ImageField
                  label="Slide Image"
                  value={slide.src}
                  onChange={(url) => {
                    const next = cms.showcaseSlides.map((s) =>
                      s.id === slide.id ? { ...s, src: url } : s
                    );
                    updateLandingCms({ showcaseSlides: next });
                  }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Thermal Section */}
        <div className="surface-section">
          <h2 className="section-heading-sm">Thermal Comparison Section</h2>
          <div className="form-row-2">
            <div className="field-group">
              <label className="field-label">Heading</label>
              <input
                type="text"
                className="field-input"
                value={cms.thermalTitle}
                onChange={(e) => updateLandingCms({ thermalTitle: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Cold Metric / Hot Metric</label>
              <div className="form-row-2-tight">
                <input
                  type="text"
                  className="field-input"
                  value={cms.thermalColdValue}
                  onChange={(e) => updateLandingCms({ thermalColdValue: e.target.value })}
                />
                <input
                  type="text"
                  className="field-input"
                  value={cms.thermalHotValue}
                  onChange={(e) => updateLandingCms({ thermalHotValue: e.target.value })}
                />
              </div>
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">Description</label>
            <textarea
              className="field-input field-textarea"
              rows={2}
              value={cms.thermalSub}
              onChange={(e) => updateLandingCms({ thermalSub: e.target.value })}
            />
          </div>
          <div className="form-row-2">
            <ImageField
              label="Cold Image (Left)"
              value={cms.thermalColdImage}
              onChange={(url) => updateLandingCms({ thermalColdImage: url })}
            />
            <ImageField
              label="Hot Image (Right)"
              value={cms.thermalHotImage}
              onChange={(url) => updateLandingCms({ thermalHotImage: url })}
            />
          </div>
        </div>

        {/* Bento Craft Tiles */}
        <div className="surface-section">
          <h2 className="section-heading-sm">Craft Bento Section</h2>
          <div className="field-group">
            <label className="field-label">Section Heading</label>
            <input
              type="text"
              className="field-input"
              value={cms.craftTitle}
              onChange={(e) => updateLandingCms({ craftTitle: e.target.value })}
            />
          </div>
          <div className="cms-list">
            {cms.bentoTiles.map((tile, idx) => (
              <div key={tile.id} className="cms-item-block">
                <strong>Tile {idx + 1}</strong>
                <div className="form-row-2 mt-sm">
                  <div className="field-group">
                    <label className="field-label">Title</label>
                    <input
                      type="text"
                      className="field-input"
                      value={tile.title}
                      onChange={(e) => {
                        const next = cms.bentoTiles.map((t) =>
                          t.id === tile.id ? { ...t, title: e.target.value } : t
                        );
                        updateLandingCms({ bentoTiles: next });
                      }}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Subtitle</label>
                    <input
                      type="text"
                      className="field-input"
                      value={tile.sub}
                      onChange={(e) => {
                        const next = cms.bentoTiles.map((t) =>
                          t.id === tile.id ? { ...t, sub: e.target.value } : t
                        );
                        updateLandingCms({ bentoTiles: next });
                      }}
                    />
                  </div>
                </div>
                {!tile.isSpecsCanvas && (
                  <ImageField
                    label="Tile Image"
                    value={tile.image}
                    onChange={(url) => {
                      const next = cms.bentoTiles.map((t) =>
                        t.id === tile.id ? { ...t, image: url } : t
                      );
                      updateLandingCms({ bentoTiles: next });
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Order Section */}
        <div className="surface-section">
          <div className="section-head-split">
            <h2 className="section-heading-sm">Order Configurator Section</h2>
            <button type="button" className="btn btn-ghost btn-xs" onClick={addSpecRow}>
              <Plus size={14} /> Add Spec Row
            </button>
          </div>
          <div className="form-row-2">
            <div className="field-group">
              <label className="field-label">Product Heading</label>
              <input
                type="text"
                className="field-input"
                value={cms.orderTitle}
                onChange={(e) => updateLandingCms({ orderTitle: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">CTA Label</label>
              <input
                type="text"
                className="field-input"
                value={cms.orderCtaLabel}
                onChange={(e) => updateLandingCms({ orderCtaLabel: e.target.value })}
              />
            </div>
          </div>
          <ImageField
            label="Configurator Product Image"
            value={cms.orderImage}
            onChange={(url) => updateLandingCms({ orderImage: url })}
          />
          <div className="cms-list mt-sm">
            {cms.orderSpecs.map((spec, idx) => (
              <div key={idx} className="inline-edit-row">
                <input
                  type="text"
                  className="field-input"
                  value={spec.key}
                  onChange={(e) => {
                    const next = cms.orderSpecs.map((s, i) =>
                      i === idx ? { ...s, key: e.target.value } : s
                    );
                    updateLandingCms({ orderSpecs: next });
                  }}
                />
                <input
                  type="text"
                  className="field-input"
                  value={spec.value}
                  onChange={(e) => {
                    const next = cms.orderSpecs.map((s, i) =>
                      i === idx ? { ...s, value: e.target.value } : s
                    );
                    updateLandingCms({ orderSpecs: next });
                  }}
                />
                <button
                  type="button"
                  className="icon-btn-sm danger"
                  aria-label="Delete spec row"
                  onClick={() =>
                    updateLandingCms({
                      orderSpecs: cms.orderSpecs.filter((_, i) => i !== idx),
                    })
                  }
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (section === 'header') {
    const h = state.headerCms;

    const addMenuItem = () => {
      const next: NavMenuItem = {
        id: generateId('nav'),
        label: 'New Link',
        target: 'shop',
        type: 'route',
        visible: true,
      };
      updateHeaderCms({ menuItems: [...h.menuItems, next] });
    };

    return (
      <div className="cms-stack">
        <div>
          <h1 className="dash-title">Header Logo &amp; Menu Tabs</h1>
          <p className="muted-caption">
            Customize your brand logo, wordmark, and navigation tabs shown across the site.
          </p>
        </div>

        <div className="surface-section">
          <h2 className="section-heading-sm">Brand Identity</h2>
          <div className="field-group">
            <label className="field-label">Brand Wordmark</label>
            <input
              type="text"
              className="field-input"
              value={h.wordmark}
              onChange={(e) => updateHeaderCms({ wordmark: e.target.value })}
            />
          </div>
          <ImageField
            label="Custom Logo Image (leave empty to keep default mountain mark)"
            value={h.logoImage}
            onChange={(url) => updateHeaderCms({ logoImage: url })}
          />
        </div>

        <div className="surface-section">
          <div className="section-head-split">
            <h2 className="section-heading-sm">Menu Tabs ({h.menuItems.length})</h2>
            <button type="button" className="btn btn-primary btn-xs" onClick={addMenuItem}>
              <Plus size={14} /> Add Tab
            </button>
          </div>
          <div className="cms-list">
            {h.menuItems.map((item) => (
              <div key={item.id} className="inline-edit-row-4">
                <input
                  type="text"
                  className="field-input"
                  value={item.label}
                  onChange={(e) =>
                    updateHeaderCms({
                      menuItems: h.menuItems.map((m) =>
                        m.id === item.id ? { ...m, label: e.target.value } : m
                      ),
                    })
                  }
                />
                <select
                  className="field-input"
                  value={item.type}
                  onChange={(e) =>
                    updateHeaderCms({
                      menuItems: h.menuItems.map((m) =>
                        m.id === item.id
                          ? { ...m, type: e.target.value as NavMenuItem['type'] }
                          : m
                      ),
                    })
                  }
                >
                  <option value="route">Page Route</option>
                  <option value="hash">Landing Section</option>
                  <option value="external">External URL</option>
                </select>
                <input
                  type="text"
                  className="field-input"
                  value={item.target}
                  placeholder={item.type === 'route' ? 'shop' : item.type === 'hash' ? '#craft' : 'https://...'}
                  onChange={(e) =>
                    updateHeaderCms({
                      menuItems: h.menuItems.map((m) =>
                        m.id === item.id ? { ...m, target: e.target.value } : m
                      ),
                    })
                  }
                />
                <div className="row-actions">
                  <button
                    type="button"
                    className={`toggle-pill-btn${item.visible ? ' is-on' : ''}`}
                    onClick={() =>
                      updateHeaderCms({
                        menuItems: h.menuItems.map((m) =>
                          m.id === item.id ? { ...m, visible: !m.visible } : m
                        ),
                      })
                    }
                  >
                    {item.visible ? 'Shown' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    className="icon-btn-sm danger"
                    aria-label="Delete menu tab"
                    onClick={() =>
                      updateHeaderCms({
                        menuItems: h.menuItems.filter((m) => m.id !== item.id),
                      })
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Footer CMS
  const f = state.footerCms;

  const addFooterLink = () => {
    const next: FooterLinkItem = {
      id: generateId('fl'),
      label: 'New Link',
      target: 'shop',
      type: 'route',
    };
    updateFooterCms({ links: [...f.links, next] });
  };

  const addSocial = () => {
    const next: SocialLinkItem = {
      id: generateId('soc'),
      platform: 'instagram',
      label: 'Instagram',
      url: 'https://instagram.com',
    };
    updateFooterCms({ socialLinks: [...f.socialLinks, next] });
  };

  return (
    <div className="cms-stack">
      <div>
        <h1 className="dash-title">Footer Text, Links &amp; Socials</h1>
        <p className="muted-caption">
          Update footer copy, navigation links, and social profiles instantly.
        </p>
      </div>

      <div className="surface-section">
        <h2 className="section-heading-sm">Footer Copy</h2>
        <div className="form-row-2">
          <div className="field-group">
            <label className="field-label">Brand Name</label>
            <input
              type="text"
              className="field-input"
              value={f.brand}
              onChange={(e) => updateFooterCms({ brand: e.target.value })}
            />
          </div>
          <div className="field-group">
            <label className="field-label">Tagline</label>
            <input
              type="text"
              className="field-input"
              value={f.tagline}
              onChange={(e) => updateFooterCms({ tagline: e.target.value })}
            />
          </div>
        </div>
        <div className="field-group">
          <label className="field-label">Description</label>
          <input
            type="text"
            className="field-input"
            value={f.description}
            onChange={(e) => updateFooterCms({ description: e.target.value })}
          />
        </div>
        <div className="field-group">
          <label className="field-label">Copyright Line</label>
          <input
            type="text"
            className="field-input"
            value={f.copyright}
            onChange={(e) => updateFooterCms({ copyright: e.target.value })}
          />
        </div>
      </div>

      <div className="surface-section">
        <div className="section-head-split">
          <h2 className="section-heading-sm">Footer Links ({f.links.length})</h2>
          <button type="button" className="btn btn-primary btn-xs" onClick={addFooterLink}>
            <Plus size={14} /> Add Link
          </button>
        </div>
        <div className="cms-list">
          {f.links.map((link) => (
            <div key={link.id} className="inline-edit-row-4">
              <input
                type="text"
                className="field-input"
                value={link.label}
                onChange={(e) =>
                  updateFooterCms({
                    links: f.links.map((l) =>
                      l.id === link.id ? { ...l, label: e.target.value } : l
                    ),
                  })
                }
              />
              <select
                className="field-input"
                value={link.type}
                onChange={(e) =>
                  updateFooterCms({
                    links: f.links.map((l) =>
                      l.id === link.id
                        ? { ...l, type: e.target.value as FooterLinkItem['type'] }
                        : l
                    ),
                  })
                }
              >
                <option value="route">Page Route</option>
                <option value="hash">Landing Section</option>
                <option value="external">External URL</option>
              </select>
              <input
                type="text"
                className="field-input"
                value={link.target}
                onChange={(e) =>
                  updateFooterCms({
                    links: f.links.map((l) =>
                      l.id === link.id ? { ...l, target: e.target.value } : l
                    ),
                  })
                }
              />
              <button
                type="button"
                className="icon-btn-sm danger"
                aria-label="Delete footer link"
                onClick={() =>
                  updateFooterCms({ links: f.links.filter((l) => l.id !== link.id) })
                }
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="surface-section">
        <div className="section-head-split">
          <h2 className="section-heading-sm">Social Links ({f.socialLinks.length})</h2>
          <button type="button" className="btn btn-primary btn-xs" onClick={addSocial}>
            <Plus size={14} /> Add Social
          </button>
        </div>
        <div className="cms-list">
          {f.socialLinks.map((soc) => (
            <div key={soc.id} className="inline-edit-row-4">
              <select
                className="field-input"
                value={soc.platform}
                onChange={(e) =>
                  updateFooterCms({
                    socialLinks: f.socialLinks.map((s) =>
                      s.id === soc.id
                        ? { ...s, platform: e.target.value as SocialLinkItem['platform'] }
                        : s
                    ),
                  })
                }
              >
                <option value="instagram">Instagram</option>
                <option value="youtube">YouTube</option>
                <option value="tiktok">TikTok</option>
                <option value="facebook">Facebook</option>
                <option value="x">X / Twitter</option>
                <option value="website">Website</option>
              </select>
              <input
                type="text"
                className="field-input"
                value={soc.label}
                onChange={(e) =>
                  updateFooterCms({
                    socialLinks: f.socialLinks.map((s) =>
                      s.id === soc.id ? { ...s, label: e.target.value } : s
                    ),
                  })
                }
              />
              <input
                type="url"
                className="field-input"
                value={soc.url}
                onChange={(e) =>
                  updateFooterCms({
                    socialLinks: f.socialLinks.map((s) =>
                      s.id === soc.id ? { ...s, url: e.target.value } : s
                    ),
                  })
                }
              />
              <button
                type="button"
                className="icon-btn-sm danger"
                aria-label="Delete social link"
                onClick={() =>
                  updateFooterCms({
                    socialLinks: f.socialLinks.filter((s) => s.id !== soc.id),
                  })
                }
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
