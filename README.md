# Boletos da Semana

Agenda de boletos da Farmácia Bem Estar (Loja 1 e Loja 2).
Endereço planejado: https://farmaciabemestarsobral.com/boleto/

**Este ramo é separado do site.** Ele fica no repositório `Projeto-Franz-` só para guardar o código, no ramo `boletos-da-semana`. **Nunca junte (merge) este ramo com `main`**, que é o site da farmácia, nem com o `catalogo-bem-estar`.

**Este repositório é público.** Nunca coloque aqui senha, código de instalação, boleto de verdade ou base de dados.

## Pastas

| Pasta | O que é |
|---|---|
| `boleto/` | O sistema. Só esta pasta vai para a Hostinger |
| `testes/` | Testes da leitura do código de barras |
| `.github/workflows/publicar-boleto.yml` | Robô que publica |
| `PROMPT.md` | Descrição completa, para continuar com o Claude |

## Como publica

Quando a pasta `boleto/` muda neste ramo, o robô testa e envia só para `public_html/boleto`. Usa os mesmos segredos FTP do site. O resultado aparece na aba **Actions**.

Na primeira vez, abra o endereço, digite o código de instalação (entregue ao Franzé, fora do GitHub) e crie as duas senhas. Os boletos não se perdem nas atualizações.

## Usar com o celular

1. Abra o endereço no navegador, digite a senha e escolha o nome.
2. Toque em **Câmera** e permita o acesso.
3. Deite o celular e encaixe as barras inteiras na linha vermelha.
4. Quando apitar, toque na loja e passe para o próximo.
5. Se não ler, toque em **Usar foto** ou digite os números.

## Cuidados

- Precisa de PHP 8.1 ou mais novo, com `pdo_sqlite` e `mbstring`.
- Os boletos ficam em `boleto_dados`, ao lado de `public_html`. **Não apague essa pasta.**
- Não use Implantar/Reimplantar na Hostinger: pode apagar `/boleto` e `/catalogo`.
- Baixe uma cópia por semana em Ajustes > Baixar cópia.
