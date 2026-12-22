package br.com.horys.metro.services

import java.text.Normalizer
import java.time.DateTimeException
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.temporal.TemporalAdjusters

/**
 * Entende demandas escritas em português livre, sem IA externa: separa os itens e descobre
 * responsável (usuários da Esteira), prazo, urgência e código do processo de cada um.
 * Não acessa banco: recebe as pessoas e o dia de hoje, o que permite testar sem servidor.
 */
class DemandaParser(
    private val pessoas: List<Pessoa>,
    private val eu: Pessoa?,
    private val hoje: LocalDate
) {
    data class Pessoa(val id: Long, val nome: String, val login: String)
    data class Demanda(
        val titulo: String,
        val pessoa: Pessoa? = null,
        val prazo: LocalDate? = null,
        val urgente: Boolean = false,
        val processo: String? = null
    )

    /** Correção de uma proposta: "a 2 é pra Ana", "prazo sexta", "tira a 3", "sem prazo". */
    data class Ajuste(
        val indice: Int?,
        val pessoa: Pessoa?,
        val prazo: LocalDate?,
        val semPrazo: Boolean,
        val urgente: Boolean,
        val remover: Boolean
    ) {
        val vazio get() = pessoa == null && prazo == null && !semPrazo && !urgente && !(remover && indice != null)
    }

    private data class Palavra(val w: String, val token: Int)

    private inner class Item(texto: String) {
        val tokens = texto.replace("*", "").trim().split(Regex("\\s+")).filter { it.isNotBlank() }
        val palavras = tokens.flatMapIndexed { i, t -> normalizar(t).split(" ").filter { it.isNotBlank() }.map { Palavra(it, i) } }
        val removidos = mutableSetOf<Int>()

        fun w(i: Int) = palavras.getOrNull(i)?.w
        fun casa(i: Int, seq: List<String>) = seq.isNotEmpty() && seq.indices.all { w(i + it) == seq[it] }
        fun remover(de: Int, ate: Int) { for (i in de..ate) palavras.getOrNull(i)?.let { removidos.add(it.token) } }
        fun livre(i: Int) = palavras.getOrNull(i)?.let { it.token !in removidos } ?: false
    }

    private val candidatos: List<Pair<List<String>, Pessoa>> = run {
        val primeiros = pessoas.groupBy { normalizar(it.nome).substringBefore(" ") }
        pessoas.flatMap { p ->
            val nome = normalizar(p.nome).split(" ").filter { it.isNotBlank() }
            val opcoes = mutableListOf<List<String>>()
            if (nome.isNotEmpty()) opcoes.add(nome)
            if (nome.size > 2) opcoes.add(listOf(nome.first(), nome.last()))
            if (nome.size > 1) opcoes.add(nome.take(2))
            if (nome.isNotEmpty() && nome.first().length >= 3 && primeiros[nome.first()]?.size == 1) opcoes.add(listOf(nome.first()))
            opcoes.add(normalizar(p.login).split(" ").filter { it.isNotBlank() })
            opcoes.filter { o -> o.isNotEmpty() && o.joinToString("").length >= 3 }.distinct().map { it to p }
        }.sortedByDescending { it.first.size }
    }

    // ================= Entrada =================

    fun interpretar(texto: String): List<Demanda> {
        val linhas = texto.lines()
            .flatMap { linha -> if (MARCADOR.containsMatchIn(linha)) listOf(linha) else linha.split(FRASE) }
            .map { it.replace(MARCADOR, "").trim() }
            .filter { it.isNotBlank() }
        var padrao = Demanda("")
        val saida = mutableListOf<Demanda>()
        linhas.forEachIndexed { i, linha ->
            val cabecalho = linha.endsWith(":") && i < linhas.size - 1
            val d = umaDemanda(linha)
            if (cabecalho) {
                // "Para o Fulano:" ou "Para sexta:" vale para os itens de baixo.
                padrao = Demanda("", d.pessoa, d.prazo, d.urgente, d.processo)
            } else if (d.titulo.isNotBlank()) {
                saida.add(d.copy(
                    pessoa = d.pessoa ?: padrao.pessoa,
                    prazo = d.prazo ?: padrao.prazo,
                    urgente = d.urgente || padrao.urgente,
                    processo = d.processo ?: padrao.processo
                ))
            }
        }
        return saida.take(MAX_ITENS)
    }

    private fun umaDemanda(texto: String): Demanda {
        val item = Item(texto)
        var inicio = 0
        while (true) {
            val seq = PREFIXOS.firstOrNull { item.casa(inicio, it) } ?: break
            item.remover(inicio, inicio + seq.size - 1)
            inicio += seq.size
        }
        val pessoa = responsavel(item, inicio)
        val prazo = data(item)
        val urgente = urgencia(item)
        val processo = CODIGO.find(texto)?.let { "%s-%04d".format(it.groupValues[1], it.groupValues[2].toInt()) }
        return Demanda(titulo(item), pessoa, prazo ?: if (urgente) hoje else null, urgente, processo)
    }

    fun ajuste(texto: String, quantidade: Int): Ajuste {
        val item = Item(texto)
        val prazo = data(item)
        val pessoa = item.palavras.indices.firstNotNullOfOrNull { i -> pessoaEm(item, i)?.first } ?: paraMim(item)
        val indice = item.palavras.indices
            .filter { item.livre(it) }
            .mapNotNull { i -> item.w(i)?.toIntOrNull() ?: ORDINAIS[item.w(i)] }
            .firstOrNull { it in 1..quantidade }
        val n = normalizar(texto)
        return Ajuste(
            indice = indice,
            pessoa = pessoa,
            prazo = prazo,
            semPrazo = Regex("\\bsem (prazo|data)\\b").containsMatchIn(n),
            urgente = Regex("\\burgen").containsMatchIn(n),
            remover = Regex("\\b(tira|tirar|remove|remover|apaga|apagar|exclui|excluir)\\b").containsMatchIn(n)
        )
    }

    /** Mensagem com cara de demanda, mesmo sem o botão. "forte" vale sempre; "fraco" só sem pergunta. */
    fun pareceDemanda(texto: String): Forca {
        val item = Item(texto.lines().first { it.isNotBlank() })
        if (FORTES.any { item.casa(0, it) }) return Forca.FORTE
        val linhasDeLista = texto.lines().count { MARCADOR.containsMatchIn(it) }
        if (linhasDeLista >= 2) return Forca.FORTE
        val fraco = FRACOS.firstOrNull { item.casa(0, it) } ?: return Forca.NAO
        val seguinte = item.w(fraco.size)
        if ("?" in texto || seguinte in setOf("me", "voce", "vc", "tu") || PERGUNTA.containsMatchIn(normalizar(texto))) return Forca.NAO
        return Forca.FRACA
    }

    enum class Forca { NAO, FRACA, FORTE }

    // ================= Partes =================

    private fun pessoaEm(item: Item, i: Int): Pair<Pessoa, Int>? {
        if (!item.livre(i)) return null
        return candidatos.firstOrNull { (seq, _) -> item.casa(i, seq) }?.let { (seq, p) -> p to seq.size }
    }

    private fun paraMim(item: Item): Pessoa? {
        val i = item.palavras.indices.firstOrNull { item.w(it) in CONECTORES_PESSOA && item.w(it + 1) == "mim" } ?: return null
        item.remover(i, i + 1)
        return eu
    }

    private fun responsavel(item: Item, inicio: Int): Pessoa? {
        for (i in inicio until item.palavras.size) {
            val (pessoa, tam) = pessoaEm(item, i) ?: continue
            val fim = i + tam - 1
            val tokenNome = item.tokens[item.palavras[i].token]
            val tokenFim = item.tokens[item.palavras[fim].token]
            if (tokenNome.startsWith("@")) { item.remover(i, fim); return pessoa }

            // "Fulano, revisar..." / "Fulano: revisar..." / "Fulano revisar..."
            if (i == inicio && (tokenFim.last() in ",:-" || INFINITIVO.matches(item.w(fim + 1) ?: ""))) {
                item.remover(i, fim)
                return pessoa
            }

            var k = i - 1
            if (k >= inicio && item.w(k) in setOf("o", "a")) k--
            if (k < inicio || item.w(k) !in CONECTORES_PESSOA) continue
            // "mandar o contrato para o Fulano": Fulano recebe, não é o responsável.
            val anteriores = (k - 1 downTo inicio).takeWhile { item.w(it) !in CONECTORES_PESSOA }.mapNotNull { item.w(it) }
            val pedido = item.w(k - 1) in PEDIR
            if (!pedido && anteriores.any { a -> ENTREGA.any { a.startsWith(it) } }) continue
            val de = if (pedido && k - 1 >= inicio) k - 1 else k
            item.remover(de, fim)
            return pessoa
        }
        return paraMim(item)
    }

    private fun data(item: Item): LocalDate? {
        for (i in item.palavras.indices) {
            if (!item.livre(i)) continue
            val w = item.w(i)!!
            val token = item.tokens[item.palavras[i].token]
            var fim = i
            val dia: LocalDate? = when {
                item.casa(i, listOf("depois", "de", "amanha")) -> { fim = i + 2; hoje.plusDays(2) }
                w == "amanha" -> hoje.plusDays(1)
                w == "hoje" -> hoje
                item.casa(i, listOf("semana", "que", "vem")) -> { fim = i + 2; sextaDaSemanaQueVem() }
                item.casa(i, listOf("proxima", "semana")) -> { fim = i + 1; sextaDaSemanaQueVem() }
                w in setOf("fim", "final") && item.casa(i + 1, listOf("do", "mes")) -> { fim = i + 2; hoje.with(TemporalAdjusters.lastDayOfMonth()) }
                w == "em" && item.w(i + 1)?.toLongOrNull() != null && item.w(i + 2)?.startsWith("dia") == true -> {
                    fim = i + 2; hoje.plusDays(item.w(i + 1)!!.toLong().coerceIn(0, 365))
                }
                w == "dia" && item.w(i + 1)?.toIntOrNull() in 1..31 && !DATA.containsMatchIn(item.tokens[item.palavras[i + 1].token]) -> {
                    fim = i + 1; diaDoMes(item.w(i + 1)!!.toInt())
                }
                DATA.containsMatchIn(token) && item.palavras.indexOfFirst { it.token == item.palavras[i].token } == i -> {
                    fim = item.palavras.indexOfLast { it.token == item.palavras[i].token }
                    DATA.find(token)!!.let { m -> dataEscrita(m.groupValues[1].toInt(), m.groupValues[2].toInt(), m.groupValues[3].toIntOrNull()) }
                }
                w in DIAS -> {
                    val antes = item.w(i - 1)
                    val depois = item.w(i + 1)
                    val feira = depois == "feira"
                    val ehDia = feira || antes in ANTES_DO_DIA || (depois == null && w != "segunda") || (depois == null && antes in ANTES_DO_DIA)
                    if (!ehDia || depois in setOf("via", "parcela", "etapa", "vez", "opcao")) null
                    else {
                        fim = if (feira) i + 1 else i
                        val queVem = item.casa(fim + 1, listOf("que", "vem"))
                        if (queVem) fim += 2
                        diaDaSemana(DIAS.getValue(w), ate = antes == "ate", semanaQueVem = queVem)
                    }
                }
                else -> null
            }
            if (dia != null) {
                var de = i
                while (de > 0 && item.livre(de - 1) && item.w(de - 1) in CONECTORES_DATA) de--
                item.remover(de, fim)
                return dia
            }
        }
        return null
    }

    private fun urgencia(item: Item): Boolean {
        var achou = false
        for (i in item.palavras.indices) {
            val fim = when {
                item.w(i)!!.startsWith("urgen") -> i
                item.casa(i, listOf("o", "quanto", "antes")) -> i + 2
                item.casa(i, listOf("com", "prioridade")) -> i + 1
                item.casa(i, listOf("o", "mais", "rapido", "possivel")) -> i + 3
                else -> continue
            }
            var de = i
            while (de > 0 && item.w(de - 1) in setOf("e", "muito", "super", "com", "bem")) de--
            item.remover(de, fim)
            achou = true
        }
        return achou
    }

    private fun titulo(item: Item): String {
        var t = item.tokens.filterIndexed { i, _ -> i !in item.removidos }.joinToString(" ")
            .replace(Regex("\\s+([,.;:!?])"), "$1")
            .replace(Regex("([,;:])\\s*(?=[,.;:])"), "")
        while (true) {
            val antes = t
            t = t.trim(' ', ',', '.', ';', ':', '-', '–', '—', '!')
            t.split(" ").firstOrNull()?.let { if (normalizar(it) in PONTA_INICIO) t = t.drop(it.length) }
            t.split(" ").lastOrNull()?.let { if (t.contains(" ") && normalizar(it) in PONTA_FIM) t = t.dropLast(it.length) }
            if (t == antes) break
        }
        return t.replaceFirstChar { it.uppercase() }.take(MAX_TITULO)
    }

    // ================= Datas =================

    private fun sextaDaSemanaQueVem() = hoje.with(TemporalAdjusters.next(DayOfWeek.MONDAY)).plusDays(4)

    private fun diaDoMes(d: Int): LocalDate? {
        for (m in 0L..2L) {
            val base = hoje.withDayOfMonth(1).plusMonths(m)
            if (d <= base.lengthOfMonth() && !base.withDayOfMonth(d).isBefore(hoje)) return base.withDayOfMonth(d)
        }
        return null
    }

    private fun dataEscrita(d: Int, m: Int, a: Int?): LocalDate? = try {
        val ano = when { a == null -> hoje.year; a < 100 -> 2000 + a; else -> a }
        val data = LocalDate.of(ano, m, d)
        if (a == null && data.isBefore(hoje)) data.plusYears(1) else data
    } catch (e: DateTimeException) {
        null
    }

    private fun diaDaSemana(alvo: DayOfWeek, ate: Boolean, semanaQueVem: Boolean): LocalDate {
        if (semanaQueVem) return hoje.with(TemporalAdjusters.next(DayOfWeek.MONDAY)).with(TemporalAdjusters.nextOrSame(alvo))
        return if (ate) hoje.with(TemporalAdjusters.nextOrSame(alvo)) else hoje.with(TemporalAdjusters.next(alvo))
    }

    companion object {
        const val MAX_ITENS = 8
        const val MAX_TITULO = 120
        private val MARCADOR = Regex("^\\s*(?:\\d{1,2}\\s*[.)\\-]|[-*•▪✓])\\s+")
        private val FRASE = Regex("(?<=[\\p{L}\\d]{4})[.;]\\s+(?=\\p{Lu})|;\\s*")
        private val DATA = Regex("(?<!\\d)(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?(?!\\d)")
        private val CODIGO = Regex("\\b(20\\d{2})\\s*[-/.]\\s*(\\d{1,4})\\b")
        private val PERGUNTA = Regex("\\b(como|onde|qual|quais|quando|quem|quantos|quantas|por que|porque|explica|ensina|mostra|mostre)\\b")
        private val INFINITIVO = Regex("\\w{2,}(ar|er|ir|or)")
        private fun seqs(vararg s: String) = s.map { it.split(" ") }.sortedByDescending { it.size }

        private val FORTES = seqs(
            "nova demanda", "novas demandas", "demanda", "demandas", "segue as demandas", "segue a demanda", "segue demandas",
            "anota", "anote", "anota ai", "nova tarefa", "cria uma tarefa", "crie uma tarefa", "cria tarefa",
            "criar tarefa para", "criar uma tarefa para", "tarefa para", "tarefa pra", "tarefa pro", "tarefas para"
        )
        private val FRACOS = seqs(
            "preciso que", "precisamos que", "quero que", "queria que", "gostaria que", "pede para", "pede pra", "pede pro",
            "pedir para", "pedir pro", "peca para", "peca pro", "fala para", "fala pra", "fala pro", "cobra", "lembra de", "lembrar de"
        )
        private val PREFIXOS = seqs(
            "bom dia", "boa tarde", "boa noite", "oi", "ola", "pessoal", "equipe", "por favor", "pf", "pfv", "favor", "gentileza",
            "nova demanda", "novas demandas", "demanda", "demandas", "segue as demandas", "segue a demanda", "segue demandas",
            "demandas de hoje", "demandas da semana", "anota ai", "anota", "anote", "nova tarefa", "cria uma tarefa", "crie uma tarefa",
            "cria tarefa", "criar tarefa", "criar uma tarefa", "tarefa", "tarefas",
            "preciso que", "precisamos que", "quero que", "queria que", "gostaria que", "lembra de", "lembrar de",
            "nao esquecer de", "nao esquece de"
        )
        private val PEDIR = setOf("pede", "pedir", "peca", "fala", "falar", "diz", "dizer", "manda", "mande", "solicita", "solicitar", "cobra", "cobrar", "avisa", "avisar")
        private val ENTREGA = listOf("mand", "envi", "entreg", "encaminh", "repass", "lig", "avis", "pass", "respond", "devolv", "pag", "apresent", "mostr")
        private val CONECTORES_PESSOA = setOf("para", "pra", "pro", "ao", "pras", "pros")
        private val CONECTORES_DATA = setOf("ate", "para", "pra", "pro", "na", "no", "nesta", "neste", "proxima", "proximo", "ainda", "prazo", "o", "a", "dia", "entrega")
        private val ANTES_DO_DIA = setOf("ate", "na", "no", "para", "pra", "proxima", "proximo", "nesta", "neste", "essa", "esse", "desta", "deste")
        private val PONTA_INICIO = setOf("que", "de", "e", "pra", "para")
        private val PONTA_FIM = setOf("e", "ate", "com", "de", "o", "a", "no", "na", "para", "pra", "que")
        private val ORDINAIS = mapOf("primeira" to 1, "primeiro" to 1, "segunda" to 2, "segundo" to 2, "terceira" to 3, "terceiro" to 3, "quarta" to 4, "quinta" to 5)
        private val DIAS = mapOf(
            "segunda" to DayOfWeek.MONDAY, "terca" to DayOfWeek.TUESDAY, "quarta" to DayOfWeek.WEDNESDAY, "quinta" to DayOfWeek.THURSDAY,
            "sexta" to DayOfWeek.FRIDAY, "sabado" to DayOfWeek.SATURDAY, "domingo" to DayOfWeek.SUNDAY
        )

        fun normalizar(s: String): String =
            Normalizer.normalize(s, Normalizer.Form.NFD).replace(Regex("\\p{M}+"), "").lowercase()
                .replace(Regex("[^a-z0-9]+"), " ").trim()
    }
}
