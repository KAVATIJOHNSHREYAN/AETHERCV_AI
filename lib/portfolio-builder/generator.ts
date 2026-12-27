import { FONT_PAIRS, PortfolioConfig, PortfolioData } from './types'

function esc(value: string | undefined | null): string {
  if (!value) return ''
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function safeUrl(url: string | undefined | null): string {
  if (!url) return ''
  const trimmed = url.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

function getInitials(name: string): string {
  const parts = (name || 'AC').trim().split(/\s+/)
  return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || 'AC'
}

export function generatePortfolioHtml(data: PortfolioData, config: PortfolioConfig): string {
  const font = FONT_PAIRS.find((f) => f.id === config.fontPair) || FONT_PAIRS[0]
  const isDark = config.colorMode === 'dark'
  const accent = config.accentColor || '#4D48E6'
  const tpl = config.templateId

  const radiusMap = {
    sharp: '4px',
    rounded: '16px',
    pill: '28px',
  }
  const radius = tpl === 'brutalist-bold' ? '0px' : radiusMap[config.borderRadius]

  // Template-specific surface palette
  let bg = isDark ? '#07101F' : '#F8FAFC'
  let surface = isDark ? '#111D34' : '#FFFFFF'
  let surfaceAlt = isDark ? '#162440' : '#F1F5F9'
  let text = isDark ? '#F1F5F9' : '#0F172A'
  let muted = isDark ? '#94A3B8' : '#475569'
  let border = isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.1)'

  if (tpl === 'terminal-dev') {
    bg = isDark ? '#050A09' : '#F4F7F5'
    surface = isDark ? '#0B1412' : '#FFFFFF'
    surfaceAlt = isDark ? '#101F1C' : '#E8F0EC'
    border = isDark ? `${accent}44` : `${accent}55`
  } else if (tpl === 'minimal-editorial') {
    bg = isDark ? '#0A0A0A' : '#FFFFFF'
    surface = isDark ? '#141414' : '#FAFAFA'
    surfaceAlt = isDark ? '#1F1F1F' : '#F4F4F5'
  } else if (tpl === 'brutalist-bold') {
    bg = isDark ? '#111111' : '#FFFDF5'
    surface = isDark ? '#1C1C1C' : '#FFFFFF'
    surfaceAlt = isDark ? '#262626' : '#FEF3C7'
    border = isDark ? '#FFFFFF' : '#111111'
  } else if (tpl === 'academic-research') {
    bg = isDark ? '#0B1220' : '#F8FAFC'
    surface = isDark ? '#111B2E' : '#FFFFFF'
  }

  const isSplit = tpl === 'executive-split'
  const isBento = tpl === 'bento-grid'
  const isBrutalist = tpl === 'brutalist-bold'
  const isTerminal = tpl === 'terminal-dev'
  const isAurora = tpl === 'gradient-aurora'
  const isCyber = tpl === 'obsidian-cyber'

  const navItems: { id: string; label: string }[] = []
  if (config.sections.about) navItems.push({ id: 'about', label: 'About' })
  if (config.sections.skills && data.skills.length) navItems.push({ id: 'skills', label: 'Skills' })
  if (config.sections.experience && data.experience.length) navItems.push({ id: 'experience', label: 'Experience' })
  if (config.sections.projects && data.projects.length) navItems.push({ id: 'projects', label: 'Projects' })
  if (config.sections.education && data.education.length) navItems.push({ id: 'education', label: 'Education' })
  if (config.sections.contact) navItems.push({ id: 'contact', label: 'Contact' })

  const socialLinksHtml = [
    data.socials.github && `<a href="${esc(safeUrl(data.socials.github))}" target="_blank" rel="noopener noreferrer" class="social-pill">GitHub ↗</a>`,
    data.socials.linkedin && `<a href="${esc(safeUrl(data.socials.linkedin))}" target="_blank" rel="noopener noreferrer" class="social-pill">LinkedIn ↗</a>`,
    data.socials.twitter && `<a href="${esc(safeUrl(data.socials.twitter))}" target="_blank" rel="noopener noreferrer" class="social-pill">X / Twitter ↗</a>`,
    data.socials.website && `<a href="${esc(safeUrl(data.socials.website))}" target="_blank" rel="noopener noreferrer" class="social-pill">Website ↗</a>`,
  ]
    .filter(Boolean)
    .join('\n')

  const avatarHtml = data.personal.avatarUrl
    ? `<img src="${esc(data.personal.avatarUrl)}" alt="${esc(data.personal.fullName)}" class="avatar-img" />`
    : `<div class="avatar-fallback">${esc(getInitials(data.personal.fullName))}</div>`

  const heroSection = config.sections.hero
    ? `
    <section id="hero" class="hero ${config.animations ? 'reveal' : ''}">
      <div class="hero-inner">
        <div class="hero-top">
          ${avatarHtml}
          ${
            data.personal.availabilityBadge
              ? `<span class="status-badge"><span class="status-dot"></span>${esc(data.personal.availabilityBadge)}</span>`
              : ''
          }
        </div>
        ${isTerminal ? `<div class="terminal-prompt">$ whoami --portfolio</div>` : ''}
        <h1 class="hero-title">${esc(data.personal.fullName || 'Your Name')}</h1>
        <p class="hero-headline">${esc(data.personal.headline)}</p>
        <p class="hero-tagline">${esc(data.personal.tagline)}</p>
        <div class="hero-actions">
          ${data.personal.email ? `<a href="mailto:${esc(data.personal.email)}" class="btn-primary">Get in Touch</a>` : ''}
          ${data.projects.length ? `<a href="#projects" class="btn-secondary">View Projects</a>` : ''}
          ${data.personal.resumeUrl ? `<a href="${esc(safeUrl(data.personal.resumeUrl))}" target="_blank" rel="noopener noreferrer" class="btn-secondary">Resume ↗</a>` : ''}
        </div>
        ${socialLinksHtml ? `<div class="social-row">${socialLinksHtml}</div>` : ''}
      </div>
    </section>`
    : ''

  const aboutSection =
    config.sections.about && data.personal.bio
      ? `
    <section id="about" class="section ${config.animations ? 'reveal' : ''}">
      <div class="section-header">
        <span class="section-kicker">${isTerminal ? '// 01. about' : 'About'}</span>
        <h2 class="section-title">Background &amp; Focus</h2>
      </div>
      <div class="card about-card">
        <p class="about-text">${esc(data.personal.bio)}</p>
        <div class="meta-strip">
          ${data.personal.location ? `<span class="meta-item">📍 ${esc(data.personal.location)}</span>` : ''}
          ${data.personal.email ? `<span class="meta-item">✉️ ${esc(data.personal.email)}</span>` : ''}
          ${data.personal.phone ? `<span class="meta-item">📞 ${esc(data.personal.phone)}</span>` : ''}
        </div>
      </div>
    </section>`
      : ''

  const skillsSection =
    config.sections.skills && data.skills.length > 0
      ? `
    <section id="skills" class="section ${config.animations ? 'reveal' : ''}">
      <div class="section-header">
        <span class="section-kicker">${isTerminal ? '// 02. skills' : 'Capabilities'}</span>
        <h2 class="section-title">Technical Stack</h2>
      </div>
      <div class="skills-grid ${isBento ? 'bento-skills' : ''}">
        ${data.skills
          .map(
            (group) => `
          <div class="card skill-card">
            <h3 class="skill-category">${esc(group.category)}</h3>
            <div class="tag-list">
              ${group.items.map((item) => `<span class="tag">${esc(item)}</span>`).join('')}
            </div>
          </div>`
          )
          .join('')}
      </div>
    </section>`
      : ''

  const experienceSection =
    config.sections.experience && data.experience.length > 0
      ? `
    <section id="experience" class="section ${config.animations ? 'reveal' : ''}">
      <div class="section-header">
        <span class="section-kicker">${isTerminal ? '// 03. experience' : 'Career'}</span>
        <h2 class="section-title">Work Experience</h2>
      </div>
      <div class="timeline">
        ${data.experience
          .map(
            (exp) => `
          <article class="card exp-card">
            <div class="exp-top">
              <div>
                <h3 class="exp-role">${esc(exp.role)}</h3>
                <p class="exp-company">${esc(exp.company)}${exp.location ? ` · ${esc(exp.location)}` : ''}</p>
              </div>
              <span class="period-badge">${esc(exp.startDate)} — ${esc(exp.endDate || 'Present')}</span>
            </div>
            ${exp.description ? `<p class="exp-desc">${esc(exp.description)}</p>` : ''}
            ${
              exp.highlights && exp.highlights.length > 0
                ? `<ul class="exp-list">${exp.highlights
                    .filter((h) => h.trim())
                    .map((h) => `<li>${esc(h)}</li>`)
                    .join('')}</ul>`
                : ''
            }
          </article>`
          )
          .join('')}
      </div>
    </section>`
      : ''

  const projectsSection =
    config.sections.projects && data.projects.length > 0
      ? `
    <section id="projects" class="section ${config.animations ? 'reveal' : ''}">
      <div class="section-header">
        <span class="section-kicker">${isTerminal ? '// 04. projects' : 'Selected Work'}</span>
        <h2 class="section-title">Featured Projects</h2>
      </div>
      <div class="projects-grid ${isBento ? 'bento-projects' : ''}">
        ${data.projects
          .map(
            (proj, idx) => `
          <article class="card project-card ${isBento && idx === 0 ? 'bento-span-2' : ''}">
            <div class="project-top">
              <div class="project-title-row">
                <h3 class="project-name">${esc(proj.name)}</h3>
                ${proj.featured ? `<span class="featured-pill">Featured</span>` : ''}
              </div>
              ${
                proj.stars !== undefined && proj.stars > 0
                  ? `<span class="star-badge">★ ${proj.stars}</span>`
                  : proj.language
                  ? `<span class="star-badge">${esc(proj.language)}</span>`
                  : ''
              }
            </div>
            <p class="project-desc">${esc(proj.description)}</p>
            <div class="tag-list">
              ${proj.techStack.map((tech) => `<span class="tag tag-sm">${esc(tech)}</span>`).join('')}
            </div>
            <div class="project-links">
              ${proj.liveUrl ? `<a href="${esc(safeUrl(proj.liveUrl))}" target="_blank" rel="noopener noreferrer" class="link-btn">Live Demo ↗</a>` : ''}
              ${proj.repoUrl ? `<a href="${esc(safeUrl(proj.repoUrl))}" target="_blank" rel="noopener noreferrer" class="link-btn link-muted">Source Code ↗</a>` : ''}
            </div>
          </article>`
          )
          .join('')}
      </div>
    </section>`
      : ''

  const educationSection =
    config.sections.education && data.education.length > 0
      ? `
    <section id="education" class="section ${config.animations ? 'reveal' : ''}">
      <div class="section-header">
        <span class="section-kicker">${isTerminal ? '// 05. education' : 'Academics'}</span>
        <h2 class="section-title">Education</h2>
      </div>
      <div class="edu-grid">
        ${data.education
          .map(
            (edu) => `
          <div class="card edu-card">
            <div class="exp-top">
              <div>
                <h3 class="exp-role">${esc(edu.degree)}</h3>
                <p class="exp-company">${esc(edu.institution)}</p>
              </div>
              <span class="period-badge">${esc(edu.period)}</span>
            </div>
            ${edu.gpa ? `<p class="edu-gpa">GPA / Score: <strong>${esc(edu.gpa)}</strong></p>` : ''}
            ${edu.details ? `<p class="exp-desc">${esc(edu.details)}</p>` : ''}
          </div>`
          )
          .join('')}
      </div>
    </section>`
      : ''

  const certSection =
    config.sections.certifications && data.certifications.length > 0
      ? `
    <section id="certifications" class="section ${config.animations ? 'reveal' : ''}">
      <div class="section-header">
        <span class="section-kicker">${isTerminal ? '// 06. credentials' : 'Credentials'}</span>
        <h2 class="section-title">Certifications</h2>
      </div>
      <div class="cert-grid">
        ${data.certifications
          .map(
            (cert) => `
          <div class="card cert-card">
            <h3 class="cert-name">${esc(cert.name)}</h3>
            <p class="cert-meta">${esc(cert.issuer)} · ${esc(cert.year)}</p>
            ${cert.url ? `<a href="${esc(safeUrl(cert.url))}" target="_blank" rel="noopener noreferrer" class="link-btn">Verify ↗</a>` : ''}
          </div>`
          )
          .join('')}
      </div>
    </section>`
      : ''

  const contactSection = config.sections.contact
    ? `
    <section id="contact" class="section ${config.animations ? 'reveal' : ''}">
      <div class="card contact-card">
        <span class="section-kicker">${isTerminal ? '// 07. contact' : 'Connect'}</span>
        <h2 class="contact-title">Let's build something remarkable.</h2>
        <p class="contact-sub">Have an opportunity, project, or collaboration in mind? Reach out directly.</p>
        <div class="hero-actions" style="justify-content:center;">
          ${data.personal.email ? `<a href="mailto:${esc(data.personal.email)}" class="btn-primary">Email ${esc(data.personal.email)}</a>` : ''}
          ${data.personal.email ? `<button type="button" class="btn-secondary" onclick="copyEmail('${esc(data.personal.email)}', this)">Copy Email</button>` : ''}
        </div>
      </div>
    </section>`
    : ''

  const mainContent = `
    ${!isSplit ? heroSection : ''}
    ${aboutSection}
    ${skillsSection}
    ${experienceSection}
    ${projectsSection}
    ${educationSection}
    ${certSection}
    ${contactSection}
  `

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(data.personal.fullName)} — ${esc(data.personal.headline)}</title>
  <meta name="description" content="${esc(data.personal.tagline || data.personal.bio)}" />
  <meta property="og:title" content="${esc(data.personal.fullName)} — Portfolio" />
  <meta property="og:description" content="${esc(data.personal.headline)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${font.googleUrl}" rel="stylesheet" />
  <style>
    :root {
      --bg: ${bg};
      --surface: ${surface};
      --surface-alt: ${surfaceAlt};
      --text: ${text};
      --muted: ${muted};
      --border: ${border};
      --accent: ${accent};
      --radius: ${radius};
      --font-heading: ${font.heading};
      --font-body: ${font.body};
      --font-mono: ${font.mono};
    }
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body {
      font-family: var(--font-body);
      background-color: var(--bg);
      color: var(--text);
      line-height: 1.65;
      min-height: 100vh;
      overflow-x: hidden;
      ${
        isCyber
          ? `background-image: radial-gradient(circle at 15% 15%, ${accent}22 0%, transparent 45%), radial-gradient(circle at 85% 80%, #2662EB1F 0%, transparent 45%);`
          : isAurora
          ? `background-image: radial-gradient(ellipse at top left, ${accent}33 0%, transparent 50%), radial-gradient(ellipse at bottom right, #06B6D428 0%, transparent 50%);`
          : ''
      }
    }
    a { color: inherit; text-decoration: none; }
    .container { max-width: 1080px; margin: 0 auto; padding: 0 24px; }

    /* Navbar */
    .navbar {
      position: sticky; top: 0; z-index: 50;
      backdrop-filter: blur(14px);
      background: ${isDark ? 'rgba(7, 16, 31, 0.78)' : 'rgba(255, 255, 255, 0.85)'};
      border-bottom: ${isBrutalist ? `3px solid var(--border)` : `1px solid var(--border)`};
    }
    .nav-inner {
      max-width: 1080px; margin: 0 auto; padding: 14px 24px;
      display: flex; align-items: center; justify-content: space-between; gap: 16px;
    }
    .nav-brand {
      font-family: var(--font-heading); font-weight: 800; font-size: 1.05rem;
      letter-spacing: -0.02em; display: flex; align-items: center; gap: 8px;
    }
    .brand-dot { width: 10px; height: 10px; border-radius: 999px; background: var(--accent); display: inline-block; }
    .nav-links { display: flex; gap: 20px; flex-wrap: wrap; }
    .nav-links a { font-size: 0.88rem; font-weight: 500; color: var(--muted); transition: color 0.2s; }
    .nav-links a:hover { color: var(--accent); }

    /* Split Layout */
    .split-layout {
      max-width: 1200px; margin: 0 auto; padding: 40px 24px 80px;
      display: grid; grid-template-columns: 340px 1fr; gap: 40px; align-items: start;
    }
    .split-sidebar { position: sticky; top: 88px; }

    /* Hero */
    .hero { padding: 72px 0 48px; }
    .split-sidebar .hero { padding: 0; }
    .hero-top { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-bottom: 24px; }
    .avatar-img, .avatar-fallback {
      width: 68px; height: 68px; border-radius: ${isBrutalist ? '0px' : '999px'};
      object-fit: cover; border: 2px solid var(--accent);
    }
    .avatar-fallback {
      display: flex; align-items: center; justify-content: center;
      font-family: var(--font-heading); font-weight: 800; font-size: 1.3rem;
      background: ${accent}22; color: var(--accent);
    }
    .status-badge {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 6px 14px; border-radius: 999px; font-size: 0.8rem; font-weight: 600;
      background: ${accent}1A; color: var(--accent); border: 1px solid ${accent}44;
    }
    .status-dot { width: 8px; height: 8px; border-radius: 999px; background: var(--accent); }
    .terminal-prompt {
      font-family: var(--font-mono); font-size: 0.85rem; color: var(--accent);
      margin-bottom: 10px; letter-spacing: 0.02em;
    }
    .hero-title {
      font-family: var(--font-heading);
      font-size: clamp(2.2rem, 5vw, 3.6rem);
      font-weight: 800; line-height: 1.1; letter-spacing: -0.03em; margin-bottom: 14px;
    }
    .split-sidebar .hero-title { font-size: 2rem; }
    .hero-headline {
      font-size: clamp(1.1rem, 2.2vw, 1.4rem); font-weight: 600;
      color: var(--accent); margin-bottom: 12px;
    }
    .hero-tagline { font-size: 1.02rem; color: var(--muted); max-width: 640px; margin-bottom: 28px; }
    .hero-actions { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 24px; }
    .btn-primary {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 11px 22px; border-radius: var(--radius); font-weight: 600; font-size: 0.92rem;
      background: var(--accent); color: #FFFFFF; border: ${isBrutalist ? '2px solid #111' : '1px solid transparent'};
      box-shadow: ${isBrutalist ? '4px 4px 0 #111' : `0 8px 24px ${accent}40`};
      transition: transform 0.2s, opacity 0.2s; cursor: pointer;
    }
    .btn-primary:hover { transform: translateY(-2px); opacity: 0.95; }
    .btn-secondary {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 11px 22px; border-radius: var(--radius); font-weight: 600; font-size: 0.92rem;
      background: var(--surface); color: var(--text);
      border: ${isBrutalist ? '2px solid var(--border)' : '1px solid var(--border)'};
      box-shadow: ${isBrutalist ? '4px 4px 0 var(--border)' : 'none'};
      transition: transform 0.2s, border-color 0.2s; cursor: pointer;
    }
    .btn-secondary:hover { transform: translateY(-2px); border-color: var(--accent); }
    .social-row { display: flex; gap: 10px; flex-wrap: wrap; }
    .social-pill {
      font-size: 0.82rem; font-weight: 600; color: var(--muted);
      padding: 6px 12px; border-radius: 999px; background: var(--surface);
      border: 1px solid var(--border); transition: all 0.2s;
    }
    .social-pill:hover { color: var(--accent); border-color: var(--accent); }

    /* Sections */
    .section { padding: 40px 0; }
    .section-header { margin-bottom: 24px; }
    .section-kicker {
      display: block; font-family: var(--font-mono); font-size: 0.78rem;
      text-transform: uppercase; letter-spacing: 0.12em; color: var(--accent); margin-bottom: 6px;
    }
    .section-title {
      font-family: var(--font-heading); font-size: clamp(1.5rem, 3vw, 2rem);
      font-weight: 700; letter-spacing: -0.02em;
    }

    /* Cards */
    .card {
      background: var(--surface);
      border: ${isBrutalist ? '2.5px solid var(--border)' : '1px solid var(--border)'};
      border-radius: var(--radius);
      padding: 24px;
      ${isBrutalist ? `box-shadow: 6px 6px 0 var(--border);` : ''}
      ${isCyber || isAurora ? 'backdrop-filter: blur(12px);' : ''}
      transition: transform 0.22s ease, border-color 0.22s ease;
    }
    .card:hover {
      ${config.animations ? 'transform: translateY(-3px);' : ''}
      border-color: ${accent}88;
    }

    /* About */
    .about-text { font-size: 1rem; color: var(--text); margin-bottom: 18px; }
    .meta-strip { display: flex; gap: 18px; flex-wrap: wrap; font-size: 0.86rem; color: var(--muted); }

    /* Skills */
    .skills-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 16px; }
    .skill-category { font-family: var(--font-heading); font-size: 0.98rem; font-weight: 700; margin-bottom: 12px; color: var(--accent); }
    .tag-list { display: flex; flex-wrap: wrap; gap: 8px; }
    .tag {
      font-size: 0.8rem; font-weight: 500; padding: 5px 11px;
      border-radius: ${isBrutalist ? '0px' : '999px'};
      background: var(--surface-alt); color: var(--text); border: 1px solid var(--border);
    }
    .tag-sm { font-size: 0.74rem; padding: 3px 9px; font-family: var(--font-mono); }

    /* Experience */
    .timeline { display: flex; flex-direction: column; gap: 18px; }
    .exp-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; margin-bottom: 10px; }
    .exp-role { font-family: var(--font-heading); font-size: 1.12rem; font-weight: 700; }
    .exp-company { font-size: 0.92rem; color: var(--accent); font-weight: 600; }
    .period-badge {
      font-family: var(--font-mono); font-size: 0.76rem; color: var(--muted);
      padding: 4px 10px; border-radius: 999px; background: var(--surface-alt); border: 1px solid var(--border);
    }
    .exp-desc { font-size: 0.94rem; color: var(--muted); margin-bottom: 10px; }
    .exp-list { padding-left: 18px; display: flex; flex-direction: column; gap: 6px; font-size: 0.92rem; color: var(--text); }

    /* Projects */
    .projects-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 18px; }
    .bento-span-2 { grid-column: span 2; }
    .project-card { display: flex; flex-direction: column; gap: 14px; }
    .project-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .project-title-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .project-name { font-family: var(--font-heading); font-size: 1.15rem; font-weight: 700; }
    .featured-pill {
      font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em;
      padding: 2px 8px; border-radius: 999px; background: ${accent}22; color: var(--accent);
    }
    .star-badge { font-family: var(--font-mono); font-size: 0.78rem; color: var(--muted); }
    .project-desc { font-size: 0.92rem; color: var(--muted); flex: 1; }
    .project-links { display: flex; gap: 14px; margin-top: 4px; }
    .link-btn { font-size: 0.86rem; font-weight: 600; color: var(--accent); }
    .link-btn:hover { text-decoration: underline; }
    .link-muted { color: var(--muted); }

    /* Education & Certs */
    .edu-grid, .cert-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; }
    .edu-gpa { font-size: 0.88rem; color: var(--text); margin-bottom: 6px; }
    .cert-name { font-family: var(--font-heading); font-size: 1rem; font-weight: 700; margin-bottom: 4px; }
    .cert-meta { font-size: 0.85rem; color: var(--muted); margin-bottom: 10px; }

    /* Contact */
    .contact-card { text-align: center; padding: 48px 24px; }
    .contact-title { font-family: var(--font-heading); font-size: clamp(1.6rem, 3.5vw, 2.3rem); font-weight: 800; margin-bottom: 10px; }
    .contact-sub { color: var(--muted); max-width: 520px; margin: 0 auto 24px; }

    /* Footer */
    footer {
      text-align: center; padding: 32px 24px; font-size: 0.82rem; color: var(--muted);
      border-top: 1px solid var(--border); margin-top: 40px;
    }

    /* Animations */
    ${
      config.animations
        ? `.reveal { animation: fadeUp 0.6s ease both; }
           @keyframes fadeUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }`
        : ''
    }

    @media (max-width: 900px) {
      .split-layout { grid-template-columns: 1fr; }
      .split-sidebar { position: static; }
      .bento-span-2 { grid-column: span 1; }
    }
    @media (max-width: 640px) {
      .nav-links { display: none; }
      .hero { padding: 48px 0 32px; }
    }
  </style>
</head>
<body>
  <header class="navbar">
    <div class="nav-inner">
      <a href="#hero" class="nav-brand"><span class="brand-dot"></span>${esc(data.personal.fullName || 'Portfolio')}</a>
      <nav class="nav-links">
        ${navItems.map((n) => `<a href="#${n.id}">${n.label}</a>`).join('')}
      </nav>
    </div>
  </header>

  ${
    isSplit
      ? `<div class="split-layout">
           <aside class="split-sidebar">${heroSection}</aside>
           <main>${mainContent}</main>
         </div>`
      : `<main class="container">${mainContent}</main>`
  }

  <footer>
    <p>© ${new Date().getFullYear()} ${esc(data.personal.fullName)}. Built with AETHERCV AI Portfolio Builder.</p>
  </footer>

  <script>
    function copyEmail(email, btn) {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(email).then(function() {
          var prev = btn.textContent;
          btn.textContent = 'Copied!';
          setTimeout(function() { btn.textContent = prev; }, 1800);
        });
      }
    }
  </script>
</body>
</html>`
}

export function generatePortfolioReadme(data: PortfolioData): string {
  return `# ${data.personal.fullName || 'Personal'} — Portfolio Website

> ${data.personal.headline || 'Developer Portfolio'}

Built and deployed with **AETHERCV AI Portfolio Builder**.

## Quick Start
Open \`index.html\` in any browser, or deploy directly to **Vercel**, **GitHub Pages**, or **Netlify** with zero build configuration.
`
}

export function generateVercelJson(): string {
  return JSON.stringify(
    {
      cleanUrls: true,
      trailingSlash: false,
    },
    null,
    2
  )
}
