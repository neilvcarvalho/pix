# Gerador de Pix

Um app web estático que gera um código Pix copia e cola e o QR code correspondente a partir de uma chave, do nome do recebedor e de um valor opcional.

Está disponível em https://neil.pro/pix/.

## Recursos

- Aceita chaves do tipo CPF, CNPJ, telefone, e-mail e aleatória, detectando o tipo pelo que é digitado.
- Valor, descrição, identificador da transação e cidade opcionais.
- Links com os valores preenchidos, que abrem direto no QR code e no código para copiar.
- Histórico dos códigos gerados, guardado no aparelho, para repetir transferências comuns.
- Instalável como PWA e utilizável offline.

Tudo é gerado no navegador. Nenhum dado é enviado a um servidor.

O app gera apenas códigos de Pix estático. Vencimento, juros, desconto e cobrança de uso único exigem o Pix dinâmico, que depende da API de um banco.

## Links

Um link preenche o formulário pela query string:

```
https://neil.pro/pix/?chave=fulano%40example.com&nome=Fulano%20de%20Tal&valor=25.90
```

| Parâmetro | Obrigatório | Significado |
| --- | --- | --- |
| `chave` | sim | A chave Pix do recebedor |
| `nome` | sim | O nome do recebedor, com até 25 caracteres |
| `valor` | não | O valor em reais, como `25.90` ou `25,90` |
| `descricao` | não | Um texto curto para quem paga |
| `identificador` | não | Até 25 letras e números, para reconhecer o pagamento |
| `cidade` | não | A cidade do recebedor, `SAO PAULO` por padrão |

Quando os valores formam um Pix válido, o link abre mostrando apenas o QR code e o código, com o formulário atrás do botão "Editar dados". Caso contrário, ele abre no formulário, com o erro visível.

O link expõe a chave Pix a qualquer pessoa que o receba.

O [llms.txt](llms.txt) tem as regras completas de cada valor. Ele é escrito em inglês, para agentes de IA que precisam montar esses links.

## Desenvolvimento

Não há etapa de build nem dependências. O navegador carrega os arquivos da raiz do repositório como estão.

Requisitos: Node.js para os testes (eles usam o executor de testes nativo e foram rodados no Node.js 24) e Python 3 para o servidor local (qualquer servidor de arquivos estáticos funciona).

```bash
npm test
```

```bash
npm start
```

O `npm start` serve o app em http://localhost:8000.

O service worker responde a partir do cache e o atualiza em segundo plano, então uma alteração aparece no segundo recarregamento.

## Código

| Arquivo | Função |
| --- | --- |
| `pix.js` | Normaliza a entrada e monta o payload do Pix com o checksum |
| `qr.js` | Codificador de QR code |
| `history.js` | Armazenamento do histórico |
| `app.js` | Conecta a página aos módulos acima |
| `sw.js` | Service worker para uso offline |

## Publicação

O GitHub Pages publica a raiz da branch `main`. Todos os caminhos são relativos, então o app funciona a partir de qualquer diretório de qualquer hospedagem estática.
