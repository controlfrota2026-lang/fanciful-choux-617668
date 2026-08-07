## Purpose

Fazer com que um pedido feito remotamente por um cliente chegue impresso, sozinho, na impressora térmica conectada por Bluetooth/USB ao celular que fica na loja com o painel da cozinha aberto, sem exigir que alguém copie ou reimprima o pedido manualmente.

## ADDED Requirements

### Requirement: Detecção do bridge de impressão nativo
O painel da cozinha SHALL detectar, a cada carregamento e a cada rodada de atualização, se existe um bridge de impressão nativo disponível no `window` (`AndroidPrinter`, `AndroidBridge`, `WebViewBridge` ou `Android`, nessa ordem), sem exigir nenhuma ação do usuário para ativar a detecção.

#### Scenario: Painel aberto dentro do app Android com bridge disponível
- **WHEN** o painel da cozinha é carregado dentro do WebView do app Android, que expõe `window.AndroidPrinter`
- **THEN** o painel reconhece o bridge como disponível e habilita a fila de impressão automática

#### Scenario: Painel aberto em um navegador comum, sem bridge
- **WHEN** o painel da cozinha é aberto em um navegador desktop ou mobile comum, sem nenhum dos objetos de bridge no `window`
- **THEN** o painel funciona exatamente como hoje (colunas, avançar/voltar status, remover pedido, filtros, "limpar entregues"), sem tentar imprimir nada e sem exibir indicadores de impressão

### Requirement: Fila automática de impressão de pedidos novos
Quando o bridge de impressão está disponível e a impressão automática está ligada, o painel da cozinha SHALL identificar, a cada rodada de atualização, todo pedido cujo status de impressão não seja "impresso" e enviá-lo para o bridge nativo, sem exigir clique manual.

#### Scenario: Pedido novo chega enquanto o painel está aberto no celular da loja
- **WHEN** um cliente finaliza um pedido em qualquer lugar e o pedido passa a existir no armazenamento central de pedidos
- **THEN** na próxima rodada de atualização do painel da cozinha (já ocorre a cada poucos segundos), esse pedido é identificado como pendente de impressão e enviado automaticamente para a impressora térmica, sem necessidade de nenhuma ação manual

#### Scenario: Pedido já impresso não é reenviado
- **WHEN** um pedido já teve sua impressão confirmada como bem-sucedida
- **THEN** as rodadas de atualização seguintes não tentam imprimir esse pedido novamente, mesmo que ele continue aparecendo no quadro

### Requirement: Nova tentativa automática após falha de impressão
Enquanto um pedido não tiver a impressão confirmada como bem-sucedida, seu status de impressão SHALL permanecer pendente e o painel SHALL tentar imprimi-lo novamente nas rodadas de atualização seguintes, sem necessidade de intervenção manual.

#### Scenario: Impressora desligada ou fora de alcance no momento do pedido
- **WHEN** um pedido novo chega mas a tentativa de impressão falha (ex.: impressora Bluetooth desligada ou fora de alcance)
- **THEN** o pedido permanece com status de impressão "pendente", e o painel tenta imprimi-lo novamente automaticamente na próxima rodada de atualização, repetindo até obter sucesso

#### Scenario: Impressora volta a ficar disponível
- **WHEN** a impressora volta a responder depois de uma ou mais tentativas falhas para o mesmo pedido
- **THEN** a próxima tentativa automática é concluída com sucesso e o pedido passa a ter status de impressão "impresso"

### Requirement: Indicação visual de pedidos aguardando impressão
No dispositivo em que o bridge de impressão está presente, o painel da cozinha SHALL exibir um indicador visível de quantos pedidos estão aguardando confirmação de impressão, incluindo os que já falharam pelo menos uma tentativa.

#### Scenario: Existem pedidos aguardando ou com falha de impressão
- **WHEN** há pelo menos um pedido cujo status de impressão não é "impresso" no dispositivo com bridge ativo
- **THEN** o painel exibe um aviso visível indicando a quantidade de pedidos pendentes/com falha de impressão

#### Scenario: Todos os pedidos estão impressos
- **WHEN** não há nenhum pedido pendente ou com falha de impressão
- **THEN** o aviso visual de pendências de impressão não é exibido

### Requirement: Alerta sonoro em falha de impressão
No dispositivo em que o bridge de impressão está presente, o painel SHALL emitir um alerta sonoro sempre que uma tentativa de impressão de um pedido falhar, para chamar a atenção de quem está na loja.

#### Scenario: Tentativa de impressão falha
- **WHEN** uma tentativa automática de impressão de um pedido é confirmada como falha (ex.: impressora desconectada)
- **THEN** o painel toca um alerta sonoro no dispositivo, além de manter o indicador visual de pendência

### Requirement: Confirmação do resultado de cada tentativa de impressão
O app Android SHALL informar à página web, para cada pedido enviado ao bridge de impressão, se a impressão foi concluída com sucesso ou falhou, permitindo que o painel atualize o status daquele pedido de forma confiável.

#### Scenario: Impressão concluída com sucesso
- **WHEN** o app Android termina de enviar os dados de um pedido para a impressora térmica sem erro
- **THEN** a página web é avisada do sucesso e marca aquele pedido como "impresso", interrompendo novas tentativas para ele

#### Scenario: Impressão falha (impressora desligada, fora de alcance, sem permissão etc.)
- **WHEN** o app Android não consegue concluir a impressão de um pedido
- **THEN** a página web é avisada da falha, mantendo o pedido como pendente para nova tentativa automática

### Requirement: Controle para ligar/desligar a impressão automática
O painel administrativo SHALL oferecer uma opção para ligar ou desligar a impressão automática de pedidos, sem exigir alteração de código, com a impressão automática ligada por padrão.

#### Scenario: Impressão automática desligada pelo administrador
- **WHEN** a opção de impressão automática é desligada nas configurações
- **THEN** o painel da cozinha para de enviar pedidos automaticamente para o bridge de impressão, mesmo com o bridge disponível, mas continua exibindo o quadro de pedidos normalmente

### Requirement: Compatibilidade com o comportamento existente
A introdução da impressão automática SHALL preservar integralmente o comportamento já existente do painel da cozinha, do cardápio do cliente e do app Android que não está diretamente relacionado à impressão automática.

#### Scenario: Funcionalidades existentes do painel da cozinha continuam funcionando
- **WHEN** a impressão automática está ativa ou inativa
- **THEN** avançar/voltar status de pedido, remover pedido, filtrar por tipo de entrega e "limpar entregues" continuam se comportando exatamente como antes

#### Scenario: Cardápio do cliente e impressão manual via navegador não são afetados
- **WHEN** um cliente usa o cardápio (`index.html`) para fazer um pedido ou imprimir seu próprio cupom pelo navegador
- **THEN** nada nesse fluxo muda; a impressão automática só é acionada a partir do painel da cozinha

#### Scenario: Botão de teste de impressão do app Android continua funcionando
- **WHEN** alguém usa o botão de teste de impressão na tela nativa do app Android
- **THEN** o teste continua imprimindo como antes, independentemente das mudanças feitas para a impressão automática de pedidos
