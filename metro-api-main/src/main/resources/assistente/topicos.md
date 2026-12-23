# Tópicos de ajuda do Assistente da Esteira
#
# Formato de cada tópico:
#   ### id-do-topico
#   pergunta: texto da sugestão clicável
#   palavras: termos separados por vírgula (sem acento; cada palavra vale como começo de palavra,
#             ex.: "apag" casa com "apagar", "apagado"; termos com espaço precisam de todas as palavras)
#   perfis: ADMIN, ANALYST, PROCESSOR, SECRETARY (quem tem acesso; vazio = todos)
#   (linha em branco)
#   resposta em texto simples (**negrito**, listas com "1." ou "-")
#
# Para ensinar algo novo ao assistente, acrescente um tópico aqui.

### apagar-processo
pergunta: Como apago um processo?
palavras: apag processo, exclu processo, remov processo, delet processo, cancel processo, lixeira, apagar, excluir processo, tirar processo
perfis: ADMIN, ANALYST, PROCESSOR

Para remover um processo:
1. Abra o menu **🔁 Processos**.
2. Encontre o processo (pesquise pelo nome do cliente e clique em **Pesquisar**).
3. Na coluna **Opções**, clique no ícone vermelho de **lixeira**.
4. Confirme em **Sim** na pergunta "Deseja remover esse registro?".

Importante: o processo **não é apagado de verdade**. Ele passa para o status **Cancelado**, sai da lista de ativos e continua guardado no histórico. Não há botão para desfazer; se removeu por engano, fale com um administrador.

### avancar-etapa
pergunta: Como avanço um processo para a próxima etapa?
palavras: avanc, proxima etapa, mudar etapa, mudar de etapa, passar etapa, concluir etapa, andar processo, mover etapa, trocar etapa, etapa seguinte
perfis: ADMIN, ANALYST, PROCESSOR

Para avançar a etapa:
1. Abra o processo: menu **🔁 Processos** → ícone ⏩ **Mudar Etapa** (ou clique no processo no painel **⚡ Esteira de Processos**).
2. Clique em **Próxima Etapa** (botão azul).
3. Se quiser, escreva uma **Observação para o cliente**: ela vai junto no WhatsApp para o cliente, o vendedor e o corretor.
4. Clique em **Confirmar e Avançar**.

Se a etapa passou do prazo, o sistema pergunta **"Houve atraso?"** e pede o **Motivo** antes de avançar. Ao concluir a última etapa, o processo vira **Concluído (VENDIDO)**.
Só o **responsável** pelo processo consegue avançar.

### botao-cinza
pergunta: Por que o botão Próxima Etapa está cinza?
palavras: cinza, desabilit, bloquead, nao consigo avanc, nao deixa avanc, botao nao funciona, nao consigo mudar, nao aparece proxima, travado, nao consigo clicar
perfis:

Os botões **Próxima Etapa** e **Imprevisto** só funcionam para o **responsável** pelo processo. Se estão **cinza**, você não é o responsável.

O que fazer:
- Peça ao responsável para avançar; ou
- Peça para trocarem o responsável para você: menu **🔁 Processos** → coluna **Trocar usuário** (ícone de pessoas) → escolha o usuário → confirme.

Dica: pergunte "quem é o responsável pelo processo 2026-0001?" (com o código) que eu consulto para você.

### imprevisto
pergunta: Como registro um imprevisto?
palavras: imprevist, pendencia, problema no processo, documento faltando, travou processo, ocorrencia
perfis: ADMIN, ANALYST, PROCESSOR

Para registrar um imprevisto (pendência no meio do processo):
1. Abra o processo em **🔁 Processos** → ⏩ **Mudar Etapa**.
2. Clique em **Imprevisto** (botão vermelho).
3. Preencha o **Motivo** e o **Prazo (em dias)** para resolver.
4. Confirme.

O imprevisto entra como uma etapa extra na linha do tempo, e o cliente e o corretor recebem um WhatsApp avisando da pendência (se o fluxo envia mensagens). Só o responsável pelo processo consegue registrar.

### motivo-atraso
pergunta: O sistema pediu o motivo do atraso, o que faço?
palavras: houve atraso, motivo do atraso, motivo atraso, informe o motivo, pede motivo, justificar atraso
perfis: ADMIN, ANALYST, PROCESSOR

Quando a etapa passou do prazo, ao clicar em **Próxima Etapa** o sistema pergunta **"Houve atraso?"**. Escreva o **Motivo** do atraso (ex.: "banco demorou na análise") e confirme. Sem o motivo, o processo não avança.

### trocar-responsavel
pergunta: Como troco o responsável de um processo?
palavras: trocar usuario, trocar responsavel, mudar responsavel, transferir processo, passar processo, outro responsavel, alterar responsavel, dono do processo
perfis: ADMIN, ANALYST, PROCESSOR

Para trocar o responsável:
1. Menu **🔁 Processos**.
2. Na linha do processo, coluna **Trocar usuário**, clique no ícone de pessoas.
3. Na janela "Selecione um usuário", marque o novo responsável e confirme.

Aparece "Usuario trocado com sucesso" e o novo responsável recebe uma notificação.

### criar-proposta
pergunta: Como cadastro uma proposta?
palavras: cadastr proposta, criar proposta, nova proposta, fazer proposta, lancar proposta, incluir proposta
perfis: ADMIN, ANALYST

Para criar uma proposta:
1. Menu **📄 Propostas** → **Cadastrar**.
2. Escolha o **Cliente** e o **Tipo** (Financiamento, À Vista, Consórcio, Consignado, Contrato, Empréstimo ou Regularização).
3. Preencha os campos que aparecem para o tipo (banco, valor, prazo, imóvel, corretor etc.).
4. Salve. Aparece "Proposta Criada".

Depois, para começar o acompanhamento, transforme a proposta em processo com **Virar Processo**.

### virar-processo
pergunta: Como transformo uma proposta em processo?
palavras: virar processo, transformar proposta, proposta em processo, aprovar proposta, converter proposta, gerar processo
perfis: ADMIN, ANALYST

Para transformar a proposta em processo:
1. Menu **📄 Propostas**.
2. Na linha da proposta, em **Ações**, clique em **Virar Processo**.
3. Na janela **"Escolha um fluxo"**, selecione o fluxo e confirme.

Aparece "Processo criado!". O processo começa na primeira etapa do fluxo e aparece em **🔁 Processos** e na **⚡ Esteira de Processos**. Se o fluxo envia mensagens, o cliente e os corretores recebem um WhatsApp avisando o início.

### criar-processo
pergunta: Como crio um processo novo?
palavras: criar processo, novo processo, cadastr processo, abrir processo, iniciar processo, comecar processo
perfis: ADMIN, ANALYST

Todo processo nasce de uma **proposta**:
1. Cadastre a proposta: **📄 Propostas** → **Cadastrar** (cliente, tipo e dados do negócio).
2. Na lista de propostas, clique em **Virar Processo**, escolha o fluxo e confirme.

Na área **Regularização**, comece pelo **🏠 Início**: busque o cliente e clique nele (ou use **Novo cliente rápido**).

### finalizar-processo
pergunta: Como finalizo um processo e lanço a nota?
palavras: finaliz, nota, comissao, comissoes, faturamento, valor financiado, despesas, encerrar processo, fechar processo
perfis: ADMIN, ANALYST, PROCESSOR

Quando todas as etapas são concluídas, o processo fica **VENDIDO (Concluído)**. Para lançar os valores finais:
1. Menu **🔁 Processos** → na linha do processo, clique em ✈️ **Finalizar Processo**.
2. Preencha **Valor**, **Valor Financiado**, **Taxa** e as **Despesas/Comissões** (Descrição + Percentual ou Preço; **Adicionar** cria mais linhas).
3. Clique em **Salvar**.

Depois aparece o ícone 📎 **Nota**, que mostra a "Nota do Imóvel". Na tela da nota, **Excluir** remove a nota para lançar de novo.

### cadastrar-cliente
pergunta: Como cadastro um cliente?
palavras: cadastr cliente, novo cliente, criar cliente, incluir cliente, adicionar cliente, comprador, editar cliente, alterar cliente
perfis: ADMIN, ANALYST, SECRETARY

Para cadastrar um cliente (comprador):
1. Menu **👤 Cadastro de Cliente** → **Cadastrar**.
2. Preencha Nome, CPF, Profissão, Endereço, Estado Civil, Data de Nascimento, **Link para o Drive** (pasta de documentos), Telefone, E-mail e, se quiser, Outros Contatos.
3. Clique em **Salvar**.

Para editar, use o ícone de edição na lista; para remover, a **lixeira** (confirme em Sim). O telefone é usado nos avisos de WhatsApp.

### cadastrar-imovel
pergunta: Como cadastro um imóvel?
palavras: cadastr imovel, novo imovel, imovel, vendedor, proprietario, cliente vendedor, dono do imovel
perfis: ADMIN, ANALYST, SECRETARY

Para cadastrar um imóvel (e o vendedor):
1. Menu **🏠 Cadastro de Imóveis** → **Cadastrar**.
2. Preencha Nome do Proprietário, Descrição, CPF ou CNPJ, Endereço, Estado Civil, Preço do Imóvel, Preço do Financiamento, dados bancários e PIX, Link para o Drive, Telefone e E-mail.
3. Clique em **Salvar**.

### cadastrar-corretor
pergunta: Como cadastro um corretor ou imobiliária?
palavras: corretor, imobiliaria, creci, parceiro, intermediador
perfis: ADMIN, ANALYST, SECRETARY

Para cadastrar um corretor ou imobiliária:
1. Menu **🏢 Imobiliária/Corretor** → **Cadastrar**.
2. Preencha Nome, CPF ou CNPJ, E-mails, **N° do CRECI**, Telefones, Banco, Agência, Conta e Chave PIX.
3. Clique em **Salvar**.

O telefone do corretor recebe os avisos de WhatsApp dos processos em que ele aparece.

### montar-fluxo
pergunta: Como monto ou edito um fluxo?
palavras: montar fluxo, criar fluxo, editar fluxo, novo fluxo, fluxo caixa, bancos privados, fase, fases, adicionar etapa, cadastr fluxo, alterar fluxo
perfis: ADMIN, ANALYST

Para montar/editar um fluxo de financiamento:
1. Menu **🗂️ Fluxo** → **🏦 Bancos Privados** ou **🏛️ Caixa**.
2. O fluxo é dividido em fases (5 no modelo padrão). Em cada etapa use **Editar etapa** (nome e prazo) e **Observação para o cliente**.
3. Use **Adicionar etapa**, **Editar nome da fase** e **Arrastar fase** para reorganizar.
4. Clique em **Salvar** ("Fluxo salvo!").

Os fluxos de regularização ficam no menu **🗂️ Fluxos** da área Regularização.

### cadastrar-passo
pergunta: Como cadastro um passo (etapa) novo?
palavras: cadastr passo, novo passo, criar passo, passos, exige documentacao, prazo em dias
perfis: ADMIN, ANALYST

Os passos são as etapas usadas nos fluxos. Ao montar um fluxo em **Cadastro de Fluxos**, clique em **"Não achou o passo? Adicionar novo passo"** e informe a **Descrição do passo** e o **Prazo em Dias**. No cadastro de passos dá para marcar também se ele **Exige Documentação do Cliente** e quais documentos.

### criar-tarefa
pergunta: Como crio uma tarefa para alguém?
palavras: criar tarefa, nova tarefa, atribuir tarefa, tarefa para, delegar, pedir para alguem
perfis:

Para criar uma tarefa:
1. Menu **✅ Tarefas** → **➕ Nova tarefa**.
2. Preencha o **Título** (ex.: "Enviar contrato para o cliente") e, se quiser, a Descrição.
3. Em **Atribuir para**, digite **@** e escolha a pessoa.
4. Se quiser, defina um **Prazo** e clique em **Atribuir**.

A pessoa vê a tarefa na aba **📥 Atribuídas a mim** e no sino de tarefas.

### passar-demanda
pergunta: Como passo uma demanda pelo assistente?
palavras: passar demanda, demanda assistente, demanda chat
perfis: ADMIN

Escreva a demanda aqui no chat, do seu jeito:
1. Toque em **📝 Passar uma demanda** ou comece com **demanda:**.
2. Escreva uma por linha, com a pessoa e o prazo. Ex.: "pede pro Fulano revisar o processo 2026-0001 até sexta".
3. Confira o que eu entendi e toque em **✅ Criar as tarefas**. Para corrigir, escreva a mudança: "a 2 é pra Fulana".

As demandas viram tarefas no menu **✅ Tarefas**. Para acompanhar, pergunte **demandas da equipe**.

### concluir-transferir-tarefa
pergunta: Como concluo ou transfiro uma tarefa?
palavras: concluir tarefa, transferir tarefa, finalizar tarefa, terminar tarefa, passar tarefa, repassar tarefa
perfis:

Em **✅ Tarefas** → aba **📥 Atribuídas a mim**:
- **Concluir**: marca a tarefa como Concluída.
- **🔁 Transferir tarefa**: digite **@**, escolha o novo responsável e clique em **Transferir**.

As tarefas que você criou ficam na aba **📤 Atribuídas por mim**.

### historico
pergunta: Onde vejo o histórico dos processos?
palavras: historico, eventos, o que aconteceu, quem mexeu, log do processo, registro de alteracoes
perfis:

Menu **🕐 Histórico**: mostra os eventos dos processos (criado, etapa concluída, imprevisto, finalizado, troca de responsável...). Use **"Buscar por cliente..."** para filtrar.

Dica: me pergunte "o que aconteceu no processo 2026-0001?" (com o código) que eu mostro o histórico recente dele.

### notificacoes
pergunta: Para que serve o sino de notificações?
palavras: sino, notificac, aviso, alerta, numero vermelho, nao lida
perfis:

No topo da tela há dois sinos:
- **Sino de notificações** (com o número vermelho de não lidas): avisos dos seus processos, como troca de responsável e menções. Clicar num aviso abre a tela de etapas do processo.
- **Sino de tarefas**: tarefas atribuídas a você; dá para **Marcar como visto**.

### buscar-processo
pergunta: Como encontro um processo pelo código?
palavras: buscar processo, encontrar processo, procurar processo, pesquisar processo, achar processo, localizar processo, codigo do processo
perfis:

Use a **busca de processo** do menu lateral (campo "Buscar processo (ex: 2026-0001)"): digite o código ou o nome do cliente e escolha uma das sugestões. Abre o **dossiê** do processo.

Ou me pergunte direto: "como está o processo 2026-0001?".

### dossie
pergunta: O que é o dossiê do processo?
palavras: dossie, resumo do processo, tudo do processo, ficha do processo
perfis:

O **dossiê** reúne tudo de um processo numa tela: imóvel, links de acompanhamento (com **Copiar** e **Abrir**), proposta, faturamento, progresso, etapa atual, há quanto tempo está aberto, datas, motivo do cancelamento, eventos e comentários. Ele abre pela **busca de processo** do menu lateral e tem o botão **Ir para a tela de etapas**.

### link-rastreio
pergunta: Como mando o link de acompanhamento para o cliente?
palavras: rastreio, link do cliente, acompanhamento, acesso externo, cliente acompanhar, link de acompanhamento, link para o cliente
perfis:

O cliente acompanha o processo por uma página sem login:
- Nas listas de **👤 Cadastro de Cliente**, **🏠 Cadastro de Imóveis** e **🏢 Imobiliária/Corretor**, coluna **Acesso externo**, clique em **Ver rastreio** para abrir a página e copiar o endereço.
- No **dossiê** do processo, em 🔗 **Links de acompanhamento**, use **Copiar**.

A página mostra o código, a previsão, o responsável e a linha do tempo, e tem o botão **Falar no WhatsApp** com a Suporte.

### whatsapp
pergunta: Quando o cliente recebe mensagem no WhatsApp?
palavras: whatsapp, whats, zap, mensagem automatica, nao recebeu, nao chegou mensagem, avisar cliente, mensagem para o cliente
perfis:

O WhatsApp automático sai **só se o fluxo estiver com "Envia mensagem"** ativado:
- quando o processo começa;
- a cada etapa avançada (com a observação para o cliente, se houver);
- quando surge um imprevisto;
- quando o processo é finalizado.

Vai para o cliente e para os corretores do processo. Se alguém não recebeu, confira: o fluxo envia mensagem? O telefone está certo no cadastro? A extensão de WhatsApp da Suporte está ligada? (Sem ela, as mensagens ficam esperando na fila.)

### observacao-cliente
pergunta: Como mando uma observação para o cliente?
palavras: observac, recado para o cliente, mensagem junto, escrever para o cliente
perfis: ADMIN, ANALYST, PROCESSOR

Ao clicar em **Próxima Etapa**, a janela "Confirmar mudança de etapa" tem o campo **Observação para o cliente**. O que você escrever vai junto no WhatsApp para o cliente, o vendedor e o corretor.
No editor de fluxos também dá para deixar uma observação fixa por etapa.

### anotacoes
pergunta: Como faço anotações e menciono alguém?
palavras: anotac, comentar, comentario, mencionar, marcar alguem, arroba, nota interna, responder comentario
perfis:

Na tela de etapas do processo (⏩ **Mudar Etapa**):
- Em cada etapa da linha do tempo, **"Ver / adicionar anotações"** guarda notas internas daquela etapa (Enter envia; Shift+Enter quebra linha).
- Na área de **Comentário**, escreva e clique em **Enviar Comentário**. Digite **@** para mencionar um usuário: ele recebe uma notificação. Dá para **Responder** comentários.

O cliente não vê anotações nem comentários.

### chat-interno
pergunta: O que é o chat interno do cliente?
palavras: chat interno, conversa interna, notas do cliente, balao
perfis: ADMIN, ANALYST, PROCESSOR

Em **🔁 Processos**, coluna **Opções**, o ícone 💬 **Chat interno do cliente** abre notas internas da equipe sobre aquele cliente (ele não vê). Escreva a nota e envie.

### trocar-area
pergunta: Como troco entre Financiamento e Regularização?
palavras: trocar de area, mudar de area, outra area, financiamento, regularizacao, escolher area, trocar area
perfis:

Clique em **🔄 Trocar de área** no topo da tela e escolha **Financiamento** ou **Regularização** (botão **Entrar**). Dá para trocar a qualquer momento.

### regularizacao
pergunta: Como começo uma regularização?
palavras: comecar regularizacao, iniciar regularizacao, nova regularizacao, regularizar, cliente rapido, novo cliente rapido
perfis:

Na área **Regularização**:
1. Menu **🏠 Início**.
2. Busque o cliente em "Buscar cliente por nome..." e clique nele. Abre o cadastro da proposta já com o cliente e o tipo Regularização.
3. Se o cliente não existe, clique em **Novo cliente rápido** (só Nome e Telefone) → **Criar e continuar**.
4. Preencha os dados e salve.

Depois a proposta vira processo pelo **Virar Processo**, escolhendo um fluxo de regularização.

### esqueci-senha
pergunta: Esqueci minha senha, o que faço?
palavras: senha, esqueci, redefinir, recuperar acesso, trocar senha, mudar senha, nao consigo entrar
perfis:

Na tela de login:
1. Clique em **Esqueci a senha**.
2. Digite seu e-mail e clique em **Enviar link**.
3. Abra o e-mail (veja também o spam) e clique no link. Ele vale **30 minutos**.
4. Digite a **Nova senha**, confirme e clique em **Salvar**. Depois faça o login.

Se o link expirar, peça outro.

### criar-conta
pergunta: Como crio minha própria conta?
palavras: criar minha conta, me cadastrar, fazer cadastro, criar login, criar meu login, aguardando aprovacao, conta pendente
perfis:

Na tela de login:
1. Clique em **Criar conta**.
2. Preencha Nome, E-mail, **Banco que opera**, Senha (mínimo 8 caracteres) e repita a senha.
3. Clique em **Criar conta** e aguarde: a entrada é liberada quando um administrador aprovar.

### aprovar-usuario
pergunta: Como aprovo quem criou a própria conta?
palavras: aprovar usuario, aprovar conta, aprovar cadastro, liberar usuario, liberar cadastro, recusar cadastro, usuario pendente
perfis: ADMIN

1. Abra o menu **👥 Usuários**. Quem está esperando aparece no topo, em **Aguardando aprovação**.
2. Escolha o **Tipo** da pessoa e clique em **Aprovar**. Ela já pode entrar.
3. Se não reconhecer a pessoa, clique em **Recusar**: o cadastro é apagado.

### login-demora
pergunta: O sistema está demorando para entrar, é normal?
palavras: demor, lento, lerdo, carregando, nao carrega, conectando ao servidor, travando, demora para entrar
perfis:

Sim. No primeiro acesso depois de um tempo parado, o servidor "acorda" e pode levar **até cerca de 1 minuto** (aparece "Conectando ao servidor, isso pode levar alguns segundos..."). Espere e tente de novo. Se aparecer "Sem conexão", verifique sua internet.

### perfis-permissao
pergunta: Por que aparece "Sem permissão"?
palavras: sem permissao, nao tenho acesso, nao aparece menu, perfil, permissao, acesso negado, 403, nao vejo
perfis:

Cada usuário tem um perfil, e cada perfil vê partes diferentes do menu:
- **Administrador**: tudo, inclusive Documentos e Usuários.
- **Analista**: tudo menos Documentos e Usuários.
- **Processador**: Esteira de Processos, Processos, Histórico e Tarefas.
- **Secretaria**: Esteira de Processos, cadastros de Cliente, Imóveis e Imobiliária/Corretor, Histórico e Tarefas.

Se precisar de uma tela que não aparece para você, peça a um administrador para mudar seu perfil em **👥 Usuários**.

### criar-usuario
pergunta: Como cadastro um usuário novo?
palavras: cadastr usuario, novo usuario, criar usuario, criar conta, novo funcionario, dar acesso, liberar acesso
perfis: ADMIN

A pessoa pode criar a própria conta em **Criar conta**, na tela de login, e você aprova em **👥 Usuários**. Para cadastrar você mesmo:
1. Menu **👥 Usuários** → **Cadastrar**.
2. Preencha Nome, Login, **Tipo** (perfil: ADMIN, ANALYST, PROCESSOR ou SECRETARY), **Banco que opera** (Bancos Privados ou Caixa, opcional) e Email.
3. Salve.

Para a pessoa criar a própria senha, ela usa **Esqueci a senha** na tela de login com o e-mail cadastrado.

### editar-usuario
pergunta: Como mudo o perfil ou excluo um usuário?
palavras: editar usuario, mudar perfil, alterar perfil, excluir usuario, remover usuario, tipo do usuario, trocar perfil
perfis: ADMIN

Menu **👥 Usuários**:
- **Editar**: muda Nome, Login, Tipo (perfil), Banco que opera e Email → **Atualizar**.
- **Excluir**: confirme em **Sim, excluir**.

### logs-acesso
pergunta: Como vejo quem entrou no sistema?
palavras: log de acesso, logs, quem entrou, acessos, login dos usuarios, ultimo acesso
perfis: ADMIN

Menu **👥 Usuários** → **Logs**: mostra Nome, E-mail e Data/Hora de cada login.

### documentos
pergunta: Onde vejo os documentos do cliente?
palavras: documento, drive, pasta do cliente, arquivos, anexos, pasta do drive
perfis: ADMIN

Menu **📁 Documentos** (só administradores): escolha o cliente para ver a pasta dele no Google Drive, com o botão **Abrir no Drive**.
Se aparecer "Pasta do Drive não configurada", preencha o **Link para o Drive** no cadastro do cliente (**👤 Cadastro de Cliente** → editar).

### painel-esteira
pergunta: Como funciona o painel Esteira de Processos?
palavras: painel, esteira de processos, cores, vermelho, amarelo, no prazo, atencao, cartoes, dashboard, quadro
perfis:

O menu **⚡ Esteira de Processos** é o painel geral:
- Cartões **Total de Processos**, **Em Andamento**, **Concluídos** e **Atrasados**: clicar filtra a lista (clique de novo para tirar o filtro).
- Cores do prazo: **No prazo**, **Atenção (>80% do prazo)** e **Atrasado**.
- Clicar num processo abre a tela de etapas dele.

### status-processo
pergunta: O que significa cada status do processo?
palavras: status, significa ativo, vendido, cancelado, concluido, situacao do processo
perfis:

- **Ativo / Em andamento**: o processo está correndo nas etapas.
- **Vendido / Concluído**: todas as etapas foram concluídas; falta ou já foi lançada a nota (**Finalizar Processo**).
- **Cancelado**: o processo foi removido pela lixeira; continua guardado no histórico.

### sair
pergunta: Como saio do sistema?
palavras: sair, deslogar, logout, encerrar sessao
perfis:

Clique em **🚪 Sair** no menu lateral. Por segurança, a sessão também expira sozinha depois de um tempo e o sistema volta para o login.

### o-que-voce-faz
pergunta: O que você consegue fazer?
palavras: o que voce faz, quem e voce, ajuda, como funciona voce, o que posso perguntar, menu de ajuda
perfis:

Eu sou o **Assistente da Esteira**. Posso:
- **Consultar os dados**: "como está o processo 2026-0001?", "quais processos estão atrasados?", "meus processos", "minhas tarefas", "resumo da esteira", "processos do cliente Maria", "quais são os fluxos".
- **Explicar como fazer**: cadastrar, avançar etapas, registrar imprevistos, remover processos, tarefas, senha e mais.

Eu só consulto e explico: não altero nada no sistema.
