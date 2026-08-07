## Context

Ver `proposal.md` para a motivação. Pontos de partida técnicos relevantes:

- `cozinha index.html.html` já faz polling de `/api/pedidos` a cada 4s (`setInterval(renderBoard, 4000)`) e já sabe ler (`carregarPedidos`) e regravar (`salvarPedidos`, um `PUT` com a lista inteira) o array de pedidos, tanto via API central (`/api/pedidos`, quando não é `file://`) quanto via `localStorage` (fallback). Qualquer campo novo que eu adicionar ao objeto pedido passa a viajar automaticamente por esse mesmo caminho, sem mudança no `functions/api/pedidos.js` (ele só serializa/desserializa um blob JSON).
- `android-mtpii-webview` já expõe `window.AndroidPrinter` com 5 métodos (`printReceipt`, `printThermalReceipt`, `imprimirComanda`, `printOrder`, `sendPrintJob`), todos chamando `MainActivity.handlePrintJob(json)`, que já decide Bluetooth vs USB OTG e já sabe montar o texto do cupom e os bytes ESC/POS (`ReceiptCodec`). Isso já funciona e não precisa ser recriado — só falta (a) o lado web chamar isso e (b) o lado nativo avisar o resultado de volta.
- O objeto pedido gravado hoje via `montarDadosPedido()` (em `index.html`) tem o formato `{ itens: [{nome, preco, qty}], total, pagamento, troco, observacoes, tipoEntrega, mesa, endereco, localizacao }`, mais `id`, `created_at`/`criadoEm`, `status` adicionados na gravação. Isso é **diferente** do formato que `ReceiptCodec.parsePayload` espera no app Android (`items` com `quantidade`/`subtotal`, `orderId`, `customer`, `payment`, `changeFor`, `deliveryType`, `address`). Preciso de uma função de tradução de um formato para o outro; não vou mudar nenhum dos dois formatos existentes.
- Não existe hoje nenhum campo "nome do cliente" no formulário de pedido (`index.html`) — `ReceiptCodec` já lida bem com isso (`customer` tem default `"Cliente"` do lado Android); do lado web vou mandar `"Cliente"` ou, se for pedido de mesa, `"Mesa <n>"`, para ficar mais útil no cupom impresso.

## Goals / Non-Goals

**Goals:**
- Pedido novo, em qualquer lugar → aparece no painel da cozinha → é impresso sozinho na térmica do celular da loja, sem clique manual.
- Falha de impressão (impressora desligada etc.) não trava o fluxo: o pedido continua pendente e é tentado de novo automaticamente a cada rodada de polling já existente.
- Zero regressão: todo comportamento hoje existente no painel da cozinha, no cardápio do cliente e no app Android continua idêntico.

**Non-Goals:**
- Suportar múltiplos celulares/impressoras imprimindo o mesmo pedido de forma coordenada (o cenário descrito é uma loja com um celular/impressora). Duas instâncias do painel com bridge ativo ao mesmo tempo podem, na pior hipótese, imprimir o mesmo pedido duas vezes — ver Riscos.
- Fila de impressão persistente/à prova de falhas do processo do navegador (se o WebView for fechado no meio de uma tentativa, essa tentativa specific se perde, mas o pedido continua "pendente" e será retomado quando o painel recarregar).
- Mudar o formato de armazenamento de pedidos ou o endpoint `/api/pedidos` (o campo novo é só mais uma chave no mesmo JSON).
- Corrigir o mismatch pré-existente entre `pedido.criadoEm` (usado por `formatarHora` no card) e `created_at` (o nome que o servidor realmente grava) — é um bug já existente, não introduzido por esta mudança, e fica fora do escopo aqui.

## Decisions

**1. Estado de impressão por pedido, guardado no próprio objeto pedido.**
Acrescento `pedido.impressao = { status, tentativas, ultimoErro, atualizadoEm }` (`status` ∈ `pendente|imprimindo|impresso|erro`). Alternativa considerada: manter uma lista separada de "IDs já impressos" em `localStorage` do celular. Rejeitei porque isso é por-dispositivo (se o app for reinstalado ou outro celular assumir, perderia o histórico) e não aparece pra quem olha o quadro de outro lugar. Guardar no pedido central resolve isso de graça, reaproveitando o `salvarPedidos`/`PUT` que já existe.

**2. Reaproveitar o polling de 4s do `renderBoard()` como o "motor" da fila.**
Em vez de criar um `setInterval` novo, a função de processamento da fila (`processarFilaImpressao`) é chamada a partir do `renderBoard()` já existente, depois que a lista de pedidos é carregada. Isso evita dois timers concorrentes mexendo na mesma lista e mantém uma única fonte de verdade para "quando checar de novo".

**3. Bridge detectado por feature-detection, sem flag de configuração dizendo "isso é Android".**
`obterBridgeImpressora()` testa `window.AndroidPrinter || window.AndroidBridge || window.WebViewBridge || window.Android`, na mesma ordem que `_auto_atendimento_tmp/docs/android-webview-printing.md` já documentava. Isso já cobre corretamente o caso "aberto num navegador normal" (nenhum desses objetos existe → fila desligada) sem precisar de nenhuma configuração manual.

**4. Callback nativo → JS via `WebView.evaluateJavascript`, não um novo método de bridge.**
Depois de obter o `PrintResult` (sucesso/mensagem) em `printBluetoothJob`/`printUsbJob` dentro de `MainActivity`, chamo `webView.evaluateJavascript("window.onAndroidPrintResult && window.onAndroidPrintResult(orderId, sucesso, mensagem)", null)` na UI thread. Alternativa considerada: expor um novo método `@JavascriptInterface` que a página web chamasse para "perguntar" o status (polling dentro do polling). Rejeitei porque é mais uma chamada de rede/IPC desnecessária — o app já sabe o resultado no momento em que termina de imprimir, só precisa avisar.
Isso é aditivo e seguro: se a página carregada não define `window.onAndroidPrintResult` (app antigo apontando pra uma página antiga, ou qualquer outra página), o `&&` curto-circuita e não há erro.

**5. Timeout de segurança no lado web para tentativas que nunca recebem callback.**
Se um pedido fica marcado `imprimindo` por mais de 15s sem receber `onAndroidPrintResult`, o painel reverte esse pedido para `pendente` (permitindo nova tentativa no próximo ciclo). Isso cobre o caso do app Android ainda não ter sido atualizado com o callback (ver Riscos) e evita que um pedido fique preso para sempre em "imprimindo" por causa de uma falha de comunicação silenciosa.

**6. Alerta sonoro via Web Audio API (`AudioContext` + `OscillatorNode`), sem arquivo de áudio externo.**
Mantém o padrão do resto do projeto (páginas autocontidas, sem assets externos). Toca um beep curto (~350ms) toda vez que uma tentativa de impressão é confirmada como falha.

**7. Interruptor de impressão automática no `admin/`.**
Novo campo `impressaoAutomatica` (booleano, padrão `true`) em `cartoonlanches_config`, editável em `admin/index.html`. Quando desligado, `processarFilaImpressao` simplesmente não roda (o quadro continua funcionando normalmente).

**8. Entrega em duas camadas independentes.**
- **Camada 1 (só código web, funciona com o app já instalado hoje):** `cozinha index.html.html` chamando `AndroidPrinter.sendPrintJob(json)` automaticamente. Isso sozinho já resolve o pedido central do usuário (pedido chega → imprime), porque o `WebAppBridge`/`MainActivity` já sabem imprimir.
- **Camada 2 (exige recompilar e reinstalar o app):** o callback de confirmação nativo → JS, que torna o status "pendente/impresso/erro" e o alerta sonoro confiáveis. Sem essa camada, a Camada 1 ainda imprime, mas o painel não tem certeza se deu certo (ficaria "imprimindo" até o timeout de 15s e então tentaria de novo — risco de reimpressão duplicada, ver Riscos).

## Riscos / Trade-offs

- **[Risco] App Android não recompilado → sem callback → painel não sabe se a impressão deu certo → timeout de 15s reverte para "pendente" → pedido é reenviado e pode imprimir duas vezes.**
  → Mitigação: deixar claro (aqui e no aviso final ao usuário) que a Camada 2 exige rebuild/reinstalação do app; documentar isso como próximo passo obrigatório para o comportamento ficar 100% confiável. A Camada 1 sozinha já é uma melhoria enorme sobre o estado atual (nada era impresso automaticamente).
- **[Risco] Dois dispositivos com o painel da cozinha aberto e bridge ativo ao mesmo tempo podem tentar imprimir o mesmo pedido em paralelo.**
  → Mitigação: antes de imprimir, o painel marca o pedido como `imprimindo` e salva isso centralmente (`PUT`) antes de efetivamente chamar o bridge; qualquer outro dispositivo que recarregue depois disso vê `imprimindo` e pula esse pedido. Ainda existe uma janela de corrida entre "carregar lista" e "salvar `imprimindo`" se dois dispositivos processam pedidos no mesmo instante — aceitável para o cenário descrito (uma loja, um celular/impressora).
- **[Risco] Beep de alerta tocando repetidamente se a impressora ficar offline por muito tempo.**
  → Aceito como comportamento intencional (o pedido é justamente chamar atenção pra reconectar a impressora), mas limito a no máximo 1 beep por rodada de polling (a cada 4s), não por pedido individual, pra não virar uma rajada de sons quando vários pedidos falham ao mesmo tempo.
- **[Risco] `changeFor`/troco no pedido web é uma string livre (ex.: "50,00"), e o Android espera um número.**
  → Mitigação: a função de tradução do payload converte vírgula para ponto e usa `Number(...)`; se não for um número válido, envia `null` (equivalente a "sem troco"), sem quebrar o parsing no Android (`raw.optDouble` já tolera ausência).

## Migration Plan

- Não há migração de dados: pedidos existentes sem o campo `impressao` são tratados como `pendente` por padrão (ausência do campo == pendente), então não precisam ser reescritos.
- Deploy do lado web (Camada 1 + toggle no admin) é só publicar os arquivos alterados — mesmo processo do site hoje (Netlify).
- Deploy do lado Android (Camada 2) exige: abrir `android-mtpii-webview/` no Android Studio, compilar, reinstalar no celular da loja. Até isso ser feito, o sistema opera só com a Camada 1 (imprime, mas sem confirmação garantida).
- Rollback: como tudo é aditivo (novo campo, novas funções, nenhuma função existente removida ou com assinatura alterada), reverter é só voltar aos arquivos anteriores — nenhum dado gravado por essa mudança impede o funcionamento da versão anterior do código.
