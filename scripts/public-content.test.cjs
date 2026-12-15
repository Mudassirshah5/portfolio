const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const {test} = require('node:test');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const snapshot = JSON.parse(read('data/portfolio-data.json'));
const site = 'https://mudassirshah5.github.io/portfolio/';
const markup = (html, id) => html.split('<!-- BEGIN PUBLIC: ' + id + ' -->')[1]
  .split('<!-- END PUBLIC: ' + id + ' -->')[0];

test('the checked-in public HTML can be reproduced offline', () => {
  execFileSync(process.execPath, ['scripts/render-public-content.cjs', '--check'], {cwd: root});
});

test('public lists include the snapshot content in the initial HTML', () => {
  const checks = [
    ['projects.html', 'allProjectsGrid', /<article /g, snapshot.projects.length],
    ['blog.html', 'blogGridPublic', /<article /g, snapshot.blogs.length],
    ['skills.html', 'allSkillsContainer', /<li>/g, snapshot.skills.length],
    ['certifications.html', 'allCertsGrid', /class="cert-name"/g, snapshot.certifications.length],
    ['index.html', 'homeProjectsGrid', /<article /g, Math.min(4, snapshot.projects.length)]
  ];
  for (const [file, id, pattern, count] of checks) {
    assert.equal((markup(read(file), id).match(pattern) ?? []).length, count, file);
  }
});

test('each project and article has a linked, script-free page in the sitemap', () => {
  const sitemap = read('sitemap.xml');
  for (const [group, list, items] of [
    ['work', 'projects.html', snapshot.projects],
    ['articles', 'blog.html', snapshot.blogs]
  ]) {
    for (const item of items) {
      const file = group + '/' + item.id.toLowerCase() + '.html';
      const html = read(file);
      assert.ok(read(list).includes('href="' + file + '"'), file);
      assert.ok(sitemap.includes('<loc>' + site + file + '</loc>'), file);
      assert.ok(html.includes('href="' + site + file + '"'), file);
      assert.match(html, /<h1[^>]*>[^<]+<\/h1>/, file);
      assert.doesNotMatch(html, /<script\b/i, file);
      const body = item.content || item.description || '';
      const opening = body.trim().split(/\W+/).filter(Boolean)[0];
      if (opening) assert.ok(html.includes(opening), file);
    }
  }
});
