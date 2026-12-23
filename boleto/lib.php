<?php
declare(strict_types=1);
date_default_timezone_set('America/Fortaleza');

class Erro extends Exception {
    public array $extra;
    function __construct(string $m, int $c = 400, array $extra = []) { parent::__construct($m, $c); $this->extra = $extra; }
}

/* ---------- Leitura do código ---------- */
function mod10(string $s): int {
    $soma = 0; $p = 2;
    for ($i = strlen($s) - 1; $i >= 0; $i--) { $x = (int)$s[$i] * $p; $soma += intdiv($x, 10) + $x % 10; $p = 3 - $p; }
    return (10 - $soma % 10) % 10;
}
function resto11(string $s): int {
    $soma = 0; $p = 2;
    for ($i = strlen($s) - 1; $i >= 0; $i--) { $soma += (int)$s[$i] * $p; $p = $p === 9 ? 2 : $p + 1; }
    return $soma % 11;
}
function dvBoleto(string $s): int { $d = 11 - resto11($s); return $d >= 10 ? 1 : $d; }
function dvConta(string $s, string $id): int {
    if ($id === '6' || $id === '7') return mod10($s);
    $r = resto11($s); return $r < 2 ? 0 : 11 - $r;
}
function fatorParaData(int $f, ?string $hoje = null): ?string {
    if ($f < 1000) return null;
    $h = new DateTimeImmutable($hoje ?? date('Y-m-d'));
    $a = (new DateTimeImmutable('1997-10-07'))->modify("+$f days");
    $b = (new DateTimeImmutable('2025-02-22'))->modify('+' . ($f - 1000) . ' days');
    return (abs($h->diff($a)->days) < abs($h->diff($b)->days) ? $a : $b)->format('Y-m-d');
}
const BANCOS = ['001'=>'Banco do Brasil','004'=>'Banco do Nordeste','033'=>'Santander','041'=>'Banrisul','077'=>'Inter','104'=>'Caixa','208'=>'BTG Pactual','237'=>'Bradesco','260'=>'Nubank','336'=>'C6 Bank','341'=>'Itaú','422'=>'Safra','707'=>'Daycoval','748'=>'Sicredi','756'=>'Sicoob'];

function lerCodigo(string $bruto, ?string $hoje = null): array {
    $d = preg_replace('/\D/', '', $bruto); $n = strlen($d);
    if (!in_array($n, [44, 47, 48], true)) throw new Erro("Código incompleto: vieram $n números. O certo é 44, 47 ou 48. Bipe de novo.");
    if ($d[0] === '8') {
        if ($n === 47) throw new Erro('Código de conta incompleto: faltou 1 número.');
        $id = $d[2];
        if (!in_array($id, ['6','7','8','9'], true)) throw new Erro('Código não reconhecido. Bipe de novo.');
        if ($n === 48) {
            $c = '';
            foreach (str_split($d, 12) as $i => $b) {
                if (dvConta(substr($b, 0, 11), $id) !== (int)$b[11]) throw new Erro('Número errado no bloco ' . ($i + 1) . '. Confira e tente de novo.');
                $c .= substr($b, 0, 11);
            }
        } else $c = $d;
        if (dvConta(substr($c, 0, 3) . substr($c, 4), $id) !== (int)$c[3]) throw new Erro('A leitura saiu com erro. Bipe de novo.');
        $linha = implode(' ', array_map(fn($b) => $b . '-' . dvConta($b, $id), str_split($c, 11)));
        $valor = in_array($id, ['6','8'], true) ? (int)substr($c, 4, 11) : 0;
        return ['codigo'=>$c,'linha'=>$linha,'tipo'=>'conta','banco'=>'Conta ou imposto','vencimento'=>null,'valor'=>$valor ?: null];
    }
    if ($n === 48) throw new Erro('Código não reconhecido: boleto de banco tem 47 números.');
    if ($n === 47) {
        foreach ([[0, 9], [10, 10], [21, 10]] as $i => [$ini, $tam])
            if (mod10(substr($d, $ini, $tam)) !== (int)$d[$ini + $tam]) throw new Erro('Número errado no ' . ($i + 1) . 'º campo. Confira e tente de novo.');
        $c = substr($d, 0, 4) . $d[32] . substr($d, 33, 14) . substr($d, 4, 5) . substr($d, 10, 10) . substr($d, 21, 10);
    } else $c = $d;
    if (dvBoleto(substr($c, 0, 4) . substr($c, 5)) !== (int)$c[4]) throw new Erro('A leitura saiu com erro. Bipe de novo.');
    $l1 = substr($c, 0, 4) . substr($c, 19, 5); $l2 = substr($c, 24, 10); $l3 = substr($c, 34, 10);
    $f = fn($s) => substr($s, 0, 5) . '.' . substr($s, 5) . mod10($s);
    $b = substr($c, 0, 3);
    return ['codigo'=>$c, 'linha'=>$f($l1).' '.$f($l2).' '.$f($l3).' '.$c[4].' '.substr($c, 5, 14), 'tipo'=>'boleto',
        'banco'=>BANCOS[$b] ?? "Banco $b", 'vencimento'=>fatorParaData((int)substr($c, 5, 4), $hoje), 'valor'=>(int)substr($c, 9, 10) ?: null];
}

/* Parte fixa do código que identifica quem emite, conforme o banco. Serve só para SUGERIR o fornecedor. */
function chaveEmissor(string $c): ?string {
    if ($c[0] === '8') return null;
    $b = substr($c, 0, 3); $l = substr($c, 19); $p = fn(int $i, int $n) => substr($l, $i, $n);
    $k = match ($b) {
        '001' => $p(0, 6) === '000000' ? 'c' . $p(6, 7) : 'a' . $p(11, 12),
        '033' => $l[0] === '9' ? $p(1, 7) : null,
        '104' => $p(0, 7),
        '237' => $p(0, 4) . $p(17, 7),
        '341' => in_array($p(0, 3), ['107','122','142','143','196','198'], true) ? 'e' . $p(18, 5) : $p(12, 9),
        '748' => $p(11, 11),
        '756' => $p(1, 4) . $p(7, 7),
        default => null };
    return $k === null || trim($k, 'ace0') === '' ? null : "$b:$k";
}

function cnpjValido(string $c): bool {
    if (!preg_match('/^\d{14}$/', $c) || preg_match('/^(\d)\1+$/', $c)) return false;
    foreach ([12, 13] as $t) { $r = resto11(substr($c, 0, $t)); if ((int)$c[$t] !== ($r < 2 ? 0 : 11 - $r)) return false; }
    return true;
}

/* ---------- Dias úteis bancários (feriados nacionais) ---------- */
function feriados(int $a): array {
    $x=$a%19;$b=intdiv($a,100);$c=$a%100;$d=intdiv($b,4);$e=$b%4;$f=intdiv($b+8,25);$g=intdiv($b-$f+1,3);$h=(19*$x+$b-$d-$g+15)%30;
    $i=intdiv($c,4);$k=$c%4;$l=(32+2*$e+2*$i-$h-$k)%7;$m=intdiv($x+11*$h+22*$l,451);$q=$h+$l-7*$m+114;
    $p = new DateTimeImmutable(sprintf('%d-%02d-%02d', $a, intdiv($q,31), $q%31+1));
    $r = [];
    foreach (['01-01'=>'Ano Novo','04-21'=>'Tiradentes','05-01'=>'Dia do Trabalho','09-07'=>'Independência','10-12'=>'N. Sra. Aparecida','11-02'=>'Finados','11-15'=>'Proclamação da República','11-20'=>'Consciência Negra','12-25'=>'Natal'] as $k2=>$v) $r["$a-$k2"]=$v;
    foreach ([-48=>'Carnaval',-47=>'Carnaval',-2=>'Sexta-feira Santa',60=>'Corpus Christi'] as $n=>$v) $r[$p->modify("$n days")->format('Y-m-d')]=$v;
    return $r;
}
function motivoFechado(string $d): ?string {
    $t = new DateTimeImmutable($d); $f = feriados((int)$t->format('Y'));
    return $f[$d] ?? (['6'=>'sábado','7'=>'domingo'][$t->format('N')] ?? null);
}
function diaUtil(string $d, int $passo): string {
    while (motivoFechado($d)) $d = (new DateTimeImmutable($d))->modify("$passo day")->format('Y-m-d');
    return $d;
}

/* ---------- Banco de dados ---------- */
function conf(): array { static $c; return $c ??= require __DIR__ . '/config.php'; }
function db(): PDO {
    static $p; if ($p) return $p;
    if (!in_array('sqlite', PDO::getAvailableDrivers(), true)) throw new Erro('O servidor está sem o recurso pdo_sqlite. Ative em Hostinger > PHP > Extensões.', 500);
    $dir = conf()['pasta_dados'];
    if (!is_dir($dir) && !@mkdir($dir, 0700, true)) throw new Erro('Não consegui criar a pasta de dados do sistema.', 500);
    $p = new PDO("sqlite:$dir/boletos.sqlite", null, null, [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
    $p->exec('PRAGMA busy_timeout=5000');
    $p->exec("CREATE TABLE IF NOT EXISTS ajuste(chave TEXT PRIMARY KEY, valor TEXT);
      CREATE TABLE IF NOT EXISTS tentativa(ip TEXT, em INTEGER);
      CREATE TABLE IF NOT EXISTS boleto(id INTEGER PRIMARY KEY AUTOINCREMENT, codigo TEXT, linha TEXT, tipo TEXT NOT NULL, banco TEXT,
        vencimento TEXT, valor INTEGER, fornecedor TEXT DEFAULT '', parcela TEXT DEFAULT '', obs TEXT DEFAULT '',
        emissor TEXT, sugerido INTEGER NOT NULL DEFAULT 0, cnpj TEXT, cnpj_por TEXT, por TEXT NOT NULL, em TEXT NOT NULL, pago_em TEXT, pago_por TEXT, excluido_em TEXT, excluido_por TEXT);
      CREATE UNIQUE INDEX IF NOT EXISTS u_codigo ON boleto(codigo) WHERE excluido_em IS NULL AND codigo IS NOT NULL;
      CREATE TABLE IF NOT EXISTS historico(id INTEGER PRIMARY KEY, boleto INTEGER, quem TEXT, em TEXT, acao TEXT, antes TEXT);");
    return $p;
}
function q(string $sql, array $a = []): PDOStatement { $s = db()->prepare($sql); $s->execute($a); return $s; }
function ajuste(string $k): ?string { $v = q('SELECT valor FROM ajuste WHERE chave=?', [$k])->fetchColumn(); return $v === false ? null : $v; }
function salvarAjuste(string $k, string $v): void { q('INSERT INTO ajuste VALUES(?,?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor', [$k, $v]); }
function copiaDiaria(): void {
    $dir = conf()['pasta_dados'] . '/copias'; if (!is_dir($dir)) @mkdir($dir, 0700, true);
    $arq = "$dir/boletos-" . date('Y-m-d') . '.sqlite';
    if (!is_file($arq)) { try { db()->exec('VACUUM INTO ' . db()->quote($arq)); } catch (Throwable $e) { error_log('copia: ' . $e->getMessage()); } }
    $l = glob("$dir/boletos-*.sqlite") ?: []; sort($l);
    foreach (array_slice($l, 0, max(0, count($l) - 60)) as $v) @unlink($v);
}
