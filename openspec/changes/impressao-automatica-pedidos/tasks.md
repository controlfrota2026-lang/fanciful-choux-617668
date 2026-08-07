## 1. Modelo de dados do pedido (aditivo)

- [x] 1.1 Definir a forma do campo `impressao` (`status`, `tentativas`, `ultimoErro`, `atualizadoEm`) e uma função utilitária que trata "campo ausente" como `pendente`, para pedidos antigos continuarem funcionando sem migração.

## 2. Painel da cozinha — fila de impressão (Camada 1, funciona com o app já instalado)

- [x] 2.1 Adicionar `obterBridgeImpressora()` (detecta `AndroidPrinter`/`AndroidBridge`/`WebViewBridge`/`Android`, nessa ordem) e `bridgeMetodoImpressao(bridge)` (primeiro método existente entre `sendPrintJob`, `printReceipt`, `printThermalReceipt`, `imprimirComanda`, `printOrder`).
- [x] 2.2 Adicionar `montarPayloadImpressao(pedido)` traduzindo o formato salvo (`itens[{nome,preco,qty}]`, `tipoEntrega`, `mesa`, `endereco`, `troco`, `total`, `observacoes`, `localizacao`) para o formato esperado pelo `ReceiptCodec` do app (`items[{nome,quantidade,preco,subtotal}]`, `orderId`, `customer`, `payment`, `changeFor`, `deliveryType`, `address`, `observations`, `locationUrl`, `total`), incluindo a conversão de troco com vírgula para número.
- [x] 2.3 Adicionar `processarFilaImpressao(pedidos)`, chamada ao final do `renderBoard()` já existente: para cada pedido com `impressao` ausente/`pendente`/`erro` (e não `imprimindo` nem `impresso`), marcar como `imprimindo`, persistir via `salvarPedidos` (reaproveitando a função já existente) e então chamar o bridge.
- [x] 2.4 Implementar o timeout de 15s por pedido em `imprimindo` sem callback, revertendo para `pendente` (rede de segurança para quando o app ainda não tem a Camada 2).
- [x] 2.5 Registrar `window.onAndroidPrintResult(orderId, sucesso, mensagem)` no painel: localizar o pedido pela lista carregada mais recentemente, atualizar `impressao` (`impresso` ou `erro` + `ultimoErro`), persistir e re-renderizar.
- [x] 2.6 Adicionar indicador visual (contagem de pedidos pendentes/com erro de impressão), exibido somente quando `obterBridgeImpressora()` retorna algo.
- [x] 2.7 Adicionar `tocarAlertaSonoro()` via Web Audio API (`AudioContext`/`OscillatorNode`, sem arquivo externo), disparado no máximo uma vez por rodada de polling quando alguma tentativa falha.
- [x] 2.8 Confirmar visualmente (manual, no navegador local) que colunas de status, avançar/voltar, remover pedido, filtros e "limpar entregues" continuam idênticos a antes.

## 3. Configuração de liga/desliga

- [x] 3.1 Adicionar `impressaoAutomatica` (padrão `true`) a `CartoonConfig` em `admin/js/config-shared.js`.
- [x] 3.2 Adicionar o campo "Impressão automática no celular" (checkbox) em `admin/index.html`, salvando junto com nome/WhatsApp já existentes.
- [x] 3.3 `processarFilaImpressao` respeita essa flag lida de `cartoonlanches_config` antes de agir.

## 4. App Android — callback de confirmação (Camada 2, exige rebuild)

- [x] 4.1 Em `mainactivity.kt`, extrair o `orderId` do JSON recebido em `handlePrintJob` (reaproveitando `ReceiptCodec.parsePayload`, já usado internamente pelas impressoras).
- [x] 4.2 Após o `PrintResult` de `printBluetoothJob`, chamar `webView.evaluateJavascript(...)` na UI thread invocando `window.onAndroidPrintResult(orderId, sucesso, mensagem)` de forma defensiva (`window.onAndroidPrintResult && ...`).
- [x] 4.3 Repetir o mesmo callback para `printUsbJob` (incluindo o caminho que passa pela permissão USB assíncrona).
- [x] 4.4 Confirmar que `runPrintTest()`/`handleNativeTestPrint()` (botão de teste na tela nativa) continuam funcionando sem alteração de comportamento.
- [x] 4.5 Atualizar `_auto_atendimento_tmp/docs/android-webview-printing.md` e `android-mtpii-webview/readme.md` com o novo contrato de callback.

## 5. Verificação end-to-end

- [x] 5.1 Testar no navegador local (sem bridge): confirmar que o painel da cozinha se comporta exatamente como antes e nenhum indicador de impressão aparece.
- [x] 5.2 Simular a presença do bridge no navegador (ex.: definir `window.AndroidPrinter` manualmente no console) e confirmar que um pedido novo é enviado para o método correto do bridge com o payload esperado.
- [x] 5.3 Documentar, no aviso final ao usuário, que a Camada 2 exige recompilar/reinstalar o app no celular da loja e que a "URL do cardápio" configurada no app deve apontar para `cozinha%20index.html.html`, não para o cardápio do cliente.
