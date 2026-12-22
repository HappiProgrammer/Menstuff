const http = require('http');
const BASE = 'http://localhost:3001';
let token = '';
let storyId = '';
let reelId = '';
let threadId = '';
const results = [];

function req(method, path, body, tok) {
  return new Promise((resolve) => {
    const payload = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (tok) headers['Authorization'] = 'Bearer ' + tok;
    const opts = { hostname: 'localhost', port: 3001, path, method, headers };
    const r = http.request(opts, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        try { resolve({ s: res.statusCode, b: JSON.parse(d) }); }
        catch { resolve({ s: res.statusCode, b: d }); }
      });
    });
    r.on('error', e => resolve({ s: 0, b: { error: e.message } }));
    if (payload) r.write(payload);
    r.end();
  });
}

function log(label, r, detail) {
  const ok = r.s >= 200 && r.s < 300 ? 'PASS' : 'FAIL';
  results.push({ ok, label, status: r.s, detail });
  console.log('[' + ok + '] ' + String(r.s).padEnd(4) + label.padEnd(44) + '| ' + detail);
}

async function run() {
  console.log('\n======================================================');
  console.log(' API TEST — All 21 endpoints');
  console.log('======================================================\n');

  const ts = Date.now();
  const email = 'apitest_' + ts + '@test.io';
  let r;

  // 1 Register
  r = await req('POST', '/api/auth/register', { email, password: 'Test@1234!', username: 'ApiTester' });
  log('1  POST /auth/register', r, r.b.user ? r.b.user.username + ' created' : r.b.error);
  token = r.b.token || '';

  // 2 Register duplicate -> 409
  r = await req('POST', '/api/auth/register', { email, password: 'Test@1234!', username: 'ApiTester' });
  log('2  POST /auth/register (dup->409)', { s: r.s === 409 ? 200 : 400, b: r.b }, r.b.error || 'blocked');

  // 3 Login
  r = await req('POST', '/api/auth/login', { email, password: 'Test@1234!' });
  log('3  POST /auth/login', r, r.b.user ? r.b.user.username : r.b.error);
  if (r.b.token) token = r.b.token;

  // 4 Login bad password -> 401
  r = await req('POST', '/api/auth/login', { email, password: 'wrongpass' });
  log('4  POST /auth/login (bad pass->401)', { s: r.s === 401 ? 200 : 400, b: r.b }, r.b.error || '');

  // 5 GET /auth/me authenticated
  r = await req('GET', '/api/auth/me', null, token);
  log('5  GET  /auth/me (authed)', r, r.b.user ? r.b.user.username : r.b.error);

  // 6 GET /auth/me no token -> 401
  r = await req('GET', '/api/auth/me');
  log('6  GET  /auth/me (no token->401)', { s: r.s === 401 ? 200 : 400, b: r.b }, r.b.error || '');

  // 7 Logout
  r = await req('POST', '/api/auth/logout');
  log('7  POST /auth/logout', r, r.b.message || r.b.error);

  // 8 Advice slip
  r = await req('GET', '/api/advice-slip/daily');
  log('8  GET  /advice-slip/daily', r, r.b.advice ? r.b.advice.substring(0,55) + '...' : r.b.error);

  // 9 Advice news all
  r = await req('GET', '/api/advice-news');
  log('9  GET  /advice-news', r, 'count=' + r.b.count);

  // 10 Advice news by category
  r = await req('GET', '/api/advice-news?category=communication');
  log('10 GET  /advice-news?category=', r, 'count=' + r.b.count);

  // 11 Advice news search
  r = await req('GET', '/api/advice-news?q=boundaries');
  log('11 GET  /advice-news?q=', r, 'count=' + r.b.count);

  // 12 Contact valid
  r = await req('POST', '/api/contact', { name: 'Tester', email: 'tester@test.io', message: 'Hello this is a test message.' });
  log('12 POST /contact', r, r.b.message || r.b.error);

  // 13 Contact no message -> 400
  r = await req('POST', '/api/contact', { name: 'X' });
  log('13 POST /contact (no msg->400)', { s: r.s === 400 ? 200 : 400, b: r.b }, r.b.error || '');

  // 14 Get stories
  r = await req('GET', '/api/stories');
  log('14 GET  /stories', r, 'count=' + r.b.count);

  // 15 Post story
  r = await req('POST', '/api/stories', { title: 'Test Story', body: 'A test story about healing and growth.', emotion: 'hopeful', isAnon: true, userId: 'anon_test' });
  log('15 POST /stories', r, r.b.story ? 'id=' + r.b.story.id : r.b.error);
  if (r.b.story) storyId = r.b.story.id;

  // 16 React to story
  r = await req('POST', '/api/stories/' + (storyId || 'unknown') + '/react', { reaction: 'heart' });
  log('16 POST /stories/:id/react', r, r.b.reactions ? JSON.stringify(r.b.reactions) : r.b.error);

  // 17 Comment on story
  r = await req('POST', '/api/stories/' + (storyId || 'unknown') + '/comment', { user: 'Anon', text: 'This resonates with me.' });
  log('17 POST /stories/:id/comment', r, r.b.comment ? 'comment added' : r.b.error);

  // 18 Get message threads
  r = await req('GET', '/api/messages/threads');
  const threads = Array.isArray(r.b) ? r.b : (r.b.threads || []);
  log('18 GET  /messages/threads', r, 'count=' + threads.length);
  if (threads.length > 0) threadId = threads[0].threadId;

  // 19 Get single thread
  r = await req('GET', '/api/messages/threads/' + (threadId || 'nonexistent'));
  log('19 GET  /messages/threads/:id', r, threadId ? 'thread found' : (r.b.error || 'no threads'));

  // 20 Send message
  r = await req('POST', '/api/messages/send', { threadId: threadId || 'thread_test', message: 'Hello from API test.' });
  log('20 POST /messages/send', r, r.b.message || r.b.error || JSON.stringify(r.b).substring(0,60));

  // 21 Mark read
  r = await req('POST', '/api/messages/read', { threadId: threadId || 'thread_test' });
  log('21 POST /messages/read', r, r.b.message || r.b.error || JSON.stringify(r.b).substring(0,60));

  // 22 Get reels
  r = await req('GET', '/api/reels');
  const reels = r.b.reels || r.b.items || (Array.isArray(r.b) ? r.b : []);
  log('22 GET  /reels', r, 'count=' + (reels.length !== undefined ? reels.length : r.b.count || 0));
  if (reels.length > 0) reelId = reels[0].id;

  // 23 Like reel
  r = await req('POST', '/api/reels/' + (reelId || 'reel_1') + '/like');
  log('23 POST /reels/:id/like', r, r.b.likes !== undefined ? 'likes=' + r.b.likes : r.b.error || JSON.stringify(r.b).substring(0,60));

  // 24 Save reel
  r = await req('POST', '/api/reels/' + (reelId || 'reel_1') + '/save');
  log('24 POST /reels/:id/save', r, r.b.saved !== undefined ? 'saved=' + r.b.saved : r.b.error || JSON.stringify(r.b).substring(0,60));

  // 25 Comment on reel
  r = await req('POST', '/api/reels/' + (reelId || 'reel_1') + '/comment', { username: 'Tester', handle: '@tester', avatar: null, text: 'Great reel!' });
  log('25 POST /reels/:id/comment', r, r.b.comment ? 'comment added' : r.b.error || JSON.stringify(r.b).substring(0,60));

  // 26 Health bot chat
  r = await req('POST', '/api/health-bot/chat', { message: 'I have been feeling anxious lately.' });
  log('26 POST /health-bot/chat', r, r.b.reply ? r.b.reply.substring(0,60) + '...' : r.b.error || JSON.stringify(r.b).substring(0,60));

  // 27 YouTube search
  r = await req('GET', '/api/youtube-search?q=healing+music&maxResults=3');
  log('27 GET  /youtube-search', r, r.b.needsFallback ? 'no API key (expected in dev)' : 'items=' + (r.b.items ? r.b.items.length : 0));

  const passed = results.filter(x => x.ok === 'PASS').length;
  const failed = results.filter(x => x.ok === 'FAIL').length;
  console.log('\n======================================================');
  console.log('RESULTS: ' + passed + ' PASSED   ' + failed + ' FAILED   ' + results.length + ' TOTAL');
  if (failed > 0) {
    console.log('\nFAILED:');
    results.filter(x => x.ok === 'FAIL').forEach(x => console.log('  [' + x.status + '] ' + x.label + ' — ' + x.detail));
  }
  console.log('======================================================\n');
}

run().catch(console.error);

