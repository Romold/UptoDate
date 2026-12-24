#!/usr/bin/env node
/*
 * UptoDate — tiny local web server
 * ------------------------------------------------------------------
 * Zero dependencies: uses only modules built into Node.js, so there is
 * nothing to `npm install`. Serves this folder at http://localhost:3000
 *
 *   npm start                 start the server (and the EU-Startups backend, below)
 *   npm run open              start it and open your browser
 *   npm start -- --no-fetch   start the server without running the backend
 *   PORT=4000 npm start       use another port (see README for Windows)
 *   HOST=0.0.0.0 npm start    let other devices on your network connect
 *
 * On start it also runs the Rust backend in backend/ (with `cargo`), which
 * reads EU-Startups' funding news and rewrites data/eu-startups.txt. The site
 * is served straight away; the Explore page picks the new file up by itself.
 * Without Rust installed, the site simply uses the file as it is.
 *
 * Written to run on old and new Node versions alike (14+).
 */
'use strict';

var http = require('http');
var fs = require('fs');
var path = require('path');
var childProcess = require('child_process');
var exec = childProcess.exec;

var ROOT = __dirname;
var args = process.argv.slice(2);
var HOST = process.env.HOST || '127.0.0.1';
var START_PORT = parseInt(process.env.PORT || argValue('--port') || '3000', 10);
var OPEN = args.indexOf('--open') > -1;
var FETCH = args.indexOf('--no-fetch') === -1;

var TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2'
};

function argValue(name) {
  var i = args.indexOf(name);
  return i > -1 ? args[i + 1] : null;
}

function send(res, status, body, type, extra) {
  var headers = {
    'Content-Type': type || 'text/plain; charset=utf-8',
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff'
  };
  if (extra) Object.keys(extra).forEach(function (k) { headers[k] = extra[k]; });
  res.writeHead(status, headers);
  res.end(body);
}

function notFound(res) {
  fs.readFile(path.join(ROOT, '404.html'), 'utf8', function (err, html) {
    if (err) return send(res, 404, 'Not found');
    // A <base> tag keeps the stylesheet working for nested missing paths like /a/b/c
    send(res, 404, html.replace('<head>', '<head>\n  <base href="/">'), TYPES['.html']);
  });
}

function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(res, 405, 'Method not allowed', null, { Allow: 'GET, HEAD' });
  }

  var urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch (e) {
    return send(res, 400, 'Bad request');
  }

  // Never serve hidden files or folders (.git, .env, ...)
  if (urlPath.split('/').some(function (part) { return part.charAt(0) === '.'; })) return notFound(res);

  var filePath = path.normalize(path.join(ROOT, urlPath));
  if (filePath !== ROOT && filePath.indexOf(ROOT + path.sep) !== 0) return notFound(res); // path traversal guard

  fs.stat(filePath, function (err, stat) {
    if (!err && stat.isDirectory()) {
      if (!urlPath.endsWith('/')) {
        res.writeHead(301, { Location: urlPath + '/' });
        return res.end();
      }
      filePath = path.join(filePath, 'index.html');
    } else if (err && !path.extname(filePath)) {
      filePath += '.html'; // allow /about as well as /about.html
    }

    fs.readFile(filePath, function (readErr, data) {
      if (readErr) return notFound(res);
      var type = TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
      send(res, 200, req.method === 'HEAD' ? undefined : data, type);
    });
  });
}

function openBrowser(url) {
  var cmd = process.platform === 'win32' ? 'start "" "' + url + '"'
    : process.platform === 'darwin' ? 'open "' + url + '"'
      : 'xdg-open "' + url + '"';
  exec(cmd, function (err) {
    if (err) console.log('  (Could not open a browser automatically — copy the address above into one.)');
  });
}

function listen(port, attemptsLeft) {
  var server = http.createServer(handler);
  server.on('error', function (err) {
    if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
      console.log('  Port ' + port + ' is busy, trying ' + (port + 1) + '…');
      return listen(port + 1, attemptsLeft - 1);
    }
    console.error('\n  Could not start the server: ' + err.message + '\n');
    process.exit(1);
  });
  server.listen(port, HOST, function () {
    var shownHost = HOST === '0.0.0.0' || HOST === '127.0.0.1' ? 'localhost' : HOST;
    var url = 'http://' + shownHost + ':' + port + '/';
    console.log('\n  UptoDate is running at ' + url);
    if (HOST === '0.0.0.0') console.log('  Other devices on your network can use http://<this-computer\'s-IP>:' + port + '/');
    console.log('  Press Ctrl+C to stop.\n');
    if (OPEN) openBrowser(url);
  });
}

/* ------------------------------------------------------------------
 * The EU-Startups backend (Rust): run once per start, in the background.
 * ------------------------------------------------------------------ */
function runBackend() {
  var manifest = path.join(ROOT, 'backend', 'Cargo.toml');
  if (!fs.existsSync(manifest)) return;
  var out = path.join(ROOT, 'data', 'eu-startups.txt');
  var built = fs.existsSync(path.join(ROOT, 'backend', 'target', 'release', process.platform === 'win32' ? 'uptodate-backend.exe' : 'uptodate-backend'));
  console.log('  [backend] Fetching EU-Startups funding news into data/eu-startups.txt…' +
    (built ? '' : ' (the first run builds the backend first, which takes a few minutes)'));
  var child = childProcess.spawn('cargo', ['run', '--release', '--quiet', '--manifest-path', manifest, '--', '--out', out], {
    cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true
  });
  function relay(stream) {
    var rest = '';
    stream.setEncoding('utf8');
    stream.on('data', function (chunk) {
      var lines = (rest + chunk).split(/\r?\n/);
      rest = lines.pop();
      lines.forEach(function (l) { if (l.trim()) console.log('  [backend] ' + l); });
    });
    stream.on('end', function () { if (rest.trim()) console.log('  [backend] ' + rest); });
  }
  relay(child.stdout);
  relay(child.stderr);
  child.on('error', function (err) {
    if (err.code === 'ENOENT') {
      console.log('  [backend] Rust (cargo) is not installed, so the Explore cards were not refreshed.');
      console.log('  [backend] The site uses data/eu-startups.txt as it is. To refresh it, install Rust: see README, "EU-Startups backend".');
    } else {
      console.log('  [backend] Could not start: ' + err.message);
    }
  });
  child.on('close', function (code) {
    if (code === 0) console.log('  [backend] Done. An open Explore page updates itself within a few seconds.');
    else if (code != null) console.log('  [backend] Stopped with an error (exit code ' + code + '); data/eu-startups.txt was left as it was.');
  });
}

listen(START_PORT, 10);
if (FETCH) runBackend();
