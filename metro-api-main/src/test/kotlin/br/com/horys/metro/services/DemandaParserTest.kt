package br.com.horys.metro.services

import br.com.horys.metro.services.DemandaParser.Forca
import br.com.horys.metro.services.DemandaParser.Pessoa
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import java.time.LocalDate

internal class DemandaParserTest {
    private val ana = Pessoa(1, "Ana Souza", "ana.souza")
    private val bruno = Pessoa(2, "Bruno Lima", "bruno")
    private val chefe = Pessoa(3, "Carlos Diretor", "carlos")
    // Terça-feira
    private val parser = DemandaParser(listOf(ana, bruno, chefe), chefe, LocalDate.of(2026, 12, 22))
    private fun um(t: String) = parser.interpretar(t).single()

    @Test
    fun `pedido com pessoa, processo, prazo e urgencia`() {
        val d = um("Pede pro Bruno revisar o processo 2026-0003 até sexta, urgente")
        assertEquals("Revisar o processo 2026-0003", d.titulo)
        assertEquals(bruno, d.pessoa)
        assertEquals(LocalDate.of(2026, 12, 25), d.prazo)
        assertTrue(d.urgente)
        assertEquals("2026-0003", d.processo)
    }

    @Test
    fun `lista com cabecalho herda a pessoa`() {
        val l = parser.interpretar("Demandas para a Ana:\n1. Ligar para o cartório amanhã\n2. Emitir a segunda via do boleto dia 10")
        assertEquals(listOf("Ligar para o cartório", "Emitir a segunda via do boleto"), l.map { it.titulo })
        assertEquals(listOf(ana, ana), l.map { it.pessoa })
        assertEquals(listOf(LocalDate.of(2026, 12, 23), LocalDate.of(2027, 1, 10)), l.map { it.prazo })
    }

    @Test
    fun `destinatario do envio nao vira responsavel`() {
        val d = um("demanda: mandar o contrato para a Ana")
        assertEquals("Mandar o contrato para a Ana", d.titulo)
        assertNull(d.pessoa)
        assertEquals(bruno, um("Bruno, mandar o contrato para a Ana").pessoa)
    }

    @Test
    fun `datas escritas`() {
        assertEquals(LocalDate.of(2027, 1, 5), um("demanda: conferir matrícula até 05/01").prazo)
        assertEquals(LocalDate.of(2026, 12, 31), um("demanda: fechar relatório até o fim do mês").prazo)
        assertEquals("Fechar relatório", um("demanda: fechar relatório até o fim do mês").titulo)
        assertNull(um("demanda: conferir matrícula").prazo)
    }

    @Test
    fun `correcoes`() {
        val a = parser.ajuste("a 2 é pra Ana", 3)
        assertEquals(2, a.indice)
        assertEquals(ana, a.pessoa)
        assertEquals(LocalDate.of(2026, 12, 25), parser.ajuste("prazo sexta", 2).prazo)
        assertTrue(parser.ajuste("tira a 1", 2).remover)
        assertTrue(parser.ajuste("quais processos estão atrasados?", 2).vazio)
    }

    @Test
    fun `duvida nao vira demanda`() {
        listOf(
            "como crio uma tarefa para alguém?", "preciso que me mostre os atrasados", "quais processos estão atrasados?",
            "como está o processo 2026-0001?", "quais são as minhas tarefas pendentes?"
        ).forEach { assertEquals(Forca.NAO, parser.pareceDemanda(it), it) }
        assertEquals(Forca.FRACA, parser.pareceDemanda("preciso que o Bruno ligue para o cartório"))
        assertEquals(Forca.FORTE, parser.pareceDemanda("demanda: ligar para o cartório"))
    }

    @Test
    fun `texto sem palavras nao quebra`() {
        assertEquals(Forca.NAO, parser.pareceDemanda("👍"))
        assertTrue(parser.interpretar("...").isEmpty())
    }
}
