<?php require __DIR__.'/../boleto/lib.php';
$ok=0;$ruim=0; function t($n,$a,$b){global $ok,$ruim; if($a===$b)$ok++; else{$ruim++;echo "FALHOU $n: ".var_export($a,true).' != '.var_export($b,true)."\n";}}
function erro($c){try{lerCodigo($c);return false;}catch(Erro $e){return true;}}
function faz($f,$v,$livre='1234567890123456789012345'){ $s='3419'.sprintf('%04d%010d',$f,$v).$livre; return substr($s,0,4).dvBoleto($s).substr($s,4);}
$h='2026-12-23';
t('1000',fatorParaData(1000,$h),'2025-02-22'); t('1669',fatorParaData(1669,$h),'2026-12-23'); t('9999',fatorParaData(9999,'2025-02-20'),'2025-02-21'); t('0',fatorParaData(0,$h),null);
// exemplo público conhecido (Banco do Brasil): fator 3737 = 31/12/2007
$r=lerCodigo('00190.50095 40144.816069 06809.350314 3 37370000000100','2007-12-20'); t('BB cod',$r['codigo'],'00193373700000001000500940144816060680935031'); t('BB data',$r['vencimento'],'2007-12-31'); t('BB valor',$r['valor'],100); t('BB linha',$r['linha'],'00190.50095 40144.816069 06809.350314 3 37370000000100');
$c=faz(1669,125090); $a=lerCodigo($c,$h); t('44=47',lerCodigo($a['linha'],$h),$a); t('valor',$a['valor'],125090); t('sem data/valor',[lerCodigo(faz(0,0))['vencimento'],lerCodigo(faz(0,0))['valor']],[null,null]);
$x=$c;$x[20]=(string)(((int)$x[20]+1)%10); t('digito errado',erro($x),true); t('curto',erro(substr($c,1)),true);
foreach(['6','7','8','9'] as $id){$s='84'.$id.sprintf('%011d',8745).'0123456789012345678901234567890'; $s=substr($s,0,43); $k=substr($s,0,3).dvConta($s,$id).substr($s,3); $z=lerCodigo($k); t("conta$id",$z['valor'],in_array($id,['6','8'])?8745:null); t("conta$id 48",lerCodigo($z['linha']),$z); t("conta$id data",$z['vencimento'],null);}
t('cnpj',cnpjValido('30080921000172'),true); t('cnpj ruim',cnpjValido('30080921000173'),false);
t('natal',motivoFechado('2026-12-25'),'Natal'); t('antes',diaUtil('2026-12-27',-1),'2026-12-24'); t('depois',diaUtil('2026-12-25',1),'2026-12-28'); t('carnaval',motivoFechado('2027-02-09'),'Carnaval'); t('sexta santa',motivoFechado('2027-03-26'),'Sexta-feira Santa');
echo "$ok certos, $ruim errados\n"; exit($ruim?1:0);
