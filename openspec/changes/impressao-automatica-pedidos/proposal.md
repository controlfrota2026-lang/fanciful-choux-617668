## Why

Hoje o cardápio (`index.html`) e o painel da cozinha (`cozinha index.html.html`) sabem gravar e listar pedidos, e o app Android (`android-mtpii-webview/`) sabe imprimir um recibo térmico via Bluetooth/USB quando alguém chama `window.AndroidPrinter.*` — mas nada no site chama esse bridge. Um cliente pode fazer um pedido de qualquer lugar; o celular da loja, com o painel da cozinha aberto dentro do app e pareado por Bluetooth com a impressora MTP-II, precisa reconhecer esse pedido novo e mandá-lo para a impressora sozinho, sem alguém ficar copiando/lendo o pedido manualmente.

## What Changes

- O painel da cozinha (`cozinha index.html.html`), que já faz polling de `/api/pedidos` a cada 4s, passa a detectar a presença do bridge nativo (`window.AndroidPrinter`, com fallback para os outros nomes já documentados) e, quando presente, imprime automaticamente todo pedido ainda não impresso a cada rodada de polling.
- Cada pedido ganha um campo adicional `impressao` (`pendente` | `imprimindo` | `impresso` | `erro`, com contagem de tentativas) persistido junto com o pedido no mesmo armazenamento já usado (`/api/pedidos` central ou `localStorage` no fallback `file://`) — puramente aditivo, nenhum campo existente é removido ou renomeado.
- Enquanto um pedido não é confirmado como impresso, ele continua "pendente" e é tentado novamente a cada nova rodada de polling (nenhuma ação manual é necessária para recuperar de uma falha temporária, ex.: impressora desligada).
- O painel exibe, somente no dispositivo onde o bridge está presente (ou seja, só no celular da loja, não para quem está olhando o quadro de um navegador comum), um indicador visual de pedidos aguardando impressão e um alerta sonoro (beep via Web Audio API, sem depender de arquivo externo) quando uma tentativa falha.
- **App Android**: depois de tentar imprimir um pedido recebido via `handlePrintJob`, o app passa a avisar a página web do resultado (sucesso/falha) chamando de volta uma função JS (`window.onAndroidPrintResult`), usando `WebView.evaluateJavascript`. Isso é uma adição pura: o contrato existente (os 5 métodos já expostos pelo `WebAppBridge`, o botão de teste de impressão, a tela de configuração de MAC/USB) continua funcionando exatamente como está, mesmo se a página carregada não definir esse callback.
- Painel `admin/index.html` ganha um campo "Impressão automática no celular" (liga/desliga), salvo em `cartoonlanches_config`, para permitir desativar a impressão automática sem mexer em código (ex.: durante manutenção da impressora). Todos os campos de configuração já existentes continuam funcionando como estão.
- **Sem alterações em `index.html`** (o cardápio do cliente): o bridge só é chamado a partir do painel da cozinha, que é a página que fica aberta no celular da loja.

## Capabilities

### New Capabilities
- `impressao-automatica-pedidos`: cobre o ciclo completo — detecção de pedido novo no painel da cozinha, fila de impressão com retomada automática em caso de falha, indicação visual/sonora de erro, e a confirmação nativa (Android → JS) do resultado de cada tentativa de impressão.

### Modified Capabilities
(nenhuma — não há specs existentes no projeto ainda; este é o primeiro conjunto de capabilities documentado.)

## Impact

- `cozinha index.html.html`: nova lógica de fila de impressão (detecção de bridge, montagem do payload, retry, indicador visual, alerta sonoro). Toda a lógica existente (colunas por status, avançar/voltar, remover pedido, filtros, "limpar entregues", link do cardápio ativo) permanece intacta — a mudança só adiciona chamadas ao final do `renderBoard()` já existente.
- `admin/index.html` + `admin/js/config-shared.js`: novo campo de configuração `impressaoAutomatica` (padrão: ligado).
- `android-mtpii-webview/app/.../mainactivity.kt`: adiciona callback nativo → JS após cada tentativa de impressão (Bluetooth e USB OTG). **Exige recompilar e reinstalar o app no celular da loja** para que o callback funcione — a chamada `AndroidPrinter.sendPrintJob(json)` em si já funciona com o app atualmente instalado, sem rebuild, mas sem o callback o painel não confirma sucesso/falha de forma confiável.
- `_auto_atendimento_tmp/docs/android-webview-printing.md`: documentação do novo contrato de callback (aditiva).
- Nenhuma mudança em `functions/api/pedidos.js` (o campo `impressao` trafega dentro do mesmo blob JSON já aceito pelo endpoint) nem em `index.html`.
