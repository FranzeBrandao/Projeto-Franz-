# Prompt completo: Boletos da Semana

Copie tudo abaixo para o Claude Code, aberto no repositório `Projeto-Franz-`, ramo `boletos-da-semana`.

---

Você vai manter e melhorar o "Boletos da Semana", um sistema web da Farmácia Bem Estar, em Sobral/CE. O código já existe neste repositório. Leia README.md e a pasta `boleto/` antes de mudar qualquer coisa. Se o código não existir, crie seguindo esta descrição.

## Objetivo
Bipar os boletos, organizar por vencimento e enviar a agenda da semana para a proprietária, sem pagar boleto atrasado. Linguagem simples, em português do Brasil.

## Regra número 1: não misturar
- O código fica em https://github.com/FranzeBrandao/Projeto-Franz- SOMENTE no ramo `boletos-da-semana`, que não tem nada do site.
- Nunca fazer merge deste ramo com `main` (site da farmácia) nem abrir PR para ele. Nunca enviar nada para `main`: isso republica o site.
- Publica SOMENTE em `public_html/boleto` (https://farmaciabemestarsobral.com/boleto/).
- Nunca alterar ou apagar o site institucional, `/compreaqui` nem `/catalogo`. Não colocar link para o boleto neles.
- Qualquer envio que mude `boleto/` neste ramo publica sozinho. Só enviar depois do meu "ok".
- Não usar Implantar/Reimplantar nem a conexão Git da Hostinger.
- O repositório é PÚBLICO: nunca gravar senha, código de instalação, boleto real ou base de dados.

## Skills para usar
Antes de mexer, abra a skill que combina com a tarefa:
1. `design:design-critique`: antes de mudar a tela, apontar o que está confuso.
2. `frontend-design`: criar ou refazer visual, mantendo o azul #022EFF e a rapidez de uso.
3. `design:ux-copy`: botões, avisos e mensagens de erro.
4. `design:accessibility-review`: letra, contraste, teclado e botões de pelo menos 44 px.
5. `hostinger:troubleshoot-website`: se o sistema publicado ficar lento, fora do ar ou com erro.
6. `dataviz`: somente se eu pedir gráficos.
Não usar aqui: `site-rolagem` (é para o site da farmácia) e `rea` (é para desmontar programas).
Se alguma não estiver instalada, avise e continue seguindo estas regras.

## Tecnologia
- PHP 8.1+ com SQLite (PDO), HTML, CSS e JavaScript puros. Sem framework e sem etapa de build.
- Banco em `boleto_dados/`, ao lado de `public_html`, fora da área pública.
- Arquivos: `config.php`, `lib.php` (regras e banco), `api.php`, `index.php`, `app.js`, `camera.js`, `style.css`, `leitor/`, `.htaccess`.

## CNPJs
- Loja 1: 30.080.921/0001-72. Loja 2: 67.922.044/0001-40.
- O código de barras NÃO traz o CNPJ do pagador. Quem bipa confere no papel e toca em "Loja 1", "Loja 2" ou "Outro CNPJ".
- Sem conferência: mostrar "Conferir CNPJ do pagador".
- Loja 2 entra na agenda, sempre com o aviso "LOJA 2" na tela e no WhatsApp.
- Outro CNPJ: validar os dígitos, separar com alerta e deixar fora do total.
- Totais separados por loja. Ter botões para confirmar todos de uma vez, com confirmação.

## Leitura do código
- Leitor USB funciona como teclado: campo sempre em foco, Enter lança. Aceitar vários bipes seguidos em fila e leitor que não envia Enter.
- Aceitar 44 dígitos (barras), 47 (linha de boleto) e 48 (conta ou tributo).
- Boleto bancário, 44 posições: 1-3 banco, 4 moeda, 5 dígito verificador, 6-9 fator de vencimento, 10-19 valor em centavos, 20-44 campo livre.
- 47 para 44: L[1-4] + L[33] + L[34-47] + L[5-9] + L[11-20] + L[22-31].
- Validar o dígito geral (módulo 11, pesos 2 a 9 da direita para a esquerda; 0, 10 ou 11 vira 1) e os 3 campos da linha (módulo 10).
- Vencimento: calcular 07/10/1997 + fator e 22/02/2025 + (fator - 1000); usar a data mais próxima de hoje. Fator 0000: sem data. Valor zero: sem valor.
- Começa com 8 (conta ou tributo): na linha de 48, tirar o último dígito de cada bloco de 12. O 3º dígito define a validação: 6 ou 7 módulo 10; 8 ou 9 módulo 11. Valor nas posições 5-15 só quando for 6 ou 8. Vencimento sempre digitado, nunca adivinhado.
- Câmera do celular (Android e iPhone): botão "Câmera" lê ao vivo, um boleto atrás do outro, ou por foto. Usa zxing-wasm guardado em `boleto/leitor/`, sem depender de outro site. A imagem não sai do aparelho. Só aceita 44 números com dígito verificador certo. Depois de ler, perguntar de qual loja é.
- Bloquear repetido, dizendo quando e por quem foi lançado e se já foi pago.
- Permitir lançar sem código, com fornecedor, vencimento e valor.

## Fornecedor
- O nome não vem no código. No primeiro boleto, a pessoa digita.
- Nos próximos, sugerir pelo trecho fixo do emissor (agência, conta ou código do beneficiário) em Banco do Brasil, Santander, Caixa, Bradesco, Itaú, Sicredi e Sicoob.
- Marcar "Nome sugerido, confira". Se o mesmo emissor tiver nomes diferentes, não sugerir. Nos outros bancos, preencher à mão.

## Tela
- Grupos: Vencidos, Vence hoje, Outro CNPJ, Falta completar, Amanhã, Até domingo, Semana que vem, Depois.
- Resumo no topo: vencidos, hoje, de hoje até domingo, total em aberto e total por loja.
- Vencimento em fim de semana ou feriado bancário nacional: manter a data e avisar o dia útil anterior para pagar.
- Sons diferentes para certo, atenção e erro.
- Editar, excluir com confirmação, marcar pago com data, desfazer. Aba Pagos (90 dias).
- Funcionar no computador e no celular. Azul da farmácia: #022EFF.

## Visual
- A faixa azul é o "balcão de leitura": campo grande de bipar no topo. Uma linha vermelha, como o laser do leitor, acende quando lê.
- Fonte Hanken Grotesk, guardada no próprio sistema.
- Loja 2 sempre com etiqueta amarela "LOJA 2", diferente do azul dos botões. Os botões Loja 1 e Loja 2 têm o mesmo peso, para não induzir ao erro.
- Só a ação principal à vista em cada boleto; o resto no menu "Mais".
- Filtro por loja (Todas, Loja 1, Loja 2) e busca por fornecedor ou valor. A mensagem do WhatsApp sempre leva as duas lojas.
- No celular: topo curto e botão Câmera em destaque.

## Digitar o código à mão
- Barra de progresso abaixo do campo: vermelha enquanto falta número ou há erro, azul quando está completo e certo. Sempre com texto junto, não só a cor: "35 de 47. Faltam 12 números."
- Total: 47 em boleto, 48 em conta ou imposto, 44 no código lido das barras.
- Separar os números em grupos, como no papel, e avisar em qual parte está o erro, pelo dígito verificador.
- Quando completar, mostrar vencimento e valor antes de lançar.
- Se tentar lançar incompleto, não apagar o que foi digitado. Se veio do leitor, limpar o campo para o próximo bipe.

## Urgência
- Destacar com cor e etiqueta: "VENCIDO há N dias" (vermelho), "VENCE HOJE" (laranja) e "VENCE AMANHÃ" (laranja claro). Vale para equipe e gestão.
- Se o vencimento cair em dia sem banco, contar o último dia útil anterior: "PAGAR HOJE" ou "PAGAR ATÉ AMANHÃ".
- Faixa vermelha no topo com quantidade e total dos urgentes. Na gestão, com botão "Enviar urgentes".
- Boleto de outro CNPJ não entra nos urgentes.

## Código para pagar
- Em cada boleto, "Copiar código do boleto" copia só os números da linha digitável.
- Em "Mais", "Enviar no WhatsApp" monta a mensagem de um boleto com fornecedor, vencimento, valor, loja e código em linha separada.
- No "Resumo da semana", a opção de incluir o código de cada boleto vem marcada.

## WhatsApp, impressão e Excel
- Botão "Resumo da semana": mensagem pronta para copiar ou abrir no WhatsApp, por período: só urgentes, esta semana, até o fim da semana que vem ou todos.
- Vencidos e hoje no topo; depois por dia, com fornecedor, parcela, valor e total do dia; no fim, total geral e por loja. Listar o que falta completar e os de outro CNPJ. Opção de incluir a linha digitável.
- Imprimir em A4 e exportar CSV que abra no Excel.

## Acesso e segurança
- Duas senhas. Equipe: bipa e vê só o que lançou no dia. Gestão: tudo. Depois da senha, a pessoa escolhe o nome.
- As permissões são verificadas no servidor, não só na tela.
- Senhas com password_hash. Bloquear por 15 minutos após 8 erros. Trocar a senha derruba quem usa a antiga.
- Primeiro acesso exige um código de instalação. No GitHub fica só o resumo SHA-256 dele.
- HTTPS, cookie Secure, HttpOnly e SameSite=Strict, consultas preparadas, texto escapado, noindex.
- Guardar histórico de alterações e cópia diária do banco (60 últimas).
- Nunca pagar boleto, pedir senha de banco ou gravar senhas e base de dados no GitHub.

## Antes de entregar qualquer mudança
1. Rodar `php testes/regras.php`: não pode ter nenhum errado.
2. Testar: 44 e 47 iguais, repetido, incompleto, dígito errado, sem data, sem valor, conta com 8, Loja 2, outro CNPJ e permissões da equipe.
3. Conferir computador e celular, inclusive a câmera.
4. Não apagar nem recriar o banco existente. Mudança de tabela precisa preservar os dados.
5. Explicar em linguagem simples o que mudou e esperar meu "ok" para publicar.

## Próximas etapas (só fazer quando eu pedir)
1. **Conferência com o DDA:** importar a lista do banco dos dois CNPJs e cruzar com os bipados.
   - No banco e bipado: tudo certo.
   - No banco e não bipado: papel perdido, investigar.
   - Bipado e fora do banco: pode ser conta, imposto, boleto novo ou falso; confirmar antes de pagar.
   - Separar Loja 1 e Loja 2 pelo CNPJ do pagador, se a lista trouxer. Preciso mandar antes um exemplo do arquivo do banco.
2. Situação "Agendado no banco", entre "A pagar" e "Pago".
3. Marcar vários como pagos de uma vez.
4. Conexão automática com o DDA por API paga, se valer a pena.
5. Lembrete na Google Agenda e foto do boleto anexada.
