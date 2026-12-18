import fs from 'node:fs';
import {quantumRose,roseMark} from './ornaments.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import matter from 'gray-matter';
import MarkdownIt from 'markdown-it';
import footnote from 'markdown-it-footnote';
import texmath from 'markdown-it-texmath';
import katex from 'katex';

export const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const SITE='https://liyuqin606-del.github.io';
const NAME='清枫玉林';
// pagereveal can fire before deferred scripts execute, even on a warm cache.
const pageTurn=fs.readFileSync(path.join(ROOT,'tools/page-turn.js'),'utf8');
export const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shortHash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,10);
const asset=file=>`/${file}?v=${shortHash(path.join(ROOT,file))}`;
const day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const md=new MarkdownIt({html:false,linkify:false,typographer:true})
  .use(footnote).use(texmath,{engine:katex,delimiters:['dollars','brackets','beg_end'],katexOptions:{trust:false,throwOnError:true,strict:'warn',maxExpand:1000}});
md.renderer.rules.footnote_caption=(tokens,idx)=>String(Number(tokens[idx].meta.id)+1);
// Render directly so invalid LaTeX fails the build instead of publishing an error message.
for(const type of ['math_inline','math_inline_double','math_block','math_block_eqno']){
  md.renderer.rules[type]=(tokens,i)=>{
    const display=type!=='math_inline';
    const math=katex.renderToString(tokens[i].content,{displayMode:display,trust:false,throwOnError:true,maxExpand:1000});
    return type==='math_block_eqno'?`<div class="numbered-equation">${math}<span class="equation-number">(${escape(tokens[i].info)})</span></div>`:math;
  };
}

export function renderArticle(body,{separateCover=false}={}){
  const env={};const tokens=md.parse(body,env);const toc=[];let section=0,sub=0;
  for(let i=0;i<tokens.length;i++){
    const token=tokens[i];
    if(token.type!=='heading_open')continue;
    if(token.tag==='h1')throw new Error('正文请从 ## 二级标题开始，文章标题由 front matter 提供。');
    const level=Number(token.tag.slice(1));
    const text=tokens[i+1].content;const id=`section-${toc.length+1}`;
    token.attrSet('id',id);
    if(level===2){section++;sub=0;}else if(level===3)sub++;
    const number=level===2?`${section}`:level===3?`${section}.${sub}`:'';
    if(number){const prefix=new token.constructor('text','',0);prefix.content=`${number}　`;tokens[i+1].children.unshift(prefix);}
    toc.push({id,text,level,number});
  }
  const cover=separateCover?pullCover(tokens):null;
  return {cover,html:md.renderer.render(tokens,md.options,env),toc:toc.filter(t=>t.level<=3)};
}

export function readPosts(directory,{preview=false,today=day()}={}){
  if(!fs.existsSync(directory))return [];
  const posts=[];
  for(const file of fs.readdirSync(directory).filter(f=>f.endsWith('.md'))){
    const {data,content}=matter(fs.readFileSync(path.join(directory,file),'utf8'));
    if(data.published!==true&&!preview)continue;
    const slug=file.slice(0,-3);
    if(['about','index','feed','404'].includes(slug))throw new Error(`此文件名为保留路径：${file}`);
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw new Error(`文章文件名只使用小写字母、数字和连字符：${file}`);
    if(typeof data.title!=='string'||!data.title.trim())throw new Error(`缺少标题：${file}`);
    const date=data.date instanceof Date?data.date.toISOString().slice(0,10):String(data.date||'');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw new Error(`日期无效：${file}`);
    if(data.published===true&&date>today)throw new Error(`发布日期不能为未来日期：${file}`);
    if(!content.trim())throw new Error(`文章没有正文：${file}`);
    const tags=data.tags??[];
    if(!Array.isArray(tags)||tags.some(t=>typeof t!=='string'))throw new Error(`tags 须为文字列表：${file}`);
    const summary=data.summary??'';
    if(typeof summary!=='string')throw new Error(`summary 须为文字：${file}`);
    const rendered=renderArticle(content,{separateCover:true});
    posts.push({slug,verse:data.layout==='verse',title:data.title.trim(),date,tags,summary,body:content,...rendered,minutes:Math.max(1,Math.ceil([...content.replace(/\s/g,'')].length/400)),preview:data.published!==true});
  }
  return posts.sort((a,b)=>b.date.localeCompare(a.date)||a.slug.localeCompare(b.slug));
}

const header=active=>`<a class="skip" href="#main">跳至正文</a>
<header class="header">
 <div class="wrap topbar readerbar">
 <a href="/blog/" class="brand"><svg class="logo" viewBox="0 0 92 66" xmlns="http://www.w3.org/2000/svg" fill="none" xmlns:xlink="http://www.w3.org/1999/xlink" aria-hidden="true">
<g stroke="#191d23" stroke-width="2.65" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-6 45 33)">
<path d="M4 24C15 15 28 7 29 12C30 18 18 34 22 36C26 40 47 17 50 11C46 22 25 71 13 55C6 45 54 33 68 17C80 3 65 5 59 15C52 25 46 46 36 49C28 50 35 38 48 42C64 47 70 52 88 43"/>
</g></svg>清枫玉林</a>
 <nav class="liquid" aria-label="随笔导航"><a href="/blog/" ${active==='index'?'aria-current="page"':active==='article'?'aria-current="location"':''}>文章</a><a href="/blog/about/" ${active==='about'?'aria-current="page"':''}>关于</a><a href="/#writing">主页<svg class="icon i-out" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5 M6 5h13v13"/></svg></a></nav><button class="tool drop" id="theme" type="button" aria-label="Switch to dark mode" data-en="Switch to dark mode" data-zh="切换到深色模式"><svg class="icon i-moon" aria-hidden="true" viewBox="0 0 24 24"><path d="M20.9 13.06A9 9 0 0 1 10.94 3.1a9 9 0 1 0 9.96 9.96Z"/></svg><svg class="icon i-sun" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/></svg></button>
 </div>
</header>`;
const footer=()=>`<footer class="wrap"><span>© ${day().slice(0,4)} 李昱嵚</span><a href="/blog/feed.xml">RSS 订阅</a><a href="#top">回到顶部<svg class="icon i-up" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21V3m-7 7 7-7 7 7"/></svg></a></footer>`;
function shell({title,description,url,active,content,cover,math=false,noindex=false}){
  const name=title===NAME?NAME:title+' · '+NAME;
  return `<!doctype html>
<html id="top" lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(name)} · 李昱嵚</title>
<meta name="author" content="Yuqin Li">
<meta name="theme-color" content="#faf9f5">
<meta name="description" content="${escape(description)}">
<meta property="og:type" content="${math?'article':'website'}">
<meta property="og:title" content="${escape(name)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${SITE+url}">
${cover?`<meta property="og:image" content="${SITE+escape(cover.src)}"><meta property="og:image:alt" content="${escape(cover.alt)}">`:''}
<link rel="canonical" href="${SITE+url}">
${noindex?'<meta name="robots" content="noindex,nofollow">':''}
<link rel="icon" href="/assets/mark.svg">
<link rel="alternate" type="application/rss+xml" title="清枫玉林" href="/blog/feed.xml">
<script>
try{document.documentElement.dataset.theme=localStorage.getItem('yl-theme')||'light'}catch{}
if(performance.getEntriesByType('navigation')[0]?.type==='back_forward')document.documentElement.dataset.arrived='';
</script>
<style>@view-transition{navigation:auto}@media(prefers-reduced-motion:reduce){@view-transition{navigation:none}}</style>
<script>${pageTurn}</script>
<link rel="stylesheet" href="${asset('assets/blog-fonts/fonts.css')}">
<link rel="stylesheet" href="${asset('style.css')}">
<link rel="stylesheet" href="${asset('motion.css')}">
<link rel="stylesheet" href="${asset('reading.css')}">
${math?'<link rel="stylesheet" href="/assets/katex/katex.min.css">':''}
<script defer src="${asset('app.js')}"></script>
<script defer src="${asset('motion.js')}"></script>
${active==='article'?`<script defer src="${asset('reader.js')}"></script>`:''}
${content.includes('class="quantum-rose"')?`<script defer src="${asset('assets/blog/quantum-rose.js')}"></script>`:''}
</head><body>${header(active)}
<main id="main" class="wrap blog">${content}</main>
${footer()}</body></html>`;
}

function entries(posts){
  return `<div class="entries" lang="zh-CN">${posts.map(p=>`
  <a class="entry" href="/blog/${p.slug}/">
    <time datetime="${p.date}">${p.date.replaceAll('-','.')}</time>
    <h3>${escape(p.title)}</h3><p>${escape(p.summary)}</p>
    <svg class="icon i-out" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5 M6 5h13v13"/></svg>
  </a>`).join('')}</div>`;
}

function homepage(posts){
  const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
  return html.replace('<!-- published essays -->',()=>entries(posts.slice(0,4)))
    .replace(/(src|href)="([a-z]+\.(?:js|css))"/g,(_,attr,file)=>attr+'="'+asset(file)+'"');
}

// A standalone image at the beginning of an essay doubles as its cover.
// Pull it from the parser's tokens so the image never appears twice.
function pullCover(tokens){
  const [begin,inline,end]=tokens;
  if(begin?.type!=='paragraph_open'||end?.type!=='paragraph_close'||inline?.children?.length!==1)return null;
  const img=inline.children[0];
  if(img.type!=='image')return null;
  const src=img.attrGet('src');
  if(!/^\/assets\/blog\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|webp|png)$/.test(src))return null;
  if(!fs.existsSync(path.join(ROOT,src)))throw new Error('找不到题图 '+src);
  tokens.splice(0,3);
  const small=src.replace(/\.(png|jpe?g)$/,'.webp');
  return {src,alt:img.content,thumb:fs.existsSync(path.join(ROOT,small))?small:src};
}

// Keep explicit verse breaks in the document. On a narrow measure, the
// second half of a paired line can hang under the opening phrase.
function verseLines(html){
  return html.replace(/^<p>(.*?)<\/p>/s,(original,body)=>{
    if(/<(?!br>)/.test(body))return original;
    const words=new Intl.Segmenter('zh-CN',{granularity:'word'});
    const lines=body.split(/<br>\n?/).map((line,i)=>{
      // Keep whole words together at the balance point on narrow screens.
      const paired=!/，./.test(line)&&!line.includes('&')
        ? Array.from(words.segment(line),part=>part.isWordLike&&part.segment.length>1
          ? '<span class="word">'+part.segment+'</span>' : part.segment).join('')
        : line.replace(/^([^，]+，)(.+)$/, '$1<span class="echo">$2</span>');
      return `<span class="verse-line" style="--order:${Math.min(i,10)}">${paired}</span>`;
    });
    return '<p class="stanza">'+lines.join('<br>\n')+'</p>';
  });
}
const arrow='<svg class="long-arrow" width="46" height="14" viewBox="0 0 46 14" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="M0 7h44m-7-6 7 6-7 6"/></svg>';
const dateLine=p=>`<time datetime="${p.date}">${p.date.replaceAll('-','.')}</time>`;
const journalArt={
  'life-in-four-seasons':'/assets/blog/seasons.svg',
  'towards-ithaca':'/assets/blog/ithaca.svg'
};
function vignette(p,front=false){
  const src=p.cover?.thumb||journalArt[p.slug];
  return src?`<span class="plate"><img src="${escape(src)}" alt="" ${front?'fetchpriority="high"':'loading="lazy"'}></span>`:'';
}
function latest(p){
  const art=vignette(p,true);
  return `<a class="front${art?'':' type-only'}" href="/blog/${p.slug}/">
    <div class="front-text">
      <div class="dateline"><span>${p.preview?'本地预览':'最新随笔'}</span>${dateLine(p)}</div>
      <h2>${escape(p.title)}</h2>
      <div class="invitation">
        <div>${p.summary?`<p>${escape(p.summary)}</p>`:''}
          <div class="read-more">阅读全文 ${arrow}</div>
        </div>
        ${quantumRose()}
      </div>
    </div>${art}
  </a>`;
}
function archive(posts){
  if(!posts.length)return '';
  return `<section class="archive" aria-labelledby="archive-title">
    <div class="archive-head"><h2 id="archive-title">往期随笔</h2><span aria-hidden="true">${roseMark()}</span><a href="/blog/feed.xml" aria-label="RSS 订阅"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="19" r="1.4" fill="currentColor"/><path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16"/></svg>RSS</a></div>
    <div class="shelf">${posts.map(p=>`
    <a class="shelf-link" href="/blog/${p.slug}/">
      ${vignette(p)}
      <div class="book"><h3>${escape(p.title)}</h3><div class="when">${dateLine(p)}<span>${p.minutes} 分钟</span></div></div>
      <p>${escape(p.summary)}</p>${arrow}
    </a>`).join('')}</div>
  </section>`;
}
function indexPage(posts){
  return shell({title:NAME,description:'李昱嵚的中文随笔。关于学习、研究与日常。',url:'/blog/',active:'index',cover:posts[0]?.cover,content:`
    <h1 class="reader-only">清枫玉林 · 李昱嵚的中文随笔</h1>
    ${posts.length?latest(posts[0])+archive(posts.slice(1)):'<p>00 篇随笔</p>'}`});
}

// Reserve the print area before a slow image response so a page turn has a destination.
const printSizes={
  'memories-that-never-happened':[1536,1024],
  'in-the-superlative':[1152,768],
  'the-feast-is-ending':[1536,1024],
  'holding-on-is-everything':[1122,1402]
};
function coverPlate(post){
  const {cover}=post;
  if(!cover)return journalArt[post.slug]?`<div class="cover-art">${vignette(post,true)}</div>`:'';
  const size=printSizes[post.slug];
  const dimensions=size?` style="--print-ratio:${size[0]/size[1]}"`:'';
  return `<a class="plate cover"${dimensions} href="${escape(cover.src)}" aria-label="放大题图" aria-haspopup="dialog">
    <img fetchpriority="high" src="${escape(cover.thumb)}" alt="${escape(cover.alt)}">
    <span class="magnify"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 4H4v4.5m16 0V4h-4.5M4 15.5V20h4.5m7 0H20v-4.5"/></svg></span>
  </a>`;
}
function articlePage(post,next){
  const toc=post.toc.length?`<details class="contents" open><summary>本篇目录</summary>
    <nav aria-label="文章目录">${post.toc.map(t=>`<a class="toc-level-${t.level}" href="#${t.id}">${t.number}　${escape(t.text)}</a>`).join('')}</nav></details>`:'';
  return shell({title:post.title,description:post.summary||post.title+'，李昱嵚的随笔。',url:'/blog/'+post.slug+'/',active:'article',cover:post.cover,math:true,noindex:post.preview,content:`
    <article class="essay spread${post.verse?' verse':''}">
      <div class="pages">
      <header class="folio">
        <a class="dateline" href="/blog/"><span>${post.preview?'本地排版预览 · 不会发布':'随笔'}</span>${dateLine(post)}</a>
        <h1${[...post.title].length>8?' class="extended-title"':''}>${escape(post.title)}</h1>
        <div class="byline">李昱嵚 <span>约 ${post.minutes} 分钟</span></div>
        ${coverPlate(post)}
        ${!post.verse&&post.summary?`<p class="standfirst">${escape(post.summary)}</p>`:''}
      </header>
      <div class="leaf">
        ${toc}
        <div class="prose">${post.verse?verseLines(post.html):post.html}</div>
        <div class="colophon" aria-hidden="true">${roseMark(post.slug)}</div>
      </div>
      </div>
      <nav class="other" aria-label="其他随笔">
        <a href="/blog/"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m14.8 5-7 7 7 7"/></svg> 全部随笔</a>
        ${next?`<a href="/blog/${next.slug}/"><span>接着读</span>${escape(next.title)} ${arrow}</a>`:''}
      </nav>
    </article>
    ${post.cover?`<dialog id="lightbox" aria-label="文章题图"><form method="dialog"><button class="tool" aria-label="关闭大图" autofocus><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg></button></form><img alt="${escape(post.cover.alt)}"></dialog>`:''}`});
}

function aboutPage(){
  return shell({title:'关于这里',description:'清枫玉林，李昱嵚的中文随笔。',url:'/blog/about/',active:'about',
    content:`<div class="journal-about"><div class="essay"><div class="role">清枫玉林</div><h1>关于这里</h1>
<div class="prose"><p>这里是李昱嵚的中文随笔，记录学习、研究与日常中的所见所思。</p>
<p>学术背景与研究方向，收录在<a href="/">个人主页</a>。这里留给文字本身。</p>
<p>可以通过 <a href="/blog/feed.xml">RSS</a> 订阅新文章，也可以<a href="mailto:7805250202@csu.edu.cn">写信给我</a>。</p></div></div>${quantumRose(true)}</div>`});
}

function rss(posts){return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>清枫玉林</title><link>${SITE}/blog/</link><description>李昱嵚的中文随笔</description><language>zh-CN</language><atom:link href="${SITE}/blog/feed.xml" rel="self" type="application/rss+xml"/>${posts.map(p=>`<item><title>${escape(p.title)}</title><link>${SITE}/blog/${p.slug}/</link><guid isPermaLink="true">${SITE}/blog/${p.slug}/</guid><pubDate>${new Date(p.date+'T00:00:00+08:00').toUTCString()}</pubDate><description>${escape(p.summary||p.title)}</description></item>`).join('')}</channel></rss>`;}

export function build({out=path.join(ROOT,'_site'),postsDir=path.join(ROOT,'content/posts'),preview=false}={}){
  // Whitelist site files: source, drafts, dependencies and tools never enter the deployment artifact.
  if(path.resolve(out)===ROOT)throw new Error('输出目录不能是仓库根目录。');
  const posts=readPosts(postsDir,{preview});
  fs.mkdirSync(out,{recursive:true});
  const blog=path.join(out,'blog');
  fs.rmSync(blog,{recursive:true,force:true});
  const write=(relative,text)=>{const dest=path.join(out,relative);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,text);};
  write('index.html',homepage(posts.filter(p=>!p.preview)));
  for(const f of ['style.css','motion.css','kinetic.css','reading.css','reader.js','app.js','form.js','motion.js','signature.js','studies.js','robots.txt','.nojekyll'])fs.copyFileSync(path.join(ROOT,f),path.join(out,f));
  for(const name of ['index.html','AuditFlow-1080p.mp4']){
    fs.mkdirSync(path.join(out,'auditflow'),{recursive:true});
    fs.copyFileSync(path.join(ROOT,'auditflow',name),path.join(out,'auditflow',name));
  }
  fs.cpSync(path.join(ROOT,'assets'),path.join(out,'assets'),{recursive:true});
  const kd=path.join(out,'assets/katex');fs.mkdirSync(kd,{recursive:true});
  fs.copyFileSync(path.join(ROOT,'node_modules/katex/dist/katex.min.css'),path.join(kd,'katex.min.css'));
  fs.cpSync(path.join(ROOT,'node_modules/katex/dist/fonts'),path.join(kd,'fonts'),{recursive:true});
  fs.copyFileSync(path.join(ROOT,'node_modules/katex/LICENSE'),path.join(kd,'LICENSE'));
  write('blog/index.html',indexPage(posts));write('blog/about/index.html',aboutPage());write('blog/feed.xml',rss(posts.filter(p=>!p.preview)));
  posts.forEach((p,i)=>write(`blog/${p.slug}/index.html`,articlePage(p,posts.length>1?posts[(i+1)%posts.length]:null)));
  const urls=['/','/auditflow/','/blog/','/blog/about/',...posts.filter(p=>!p.preview).map(p=>`/blog/${p.slug}/`)];
  write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u=>`<url><loc>${SITE+u}</loc></url>`).join('')}</urlset>`);
  write('404.html',shell({title:'这一页尚未写下',description:'页面不存在。',url:'/404.html',noindex:true,content:'<div class="essay"><p class="role">404</p><h1>这一页尚未写下。</h1><p><a href="/blog/">回到清枫玉林 →</a></p></div>'}));
  console.log(`Built ${posts.length} article(s) → ${out}`);
  return posts;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const preview=process.argv.includes('--preview');
  build({preview,out:path.join(ROOT,preview?'.blog-preview':'_site'),postsDir:path.join(ROOT,preview?'content/drafts':'content/posts')});
}
