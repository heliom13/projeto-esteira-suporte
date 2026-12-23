# Manual da Esteira — Suporte Imobiliário

Base de conhecimento do assistente. Descreve o sistema exatamente como ele funciona hoje.
Endereço do sistema: https://esteira-suporte.onrender.com

## 1. O que é a Esteira

A Esteira é o sistema da Suporte Imobiliário que acompanha os processos dos clientes, do início ao fim:
financiamento imobiliário, compra à vista, consórcio, consignado, empréstimo, contrato e regularização de imóveis.
Cada processo segue um **fluxo** (uma sequência de **etapas/passos**, cada uma com um prazo em dias).
O operador avança o processo etapa por etapa, e o cliente, o vendedor e o corretor podem ser avisados por WhatsApp a cada mudança.

Vocabulário:
- **Cliente (comprador)**: a pessoa atendida (quem compra, financia ou regulariza).
- **Imóvel / Cliente vendedor**: o imóvel do negócio e os dados do proprietário (o vendedor).
- **Imobiliária / Corretor**: quem indicou ou intermedeia o negócio (tem CRECI, dados bancários e PIX).
- **Proposta**: o registro inicial do negócio. Uma proposta vira processo pelo botão "Virar Processo".
- **Processo**: o acompanhamento em si, com código no formato ano-sequência (ex.: 2026-0001).
- **Fluxo**: o roteiro de etapas que o processo segue (ex.: fluxo da Caixa, de bancos privados, de regularização).
- **Passo / Etapa**: cada item do fluxo, com descrição e prazo em dias.
- **Imprevisto**: uma pendência que aparece no meio do processo (ex.: documento faltando); entra como etapa extra.
- **Responsável (usuário do processo)**: o usuário dono do processo; só ele consegue avançar etapas.

## 2. Entrar, sair e senha

- Login: na tela inicial, digite **E-mail** e **Senha** e clique em **Login**.
- A mensagem "Conectando ao servidor, isso pode levar alguns segundos..." é normal: o servidor pode estar "acordando" e levar até cerca de 1 minuto no primeiro acesso do dia.
- "E-mail ou senha incorretos": confira o e-mail e a senha (maiúsculas importam na senha).
- **Esqueci a senha**: na tela de login clique em **Esqueci a senha**, digite o e-mail e clique em **Enviar link**. Chega um e-mail com um link válido por **30 minutos**; nele você digita a **Nova senha**, confirma e clica em **Salvar**. Depois, faça o login normalmente. Se o link expirar ("Link inválido ou expirado"), peça outro.
- **Criar conta**: na tela de login clique em **Criar conta**, preencha Nome, E-mail, Banco que opera, Senha (mínimo 8 caracteres) e repita a senha. A entrada só é liberada depois que um **administrador** aprova. Administradores também podem cadastrar pessoas no menu Usuários.
- **Sair**: item **🚪 Sair** no menu lateral.
- Por segurança, a sessão expira depois de um tempo; aí o sistema volta sozinho para a tela de login.

## 3. Perfis de usuário (o que cada um vê)

Existem quatro perfis (campo "Tipo" no cadastro de usuário):
- **ADMIN (Administrador)**: vê tudo, inclusive Documentos e Usuários.
- **ANALYST (Analista)**: tudo menos Documentos e Usuários.
- **PROCESSOR (Processador)**: Esteira de Processos, Processos, Histórico e Tarefas.
- **SECRETARY (Secretaria)**: Esteira de Processos, Cadastro de Cliente, Cadastro de Imóveis, Imobiliária/Corretor, Histórico e Tarefas.

Tabela do menu da área Financiamento (quem vê cada item):
| Item do menu | ADMIN | ANALYST | PROCESSOR | SECRETARY |
|---|---|---|---|---|
| ⚡ Esteira de Processos | sim | sim | sim | sim |
| 👤 Cadastro de Cliente | sim | sim | não | sim |
| 🏠 Cadastro de Imóveis | sim | sim | não | sim |
| 🏢 Imobiliária/Corretor | sim | sim | não | sim |
| 📄 Propostas | sim | sim | não | não |
| 🔁 Processos | sim | sim | sim | não |
| 🗂️ Fluxo (Bancos Privados / Caixa) | sim | sim | não | não |
| 📁 Documentos | sim | não | não | não |
| 👥 Usuários | sim | não | não | não |
| 🕐 Histórico | sim | sim | sim | sim |
| ✅ Tarefas | sim | sim | sim | sim |

Se a pessoa abrir uma tela sem permissão, aparece "Sem permissão" com o botão "Voltar para Home". A solução é pedir a um administrador para mudar o perfil (menu Usuários).

## 4. Áreas: Financiamento e Regularização

Depois do login aparece a tela **"Escolha em qual área você quer entrar"**:
- **Financiamento**: clientes, imóveis, propostas e processos de financiamento imobiliário (e os demais tipos: à vista, consórcio etc.).
- **Regularização**: clientes e processos de regularização de imóveis.
Clique em **Entrar** na área desejada. Para mudar de área depois, use o botão **🔄 Trocar de área** no topo da tela.

Menu da área Regularização: 🏠 Início, 👤 Clientes, 🔁 Processos, 🗂️ Fluxos, 🕐 Histórico, ✅ Tarefas.

## 5. Topo da tela e busca (área Financiamento)

- **Busca de processo** (no menu lateral, acima dos itens): campo "Buscar processo (ex: 2026-0001)". Digite o código do processo ou o nome do cliente; aparecem sugestões enquanto você digita; escolha uma para abrir o **dossiê** do processo.
- **Sino de notificações** (com número vermelho de não lidas): mostra avisos dos seus processos; clicar num aviso abre a tela de etapas daquele processo.
- **Sino de tarefas**: mostra tarefas atribuídas a você; dá para "Marcar como visto".
- **🔄 Trocar de área**: volta para a escolha entre Financiamento e Regularização.

## 6. Esteira de Processos (painel)

Menu **⚡ Esteira de Processos**. É o painel geral:
- Cartões no topo: **Total de Processos**, **Em Andamento**, **Concluídos**, **Atrasados**. Clicar num cartão filtra a lista; clicar de novo tira o filtro.
- Lista "Todos os Processos" com Cliente, Imóvel, Fluxo, Etapa atual, Responsável, Dias em aberto, Prazo e Status.
- Cores do prazo: **No prazo**, **Atenção (>80% do prazo)** e **Atrasado**.
- Clicar num processo abre a tela de etapas dele (Mudar Etapa).

## 7. Cadastros básicos

Todas as listas de cadastro têm um campo de pesquisa + botão **Pesquisar**, o botão **Cadastrar** para criar um novo, um ícone para **editar** e um ícone de **lixeira** para remover (pede confirmação "Deseja remover esse registro?" → Sim/Não).

### 7.1 Cadastro de Cliente (comprador) — menu 👤 Cadastro de Cliente
Campos: Nome, CPF, Profissão, Endereço, Estado Civil, Data de Nascimento, Link para o Drive (pasta de documentos do cliente), Telefone, E-mail e, em "Outros Contatos", Nome para Contato, Contato, E-mail Secundário e Telefone Secundário. Clique em **Salvar**.
A lista mostra Nome, E-mail, Telefone, **Acesso externo** (botão **Ver rastreio**: abre a página que o cliente usa para acompanhar o processo) e Ação.

### 7.2 Cadastro de Imóveis (cliente vendedor) — menu 🏠 Cadastro de Imóveis
Campos: Nome do Proprietário, Descrição do imóvel, CPF ou CNPJ (escolha qual), Endereço, Estado Civil, Preço do Imóvel, Preço do Financiamento, dados bancários (Banco, Agência, Número da Conta, Chave pix), Link para o Drive, Telefone, E-mail e Outros Contatos. Clique em **Salvar**.
A lista mostra Descrição, Proprietário, Endereço, Acesso Externo (link de acompanhamento do vendedor), Preço e Ação.

### 7.3 Imobiliária/Corretor — menu 🏢 Imobiliária/Corretor
Campos: Nome, CPF ou CNPJ, E-mail Principal, E-mail Secundário, N° do CRECI, Telefone, Outro Telefone, Banco, Agência, Número da Conta e Chave PIX. Clique em **Salvar**.
O telefone do corretor é usado para os avisos de WhatsApp dos processos em que ele aparece.

## 8. Propostas — menu 📄 Propostas (ADMIN e ANALYST)

A proposta é o começo de todo processo.
**Criar proposta**: Propostas → **Cadastrar**. Preencha:
- **Cliente** (busque pelo nome) e **Tipo**: Financiamento, À Vista, Consórcio, Consignado, Contrato, Empréstimo ou Regularização.
- Conforme o tipo aparecem campos próprios, como: Banco, Vendedor, Valor, Prazo (meses), Produto, Imóvel, Corretor, Modalidade, Zona Notarial, Modelo, Entrada, Inscrição Imobiliária, Pagamento, Tipo de Regularização, Bem.
- Clique em salvar. Aparece "Proposta Criada".
**Lista de propostas**: mostra Cliente, Tipo, Valor e Ações; dá para **Filtrar por tipo**. Em Ações:
- **Editar**: abre a proposta para alterar.
- **Virar Processo**: abre a janela **"Escolha um fluxo"**; selecione o fluxo e confirme. Aparece "Processo criado!" e o processo passa a aparecer em Processos e na Esteira, já na primeira etapa do fluxo.
Ao criar o processo, se o fluxo estiver marcado para "Envia mensagem", o cliente e os corretores recebem um WhatsApp avisando que o processo começou.

## 9. Processos — menu 🔁 Processos (ADMIN, ANALYST, PROCESSOR)

### 9.1 A lista
- **Visão**: alterne entre **Todos os processos** e **Meus processos** (só os que você é responsável).
- Pesquise pelo **Nome** do cliente e clique em **Pesquisar**.
- Colunas: Código, ID do Processo, Cliente (um número ao lado do nome indica outros processos ativos do mesmo cliente), Fluxo, Etapa, Dias do Processo, Prazo Total, Status (ATIVO ou VENDIDO), Opções, Usuário (responsável) e Trocar usuário.
- Ícones em **Opções**:
  - 💬 **Chat interno do cliente**: notas internas da equipe sobre o cliente (o cliente não vê).
  - ⏩ **Mudar Etapa**: abre a tela de etapas do processo (aparece enquanto o processo não tem nota fiscal/nota).
  - ✈️ **Finalizar Processo**: aparece quando o processo está VENDIDO (concluído) e ainda não tem nota; serve para lançar os valores finais.
  - 📎 **Nota**: aparece quando a nota já foi lançada; mostra a "Nota do Imóvel".
  - 🗑️ **Lixeira**: remove (cancela) o processo.

### 9.2 Como apagar/remover um processo
1. Menu **🔁 Processos**.
2. Encontre o processo (pesquise pelo nome do cliente, se precisar).
3. Na coluna **Opções**, clique no ícone vermelho de **lixeira**.
4. Confirme em **Sim** na pergunta "Deseja remover esse registro?".
Importante: o processo **não é apagado de verdade**. Ele muda para o status **Cancelado** e sai da lista de ativos, mas continua guardado (aparece como Cancelado na Esteira e no histórico). Não há botão para desfazer pelo sistema; se removeu por engano, fale com um administrador.

### 9.3 Trocar o responsável (usuário) do processo
Na lista de Processos, coluna **Trocar usuário**, clique no ícone de pessoas, escolha o novo usuário na janela "Selecione um usuário" e confirme. Aparece "Usuario trocado com sucesso". O novo responsável recebe uma notificação.

## 10. Tela de etapas do processo (Mudar Etapa)

Abre pela lista de Processos (ícone ⏩ Mudar Etapa), pela Esteira (clicando no processo), pelas notificações ou pela busca de código.
Mostra Descrição, Cliente, Status Atual e a **linha do tempo** com todas as etapas (Concluída, Não iniciada, Imprevisto) e o prazo de cada uma.

### 10.1 Avançar para a próxima etapa
1. Clique em **Próxima Etapa** (botão azul).
2. Na janela "Confirmar mudança de etapa", você pode escrever uma **Observação para o cliente** (opcional). Se preenchida, ela vai junto no WhatsApp enviado ao cliente, ao vendedor e ao corretor.
3. Clique em **Confirmar e Avançar**.
4. Se a etapa passou do prazo, o sistema pergunta **"Houve atraso?"** e pede o **Motivo** do atraso antes de avançar.
Quando a última etapa é concluída, o processo vira **VENDIDO/Concluído** e o cliente recebe a mensagem de finalização.

### 10.2 Registrar um imprevisto
1. Clique em **Imprevisto** (botão vermelho).
2. Preencha o **Motivo** e o **Prazo (em dias)** para resolver.
3. Confirme. O imprevisto entra como uma etapa extra na linha do tempo, e o cliente e o corretor são avisados da pendência.

### 10.3 Botões cinza (não consigo avançar)
Os botões Próxima Etapa e Imprevisto só funcionam para o **responsável** do processo. Se estão **cinza**, você não é o responsável. Peça ao responsável para avançar, ou peça para trocarem o responsável para você (Processos → coluna Trocar usuário).

### 10.4 Anotações e comentários
- Em cada etapa da linha do tempo há **"Ver / adicionar anotações"**: notas internas daquela etapa. Escreva e envie (Enter envia, Shift+Enter quebra linha).
- Na área de **Comentário**, escreva e clique em **Enviar Comentário**. Use **@** para mencionar um usuário: ele é notificado. Dá para **Responder** comentários.

### 10.5 Link de rastreio
A página que o cliente vê para acompanhar o processo (sem login) se abre pelo botão **Ver rastreio**, na coluna "Acesso externo" das listas de Clientes, Imóveis e Imobiliária/Corretor. Os links também ficam no dossiê do processo (🔗 Links de acompanhamento, com **Copiar** e **Abrir**).

## 11. Dossiê do processo

Abre pela **busca de processo** do menu lateral (código ou nome do cliente). O dossiê reúne tudo de um processo numa tela: 🏠 Imóvel, 🔗 Links de acompanhamento (com botões **Copiar** e **Abrir**), 📄 Proposta, 💰 Faturamento, Progresso, Etapa atual, há quanto tempo está em aberto, Datas (criado/atualizado), Motivo do cancelamento (se cancelado), eventos e comentários. Tem o botão **Ir para a tela de etapas**.

## 12. Finalizar processo e nota

Quando o processo está VENDIDO (todas as etapas concluídas):
1. Em Processos, clique em ✈️ **Finalizar Processo**.
2. Preencha **Valor**, **Valor Financiado**, **Taxa** e as **Despesas/Comissões** (Descrição + Percentual ou Preço; use **Adicionar** para mais linhas).
3. Clique em **Salvar**.
Depois disso aparece o ícone 📎 **Nota**, que mostra a "Nota do Imóvel" com as comissões, descrições e valores. Na tela da nota há **Excluir** (remove a nota, que pode ser lançada de novo) e **Voltar**.

## 13. Fluxos e passos

### 13.1 Montar fluxo (menu 🗂️ Fluxo → 🏦 Bancos Privados ou 🏛️ Caixa) — ADMIN e ANALYST
É o editor visual do fluxo, organizado em fases. O modelo padrão tem 5 fases:
1. Prospecção, Planejamento e Análise Cadastral
2. Instrução do Processo e Avaliação do Imóvel
3. Compliance Jurídico e Análise de Risco Operacional
4. Confecção Contratual e Assinatura
5. Atos Notariais, Registrais e Quitação
Cada fase tem etapas (ex.: "Coleta de documentos do comprador", "Vistoria e laudo de avaliação", "Assinatura do contrato de financiamento", "Registro do contrato no cartório de imóveis", "Entrega das chaves ao comprador").
Ações: **Editar etapa** (nome e prazo), **Observação para o cliente** da etapa (vai junto na mensagem daquela etapa), **Editar nome da fase**, **Arrastar fase** para reordenar, **Adicionar etapa** e **Salvar** ("Fluxo salvo!").
Se aparecer "Configuração pendente — Tipo de fluxo não encontrado", um administrador precisa cadastrar o tipo de fluxo.

### 13.2 Lista de fluxos (rotas Bancos/Fluxos) — ADMIN e ANALYST
Mostra Descrição, Tipo de Fluxo, Envia Mensagem (se o fluxo manda WhatsApp) e Status. **Cadastrar** abre o "Cadastro de Fluxos": Descrição, Tipo de fluxo, Envia mensagem e a lista de Passos (com Ordem). "Não achou o passo? Adicionar novo passo" cria um passo na hora (Descrição do passo + Prazo em Dias).
Na área Regularização, os fluxos de regularização ficam em **🗂️ Fluxos** no menu da própria área.

### 13.3 Passos — ADMIN e ANALYST
Cadastro de Passos: Descrição, Prazo em Dias, Exige Documentação do Cliente (Sim/Não) e quais Documentos. A lista mostra Descrição, Exige Documentação e Prazo; dá para editar e deletar ("Deseja deletar esse passo?").

## 14. Tarefas — menu ✅ Tarefas (todos)

- Abas: **📥 Atribuídas a mim** e **📤 Atribuídas por mim**.
- **➕ Nova tarefa**: Título (ex.: "Enviar contrato para o cliente"), Descrição (opcional), **Atribuir para** (digite **@** e escolha a pessoa) e Prazo (opcional). Clique em **Atribuir**.
- **Demandas pelo assistente** (só ADMIN): escreva no chat "demanda: pede pro Fulano revisar o contrato até sexta"; o assistente mostra o que entendeu e só cria as tarefas depois da confirmação. "Demandas da equipe" lista as pendências por pessoa.
- Em cada tarefa: **Concluir** (marca como Concluída) ou **🔁 Transferir tarefa** (digite @ e escolha o novo responsável, depois **Transferir**).
- Status: Pendente ou Concluída.

## 15. Histórico — menu 🕐 Histórico (todos)

Mostra os eventos dos processos (criado, etapa concluída, imprevisto, finalizado, troca de responsável...). Use "Buscar por cliente..." para filtrar.

## 16. Documentos — menu 📁 Documentos (só ADMIN)

Escolha um cliente em "Selecione ou pesquise um cliente..." para ver a pasta de documentos dele no Google Drive, com o botão **Abrir no Drive**. Se aparecer "Pasta do Drive não configurada", preencha o **Link para o Drive** no cadastro do cliente.
(Os tipos de documento que os passos exigem também são cadastrados por administradores.)

## 17. Usuários — menu 👥 Usuários (só ADMIN)

- Lista com Nome, Login, Email, Permissão, Banco que opera e Ações; filtro por nome e por tipo.
- **Cadastrar**: Nome, Login, Tipo (perfil: ADMIN, ANALYST, PROCESSOR ou SECRETARY), **Banco que opera** (Bancos Privados ou Caixa, opcional) e Email.
- **Editar**: muda os mesmos dados; **Atualizar** salva.
- **Aguardando aprovação**: aparece no topo quando alguém criou a própria conta. Escolha o **Tipo** e clique em **Aprovar**, ou em **Recusar** para apagar o cadastro.
- **Excluir**: pede confirmação "Sim, excluir".
- **Logs**: mostra quem entrou e quando (Nome, E-mail, Data/Hora do login).
Para alguém criar a própria senha ou recuperar o acesso, use "Esqueci a senha" na tela de login.

## 18. Área Regularização

- **🏠 Início**: busque o cliente pelo nome ("Buscar cliente por nome...") e clique nele para começar uma regularização (abre o cadastro de proposta já com o cliente e o tipo Regularização). Se o cliente não existe, use **Novo cliente rápido** (só Nome e Telefone) → **Criar e continuar**.
- **👤 Clientes**, **🔁 Processos**, **🗂️ Fluxos**, **🕐 Histórico** e **✅ Tarefas** funcionam como na área Financiamento.
- O painel da regularização mostra Total de Processos, Concluídos, Atrasados, No prazo e a lista com Cliente, Fluxo, Etapa, Dias no processo, Prazo e Status (Em Andamento, Concluído, Cancelado).
- As listas de processos das duas áreas mostram os mesmos processos; uma etiqueta indica quando o processo é da outra área.

## 19. O que o cliente, o vendedor e o corretor recebem

- Páginas de acompanhamento sem login (links "Acesso externo"): a do **cliente comprador**, a do **imóvel/vendedor** e a do **corretor/imobiliária**. Mostram o código do processo, a previsão, há quanto tempo está em andamento, o responsável e a linha do tempo. Têm o botão **Precisa de ajuda? / Falar no WhatsApp** com a Suporte Imobiliário.
- **WhatsApp automático** (só se o fluxo estiver com "Envia mensagem"): quando o processo começa, a cada etapa avançada (com a observação para o cliente, se houver), quando surge um imprevisto e quando o processo é finalizado. Vai para o cliente e para os corretores (principal e secundário) cadastrados no processo.
- As mensagens saem por uma fila enviada pela extensão de WhatsApp da Suporte; se a extensão estiver desligada, as mensagens esperam na fila.

## 20. Problemas comuns

- **Demora para entrar ou carregar**: o servidor pode estar "acordando"; espere até 1 minuto e tente de novo.
- **"Sem conexão"**: verifique a internet; as informações se atualizam ao reconectar.
- **"Sem permissão"**: seu perfil não tem acesso àquela tela; peça a um administrador.
- **Não consigo avançar a etapa**: você não é o responsável (botões cinza) — veja a seção 10.3. Se a etapa estiver atrasada, preencha o motivo do atraso.
- **"Venda já finalizada"**: o processo já foi concluído; não há mais etapas para avançar. Use Finalizar Processo / Nota.
- **Removi um processo por engano**: ele ficou Cancelado (não foi apagado); fale com um administrador.
- **Cliente não recebeu WhatsApp**: confira se o fluxo tem "Envia mensagem" ativado, se o telefone do cliente/corretor está certo no cadastro e se a extensão de WhatsApp da Suporte está ligada.
- **Não chegou o e-mail de recuperação de senha**: confira a caixa de spam e se o e-mail digitado é o mesmo do cadastro; o link vale 30 minutos.
