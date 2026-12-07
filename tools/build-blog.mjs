// ブログのビルド：_posts-src/*.html（先頭にフロントマター）→ blog.html・blog/<slug>.html・sitemap.xml
// 使い方: node tools/build-blog.mjs
// フロントマター: title / description / date(YYYY-MM-DD) / category / slug / draft(true なら出力しない)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://shibue-shoten.github.io/shibue320';
const SRC = path.join(root, '_posts-src');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function parse(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error('フロントマターがありません: ' + file);
  const meta = {};
  m[1].split('\n').forEach(l => { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
  for (const k of ['title', 'description', 'date', 'category', 'slug']) if (!meta[k]) throw new Error(`${file}: ${k} がありません`);
  if (!/^[a-z0-9-]+$/.test(meta.slug)) throw new Error(`${file}: slug は半角英数とハイフンのみ`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date)) throw new Error(`${file}: date は YYYY-MM-DD`);
  return { ...meta, body: m[2].replace(/<!--[sS]*?-->/g, '').trim() };
}

const posts = fs.existsSync(SRC)
  ? fs.readdirSync(SRC).filter(f => f.endsWith('.html')).map(f => parse(path.join(SRC, f))).filter(p => p.draft !== 'true')
  : [];
posts.sort((a, b) => b.date.localeCompare(a.date));
const slugs = new Set(); posts.forEach(p => { if (slugs.has(p.slug)) throw new Error('slug 重複: ' + p.slug); slugs.add(p.slug); });
const jp = d => { const [y, m, dd] = d.split('-'); return `${y}年${+m}月${+dd}日`; };

const logo = stroke => `<svg width="48" height="48" viewBox="0 0 120 120" role="img" xmlns="http://www.w3.org/2000/svg">
  <title>渋江商店ロゴ</title>
  <polygon points="60,6 106,31 106,81 60,106 14,81 14,31" fill="none" stroke="${stroke}" stroke-width="3"/>
  <polygon points="60,14 98,35 98,77 60,98 22,77 22,35" fill="none" stroke="#D4A017" stroke-width="1.5"/>
  <line x1="32" y1="46" x2="88" y2="46" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
  <line x1="32" y1="58" x2="88" y2="58" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
  <line x1="32" y1="70" x2="88" y2="70" stroke="#D4A017" stroke-width="4" stroke-linecap="round"/>
</svg>`;

// p = ルートへの相対パス（'' または '../'）
function page({ p, title, description, canonical, bodyHtml, ld, ogType = 'website' }) {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <link rel="icon" type="image/png" href="/shibue320/favicon-96x96.png" sizes="96x96" />
  <link rel="icon" type="image/svg+xml" href="/shibue320/favicon.svg" />
  <link rel="shortcut icon" href="/shibue320/favicon.ico" />
  <link rel="apple-touch-icon" sizes="180x180" href="/shibue320/apple-touch-icon.png" />
  <link rel="manifest" href="/shibue320/site.webmanifest" />
  <meta name="google-site-verification" content="BLk--PZ24DdsqaPjQL0l3wmoyHDwbInh8D880oLCnGQ" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="${esc(description)}">
  <title>${esc(title)}</title>
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="${ogType}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:site_name" content="有限会社渋江商店">
  <meta property="og:locale" content="ja_JP">
  <meta name="twitter:card" content="summary">
${ld ? `  <script type="application/ld+json">${JSON.stringify(ld)}</script>\n` : ''}  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&family=Noto+Serif+JP:wght@400;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${p}css/common.css">
  <link rel="stylesheet" href="${p}css/blog.css">
  <link rel="stylesheet" href="${p}css/fx.css">
  <script>document.documentElement.classList.add('js');setTimeout(function(){if(!window.__fx)document.documentElement.classList.add('fx-fail')},3500);</script>
  <script src="${p}js/fx.js" defer></script>
</head>
<body>
  <div class="fx-cover" id="fx-cover"></div>
  <div class="fx-progress"></div>

  <header class="site-header" id="site-header">
    <div class="header-inner">
      <a href="${p}index.html" class="site-logo">
        ${logo('#1A6FBF')}
        <div class="logo-text">
          <span class="company-name">渋江商店</span>
          <span class="company-name-sub">有限会社渋江商店</span>
        </div>
      </a>
      <nav class="site-nav">
        <a href="${p}service.html">サービス</a>
        <a href="${p}company.html">会社概要</a>
        <a href="${p}president.html">代表挨拶</a>
        <a href="${p}recruit.html">採用情報</a>
        <a href="${p}blog.html" class="active">ブログ</a>
        <a href="${p}access.html">アクセス</a>
      </nav>
      <a href="${p}contact.html" class="btn btn-primary header-contact-btn">お問い合わせ</a>
      <button class="hamburger" id="hamburger" aria-label="メニュー">
        <span></span><span></span><span></span>
      </button>
    </div>
  </header>
  <nav class="mobile-menu" id="mobile-menu">
    <a href="${p}service.html" class="mobile-nav-link">サービス</a>
    <a href="${p}company.html" class="mobile-nav-link">会社概要</a>
    <a href="${p}president.html" class="mobile-nav-link">代表挨拶</a>
    <a href="${p}recruit.html" class="mobile-nav-link">採用情報</a>
    <a href="${p}blog.html" class="mobile-nav-link">ブログ</a>
    <a href="${p}access.html" class="mobile-nav-link">アクセス</a>
    <a href="${p}contact.html" class="mobile-nav-link" style="color:var(--color-main);font-weight:700;">お問い合わせ</a>
  </nav>

  <main>
${bodyHtml}
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-inner">
        <div class="footer-brand">
          <div class="site-logo">
            ${logo('#ffffff')}
            <div class="logo-text">
              <span class="company-name">渋江商店</span>
              <span class="company-name-sub" style="color:rgba(255,255,255,0.45);">有限会社渋江商店</span>
            </div>
          </div>
          <p class="footer-desc">創業27年。木質チップ・RPFをはじめとする<br>産業廃棄物運搬のプロフェッショナル。</p>
          <p class="footer-address">〒497-0057 愛知県海部郡蟹江町上川田1-15-3<br>TEL: 0567-69-6371</p>
        </div>
        <div class="footer-nav">
          <p class="footer-nav-title">Navigation</p>
          <ul>
            <li><a href="${p}index.html">トップページ</a></li>
            <li><a href="${p}service.html">サービス</a></li>
            <li><a href="${p}company.html">会社概要</a></li>
            <li><a href="${p}president.html">代表挨拶</a></li>
          </ul>
        </div>
        <div class="footer-nav">
          <p class="footer-nav-title">Information</p>
          <ul>
            <li><a href="${p}blog.html">ブログ</a></li>
            <li><a href="${p}recruit.html">採用情報</a></li>
            <li><a href="${p}access.html">アクセス</a></li>
            <li><a href="${p}contact.html">お問い合わせ</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <small>&copy; 2024 有限会社渋江商店 All Rights Reserved.</small>
        <small><a href="#" style="color:rgba(255,255,255,0.35);">ページトップへ</a></small>
      </div>
    </div>
  </footer>

  <script>
    const header = document.getElementById('site-header');
    window.addEventListener('scroll', () => { header.classList.toggle('scrolled', window.scrollY > 50); }, { passive: true });
    const hamburger = document.getElementById('hamburger');
    const mobileMenu = document.getElementById('mobile-menu');
    hamburger.addEventListener('click', () => { hamburger.classList.toggle('active'); mobileMenu.classList.toggle('open'); });
    document.querySelectorAll('.mobile-nav-link').forEach(l => l.addEventListener('click', () => { hamburger.classList.remove('active'); mobileMenu.classList.remove('open'); }));
  </script>
</body>
</html>
`;
}

const cta = p => `    <section class="contact-cta">
      <div class="container">
        <div class="contact-cta-inner">
          <div class="accent-line" style="justify-content:center;"><p class="sec-subtitle">Contact</p></div>
          <h2 class="sec-title">運搬のご依頼・ご相談はお気軽に</h2>
          <p>お見積りは無料です。運搬量・頻度・エリアなど、<br>まずはお気軽にご相談ください。</p>
          <div class="contact-btns"><a href="${p}contact.html" class="btn btn-primary" style="padding:1rem 2.5rem;">お問い合わせフォーム</a></div>
          <div class="contact-tel-block">
            <span class="contact-tel-label">お電話でのお問い合わせ</span>
            <a href="tel:0567696371" class="contact-tel-number">0567-69-6371</a>
            <span class="contact-tel-time">受付時間：平日 9:00〜18:00</span>
          </div>
        </div>
      </div>
    </section>`;

// ---- 一覧 ----
const listBody = `    <section class="page-hero">
      <div class="container">
        <div class="page-hero-content">
          <span class="page-hero-eyebrow">Blog</span>
          <h1>ブログ</h1>
          <p>木質チップ・RPFの運搬や、運送にまつわる知っておきたい話をお届けします。</p>
          <div class="breadcrumb"><a href="index.html">TOP</a><span class="sep">›</span><span class="current">ブログ</span></div>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="container">
${posts.length ? `        <ul class="post-list">
${posts.map(x => `          <li class="post-card">
            <a href="blog/${x.slug}.html">
              <div class="post-meta"><span class="post-cat">${esc(x.category)}</span><time datetime="${x.date}">${jp(x.date)}</time></div>
              <h2 class="post-title">${esc(x.title)}</h2>
              <p class="post-desc">${esc(x.description)}</p>
              <span class="post-more">続きを読む</span>
            </a>
          </li>`).join('\n')}
        </ul>` : '        <p class="post-empty">記事を準備しています。</p>'}
      </div>
    </section>
${cta('')}`;
fs.writeFileSync(path.join(root, 'blog.html'), page({
  p: '', title: 'ブログ | 有限会社渋江商店',
  description: '有限会社渋江商店のブログ。木質チップ・RPFの運搬、愛知・岐阜・三重・滋賀・静岡エリアの運送、安全運行などについて紹介します。',
  canonical: `${SITE}/blog.html`, bodyHtml: listBody,
}));

// ---- 記事 ----
fs.mkdirSync(path.join(root, 'blog'), { recursive: true });
const keep = new Set(posts.map(x => x.slug + '.html'));
fs.readdirSync(path.join(root, 'blog')).forEach(f => { if (f.endsWith('.html') && !keep.has(f)) fs.unlinkSync(path.join(root, 'blog', f)); });
for (const x of posts) {
  const url = `${SITE}/blog/${x.slug}.html`;
  const others = posts.filter(o => o.slug !== x.slug).slice(0, 3);
  const body = `    <section class="page-hero post-hero">
      <div class="container">
        <div class="page-hero-content">
          <span class="page-hero-eyebrow">${esc(x.category)}</span>
          <h1 class="post-h1" data-nosplit>${esc(x.title)}</h1>
          <p><time datetime="${x.date}">${jp(x.date)}</time></p>
          <div class="breadcrumb"><a href="../index.html">TOP</a><span class="sep">›</span><a href="../blog.html">ブログ</a><span class="sep">›</span><span class="current">${esc(x.title)}</span></div>
        </div>
      </div>
    </section>
    <article class="section">
      <div class="container post-container">
        <div class="post-body">
${x.body}
        </div>
${others.length ? `        <aside class="post-others">
          <p class="post-others-title">ほかの記事</p>
          <ul>
${others.map(o => `            <li><a href="${o.slug}.html"><time datetime="${o.date}">${jp(o.date)}</time>${esc(o.title)}</a></li>`).join('\n')}
          </ul>
        </aside>` : ''}
        <p class="post-back"><a href="../blog.html">← ブログ一覧へ戻る</a></p>
      </div>
    </article>
${cta('../')}`;
  fs.writeFileSync(path.join(root, 'blog', x.slug + '.html'), page({
    p: '../', title: `${x.title} | 有限会社渋江商店`, description: x.description, canonical: url, bodyHtml: body, ogType: 'article',
    ld: {
      '@context': 'https://schema.org', '@type': 'Article', headline: x.title, description: x.description,
      datePublished: x.date, dateModified: x.date, mainEntityOfPage: url,
      author: { '@type': 'Organization', name: '有限会社渋江商店' },
      publisher: { '@type': 'Organization', name: '有限会社渋江商店' },
    },
  }));
}

// ---- sitemap ----
const stat = [['', '1.0'], ['service.html', '0.8'], ['company.html', '0.8'], ['president.html', '0.7'], ['recruit.html', '0.8'], ['access.html', '0.7'], ['contact.html', '0.7'], ['blog.html', '0.7']];
const urls = [
  ...stat.map(([f, pr]) => `  <url><loc>${SITE}/${f}</loc><priority>${pr}</priority></url>`),
  ...posts.map(x => `  <url><loc>${SITE}/blog/${x.slug}.html</loc><lastmod>${x.date}</lastmod><priority>0.6</priority></url>`),
];
fs.writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
console.log(`記事 ${posts.length} 本をビルドしました`);
