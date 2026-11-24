# VendedorDoZero

Site de apresentação do curso, inscrição, QR Code Pix de R$ 19,90, painel administrativo com aprovação manual e área do aluno.

## Requisitos
- Node.js 18 ou superior
- Hospedagem que execute Node.js e mantenha o arquivo `data.json` persistente (ou adaptar o armazenamento para banco de dados).

## Configuração
1. Extraia o ZIP e abra a pasta no computador.
2. Instale dependências: `npm install`
3. Copie `.env.example` para `.env`.
4. Configure `ADMIN_PASSWORD` com uma senha forte e exclusiva.
5. Configure `SESSION_SECRET` com uma chave aleatória longa.
6. Configure `PIX_KEY` com sua chave Pix e confirme o nome/cidade do recebedor.
7. Inicie: `npm start`
8. Acesse `http://localhost:3000`. Painel: `http://localhost:3000/admin.html`.

## Fluxo
- O aluno paga R$ 19,90 pelo QR Pix, informa nome, e-mail e identificador/referência da transação.
- O administrador confere a entrada diretamente no aplicativo/extrato bancário.
- Só então entra no painel e clica em **Aprovar pagamento**.
- O aluno usa o mesmo e-mail na seção “Já comprou?” para ver os módulos liberados.

## Importante
- Este projeto NÃO consulta o Santander e NÃO confirma pagamento automaticamente. O comprovante/referência informado pelo aluno não prova pagamento; confira o crédito no banco antes de aprovar.
- O QR Code é um Pix estático montado com a chave configurada e valor de R$ 19,90. Faça um teste de baixo risco e confira nome/valor antes de divulgar.
- Não coloque senha administrativa, chave de sessão ou credenciais bancárias no código público. Use variáveis de ambiente da hospedagem.
- A chave Pix é exibida na página para permitir copiar. Se não quiser expô-la, use um QR de cobrança fornecido pelo seu banco.
- Para uso comercial real, configure HTTPS, backups e armazenamento persistente adequado. O arquivo JSON é uma versão inicial simples e não substitui um banco de dados em produção.
- O curso inclui a estrutura e os títulos das aulas; os vídeos, PDFs e materiais das aulas ainda precisam ser adicionados pelo administrador.
