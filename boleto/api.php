<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
ini_set('display_errors', '0');
$https = ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
session_name('boletos');
ini_set('session.use_strict_mode', '1'); ini_set('session.gc_maxlifetime', '43200');
session_set_cookie_params(['lifetime'=>0,'path'=>rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/','secure'=>$https,'httponly'=>true,'samesite'=>'Strict']);
header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');

function sair(array $r, int $c = 200): never { http_response_code($c); header('Content-Type: application/json; charset=utf-8'); echo json_encode($r, JSON_UNESCAPED_UNICODE); exit; }
function txt(array $d, string $k, int $max = 80): string { return mb_substr(trim(is_string($d[$k] ?? null) ? $d[$k] : ''), 0, $max); }
function nomes(string $s): array { return array_values(array_unique(array_filter(array_map(fn($n) => mb_substr(trim($n), 0, 40), preg_split('/\R/u', $s))))); }
function senhaOk(string $s): string { if (mb_strlen($s) < 8 || strlen($s) > 72) throw new Erro('Cada senha precisa ter de 8 a 72 caracteres.'); return $s; }
function papel(): ?string { $p = $_SESSION['papel'] ?? null; return $p && ($_SESSION['versao'] ?? '') === ajuste("versao_$p") ? $p : null; }
function exige(string $nivel = 'equipe'): string {
    $p = papel(); if (!$p) throw new Erro('Sua entrada venceu. Digite a senha de novo.', 401);
    if (empty($_SESSION['nome'])) throw new Erro('Escolha seu nome.', 401);
    if ($nivel === 'gestao' && $p !== 'gestao') throw new Erro('Só a gestão pode fazer isso.', 403);
    return $p;
}
function gravarSenhas(?string $equipe, ?string $gestao): void {
    foreach (['equipe'=>$equipe, 'gestao'=>$gestao] as $p => $s) if ($s !== null) { salvarAjuste("senha_$p", password_hash($s, PASSWORD_DEFAULT)); salvarAjuste("versao_$p", bin2hex(random_bytes(8))); }
}
function limite(): string {
    $ip = $_SERVER['REMOTE_ADDR'] ?? '?'; q('DELETE FROM tentativa WHERE em<?', [time() - 900]);
    if ((int)q('SELECT COUNT(*) FROM tentativa WHERE ip=?', [$ip])->fetchColumn() >= 8) throw new Erro('Muitas tentativas erradas. Espere 15 minutos.', 429);
    return $ip;
}
function falhou(string $ip, string $m): never { q('INSERT INTO tentativa VALUES(?,?)', [$ip, time()]); usleep(400000); throw new Erro($m, 403); }
function dataOk(string $s): ?string {
    if ($s === '') return null; $d = DateTime::createFromFormat('!Y-m-d', $s);
    if (!$d || $d->format('Y-m-d') !== $s || $s < '2020-01-01' || $s > '2050-12-31') throw new Erro('Data inválida.'); return $s;
}
function valorOk(mixed $v): ?int { if ($v === null || $v === '') return null; if (!is_int($v) || $v <= 0 || $v > 9999999999) throw new Erro('Valor inválido.'); return $v; }
function arruma(array $b): array {
    $h = date('Y-m-d'); $v = $b['vencimento']; $b['aviso'] = null; $b['pagar_ate'] = $v; $b['pagar_antes'] = $v;
    if ($v && ($m = motivoFechado($v))) {
        $antes = diaUtil($v, -1); $dep = diaUtil($v, 1); $br = fn($d) => date('d/m', strtotime($d));
        if ($b['tipo'] === 'boleto') $b['pagar_ate'] = $dep;
        $b['pagar_antes'] = $antes >= $h ? $antes : $b['pagar_ate'];
        $b['aviso'] = $antes >= $h ? "Vence em dia sem banco ($m). Pague até " . $br($antes) . '.' : ($b['tipo'] === 'boleto' && $dep >= $h ? "Venceu em dia sem banco ($m). Pague até " . $br($dep) . ', confira no banco se tem multa.' : null);
    }
    $b['cnpj_status'] = $b['cnpj'] === null ? 'conferir' : (isset(conf()['lojas'][$b['cnpj']]) ? 'ok' : 'outro');
    foreach (['id','valor','sugerido'] as $k) $b[$k] = $b[$k] === null ? null : (int)$b[$k];
    unset($b['codigo'], $b['emissor'], $b['excluido_em'], $b['excluido_por']); return $b;
}
function pega(int $id): array { $b = q('SELECT * FROM boleto WHERE id=? AND excluido_em IS NULL', [$id])->fetch(); if (!$b) throw new Erro('Boleto não encontrado.', 404); return $b; }
function meu(array $b, string $p): void {
    if ($p !== 'gestao' && ($b['por'] !== $_SESSION['nome'] || substr($b['em'], 0, 10) !== date('Y-m-d') || $b['pago_em'])) throw new Erro('Só a gestão pode mudar este boleto.', 403);
}
function anota(?array $b, int $id, string $acao): void { q('INSERT INTO historico(boleto,quem,em,acao,antes) VALUES(?,?,?,?,?)', [$id, $_SESSION['nome'], date('Y-m-d H:i:s'), $acao, $b ? json_encode($b, JSON_UNESCAPED_UNICODE) : null]); }

try {
    session_start();
    $acao = $_GET['acao'] ?? '';
    if ($acao === 'copia') {
        exige('gestao'); $t = conf()['pasta_dados'] . '/baixar-' . bin2hex(random_bytes(6)) . '.sqlite';
        db()->exec('VACUUM INTO ' . db()->quote($t));
        header('Content-Type: application/octet-stream'); header('Content-Disposition: attachment; filename="boletos-' . date('Y-m-d') . '.sqlite"'); header('Content-Length: ' . filesize($t));
        readfile($t); unlink($t); exit;
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_X_BOLETOS'] ?? '') !== '1') throw new Erro('Pedido inválido.', 405);
    $d = json_decode(file_get_contents('php://input') ?: '[]', true); if (!is_array($d)) $d = [];
    $eu = fn() => ['papel'=>papel(), 'nome'=>papel() ? ($_SESSION['nome'] ?? null) : null, 'nomes'=>papel() ? json_decode(ajuste('nomes_' . papel()) ?? '[]', true) : []];

    switch ($acao) {
    case 'inicio': sair(['instalado'=>ajuste('senha_gestao') !== null, 'lojas'=>array_map(fn($c, $n) => ['cnpj'=>(string)$c, 'nome'=>$n], array_keys(conf()['lojas']), conf()['lojas'])] + $eu());
    case 'instalar':
        if (ajuste('senha_gestao') !== null) throw new Erro('O sistema já foi configurado.', 403);
        $ip = limite(); if (!hash_equals(conf()['instalacao_sha256'], hash('sha256', strtoupper(txt($d, 'codigo'))))) falhou($ip, 'Código de instalação errado.');
        $e = senhaOk((string)($d['equipe'] ?? '')); $g = senhaOk((string)($d['gestao'] ?? '')); if ($e === $g) throw new Erro('As duas senhas precisam ser diferentes.');
        $ng = nomes(txt($d, 'nomes_gestao', 2000)); $ne = nomes(txt($d, 'nomes_equipe', 2000)); if (!$ng) throw new Erro('Coloque pelo menos um nome na gestão.');
        db()->beginTransaction(); gravarSenhas($e, $g); salvarAjuste('nomes_gestao', json_encode($ng)); salvarAjuste('nomes_equipe', json_encode($ne)); db()->commit(); sair(['ok'=>true]);
    case 'entrar':
        $ip = limite(); $s = (string)($d['senha'] ?? ''); $p = null;
        foreach (['gestao','equipe'] as $x) if (password_verify($s, ajuste("senha_$x") ?? '')) { $p = $x; break; }
        if (!$p) falhou($ip, 'Senha errada.');
        session_regenerate_id(true); $_SESSION = ['papel'=>$p, 'versao'=>ajuste("versao_$p")]; copiaDiaria(); sair($eu());
    case 'nome':
        if (!papel()) throw new Erro('Digite a senha de novo.', 401);
        if (!in_array($d['nome'] ?? '', $eu()['nomes'], true)) throw new Erro('Nome não cadastrado.'); $_SESSION['nome'] = $d['nome']; sair($eu());
    case 'sair': $_SESSION = []; session_destroy(); sair(['ok'=>true]);
    case 'lista':
        $p = exige(); $h = date('Y-m-d');
        $r = $p === 'gestao' ? q("SELECT * FROM boleto WHERE excluido_em IS NULL AND (pago_em IS NULL OR pago_em>=?) ORDER BY vencimento IS NULL DESC, vencimento, id", [date('Y-m-d', strtotime('-90 days'))])
            : q("SELECT * FROM boleto WHERE excluido_em IS NULL AND por=? AND substr(em,1,10)=? ORDER BY id DESC", [$_SESSION['nome'], $h]);
        sair(['hoje'=>$h, 'boletos'=>array_map('arruma', $r->fetchAll()), 'fornecedores'=>q("SELECT DISTINCT fornecedor FROM boleto WHERE fornecedor<>'' ORDER BY 1")->fetchAll(PDO::FETCH_COLUMN)]);
    case 'bipar':
        exige(); $c = lerCodigo(txt($d, 'codigo', 120));
        $ja = q('SELECT * FROM boleto WHERE codigo=? AND excluido_em IS NULL', [$c['codigo']])->fetch();
        $rep = fn($j) => throw new Erro('REPETIDO: já lançado em ' . date('d/m', strtotime($j['em'])) . ' por ' . $j['por'] . ($j['pago_em'] ? ' e JÁ PAGO.' : '.'), 409, ['repetido'=>true]);
        if ($ja) $rep($ja);
        $k = chaveEmissor($c['codigo']); $f = $k ? q("SELECT DISTINCT fornecedor FROM boleto WHERE emissor=? AND fornecedor<>'' AND sugerido=0 AND excluido_em IS NULL LIMIT 2", [$k])->fetchAll(PDO::FETCH_COLUMN) : [];
        $f = count($f) === 1 ? $f[0] : ''; // nomes diferentes para o mesmo emissor: não sugere
        try { q('INSERT INTO boleto(emissor,fornecedor,sugerido,codigo,linha,tipo,banco,vencimento,valor,por,em) VALUES(?,?,?,?,?,?,?,?,?,?,?)', [$k,$f,$f === '' ? 0 : 1,$c['codigo'],$c['linha'],$c['tipo'],$c['banco'],$c['vencimento'],$c['valor'],$_SESSION['nome'],date('Y-m-d H:i:s')]); }
        catch (PDOException $e) { $ja = q('SELECT * FROM boleto WHERE codigo=? AND excluido_em IS NULL', [$c['codigo']])->fetch(); if ($ja) $rep($ja); throw $e; }
        $id = (int)db()->lastInsertId(); anota(null, $id, 'lançou'); sair(['boleto'=>arruma(pega($id))]);
    case 'manual':
        exige(); $v = dataOk(txt($d, 'vencimento')); $f = txt($d, 'fornecedor'); $val = valorOk($d['valor'] ?? null);
        if (!$v || $f === '' || !$val) throw new Erro('Preencha fornecedor, vencimento e valor.');
        q("INSERT INTO boleto(tipo,banco,vencimento,valor,fornecedor,parcela,obs,por,em) VALUES('manual','Lançado à mão',?,?,?,?,?,?,?)", [$v,$val,$f,txt($d,'parcela',20),txt($d,'obs',200),$_SESSION['nome'],date('Y-m-d H:i:s')]);
        $id = (int)db()->lastInsertId(); anota(null, $id, 'lançou à mão'); sair(['boleto'=>arruma(pega($id))]);
    case 'editar':
        $p = exige(); $b = pega((int)($d['id'] ?? 0)); meu($b, $p);
        $v = dataOk(txt($d, 'vencimento')); $val = valorOk($d['valor'] ?? null);
        if ($p !== 'gestao' && $b['tipo'] === 'boleto') { $l = lerCodigo($b['codigo'], substr($b['em'], 0, 10)); if ($l['vencimento']) $v = $b['vencimento']; if ($l['valor']) $val = (int)$b['valor']; }
        anota($b, (int)$b['id'], 'editou'); q('UPDATE boleto SET vencimento=?,valor=?,fornecedor=?,parcela=?,obs=?,sugerido=0 WHERE id=?', [$v,$val,txt($d,'fornecedor'),txt($d,'parcela',20),txt($d,'obs',200),$b['id']]);
        sair(['boleto'=>arruma(pega((int)$b['id']))]);
    case 'cnpj':
        $p = exige(); $c = preg_replace('/\D/', '', txt($d, 'cnpj', 30)); if ($c !== '' && !cnpjValido($c)) throw new Erro('CNPJ inválido. Confira os números.');
        $ids = array_slice(array_filter((array)($d['ids'] ?? []), 'is_int'), 0, 500); db()->beginTransaction();
        foreach ($ids as $id) { $b = pega($id); meu($b, $p); anota($b, $id, 'conferiu CNPJ'); q('UPDATE boleto SET cnpj=?,cnpj_por=? WHERE id=?', [$c ?: null, $c ? $_SESSION['nome'] : null, $id]); }
        db()->commit(); sair(['ok'=>true]);
    case 'pagar':
        exige('gestao'); $b = pega((int)($d['id'] ?? 0)); $pg = !empty($d['pago']);
        if ($pg && $b['cnpj'] !== null && !isset(conf()['lojas'][$b['cnpj']]) && empty($d['mesmo_assim'])) throw new Erro('Este boleto é de outro CNPJ.', 409);
        $dt = $pg ? (dataOk(txt($d, 'data')) ?? date('Y-m-d')) : null; if ($dt && $dt > date('Y-m-d')) throw new Erro('A data do pagamento não pode ser no futuro.');
        anota($b, (int)$b['id'], $pg ? 'marcou pago' : 'desfez pago'); q('UPDATE boleto SET pago_em=?,pago_por=? WHERE id=?', [$dt, $pg ? $_SESSION['nome'] : null, $b['id']]); sair(['ok'=>true]);
    case 'excluir':
        exige('gestao'); $b = pega((int)($d['id'] ?? 0)); anota($b, (int)$b['id'], 'excluiu'); q('UPDATE boleto SET excluido_em=?,excluido_por=? WHERE id=?', [date('Y-m-d H:i:s'), $_SESSION['nome'], $b['id']]); sair(['ok'=>true]);
    case 'ajustes': exige('gestao'); sair(['gestao'=>json_decode(ajuste('nomes_gestao') ?? '[]', true), 'equipe'=>json_decode(ajuste('nomes_equipe') ?? '[]', true)]);
    case 'salvar_ajustes':
        exige('gestao'); $ip = limite(); if (!password_verify((string)($d['atual'] ?? ''), ajuste('senha_gestao'))) falhou($ip, 'Senha atual da gestão errada.');
        $e = ($d['equipe'] ?? '') === '' ? null : senhaOk((string)$d['equipe']); $g = ($d['gestao'] ?? '') === '' ? null : senhaOk((string)$d['gestao']);
        if (($e !== null && $e === $g) || ($e !== null && $g === null && password_verify($e, ajuste('senha_gestao'))) || ($g !== null && $e === null && password_verify($g, ajuste('senha_equipe')))) throw new Erro('As duas senhas precisam ser diferentes.');
        $ng = nomes(txt($d, 'nomes_gestao', 2000)); if (!$ng) throw new Erro('Coloque pelo menos um nome na gestão.');
        db()->beginTransaction(); gravarSenhas($e, $g); salvarAjuste('nomes_gestao', json_encode($ng)); salvarAjuste('nomes_equipe', json_encode(nomes(txt($d, 'nomes_equipe', 2000)))); db()->commit();
        if ($g !== null) $_SESSION['versao'] = ajuste('versao_gestao'); sair(['ok'=>true]);
    default: throw new Erro('Pedido desconhecido.', 404);
    }
} catch (Erro $e) { if (isset($p) || true) { try { if (db()->inTransaction()) db()->rollBack(); } catch (Throwable) {} } sair(['erro'=>$e->getMessage()] + $e->extra, $e->getCode() ?: 400);
} catch (Throwable $e) { error_log((string)$e); sair(['erro'=>'Deu um erro no sistema. Tente de novo.'], 500); }
