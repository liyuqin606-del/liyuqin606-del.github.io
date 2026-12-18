import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {renderArticle,readPosts,build} from './build.mjs';
import {quantumRose,roseMark} from './ornaments.mjs';
const fixture=(t)=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'qingfeng-test-'));t.after(()=>fs.rmSync(d,{recursive:true,force:true}));return d;};
const article=(body='正文。',meta='')=>`---\ntitle: "测试文章"\ndate: "2026-09-01"\npublished: true\n${meta}\n---\n\n${body}`;
test('LaTeX renders server-side, headings have anchors, footnotes round-trip',()=>{
  const {html,toc}=renderArticle('## 直觉\n\n令 $x^2$ 为平方。[^note]\n\n$$\\int_0^1 x\\,dx=\\frac12$$ (1)\n\n[^note]: 注释内容。');
  assert.match(html,/class="katex"/);assert.match(html,/<math /);assert.match(html,/equation-number">\(1\)/);assert.match(html,/id="fn1"/);assert.match(html,/href="#fnref1"/);assert.equal(toc[0].id,'section-1');assert.match(html,/1　直觉/);
  assert.throws(()=>renderArticle('$\\doesnotexist{x}$'),/Undefined control sequence/);
});
test('untrusted markup is escaped; trusted HTML is disabled',()=>{
  const {html}=renderArticle('<script>alert(1)</script>\n\n[link](javascript:alert(1))');
  assert.doesNotMatch(html,/<script|href="javascript:/);assert.match(html,/&lt;script&gt;/);
});
test('only explicitly published posts enter the public build',t=>{
  const d=fixture(t);fs.writeFileSync(path.join(d,'public.md'),article());
  fs.writeFileSync(path.join(d,'secret.md'),article('secret sentence').replace('published: true','published: false'));
  assert.deepEqual(readPosts(d,{today:'2026-09-18'}).map(p=>p.slug),['public']);
  assert.equal(readPosts(d,{preview:true,today:'2026-09-18'}).length,2);
  const out=path.join(fixture(t),'site');build({out,postsDir:d});
  assert.ok(fs.existsSync(path.join(out,'blog/public/index.html')));assert.ok(!fs.existsSync(path.join(out,'blog/secret')));assert.ok(!fs.existsSync(path.join(out,'content')));assert.ok(!fs.existsSync(path.join(out,'node_modules')));
  for(const f of ['blog/index.html','blog/feed.xml','sitemap.xml'])assert.doesNotMatch(fs.readFileSync(path.join(out,f),'utf8'),/secret/);
});
test('reject reserved paths, future or invalid dates and missing bodies',t=>{
  const d=fixture(t),file=path.join(d,'about.md');fs.writeFileSync(file,article());assert.throws(()=>readPosts(d),/保留路径/);fs.unlinkSync(file);
  const p=path.join(d,'valid.md');
  fs.writeFileSync(p,article().replace('2026-09-01','2099-09-01'));assert.throws(()=>readPosts(d),/未来/);
  fs.writeFileSync(p,article().replace('2026-09-01','2026-02-30'));assert.throws(()=>readPosts(d),/日期无效/);
  fs.writeFileSync(p,article(''));assert.throws(()=>readPosts(d),/没有正文/);
});
test('empty collection is honest and rebuild removes withdrawn articles',t=>{
  const d=fixture(t),out=path.join(fixture(t),'site');const file=path.join(d,'withdraw.md');fs.writeFileSync(file,article());build({out,postsDir:d});fs.unlinkSync(file);build({out,postsDir:d});
  assert.ok(!fs.existsSync(path.join(out,'blog/withdraw')));assert.match(fs.readFileSync(path.join(out,'blog/index.html'),'utf8'),/00 篇随笔/);
});

test('the homepage lists the four newest public essays and keeps their permalinks',t=>{
  const d=fixture(t),out=path.join(fixture(t),'site');
  for(let i=1;i<=5;i++){
    fs.writeFileSync(path.join(d,'note-'+i+'.md'),article().replace('09-01','09-0'+i));
  }
  fs.writeFileSync(path.join(d,'unpublished.md'),article().replace('published: true','published: false'));
  build({out,postsDir:d});
  const home=fs.readFileSync(path.join(out,'index.html'),'utf8');
  assert.deepEqual([...home.matchAll(/class="entry" href="\/blog\/([^/]+)\//g)].map(m=>m[1]),['note-5','note-4','note-3','note-2']);
  assert.doesNotMatch(home,/unpublished|<!-- published essays -->/);
  for(const listing of ['blog/index.html','sitemap.xml','blog/feed.xml']){
    const content=fs.readFileSync(path.join(out,listing),'utf8');
    assert.match(content,/\/blog\/note-1\//);
    assert.doesNotMatch(content,/unpublished/);
  }
  for(const [,file] of home.matchAll(/(?:src|href)="\/([a-z]+\.(?:js|css))\?v=/g)){
    assert.ok(fs.existsSync(path.join(out,file)),file);
  }
});

test('AuditFlow ships its interactive page and on-demand video with the paper',t=>{
  const out=path.join(fixture(t),'site');
  build({out,postsDir:fixture(t)});
  const home=fs.readFileSync(path.join(out,'index.html'),'utf8');
  assert.match(home,/href="auditflow\/"/);
  assert.match(home,/href="auditflow\/AuditFlow-1080p\.mp4"/);
  assert.doesNotMatch(home,/<video[^>]*\bsrc=/);
  assert.match(fs.readFileSync(path.join(out,'sitemap.xml'),'utf8'),/\/auditflow\//);
  const demo=fs.readFileSync(path.join(out,'auditflow/index.html'),'utf8');
  assert.match(demo,/id="space"/);
  assert.match(demo,/AuditFlow-1080p\.mp4/);
  assert.ok(fs.statSync(path.join(out,'auditflow/AuditFlow-1080p.mp4')).size>0);
});

test('a leading photograph is shared by the index and article without changing the verse',t=>{
  const d=fixture(t),out=path.join(fixture(t),'site');
  const src='/assets/blog/in-the-superlative.jpg';
  const body='![题图]('+src+')\n\n第一行，后半句。\\\n第二行——\n\n末段。';
  fs.writeFileSync(path.join(d,'verse.md'),article(body,'layout: verse'));
  build({out,postsDir:d});
  const html=fs.readFileSync(path.join(out,'blog/verse/index.html'),'utf8');
  const idx=fs.readFileSync(path.join(out,'blog/index.html'),'utf8');
  const prose=html.match(/<div class="prose">([\s\S]*?)<\/div>/)[1];
  assert.ok(idx.includes('class="front" href="/blog/verse/"'));
  const about=fs.readFileSync(path.join(out,'blog/about/index.html'),'utf8');
  for(const [page,href,current] of [[idx,'/blog/','page'],[html,'/blog/','location'],[about,'/blog/about/','page']]){
    const reveal=page.indexOf("addEventListener('pagereveal',turn)");
    assert.ok(reveal>=0&&reveal<page.indexOf('<link rel="stylesheet"'));
    assert.equal(page.includes('src="/reader.js?v='),page===html);
    assert.ok(page.includes(page===html?'class="rose-mark"':'class="quantum-rose"'));
    assert.equal(page.includes('src="/assets/blog/quantum-rose.js?v='),page!==html);
    if(page!==html){
      const file=page===idx?'quantum-rose-small.webp':'quantum-rose.webp';
      assert.ok(page.includes('src="/assets/blog/'+file+'"'));
      assert.ok(fs.existsSync(path.join(out,'assets/blog',file)));
    }
    const nav=page.match(/<nav class="liquid"[^>]*>(.*?)<\/nav>/s)[1];
    assert.equal(nav.match(/aria-current=/g)?.length,1);
    assert.ok(nav.includes('href="'+href+'" aria-current="'+current+'"'));
  }
  assert.ok(idx.includes('src="'+src+'"'));
  assert.ok(html.includes('property="og:image"'));
  assert.equal(html.split('src="'+src+'"').length,2);
  assert.doesNotMatch(prose,/<img/);
  assert.equal(prose.match(/<br>/g)?.length,1);
  assert.equal(prose.replace(/<[^>]*>|\s/g,''),'第一行，后半句。第二行——末段。');
  assert.ok(fs.existsSync(path.join(out,'reader.js')));
});

test('ordinary images stay in the text, and a one-post blog has no empty archive',t=>{
  const d=fixture(t),out=path.join(fixture(t),'site');
  fs.writeFileSync(path.join(d,'plain.md'),article('开篇。\n\n![题图](/assets/blog/holding-on-is-everything.png)'));
  build({out,postsDir:d});
  const html=fs.readFileSync(path.join(out,'blog/plain/index.html'),'utf8');
  assert.match(html,/<div class="prose"><p>开篇。<\/p>\s*<p><img/);
  assert.doesNotMatch(html,/id="lightbox"/);
  assert.doesNotMatch(fs.readFileSync(path.join(out,'blog/index.html'),'utf8'),/class="archive"/);
});

test('the essay ornaments are decorative, deterministic and distinct',()=>{
  const slugs=['memories-that-never-happened','in-the-superlative','holding-on-is-everything',
    'life-in-four-seasons','the-feast-is-ending','towards-ithaca'];
  const marks=slugs.map(slug=>roseMark(slug));
  assert.equal(new Set(marks).size,slugs.length);
  assert.equal(marks[0],roseMark(slugs[0]));
  for(const ornament of [...marks,roseMark('future-post'),quantumRose(),quantumRose(true)]){
    assert.match(ornament,/aria-hidden="true"/);
    assert.doesNotMatch(ornament,/NaN|undefined|Infinity|<script/);
  }
});
