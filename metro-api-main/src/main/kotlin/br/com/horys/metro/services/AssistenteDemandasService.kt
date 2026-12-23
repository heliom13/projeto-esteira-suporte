package br.com.horys.metro.services

import br.com.horys.metro.controllers.requests.CreateTaskRequest
import br.com.horys.metro.exceptions.BusinessException
import br.com.horys.metro.models.Task
import br.com.horys.metro.models.User
import br.com.horys.metro.repositories.TaskRepository
import br.com.horys.metro.repositories.UserRepository
import br.com.horys.metro.services.AssistenteService.Mensagem
import br.com.horys.metro.services.AssistenteService.Resposta
import br.com.horys.metro.services.DemandaParser.Demanda
import br.com.horys.metro.services.DemandaParser.Forca
import br.com.horys.metro.services.DemandaParser.Pessoa
import org.springframework.stereotype.Service
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter

/**
 * Demandas pelo chat: a pessoa escreve do jeito dela, o assistente mostra o que entendeu e,
 * depois do "✅ Criar as tarefas", grava como Tarefas da própria Esteira.
 * O chat não guarda estado: a proposta pendente é relida do texto da última resposta.
 */
@Service
class AssistenteDemandasService(
    private val userRepository: UserRepository,
    private val taskRepository: TaskRepository,
    private val taskService: TaskService,
    private val dados: AssistenteDadosService
) {
    fun responder(texto: String, anteriores: List<Mensagem>, usuario: User): Resposta? {
        val pessoas = userRepository.findAll().filter { it.id != null && it.pendingApproval != true }.map { Pessoa(it.id!!, it.name.trim(), it.username) }
        val parser = DemandaParser(pessoas, pessoas.firstOrNull { it.id == usuario.id }, hoje())
        val ultima = anteriores.lastOrNull()?.takeIf { it.papel == "assistant" }?.texto ?: ""
        val norm = DemandaParser.normalizar(texto)

        val proposta = if (ultima.startsWith(CABECALHO)) lerProposta(ultima, pessoas) else emptyList()
        val forca = parser.pareceDemanda(texto)

        if (proposta.isNotEmpty() && forca != Forca.FORTE) {
            if (texto.trim() in setOf("👍", "✅") || norm in CONFIRMA) return criar(proposta, usuario)
            if (norm in CANCELA) return Resposta("Tudo bem, não criei nada.", listOf(BOTAO_NOVA, BOTAO_EQUIPE))
            val ajuste = parser.ajuste(texto, proposta.size)
            if (!ajuste.vazio) return propor(ajustar(proposta, ajuste), usuario, "Corrigi. Confira de novo:")
        }

        if (norm == DemandaParser.normalizar(BOTAO_NOVA)) return if (podeCriar(usuario)) modoDemanda() else semPermissao()

        val emModo = ultima.startsWith(MODO)
        if (emModo && norm in CANCELA) return Resposta("Tudo bem, não anotei nada.", listOf(BOTAO_NOVA, BOTAO_EQUIPE))
        if (!emModo && forca == Forca.NAO) return null
        if (!podeCriar(usuario)) return if (forca == Forca.FORTE) semPermissao() else null

        val demandas = parser.interpretar(texto).map { completar(it, pessoas) }
        if (demandas.isEmpty()) return modoDemanda()
        return propor(demandas, usuario, null)
    }

    /** Todas as pendências, por pessoa, com atrasadas primeiro. */
    fun daEquipe(): Resposta {
        val hoje = hoje()
        val pendentes = taskRepository.findAll().filter { it.status == Task.Status.PENDING }
        if (pendentes.isEmpty()) return Resposta("Nenhuma demanda pendente na equipe. ✅", listOf(BOTAO_NOVA))
        val atrasadas = pendentes.count { it.dueDate?.isBefore(hoje) == true }
        val sb = StringBuilder("**Demandas pendentes da equipe: ${pendentes.size}**")
        if (atrasadas > 0) sb.append(" · ⚠️ $atrasadas atrasada(s)")
        sb.append("\n")
        pendentes.groupBy { it.assignedTo.name.trim() }.toSortedMap().forEach { (nome, lista) ->
            sb.append("\n**$nome (${lista.size})**\n")
            lista.sortedWith(compareBy({ it.dueDate ?: LocalDate.MAX }, { it.createdAt })).forEachIndexed { i, t ->
                val atrasada = t.dueDate?.isBefore(hoje) == true
                sb.append("${i + 1}. ${if (atrasada) "⚠️ " else ""}**${t.title.replace("*", "")}**")
                t.dueDate?.let { sb.append(" — prazo ${it.format(BR)}${if (atrasada) " (atrasada)" else ""}") }
                sb.append(" · de ${t.assignedBy.name.trim()}\n")
            }
        }
        sb.append("\nPara transferir, abra o menu **✅ Tarefas**.")
        return Resposta(sb.toString().trim(), listOf(BOTAO_NOVA, "Quais processos estão atrasados?"))
    }

    // ================= Passos =================

    private fun modoDemanda() = Resposta(
        "$MODO Escreva do seu jeito: uma por linha, dizendo para quem é e o prazo, se tiver.\n\n" +
            "Exemplos:\n- Pede pro Fulano revisar o processo 2026-0001 até sexta\n- Urgente: ligar para o cartório, para Fulana",
        listOf(BOTAO_EQUIPE, "❌ Cancelar")
    )

    private fun semPermissao() = Resposta(
        "Só administradores passam demandas para outras pessoas na Esteira. Posso mostrar as suas tarefas.",
        listOf("Quais são as minhas tarefas pendentes?")
    )

    /** Sem responsável, mas com processo citado → o responsável do processo na Esteira. */
    private fun completar(d: Demanda, pessoas: List<Pessoa>): Demanda {
        if (d.processo == null) return d
        val proc = processo(d.processo) ?: return d.copy(processo = null)
        if (d.pessoa != null) return d
        val resp = proc["responsavel"]?.toString()?.trim()
        return d.copy(pessoa = pessoas.firstOrNull { it.nome == resp })
    }

    private fun ajustar(lista: List<Demanda>, a: DemandaParser.Ajuste): List<Demanda> {
        if (a.remover && a.indice != null) return lista.filterIndexed { i, _ -> i != a.indice - 1 }
        // Sem número: vale para quem está sem a informação; se todos têm, vale para todos.
        fun alvo(i: Int, falta: (Demanda) -> Boolean) = if (a.indice != null) i == a.indice - 1 else falta(lista[i]) || lista.none(falta)
        return lista.mapIndexed { i, d ->
            var n = d
            if (a.pessoa != null && alvo(i) { it.pessoa == null }) n = n.copy(pessoa = a.pessoa)
            if (a.prazo != null && alvo(i) { it.prazo == null }) n = n.copy(prazo = a.prazo)
            if (a.semPrazo && (a.indice == null || i == a.indice - 1)) n = n.copy(prazo = null)
            if (a.urgente && (a.indice == null || i == a.indice - 1)) n = n.copy(urgente = true, prazo = n.prazo ?: hoje())
            n
        }
    }

    private fun propor(demandas: List<Demanda>, usuario: User, abertura: String?): Resposta {
        if (demandas.isEmpty()) return Resposta("Tirei tudo da lista. Nada foi criado.", listOf(BOTAO_NOVA, BOTAO_EQUIPE))
        val sb = StringBuilder(CABECALHO)
        sb.append(if (abertura != null) " $abertura" else " Entendi ${demandas.size} demanda(s). Confira:")
        sb.append("\n\n")
        demandas.forEachIndexed { i, d -> sb.append("${i + 1}. ${linha(d)}\n") }
        val semPessoa = demandas.withIndex().filter { it.value.pessoa == null }.map { it.index + 1 }
        if (semPessoa.isEmpty()) {
            sb.append("\nSe estiver certo, toque em **✅ Criar as tarefas**. Para corrigir, escreva a mudança (ex.: \"a 1 é pra Fulano\", \"prazo sexta\", \"tira a 2\").")
            return Resposta(sb.toString(), listOf(BOTAO_CRIAR, "❌ Cancelar"))
        }
        sb.append("\nFalta dizer **para quem** ${if (demandas.size == 1) "é" else "é a ${semPessoa.joinToString(", ")}"}. Escreva o nome da pessoa.")
        return Resposta(sb.toString(), sugestoesDePessoas(usuario) + "❌ Cancelar")
    }

    private fun linha(d: Demanda): String {
        val sb = StringBuilder("**${if (d.urgente) URGENTE else ""}${d.titulo}** — para **${d.pessoa?.nome ?: SEM_PESSOA}**")
        d.prazo?.let { sb.append(" · prazo **${it.format(BR)}**") }
        d.processo?.let { sb.append(" · processo **$it**") }
        return sb.toString()
    }

    private fun lerProposta(texto: String, pessoas: List<Pessoa>): List<Demanda> = texto.lines().mapNotNull { l ->
        val m = LINHA.find(l.trim()) ?: return@mapNotNull null
        val (titulo, nome, prazo, processo) = m.destructured
        Demanda(
            titulo = titulo.removePrefix(URGENTE).trim(),
            pessoa = pessoas.firstOrNull { it.nome == nome },
            prazo = prazo.takeIf { it.isNotEmpty() }?.let { LocalDate.parse(it, BR) },
            urgente = titulo.startsWith(URGENTE),
            processo = processo.takeIf { it.isNotEmpty() }
        )
    }

    private fun criar(demandas: List<Demanda>, usuario: User): Resposta {
        if (!podeCriar(usuario)) return semPermissao()
        if (demandas.any { it.pessoa == null }) return propor(demandas, usuario, "Quase lá.")

        val criadas = mutableListOf<Demanda>()
        val avisos = mutableListOf<String>()
        demandas.forEach { d ->
            val pessoa = d.pessoa!!
            val titulo = (if (d.urgente) URGENTE else "") + d.titulo
            val repetida = taskRepository.findByAssignedTo_IdOrderByCreatedAtDesc(pessoa.id)
                .any { it.status == Task.Status.PENDING && DemandaParser.normalizar(it.title) == DemandaParser.normalizar(titulo) }
            if (repetida) {
                avisos.add("\"${d.titulo}\" já estava pendente para ${pessoa.nome}, então não repeti.")
                return@forEach
            }
            try {
                taskService.create(CreateTaskRequest(titulo, descricao(d, usuario), pessoa.login, d.prazo?.toString()))
                criadas.add(d)
            } catch (e: BusinessException) {
                avisos.add("Não criei \"${d.titulo}\": ${e.message}")
            }
        }
        val sb = StringBuilder()
        if (criadas.isNotEmpty()) {
            sb.append("✅ Criei ${criadas.size} tarefa(s):\n\n")
            criadas.forEachIndexed { i, d -> sb.append("${i + 1}. ${linha(d)}\n") }
            sb.append("\nCada pessoa já vê a sua no menu **✅ Tarefas**.")
        }
        avisos.forEach { sb.append("\n\n⚠️ $it") }
        return Resposta(sb.toString().trim(), listOf(BOTAO_EQUIPE, BOTAO_NOVA))
    }

    private fun descricao(d: Demanda, usuario: User): String {
        val agora = LocalDateTime.now(FUSO).format(DateTimeFormatter.ofPattern("dd/MM/yyyy 'às' HH:mm"))
        val sb = StringBuilder("Pedida por ${usuario.name.trim()} pelo Assistente em $agora.")
        d.processo?.let { cod ->
            processo(cod)?.let { p ->
                sb.append(" Processo $cod: ${p["cliente"] ?: "sem cliente"}, ${p["status"]}")
                p["etapa_atual"]?.let { sb.append(", etapa $it") }
                p["responsavel"]?.let { sb.append(", responsável $it") }
                sb.append(".")
            }
        }
        return sb.toString().take(250)
    }

    @Suppress("UNCHECKED_CAST")
    private fun processo(codigo: String) = dados.detalharProcesso(codigo)["processo"] as? Map<String, Any?>

    /** Quem mais recebeu tarefas desta pessoa vem primeiro. */
    private fun sugestoesDePessoas(usuario: User): List<String> =
        taskRepository.findByAssignedBy_IdOrderByCreatedAtDesc(usuario.id!!)
            .groupingBy { it.assignedTo.name.trim() }.eachCount()
            .entries.sortedByDescending { it.value }.take(3).map { "Para ${it.key}" }

    private fun podeCriar(usuario: User) = usuario.role == User.Role.ADMIN

    private fun hoje() = LocalDate.now(FUSO)

    companion object {
        const val BOTAO_NOVA = "📝 Passar uma demanda"
        const val BOTAO_EQUIPE = "📋 Demandas da equipe"
        private const val BOTAO_CRIAR = "✅ Criar as tarefas"
        private const val CABECALHO = "📝 **Demandas.**"
        private const val MODO = "📝 **Pode passar a demanda.**"
        private const val URGENTE = "URGENTE: "
        private const val SEM_PESSOA = "?"
        private val FUSO = ZoneId.of("America/Sao_Paulo")
        private val BR = DateTimeFormatter.ofPattern("dd/MM/yyyy")
        private val LINHA = Regex("^\\d+\\. \\*\\*(.+?)\\*\\* — para \\*\\*(.+?)\\*\\*(?: · prazo \\*\\*(\\d{2}/\\d{2}/\\d{4})\\*\\*)?(?: · processo \\*\\*(\\S+?)\\*\\*)?$")
        private val CONFIRMA = setOf(
            "criar as tarefas", "criar", "cria", "pode criar", "pode", "sim", "s", "ok", "okay", "isso", "isso mesmo", "certo",
            "ta certo", "esta certo", "correto", "confirmo", "confirma", "confirmado", "fechado", "beleza", "blz", "perfeito", "manda ver", "sim pode criar"
        )
        private val CANCELA = setOf("cancelar", "cancela", "nao", "n", "nao cria", "nao criar", "deixa", "deixa pra la", "esquece", "para", "sair", "voltar")
    }
}
