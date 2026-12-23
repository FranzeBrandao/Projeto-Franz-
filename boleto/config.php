<?php
// Configuração do Boletos da Semana
return [
    'farmacia' => 'Farmácia Bem Estar',
    // Boletos destes CNPJs entram na agenda. A primeira é a loja principal.
    'lojas'    => ['30080921000172' => 'Loja 1', '67922044000140' => 'Loja 2'],
    // Código pedido só na primeira abertura, para criar as senhas.
    // Aqui fica apenas o resumo (SHA-256); o código fica com o responsável.
    'instalacao_sha256' => '72cd1e5473f1bc2361438340d78c9ffe3d6b0d5cd4daa1357a9d6459bd02f73f',
    // Pasta dos dados, FORA da pasta pública do site (irmã de public_html).
    'pasta_dados' => getenv('BOLETO_DADOS') ?: dirname(__DIR__, 2) . '/boleto_dados',
];
