package br.com.horys.metro.services

import br.com.horys.metro.exceptions.BusinessException
import br.com.horys.metro.models.User
import org.slf4j.LoggerFactory
import org.springframework.core.io.ClassPathResource
import org.springframework.dao.DataAccessException
import org.springframework.stereotype.Service
import java.text.Normalizer
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.concurrent.ConcurrentHashMap

/**
 * Assistente próprio da Esteira (boneco flutuante "Ajuda"). Não usa nenhuma IA externa:
 *
 * 1. Entende a pergunta por palavras-chave e padrões (código do processo, "atrasados",
 *    "minhas tarefas", "como apago"...).
 * 2. Perguntas sobre dados → consulta o banco da Esteira (AssistenteDadosService, só leitura).
 * 3. Perguntas de "como faço" → resources/assistente/topicos.md (passo a passo por tópico).
 * 4. Sem tópico → procura a seção mais parecida em resources/assistente/manual-esteira.md.
 * 5. Demandas ("pede pro Fulano...") → vira Tarefa, só depois da confirmação (AssistenteDemandasService).
 * 6. Sem nada → explica o que sabe fazer e sugere perguntas clicáveis.
 */
@Service
class AssistenteService(
    private val userService: UserService,
    private val dados: AssistenteDadosService,
    private val demandas: AssistenteDemandasService
) {
    data class Mensagem(val papel: String, val texto: String)
    data class Resposta(val texto: String, val sugestoes: List<String> = emptyList())

    private data class Topico(
        val id: String,
        val pergunta: String,
        val termos: List<List<String>>,
        val perfis: Set<String>,
        val resposta: String
    )

    private data class SecaoManual(val titulo: String, val texto: String, val tokens: Set<String>)

    private data class Pergunta(
        val original: String,
        val norm: String,
        val palavras: List<String>,
        val raizes: List<String>
    ) {
        fun tem(vararg prefixos: String) = prefixos.any { p -> raizes.any { it.startsWith(p) } || palavras.any { it.startsWith(p) } }
        fun casa(regex: Regex) = regex.containsMatchIn(norm)
    }

    private val logger = LoggerFactory.getLogger(AssistenteService::class.java)

    private val topicos: List<Topico> = carregarTopicos()
    private val secoes: List<SecaoManual> = carregarManual()
    private val usoPorUsuario = ConcurrentHashMap<Long, MutableList<Instant>>()

    fun responder(historico: List<Mensagem>, paginaAtual: String?): Resposta {
        val usuario = userService.getLoggedInUser()
        controlarLimite(usuario.id ?: 0L)
        val conversa = sanitizar(historico)
        val texto = conversa.last().texto
        return try {
            val r = interpretar(texto, conversa.dropLast(1), usuario)
            // Não sugere de volta a pergunta que acabou de ser feita.
            r.copy(sugestoes = r.sugestoes.filter { normalizar(it) != normalizar(texto) }.distinct().take(4))
        } catch (e: DataAccessException) {
            logger.error("ASSISTENTE_ERRO_BANCO: {}", e.message)
            throw AssistenteIndisponivelException("Não consegui consultar os dados agora. Tente de novo em instantes.")
        }
    }

    // ================= Interpretação =================

    private fun interpretar(texto: String, anteriores: List<Mensagem>, usuario: User): Resposta {
        val p = pergunta(texto)
        if (p.tem("demanda") && p.palavras.size <= 8 && ':' !in texto && !p.casa(COMO_FAZ) && p.casa(LISTAR_DEMANDAS)) {
            val daEquipe = usuario.role == User.Role.ADMIN && !p.casa(MEUS)
            return registrar("demandas:lista", if (daEquipe) demandas.daEquipe() else tarefas(usuario, incluirConcluidas = false))
        }
        demandas.responder(texto, anteriores, usuario)?.let { return registrar("demandas", it) }
        if (p.palavras.isEmpty()) return boasVindas(usuario)

        // Clique numa sugestão (ou pergunta idêntica a um tópico) vai direto ao tópico.
        topicos.firstOrNull { normalizar(it.pergunta) == p.norm }?.let { return registrar("topico-exato", responderTopico(it, null, usuario)) }

        if (p.palavras.size <= 3 && p.casa(SAUDACAO) && !p.casa(COMO_FAZ) && !p.casa(ACAO) && codigoEm(texto) == null) {
            return registrar("saudacao", boasVindas(usuario))
        }
        if (p.palavras.size <= 6 && p.tem("obrigad", "valeu", "vlw", "agradec", "show", "perfeito", "otimo", "beleza")) {
            return registrar("agradecimento", Resposta("Por nada! Se precisar de mais alguma coisa da Esteira, é só chamar.", sugestoesPadrao(usuario)))
        }

        var codigo = codigoEm(texto)
        if (codigo == null && p.casa(REFERENCIA)) codigo = anteriores.asReversed().take(4).firstNotNullOfOrNull { codigoEm(it.texto) }

        val comoEsta = p.casa(COMO_ESTA)
        val modoAjuda = !comoEsta && (p.casa(COMO_FAZ) || p.casa(ACAO))

        val (topico, ranking) = melhorTopico(p)

        if (modoAjuda) {
            if (topico != null) return registrar("topico:${topico.id}", responderTopico(topico, codigo, usuario, ranking))
            responderDados(p, codigo, usuario)?.let { return it }
        } else {
            responderDados(p, codigo, usuario)?.let { return it }
            if (topico != null) return registrar("topico:${topico.id}", responderTopico(topico, codigo, usuario, ranking))
        }

        if (!modoAjuda && p.palavras.size <= 4) {
            buscaLivre(texto, usuario)?.let { return registrar("busca-livre", it) }
        }

        buscarNoManual(p, usuario)?.let { return registrar("manual", it) }

        registrar("nao-entendi", null)
        return Resposta(
            "Não entendi bem. Eu sei consultar seus processos, tarefas e clientes, e explicar como usar as telas da Esteira.\n\n" +
                "Tente, por exemplo:\n- **como está o processo 2026-0001?**\n- **quais processos estão atrasados?**\n- **como registro um imprevisto?**",
            sugestoesPadrao(usuario)
        )
    }

    /** Perguntas sobre os dados da Esteira. Devolve null quando a pergunta não é sobre dados. */
    private fun responderDados(p: Pergunta, codigo: String?, usuario: User): Resposta? {
        val meus = p.casa(MEUS)

        if (codigo != null) return registrar("dados:processo", detalharProcesso(codigo, p, usuario))

        if (p.tem("tarefa")) {
            return registrar("dados:tarefas", tarefas(usuario, incluirConcluidas = p.tem("conclu", "todas", "feitas", "finalizad")))
        }

        if (p.tem("atrasad", "atraso", "vencid") && !p.tem("motivo")) {
            return registrar("dados:atrasados", listaProcessos(
                dados.buscarProcessos(somenteAtrasados = true, somenteMeus = meus, area = area(p), usuario = usuario),
                if (meus) "seus processos atrasados" else "processos atrasados",
                vazio = if (meus) "Nenhum processo seu está atrasado agora. 👏" else "Nenhum processo ativo está atrasado agora. 👏",
                usuario = usuario
            ))
        }

        nomeDeCliente(p)?.let { nome -> return registrar("dados:cliente", clientes(nome, usuario)) }

        val falaDeProcesso = p.tem("process")
        val status = when {
            p.tem("cancelad") -> "CANCELADO"
            p.tem("concluid", "vendid", "finalizad", "encerrad") -> "CONCLUIDO"
            else -> "ATIVO"
        }

        if (meus && (falaDeProcesso || p.tem("etapa", "andamento"))) {
            return registrar("dados:meus", listaProcessos(
                dados.buscarProcessos(status = status, somenteMeus = true, area = area(p), usuario = usuario),
                "seus processos ${rotuloStatus(status)}",
                vazio = "Você não é responsável por nenhum processo ${rotuloStatus(status)}.",
                usuario = usuario
            ))
        }

        if (p.tem("resumo", "quantos", "quantas", "total", "numeros", "estatistic", "panorama") || p.casa(VISAO_GERAL)) {
            return registrar("dados:resumo", resumo())
        }

        if (falaDeProcesso && (status != "ATIVO" || area(p) != null || p.tem("quais", "qual", "lista", "listar", "mostr", "ver", "todos", "ativo", "andamento", "aberto"))) {
            return registrar("dados:lista", listaProcessos(
                dados.buscarProcessos(status = status, area = area(p), usuario = usuario),
                "processos ${rotuloStatus(status)}${area(p)?.let { " em " + if (it == "regularizacao") "Regularização" else "Financiamento" } ?: ""}",
                vazio = "Não há processos ${rotuloStatus(status)} no momento.",
                usuario = usuario
            ))
        }

        if (p.tem("fluxo") && p.tem("quais", "qual", "lista", "etapa", "prazo", "exist", "tem", "cadastrad", "mostr", "passo")) {
            return registrar("dados:fluxos", fluxos(p))
        }

        if (p.tem("usuario", "funcionari", "equipe", "colaborador") && p.tem("quais", "quem", "lista", "mostr", "tem", "quant")) {
            return registrar("dados:usuarios", usuarios())
        }

        if (p.tem("responsavel") && p.tem("quem", "qual")) {
            return Resposta(
                "Me diga o **código do processo** (ex.: **2026-0001**) que eu digo quem é o responsável. " +
                    "Se não souber o código, pergunte \"processos do cliente Fulano\".",
                listOf("Em que etapa estão os meus processos?", "Como troco o responsável de um processo?")
            )
        }
        return null
    }

    // ================= Respostas com dados =================

    @Suppress("UNCHECKED_CAST")
    private fun detalharProcesso(codigo: String, p: Pergunta, usuario: User): Resposta {
        val r = dados.detalharProcesso(codigo)
        (r["erro"] as? String)?.let {
            return Resposta("$it Confira o código (formato **2026-0001**) ou pesquise pelo nome do cliente.",
                listOf("Quais processos estão em andamento?", "Como encontro um processo pelo código?"))
        }
        val proc = r["processo"] as Map<String, Any?>
        val etapas = r["etapas"] as List<Map<String, Any?>>
        val historico = r["historico_recente"] as List<Map<String, Any?>>
        val cod = proc["codigo"] ?: codigo

        val sb = StringBuilder()
        sb.append("**$cod** · ${proc["cliente"] ?: "sem cliente"}\n\n")
        sb.append("- Status: **${proc["status"]}**")
        if (proc["atrasado"] == true) sb.append(" · ⚠️ **atrasado** (aberto há ${proc["dias_em_aberto"]} dias; prazo da etapa: ${proc["prazo_etapa_atual_dias"]} dias)")
        sb.append("\n")
        proc["etapa_atual"]?.let { sb.append("- Etapa atual: **$it**${proc["prazo_etapa_atual_dias"]?.let { d -> " (prazo $d dias)" } ?: ""}\n") }
        sb.append("- Progresso: ${proc["progresso"]}\n")
        proc["responsavel"]?.let { sb.append("- Responsável: **$it**${if (it == usuario.name) " (você)" else ""}\n") }
        proc["fluxo"]?.let { sb.append("- Fluxo: $it (${proc["area"]})\n") }
        proc["imovel"]?.let { sb.append("- Imóvel: $it\n") }
        proc["corretor"]?.let { sb.append("- Corretor: $it${proc["corretor_secundario"]?.let { s -> " e $s" } ?: ""}\n") }
        proc["criado_em"]?.let { sb.append("- Criado em ${dataBr(it.toString())}, aberto há ${proc["dias_em_aberto"]} dias; última mudança há ${proc["dias_desde_ultima_mudanca"]} dias\n") }
        proc["motivo_cancelamento"]?.let { sb.append("- Motivo do cancelamento: $it\n") }

        val querHistorico = p.tem("historic", "aconteceu", "evento", "mexeu", "quando")
        if (etapas.isNotEmpty() && !querHistorico) {
            sb.append("\nEtapas:\n")
            var atualMarcada = false
            etapas.forEachIndexed { i, e ->
                val situacao = e["situacao"] ?: "Não concluída"
                val atual = proc["status"] == "Ativo" && !atualMarcada && situacao != "Concluída"
                if (atual) atualMarcada = true
                sb.append("${i + 1}. ${e["etapa"]} — ${if (situacao == "Concluída") "✅ concluída" else if (atual) "👉 **etapa atual**" else "pendente"}")
                e["imprevisto"]?.let { sb.append(" · imprevisto: $it") }
                (e["anotacoes_internas"] as? Number)?.toInt()?.takeIf { it > 0 }?.let { sb.append(" · $it anotação(ões)") }
                sb.append("\n")
            }
        }
        if (historico.isNotEmpty()) {
            sb.append("\nÚltimos eventos:\n")
            historico.take(if (querHistorico) 12 else 4).forEach { h ->
                sb.append("- ${h["quando"]?.let { dataBr(it.toString()) } ?: ""} — ${h["evento"] ?: "evento"}")
                h["usuario"]?.let { sb.append(" (${it})") }
                sb.append("\n")
            }
        }
        if (proc["status"] == "Ativo" && proc["responsavel"] != null && proc["responsavel"] != usuario.name) {
            sb.append("\nSó **${proc["responsavel"]}** consegue avançar esse processo (para você os botões ficam cinza).")
        }
        return Resposta(sb.toString().trim(), listOf(
            "Como avanço um processo para a próxima etapa?",
            "Como registro um imprevisto?",
            "Como troco o responsável de um processo?"
        ))
    }

    @Suppress("UNCHECKED_CAST")
    private fun listaProcessos(r: Map<String, Any?>, titulo: String, vazio: String, usuario: User): Resposta {
        val total = (r["total_encontrado"] as? Number)?.toInt() ?: 0
        val lista = r["processos"] as? List<Map<String, Any?>> ?: emptyList()
        if (total == 0) return Resposta(vazio, sugestoesPadrao(usuario))
        val sb = StringBuilder("Encontrei **$total** ${if (total == 1) singular(titulo) else titulo}:\n\n")
        lista.forEachIndexed { i, pr ->
            sb.append("${i + 1}. **${pr["codigo"]}** · ${pr["cliente"] ?: "sem cliente"}")
            if (pr["status"] == "Ativo") {
                pr["etapa_atual"]?.let { sb.append(" — etapa **$it**") }
                sb.append(" · há ${pr["dias_em_aberto"]} dias")
                pr["prazo_etapa_atual_dias"]?.let { sb.append(" (prazo $it)") }
                if (pr["atrasado"] == true) sb.append(" ⚠️")
            } else {
                sb.append(" — ${pr["status"]}")
                pr["motivo_cancelamento"]?.let { sb.append(" (motivo: $it)") }
            }
            pr["responsavel"]?.let { sb.append(" · resp. ${if (it == usuario.name) "você" else it}") }
            sb.append("\n")
        }
        (r["observacao"] as? String)?.let { sb.append("\n$it") }
        val primeiro = lista.firstOrNull()?.get("codigo")
        return Resposta(sb.toString().trim(), listOfNotNull(
            primeiro?.let { "Como está o processo $it?" },
            "Como avanço um processo para a próxima etapa?",
            "Resumo da Esteira"
        ))
    }

    @Suppress("UNCHECKED_CAST")
    private fun tarefas(usuario: User, incluirConcluidas: Boolean): Resposta {
        val r = dados.minhasTarefas(usuario, incluirConcluidas)
        val paraMim = r["atribuidas_a_mim"] as List<Map<String, Any?>>
        val porMim = r["atribuidas_por_mim"] as List<Map<String, Any?>>
        fun tipo(n: Int) = if (incluirConcluidas) "" else if (n == 1) " pendente" else " pendentes"
        if (paraMim.isEmpty() && porMim.isEmpty()) {
            return Resposta("Você não tem tarefas${tipo(2)}. ✅", listOf("Como crio uma tarefa para alguém?", "Quais processos estão atrasados?"))
        }
        val sb = StringBuilder()
        sb.append("**Atribuídas a você (${paraMim.size}${tipo(paraMim.size)}):**\n")
        if (paraMim.isEmpty()) sb.append("Nenhuma.\n")
        paraMim.forEachIndexed { i, t ->
            sb.append("${i + 1}. **${t["titulo"]}**")
            t["prazo"]?.let { sb.append(" — prazo ${dataBr(it.toString())}") }
            t["atribuida_por"]?.let { sb.append(" · de $it") }
            if (incluirConcluidas) sb.append(" · ${t["situacao"]}")
            sb.append("\n")
        }
        if (porMim.isNotEmpty()) {
            sb.append("\n**Que você atribuiu (${porMim.size}${tipo(porMim.size)}):**\n")
            porMim.forEachIndexed { i, t ->
                sb.append("${i + 1}. ${t["titulo"]}")
                t["atribuida_para"]?.let { sb.append(" — para $it") }
                t["prazo"]?.let { sb.append(" · prazo ${dataBr(it.toString())}") }
                if (incluirConcluidas) sb.append(" · ${t["situacao"]}")
                sb.append("\n")
            }
        }
        sb.append("\nPara concluir ou transferir, abra o menu **✅ Tarefas**.")
        return Resposta(sb.toString().trim(), listOf("Como concluo ou transfiro uma tarefa?", "Como crio uma tarefa para alguém?"))
    }

    @Suppress("UNCHECKED_CAST")
    private fun resumo(): Resposta {
        val r = dados.resumoEsteira()
        val porStatus = r["por_status"] as Map<String, Int>
        val sb = StringBuilder("**Resumo da Esteira** (${LocalDate.now().format(BR)})\n\n")
        sb.append("- Total de processos: **${r["total_processos"]}**")
        if (porStatus.isNotEmpty()) sb.append(" (${porStatus.entries.joinToString(" · ") { "${it.key} ${it.value}" }})")
        sb.append("\n- Ativos atrasados: **${r["ativos_atrasados"]}**\n")
        (r["ativos_por_area"] as Map<String, Int>).takeIf { it.isNotEmpty() }?.let {
            sb.append("- Ativos por área: ${it.entries.joinToString(" · ") { e -> "${e.key} ${e.value}" }}\n")
        }
        (r["ativos_por_etapa"] as Map<String, Int>).takeIf { it.isNotEmpty() }?.let {
            sb.append("\nAtivos por etapa:\n")
            it.entries.sortedByDescending { e -> e.value }.forEach { e -> sb.append("- ${e.key}: ${e.value}\n") }
        }
        (r["ativos_por_responsavel"] as Map<String, Int>).takeIf { it.isNotEmpty() }?.let {
            sb.append("\nAtivos por responsável:\n")
            it.entries.sortedByDescending { e -> e.value }.forEach { e -> sb.append("- ${e.key}: ${e.value}\n") }
        }
        (r["propostas_por_status"] as Map<String, Any?>).takeIf { it.isNotEmpty() }?.let {
            sb.append("\nPropostas: ${it.entries.joinToString(" · ") { e -> "${statusProposta(e.key)} ${e.value}" }}")
        }
        return Resposta(sb.toString().trim(), listOf("Quais processos estão atrasados?", "Quais processos estão em andamento?", "Quais são os fluxos?"))
    }

    @Suppress("UNCHECKED_CAST")
    private fun clientes(nome: String, usuario: User): Resposta {
        // Tenta o nome inteiro e vai tirando palavras do fim ("Maria tem processo" → "Maria").
        val palavras = nome.split(" ").filter { it.isNotBlank() }
        var resultado: Map<String, Any?> = emptyMap()
        for (n in palavras.size downTo 1) {
            resultado = dados.buscarClientes(palavras.take(n).joinToString(" "), usuario)
            if (resultado["erro"] != null || ((resultado["total_encontrado"] as? Number)?.toInt() ?: 0) > 0) break
        }
        (resultado["erro"] as? String)?.let { return Resposta(it, sugestoesPadrao(usuario)) }
        val lista = resultado["clientes"] as? List<Map<String, Any?>> ?: emptyList()
        if (lista.isEmpty()) {
            return Resposta("Não encontrei cliente com o nome \"${palavras.first()}\". Tente outra parte do nome ou o sobrenome.",
                listOf("Como cadastro um cliente?", "Quais processos estão em andamento?"))
        }
        val sb = StringBuilder("Encontrei **${lista.size}** cliente(s):\n\n")
        lista.forEachIndexed { i, c ->
            sb.append("${i + 1}. **${c["nome"]?.toString()?.trim()}**")
            c["telefone"]?.toString()?.takeIf { it.isNotBlank() }?.let { sb.append(" — tel. $it") }
            c["email"]?.toString()?.takeIf { it.isNotBlank() }?.let { sb.append(" · $it") }
            sb.append(" · processos: ${c["processos"] ?: "nenhum"}\n")
        }
        val codigo = lista.firstNotNullOfOrNull { (it["processos"] as? String)?.let { s -> codigoEm(s) } }
        return Resposta(sb.toString().trim(), listOfNotNull(
            codigo?.let { "Como está o processo $it?" },
            "Como mando o link de acompanhamento para o cliente?"
        ))
    }

    @Suppress("UNCHECKED_CAST")
    private fun fluxos(p: Pergunta): Resposta {
        var lista = dados.listarFluxos()["fluxos"] as List<Map<String, Any?>>
        // "etapas do fluxo caixa" → só os fluxos cujo nome tem alguma palavra da pergunta.
        val chaves = p.palavras.filter { it.length >= 3 && it !in GENERICAS_FLUXO && it !in STOPWORDS }
        val filtrados = lista.filter { f -> val nome = normalizar(f["fluxo"]?.toString() ?: ""); chaves.any { nome.split(" ").contains(it) } }
        if (filtrados.isNotEmpty()) lista = filtrados
        if (lista.isEmpty()) return Resposta("Nenhum fluxo cadastrado ainda.", listOf("Como monto ou edito um fluxo?"))
        val sb = StringBuilder(if (filtrados.isNotEmpty()) "" else "**${lista.size} fluxo(s) cadastrado(s):**\n\n")
        lista.forEachIndexed { i, f ->
            val etapas = f["etapas"] as? List<String> ?: emptyList()
            sb.append("${i + 1}. **${f["fluxo"]}**${f["tipo"]?.let { " ($it)" } ?: ""} — ${if (f["ativo"] == true) "ativo" else "inativo"}")
            sb.append(" · WhatsApp: ${if (f["envia_whatsapp"] == true) "sim" else "não"} · ${etapas.size} etapas, prazo total ${f["prazo_total_dias"]} dias")
            if (etapas.isNotEmpty() && (filtrados.isNotEmpty() || lista.size <= 3)) sb.append("\n   Etapas: ${etapas.joinToString(" → ")}")
            sb.append("\n")
        }
        return Resposta(sb.toString().trim(), listOf("Como monto ou edito um fluxo?", "Quando o cliente recebe mensagem no WhatsApp?"))
    }

    @Suppress("UNCHECKED_CAST")
    private fun usuarios(): Resposta {
        val lista = dados.listarUsuarios()["usuarios"] as List<Map<String, Any?>>
        val sb = StringBuilder("**${lista.size} usuário(s):**\n\n")
        lista.forEachIndexed { i, u -> sb.append("${i + 1}. ${u["nome"]} — ${perfilPt(u["perfil"]?.toString())}\n") }
        return Resposta(sb.toString().trim(), listOf("Por que aparece \"Sem permissão\"?", "Como cadastro um usuário novo?"))
    }

    /** Pergunta curta sem intenção clara (ex.: só um nome) → procura em código e nome do cliente. */
    @Suppress("UNCHECKED_CAST")
    private fun buscaLivre(texto: String, usuario: User): Resposta? {
        val termo = texto.replace(Regex("[?!.,;:]"), " ").trim()
        if (termo.length < 3) return null
        val r = dados.buscarProcessos(texto = termo, status = "TODOS", usuario = usuario)
        if (((r["total_encontrado"] as? Number)?.toInt() ?: 0) == 0) return null
        return listaProcessos(r, "processo(s) com \"$termo\"", "", usuario)
    }

    // ================= Tópicos de ajuda =================

    private fun melhorTopico(p: Pergunta): Pair<Topico?, List<Topico>> {
        val tokensPergunta = p.raizes.filter { it.length >= 4 && it !in STOPWORDS }.map { it.take(5) }.toSet()
        val pontuados = topicos.map { t ->
            var pontos = 0.0
            for (termo in t.termos) {
                if (termo.isNotEmpty() && termo.all { stem -> p.raizes.any { it.startsWith(stem) } || p.palavras.any { it.startsWith(stem) } }) {
                    pontos += 1.0 + (termo.size - 1) * 2.0
                }
            }
            val tokensTopico = pergunta(t.pergunta).raizes.filter { it.length >= 4 && it !in STOPWORDS }.map { it.take(5) }.toSet()
            pontos += (tokensTopico intersect tokensPergunta).size * 0.5
            t to pontos
        }.filter { it.second >= 1.0 }.sortedByDescending { it.second }
        val melhor = pontuados.firstOrNull()?.first
        return melhor to pontuados.map { it.first }
    }

    private fun responderTopico(t: Topico, codigo: String?, usuario: User, ranking: List<Topico> = emptyList()): Resposta {
        val sb = StringBuilder()
        if (t.perfis.isNotEmpty() && usuario.role.name !in t.perfis) {
            sb.append("Atenção: seu perfil (**${perfilPt(usuario.role.name)}**) não tem acesso a essa função. Peça a um administrador. Para referência, é assim:\n\n")
        }
        sb.append(t.resposta)
        if (codigo != null) {
            @Suppress("UNCHECKED_CAST")
            val proc = dados.detalharProcesso(codigo)["processo"] as? Map<String, Any?>
            if (proc != null) {
                sb.append("\n\nSobre o **${proc["codigo"]}**: ${proc["status"]}")
                proc["etapa_atual"]?.let { sb.append(", etapa atual **$it**") }
                proc["responsavel"]?.let { sb.append(", responsável **${if (it == usuario.name) "você" else it}**") }
                sb.append(".")
                if (proc["status"] == "Ativo" && proc["responsavel"] != null && proc["responsavel"] != usuario.name &&
                    t.id in setOf("avancar-etapa", "imprevisto", "botao-cinza", "motivo-atraso")) {
                    sb.append(" Como você não é o responsável, os botões ficam cinza para você.")
                }
            }
        }
        val relacionados = ranking.filter { it.id != t.id }.take(2).map { it.pergunta }
        val extras = sugestoesPadrao(usuario).filter { it != t.pergunta && it !in relacionados }
        return Resposta(sb.toString().trim(), (relacionados + extras).take(3))
    }

    // ================= Busca no manual =================

    private fun buscarNoManual(p: Pergunta, usuario: User): Resposta? {
        val tokens = p.raizes.filter { it.length >= 4 && it !in STOPWORDS }.map { it.take(5) }.toSet()
        if (tokens.isEmpty()) return null
        val (secao, pontos) = secoes.map { s -> s to (tokens intersect s.tokens).size }.maxByOrNull { it.second } ?: return null
        val minimo = if (tokens.size == 1) 1 else 2
        if (pontos < minimo) return null
        val texto = secao.texto.lines()
            .filterNot { it.trim().matches(Regex("^\\|?\\s*:?-{3,}.*")) }
            .joinToString("\n") { linha ->
                if (linha.trim().startsWith("|")) "- " + linha.trim().trim('|').split("|").joinToString(" — ") { it.trim() } else linha
            }
            .trim()
        val corpo = if (texto.length > 1200) texto.take(1200).substringBeforeLast("\n") + "\n…" else texto
        return Resposta("Encontrei isto no manual da Esteira:\n\n**${secao.titulo}**\n\n$corpo", sugestoesPadrao(usuario))
    }

    // ================= Utilidades =================

    private fun boasVindas(usuario: User): Resposta {
        val primeiroNome = usuario.name.trim().substringBefore(" ").ifBlank { "" }
        return Resposta(
            "Olá${if (primeiroNome.isNotEmpty()) ", $primeiroNome" else ""}! Sou o **Assistente da Esteira**. " +
                "Posso consultar seus processos, tarefas e clientes, ou explicar como fazer algo no sistema. O que você precisa?",
            sugestoesPadrao(usuario)
        )
    }

    private fun sugestoesPadrao(usuario: User): List<String> = when (usuario.role) {
        User.Role.SECRETARY -> listOf("Como cadastro um cliente?", "Quais são as minhas tarefas pendentes?", "Quais processos estão atrasados?", "Como mando o link de acompanhamento para o cliente?")
        User.Role.PROCESSOR -> listOf("Em que etapa estão os meus processos?", "Quais processos estão atrasados?", "Como avanço um processo para a próxima etapa?", "Quais são as minhas tarefas pendentes?")
        User.Role.ADMIN -> listOf(AssistenteDemandasService.BOTAO_NOVA, AssistenteDemandasService.BOTAO_EQUIPE, "Quais processos estão atrasados?", "Resumo da Esteira")
        else -> listOf("Quais processos estão atrasados?", "Em que etapa estão os meus processos?", "Quais são as minhas tarefas pendentes?", "Como transformo uma proposta em processo?")
    }

    private fun registrar(intencao: String, resposta: Resposta?): Resposta {
        logger.info("ASSISTENTE: intencao={}", intencao)
        return resposta ?: Resposta("")
    }

    private fun nomeDeCliente(p: Pergunta): String? {
        val m = CLIENTE_NOME.find(p.original) ?: return null
        val nome = m.groupValues[1].trim().split(Regex("\\s+")).take(6).joinToString(" ")
        val primeira = normalizar(nome).substringBefore(" ")
        if (nome.length < 2 || primeira in NAO_E_NOME || primeira in STOPWORDS) return null
        return nome
    }

    private fun area(p: Pergunta): String? = when {
        p.tem("regulariz") -> "regularizacao"
        p.tem("financiament") -> "financiamento"
        else -> null
    }

    /** "seus processos atrasados" → "seu processo atrasado" (quando só há 1). */
    private fun singular(titulo: String) = titulo.split(" ").joinToString(" ") { w ->
        when (w) {
            "seus" -> "seu"
            "processos" -> "processo"
            "atrasados" -> "atrasado"
            "cancelados" -> "cancelado"
            "concluídos" -> "concluído"
            "processo(s)" -> "processo"
            else -> w
        }
    }

    private fun rotuloStatus(status: String) = when (status) {
        "CANCELADO" -> "cancelados"
        "CONCLUIDO" -> "concluídos"
        else -> "em andamento"
    }

    private fun perfilPt(role: String?) = when (role) {
        "ADMIN" -> "Administrador"
        "ANALYST" -> "Analista"
        "PROCESSOR" -> "Processador"
        "SECRETARY" -> "Secretaria"
        else -> role ?: "?"
    }

    private fun statusProposta(s: String) = when (s) {
        "APPROVED" -> "aprovadas"
        "PENDING" -> "pendentes"
        "REJECTED" -> "recusadas"
        else -> s.lowercase()
    }

    /** "2026-12-01" → "01/12/2026"; "2026-12-01 10:30" → "01/12/2026 10:30". */
    private fun dataBr(s: String): String {
        val m = Regex("^(\\d{4})-(\\d{2})-(\\d{2})(.*)$").find(s.trim()) ?: return s
        val (a, mes, d, resto) = m.destructured
        val hora = Regex("\\d{2}:\\d{2}").find(resto)?.value?.takeIf { it != "00:00" }
        return "$d/$mes/$a${hora?.let { " $it" } ?: ""}"
    }

    private fun codigoEm(texto: String): String? {
        CODIGO.find(texto)?.let { return "%s-%04d".format(it.groupValues[1], it.groupValues[2].toInt()) }
        CODIGO_JUNTO.find(texto)?.let { return "%s-%s".format(it.groupValues[1], it.groupValues[2]) }
        return null
    }

    private fun pergunta(texto: String): Pergunta {
        val norm = normalizar(texto)
        val palavras = norm.split(" ").filter { it.isNotBlank() }
        return Pergunta(texto, norm, palavras, palavras.map { raiz(it) })
    }

    private fun normalizar(s: String): String =
        Normalizer.normalize(s, Normalizer.Form.NFD)
            .replace(Regex("\\p{M}+"), "")
            .lowercase()
            .replace(Regex("[^a-z0-9]+"), " ")
            .trim()

    /** Tira o plural para comparar ("imoveis" → "imovel", "notificacoes" → "notificacao"). */
    private fun raiz(w: String): String = when {
        w.length <= 3 -> w
        w.endsWith("oes") || w.endsWith("aes") -> w.dropLast(3) + "ao"
        w.endsWith("eis") -> w.dropLast(3) + "el"
        w.endsWith("ns") -> w.dropLast(2) + "m"
        w.endsWith("s") -> w.dropLast(1)
        else -> w
    }

    private fun carregarTopicos(): List<Topico> {
        val conteudo = ClassPathResource("assistente/topicos.md").inputStream.use { it.readBytes().toString(Charsets.UTF_8) }
        return conteudo.split(Regex("(?m)^### ")).drop(1).mapNotNull { bloco ->
            val linhas = bloco.lines()
            val id = linhas.first().trim()
            val meta = mutableMapOf<String, String>()
            var i = 1
            while (i < linhas.size && linhas[i].isNotBlank()) {
                val (chave, valor) = linhas[i].split(":", limit = 2).let { it[0].trim() to it.getOrElse(1) { "" }.trim() }
                meta[chave] = valor
                i++
            }
            val resposta = linhas.drop(i).joinToString("\n").trim()
            val pergunta = meta["pergunta"] ?: return@mapNotNull null
            Topico(
                id = id,
                pergunta = pergunta,
                termos = (meta["palavras"] ?: "").split(",")
                    .map { termo -> normalizar(termo).split(" ").filter { it.isNotBlank() && it !in STOP_TERMOS } }
                    .filter { it.isNotEmpty() },
                perfis = (meta["perfis"] ?: "").split(",").map { it.trim().uppercase() }.filter { it.isNotEmpty() }.toSet(),
                resposta = resposta
            )
        }.also { logger.info("ASSISTENTE: {} tópicos de ajuda carregados", it.size) }
    }

    private fun carregarManual(): List<SecaoManual> {
        val conteudo = ClassPathResource("assistente/manual-esteira.md").inputStream.use { it.readBytes().toString(Charsets.UTF_8) }
        return conteudo.split(Regex("(?m)^#{2,3} ")).drop(1).map { bloco ->
            val titulo = bloco.lines().first().trim()
            val texto = bloco.lines().drop(1).joinToString("\n").trim()
            val tokens = pergunta("$titulo $texto").raizes.filter { it.length >= 4 && it !in STOPWORDS }.map { it.take(5) }.toSet()
            SecaoManual(titulo, texto, tokens)
        }.filter { it.texto.isNotBlank() }
    }

    /** Mantém só as últimas mensagens, alternando usuário/assistente e terminando no usuário. */
    private fun sanitizar(historico: List<Mensagem>): List<Mensagem> {
        val limpas = historico
            .filter { (it.papel == "user" || it.papel == "assistant") && it.texto.isNotBlank() }
            .map { it.copy(texto = it.texto.trim().take(MAX_CARACTERES)) }
            .takeLast(MAX_MENSAGENS)

        val alternadas = mutableListOf<Mensagem>()
        for (m in limpas) {
            if (alternadas.isEmpty() && m.papel != "user") continue
            if (alternadas.isNotEmpty() && alternadas.last().papel == m.papel) {
                alternadas[alternadas.size - 1] = m
            } else {
                alternadas.add(m)
            }
        }
        if (alternadas.isEmpty() || alternadas.last().papel != "user") {
            throw BusinessException("Escreva sua pergunta.")
        }
        return alternadas
    }

    private fun controlarLimite(usuarioId: Long) {
        val agora = Instant.now()
        val janela = agora.minus(Duration.ofMinutes(10))
        val usos = usoPorUsuario.computeIfAbsent(usuarioId) { mutableListOf() }
        synchronized(usos) {
            usos.removeIf { it.isBefore(janela) }
            if (usos.size >= LIMITE_POR_10_MIN) {
                throw AssistenteIndisponivelException("Você fez muitas perguntas seguidas. Aguarde alguns minutos e tente de novo.")
            }
            usos.add(agora)
        }
    }

    class AssistenteIndisponivelException(message: String) : RuntimeException(message)

    companion object {
        private const val MAX_MENSAGENS = 20
        private const val MAX_CARACTERES = 2000
        private const val LIMITE_POR_10_MIN = 60
        private val BR: DateTimeFormatter = DateTimeFormatter.ofPattern("dd/MM/yyyy")

        private val CODIGO = Regex("\\b(20\\d{2})\\s*[-/.]\\s*(\\d{1,4})\\b")
        private val CODIGO_JUNTO = Regex("\\b(20\\d{2})(\\d{4})\\b")
        private val SAUDACAO = Regex("^(oi+|ola|bom dia|boa tarde|boa noite|e ai|opa|hey|hello|salve|tudo bem)\\b")
        private val REFERENCIA = Regex("\\b(esse|este|desse|deste|nesse|neste|dele|nele|ele|mesmo processo)\\b")
        private val COMO_ESTA = Regex("\\bcomo (esta|estao|anda|andam|ta|tao|vai|vao)\\b")
        private val COMO_FAZ = Regex("\\b(como|onde|cade|o que faco|que eu faco|passo a passo|ensina|explica|tem como|da pra|consigo|nao consigo|nao aparece|por que|porque|pq|serve|significa|funciona)\\b")
        private val ACAO = Regex("\\b(cri(ar|o|a|e)|cadastr\\w*|apag\\w*|exclu\\w*|remov\\w*|delet\\w*|edit\\w*|alter\\w*|mud(ar|o|a)|troc(ar|o|a)|transfer\\w*|atribu\\w*|deleg\\w*|lanc(ar|o)|mont(ar|o)|configur\\w*|registr(ar|o)|avanc\\w*|finaliz(ar|o)|conclu(ir|o)|fazer|faco|redefin\\w*|recuper\\w*|esqueci|entrar|sair|mand(ar|o)|envi(ar|o))\\b")
        private val MEUS = Regex("\\b(meu|meus|minha|minhas|comigo)\\b")
        private val LISTAR_DEMANDAS = Regex("\\b(meu|meus|minha|minhas|equipe|quais|ver|lista|listar|mostra|mostrar|pendentes?|todas|andamento|abertas?|atrasadas?)\\b")
        private val VISAO_GERAL = Regex("\\b(visao geral|como esta a esteira|como estao os processos|situacao geral)\\b")
        private val CLIENTE_NOME = Regex("(?i)\\bclientes?\\s+([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'´`]*(?:\\s+[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'´`]*){0,5})")

        private val NAO_E_NOME = setOf(
            "rapido", "novo", "nova", "interno", "comprador", "vendedor", "acompanhar", "recebe", "receber",
            "cadastrado", "cadastrar", "cadastro", "ve", "vê", "tem", "esta", "nao", "pode", "consegue", "chat"
        )
        /** Só as palavras vazias de verdade: "quem é você" precisa manter "quem" e "voce". */
        private val STOP_TERMOS = setOf("a", "o", "as", "os", "de", "do", "da", "dos", "das", "e", "em", "no", "na", "nos", "nas", "um", "uma", "para", "pra", "por", "com", "que", "se", "ao")
        private val GENERICAS_FLUXO = setOf("fluxo", "fluxos", "etapa", "etapas", "prazo", "prazos", "quais", "qual", "tem", "existem", "cadastrados", "mostra", "mostrar", "lista", "passos", "sao")
        private val STOPWORDS = setOf(
            "a", "o", "as", "os", "de", "do", "da", "dos", "das", "e", "em", "no", "na", "nos", "nas", "um", "uma",
            "para", "pra", "por", "com", "que", "se", "eu", "me", "meu", "minha", "voce", "ao", "aos", "ou", "mais",
            "como", "qual", "quais", "esta", "estao", "isso", "isto", "sobre", "tem", "ter", "sao", "ser", "foi",
            "onde", "quando", "quem", "porque", "pelo", "pela", "sistema", "esteira", "faco", "fazer", "preciso", "quero"
        )
    }
}
