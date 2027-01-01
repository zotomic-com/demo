import { Camera, Globe, Play, PlayCircle, Share2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { isSafeUrl } from '../lib/crypto';
import type { FooterLinkItem, RouteName, SocialLinkItem } from '../types/store';

function renderSocialIcon(platform: SocialLinkItem['platform']) {
  switch (platform) {
    case 'instagram':
      return <Camera size={16} strokeWidth={1.8} />;
    case 'youtube':
      return <PlayCircle size={16} strokeWidth={1.8} />;
    case 'tiktok':
      return <Play size={15} strokeWidth={1.8} />;
    case 'facebook':
    case 'x':
      return <Share2 size={15} strokeWidth={1.8} />;
    default:
      return <Globe size={16} strokeWidth={1.8} />;
  }
}

export function Footer() {
  const { state, navigate } = useStore();
  const { footerCms } = state;

  const handleLink = (link: FooterLinkItem) => {
    if (link.type === 'external') {
      if (isSafeUrl(link.target)) {
        window.open(link.target, '_blank', 'noopener,noreferrer');
      }
      return;
    }
    if (link.type === 'hash') {
      navigate('home', { hash: link.target });
      return;
    }
    navigate(link.target as RouteName);
  };

  return (
    <footer className="site-footer">
      <div className="container footer-grid-wrap">
        <div className="footer-brand-col">
          <div className="footer-brand-row">
            <span className="footer-brand">{footerCms.brand}</span>
            <span className="footer-sep" aria-hidden="true">·</span>
            <span className="footer-tag">{footerCms.tagline}</span>
          </div>
          {footerCms.description && (
            <p className="footer-desc">{footerCms.description}</p>
          )}
        </div>

        <nav className="footer-links-row" aria-label="Footer navigation">
          {footerCms.links.map((link) => (
            <button
              key={link.id}
              type="button"
              className="footer-link-btn"
              onClick={() => handleLink(link)}
            >
              {link.label}
            </button>
          ))}
        </nav>

        <div className="footer-right-col">
          <div className="footer-socials">
            {footerCms.socialLinks.map((soc) => {
              const safe = isSafeUrl(soc.url) ? soc.url : '#';
              return (
                <a
                  key={soc.id}
                  href={safe}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-btn"
                  aria-label={soc.label}
                  title={soc.label}
                >
                  {renderSocialIcon(soc.platform)}
                </a>
              );
            })}
          </div>
          <span className="footer-copy">{footerCms.copyright}</span>
        </div>
      </div>
    </footer>
  );
}
