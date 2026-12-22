package br.com.horys.metro.services

import br.com.horys.metro.models.User
import com.fasterxml.jackson.databind.ObjectMapper
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.sql.Timestamp
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.temporal.ChronoUnit

/**
 * Consultas SOMENTE LEITURA que o assistente de IA usa para responder com os
 * dados reais da Esteira. Nada aqui grava no banco. Não expõe CPF/CNPJ,
 * dados bancários, PIX nem senhas.
 *
 * "Atrasado" segue a mesma regra do painel Esteira de Processos: processo ativo
 * cujos dias desde a criação passaram do prazo da etapa atual.
 */
@Service
@Transactional(readOnly = true)
class AssistenteDadosService(
    private val jdbc: NamedParameterJdbcTemplate,
    private val objectMapper: ObjectMapper
) {

    fun executar(ferramenta: String, entrada: Map<*, *>, usuario: User): String = try {
        val resultado: Any = when (ferramenta) {
            "buscar_processos" -> buscarProcessos(entrada, usuario)
            "detalhar_processo" -> detalharProcesso(texto(entrada, "codigo") ?: "")
            "resumo_esteira" -> resumoEsteira()
            "minhas_tarefas" -> minhasTarefas(usuario, entrada["incluir_concluidas"] == true)
            "buscar_clientes" -> buscarClientes(texto(entrada, "nome") ?: "", usuario)
            "listar_fluxos" -> listarFluxos()
            "listar_usuarios" -> listarUsuarios()
            else -> mapOf("erro" to "Ferramenta desconhecida: $ferramenta")
        }
        objectMapper.writeValueAsString(resultado)
    } catch (e: Exception) {
        objectMapper.writeValueAsString(mapOf("erro" to "Falha na consulta: ${e.message?.take(200)}"))
    }

    // ---------- Processos ----------

    private val selectProcesso = """
        select p.id, p.code, p.status, p.created_at, p.updated_at, p.reason_cancel,
               p.total_steps, p.order_current, p.user_id,
               c.name as cliente, f.description as fluxo, ft.description as tipo_fluxo,
               s.description as etapa, s.deadline as prazo_etapa,
               u.name as responsavel, pr.description as imovel,
               sm.name as corretor, ss.name as corretor_secundario,
               (select count(*) from process_step ps where ps.process_id = p.id and ps.status = 'COMPLETED') as etapas_concluidas
          from process p
          left join clients c on c.id = p.client_id
          left join flows f on f.id = p.flow_id
          left join flow_types ft on ft.id = f.type_id
          left join step s on s.id = p.step_current_id
          left join users u on u.id = p.user_id
          left join properties pr on pr.id = p.property_id
          left join sellers sm on sm.id = p.seller_main_id
          left join sellers ss on ss.id = p.seller_secondary_id
         where p.deleted_at is null
    """.trimIndent()

    private fun buscarProcessos(entrada: Map<*, *>, usuario: User): Map<String, Any?> {
        val params = MapSqlParameterSource()
        val sql = StringBuilder(selectProcesso)

        texto(entrada, "texto")?.let {
            sql.append(" and (p.code ilike :like or c.name ilike :like)")
            params.addValue("like", "%${it.replace("%", "").replace("_", "")}%")
        }
        when ((texto(entrada, "status") ?: "ATIVO").uppercase()) {
            "ATIVO" -> sql.append(" and p.status = 'ACTIVE'")
            "CONCLUIDO" -> sql.append(" and p.status = 'SOLD'")
            "CANCELADO" -> sql.append(" and p.status = 'CANCELLED'")
            else -> Unit
        }
        if (entrada["somente_meus"] == true) {
            sql.append(" and p.user_id = :userId")
            params.addValue("userId", usuario.id)
        }
        when (texto(entrada, "area")?.lowercase()) {
            "regularizacao" -> sql.append(" and ft.description ilike '%regulariz%'")
            "financiamento" -> sql.append(" and (ft.description is null or ft.description not ilike '%regulariz%')")
            else -> Unit
        }
        sql.append(" order by p.created_at desc limit 200")

        var lista = jdbc.queryForList(sql.toString(), params).map { resumoProcesso(it) }
        if (entrada["somente_atrasados"] == true) lista = lista.filter { it["atrasado"] == true }

        return mapOf(
            "total_encontrado" to lista.size,
            "processos" to lista.take(25),
            "observacao" to if (lista.size > 25) "Mostrando os 25 mais recentes de ${lista.size}." else null
        )
    }

    private fun resumoProcesso(r: Map<String, Any?>): Map<String, Any?> {
        val criado = data(r["created_at"])
        val atualizado = data(r["updated_at"])
        val diasAberto = criado?.let { ChronoUnit.DAYS.between(it, LocalDateTime.now()) }
        val prazo = (r["prazo_etapa"] as? Number)?.toLong()
        val status = statusPt(r["status"] as? String)
        return linkedMapOf(
            "codigo" to r["code"],
            "id" to r["id"],
            "cliente" to r["cliente"],
            "imovel" to r["imovel"],
            "fluxo" to r["fluxo"],
            "area" to if ((r["tipo_fluxo"] as? String)?.contains("regulariz", true) == true) "Regularização" else "Financiamento",
            "status" to status,
            "etapa_atual" to r["etapa"],
            "prazo_etapa_atual_dias" to prazo,
            "dias_em_aberto" to diasAberto,
            "dias_desde_ultima_mudanca" to atualizado?.let { ChronoUnit.DAYS.between(it, LocalDateTime.now()) },
            "atrasado" to (status == "Ativo" && diasAberto != null && prazo != null && diasAberto > prazo),
            "progresso" to "${r["etapas_concluidas"]} de ${r["total_steps"]} etapas concluídas",
            "responsavel" to r["responsavel"],
            "corretor" to r["corretor"],
            "corretor_secundario" to r["corretor_secundario"],
            "criado_em" to criado?.toLocalDate()?.toString(),
            "motivo_cancelamento" to r["reason_cancel"]
        ).filterValues { it != null }
    }

    private fun detalharProcesso(codigo: String): Map<String, Any?> {
        val chave = codigo.trim()
        if (chave.isEmpty()) return mapOf("erro" to "Informe o código do processo (ex.: 2026-0001).")
        val params = MapSqlParameterSource("codigo", chave)
        val sql = StringBuilder(selectProcesso).append(" and (p.code = :codigo")
        chave.toLongOrNull()?.let { sql.append(" or p.id = :id"); params.addValue("id", it) }
        sql.append(") limit 1")

        val linha = jdbc.queryForList(sql.toString(), params).firstOrNull()
            ?: return mapOf("erro" to "Nenhum processo com o código \"$chave\".")
        val id = (linha["id"] as Number).toLong()

        val etapas = jdbc.queryForList(
            """
            select ps.id, ps.order_step, ps.status, ps.reason_unforeseen, ps.observation, ps.updated_at,
                   s.description, s.deadline, s.status as tipo,
                   (select count(*) from process_step_notes n where n.process_step_id = ps.id) as anotacoes
              from process_step ps join step s on s.id = ps.step_id
             where ps.process_id = :id order by ps.order_step
            """.trimIndent(), MapSqlParameterSource("id", id)
        ).map {
            linkedMapOf(
                "ordem" to it["order_step"],
                "etapa" to it["description"],
                "situacao" to when {
                    it["id"] == null -> null
                    it["status"] == "COMPLETED" -> "Concluída"
                    else -> "Não concluída"
                },
                "imprevisto" to if (it["tipo"] == "UNFORESEEN") (it["reason_unforeseen"] ?: "sim") else null,
                "prazo_dias" to it["deadline"],
                "observacao_para_cliente" to it["observation"],
                "anotacoes_internas" to it["anotacoes"]
            ).filterValues { v -> v != null }
        }

        val historico = jdbc.queryForList(
            """
            select n.created_at, n.description, n.step_current, uo.name as de, ud.name as para
              from notifications n
              left join users uo on uo.id = n.user_origin_id
              left join users ud on ud.id = n.user_destiny_id
             where n.process_id = :id order by n.created_at desc limit 12
            """.trimIndent(), MapSqlParameterSource("id", id)
        ).map {
            linkedMapOf(
                "quando" to data(it["created_at"])?.toString()?.replace('T', ' ')?.take(16),
                "evento" to it["description"],
                "etapa" to it["step_current"],
                "usuario" to it["de"]
            ).filterValues { v -> v != null }
        }

        return linkedMapOf(
            "processo" to resumoProcesso(linha),
            "etapas" to etapas,
            "historico_recente" to historico
        )
    }

    private fun resumoEsteira(): Map<String, Any?> {
        val todos = jdbc.queryForList("$selectProcesso order by p.created_at desc", MapSqlParameterSource())
            .map { resumoProcesso(it) }
        val ativos = todos.filter { it["status"] == "Ativo" }
        val propostas = jdbc.queryForList(
            "select coalesce(status, 'SEM STATUS') as status, count(*) as qtd from proposals group by 1",
            MapSqlParameterSource()
        ).associate { (it["status"] as String) to it["qtd"] }

        return linkedMapOf(
            "total_processos" to todos.size,
            "por_status" to todos.groupingBy { it["status"] as String }.eachCount(),
            "ativos_atrasados" to ativos.count { it["atrasado"] == true },
            "ativos_por_area" to ativos.groupingBy { it["area"] as String }.eachCount(),
            "ativos_por_etapa" to ativos.groupingBy { (it["etapa_atual"] ?: "sem etapa") as String }.eachCount(),
            "ativos_por_responsavel" to ativos.groupingBy { (it["responsavel"] ?: "sem responsável") as String }.eachCount(),
            "propostas_por_status" to propostas,
            "data_de_hoje" to LocalDate.now().toString()
        )
    }

    // ---------- Tarefas, clientes, fluxos, usuários ----------

    private fun minhasTarefas(usuario: User, incluirConcluidas: Boolean): Map<String, Any?> {
        val filtro = if (incluirConcluidas) "" else " and t.status <> 'DONE'"
        fun consulta(coluna: String) = jdbc.queryForList(
            """
            select t.title, t.description, t.status, t.due_date, t.created_at,
                   ub.name as atribuida_por, ut.name as atribuida_para
              from tasks t
              left join users ub on ub.id = t.assigned_by_id
              left join users ut on ut.id = t.assigned_to_id
             where t.$coluna = :uid $filtro
             order by t.due_date nulls last, t.created_at desc limit 30
            """.trimIndent(), MapSqlParameterSource("uid", usuario.id)
        ).map {
            linkedMapOf(
                "titulo" to it["title"],
                "descricao" to it["description"],
                "situacao" to if (it["status"] == "DONE") "Concluída" else "Pendente",
                "prazo" to it["due_date"]?.toString(),
                "atribuida_por" to it["atribuida_por"],
                "atribuida_para" to it["atribuida_para"]
            ).filterValues { v -> v != null }
        }
        return linkedMapOf(
            "atribuidas_a_mim" to consulta("assigned_to_id"),
            "atribuidas_por_mim" to consulta("assigned_by_id")
        )
    }

    private fun buscarClientes(nome: String, usuario: User): Map<String, Any?> {
        if (usuario.role == User.Role.PROCESSOR) {
            return mapOf("erro" to "O perfil Processador não tem acesso ao cadastro de clientes.")
        }
        if (nome.trim().length < 2) return mapOf("erro" to "Informe pelo menos 2 letras do nome.")
        val clientes = jdbc.queryForList(
            """
            select c.id, c.name, c.phone, c.email,
                   (select string_agg(coalesce(p.code, p.id::text) || ' (' || p.status || ')', ', ')
                      from process p where p.client_id = c.id and p.deleted_at is null) as processos
              from clients c
             where c.deleted_at is null and c.name ilike :like
             order by c.name limit 15
            """.trimIndent(), MapSqlParameterSource("like", "%${nome.trim().replace("%", "")}%")
        ).map {
            linkedMapOf(
                "nome" to it["name"],
                "telefone" to it["phone"],
                "email" to it["email"],
                "processos" to (it["processos"] as? String)
                    ?.replace("(ACTIVE)", "(Ativo)")?.replace("(SOLD)", "(Concluído)")?.replace("(CANCELLED)", "(Cancelado)")
            ).filterValues { v -> v != null }
        }
        return mapOf("total_encontrado" to clientes.size, "clientes" to clientes)
    }

    private fun listarFluxos(): Map<String, Any?> {
        val linhas = jdbc.queryForList(
            """
            select f.id, f.description as fluxo, f.status, f.send_message, ft.description as tipo,
                   s.description as etapa, fs.order_step, coalesce(fs.deadline, s.deadline) as prazo
              from flows f
              left join flow_types ft on ft.id = f.type_id
              left join flow_steps fs on fs.flow_id = f.id
              left join step s on s.id = fs.step_id
             order by f.description, fs.order_step
            """.trimIndent(), MapSqlParameterSource()
        )
        val fluxos = linhas.groupBy { it["id"] }.values.map { grupo ->
            val f = grupo.first()
            linkedMapOf(
                "fluxo" to f["fluxo"],
                "tipo" to f["tipo"],
                "ativo" to (f["status"] == "ACTIVE"),
                "envia_whatsapp" to f["send_message"],
                "etapas" to grupo.filter { it["etapa"] != null }.map { "${it["etapa"]} (${it["prazo"]} dias)" },
                "prazo_total_dias" to grupo.sumOf { (it["prazo"] as? Number)?.toInt() ?: 0 }
            )
        }
        return mapOf("fluxos" to fluxos)
    }

    private fun listarUsuarios(): Map<String, Any?> = mapOf(
        "usuarios" to jdbc.queryForList("select name, role from users order by name", MapSqlParameterSource())
            .map { mapOf("nome" to it["name"], "perfil" to it["role"]) }
    )

    // ---------- utilidades ----------

    private fun texto(entrada: Map<*, *>, campo: String): String? =
        (entrada[campo] as? String)?.trim()?.takeIf { it.isNotEmpty() }?.take(100)

    private fun data(valor: Any?): LocalDateTime? = when (valor) {
        is Timestamp -> valor.toLocalDateTime()
        is LocalDateTime -> valor
        else -> null
    }

    private fun statusPt(status: String?) = when (status) {
        "ACTIVE" -> "Ativo"
        "SOLD" -> "Concluído"
        "CANCELLED" -> "Cancelado"
        else -> status ?: "?"
    }
}
