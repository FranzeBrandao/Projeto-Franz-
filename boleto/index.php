<?php
header("Content-Security-Policy: default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; connect-src 'self'; img-src 'self' data:; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
header('X-Robots-Tag: noindex, nofollow'); header('Referrer-Policy: no-referrer'); header('X-Content-Type-Options: nosniff'); header('Cache-Control: no-store');
// Garante a barra no final, para os arquivos carregarem certo
$u = strtok($_SERVER['REQUEST_URI'] ?? '/', '?'); if (!str_ends_with($u, '/') && !str_ends_with($u, '.php')) { header("Location: $u/"); exit; }
$v = fn($f) => $f . '?v=' . filemtime(__DIR__ . "/$f");
?><!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#022EFF"><title>Boletos da Semana</title>
<link rel="stylesheet" href="<?= $v('style.css') ?>"></head>
<body><div id="app"><p class="carregando">Abrindo…</p></div><div id="recado" role="status" aria-live="polite"></div><dialog id="janela"></dialog>
<noscript>Ative o JavaScript para usar.</noscript><script src="<?= $v('app.js') ?>"></script><script src="<?= $v('camera.js') ?>"></script></body></html>
