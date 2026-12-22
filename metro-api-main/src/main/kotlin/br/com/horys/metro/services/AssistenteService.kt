package br.com.horys.metro.services

import br.com.horys.metro.exceptions.BusinessException
import com.anthropic.client.AnthropicClient
import com.anthropic.client.okhttp.AnthropicOkHttpClient
import com.anthropic.errors.AnthropicServiceException
import com.anthropic.errors.RateLimitException
import com.anthropic.models.beta.AnthropicBeta
import com.anthropic.models.beta.messages.BetaCacheControlEphemeral
import com.anthropic.models.beta.messages.BetaOutputConfig
import com.anthropic.models.beta.messages.BetaStopReason
import com.anthropic.models.beta.messages.BetaTextBlockParam
import com.anthropic.models.beta.messages.MessageCreateParams
import org.slf4j.LoggerFactory
import org.springframework.core.io.ClassPathResource
import org.springframework.stereotype.Service
import java.time.Duration
import java.time.Instant
import java.util.concurrent.ConcurrentHashMap

/**
 * Assistente de IA da Esteira (botão flutuante "Ajuda").
 *
 * Responde dúvidas de uso do sistema com base no manual em
 * resources/assistente/manual-esteira.md. Não acessa dados de clientes nem de
 * processos: só explica como usar a Esteira.
 *
 * Precisa de ANTHROPIC_API_KEY no ambiente; sem ela o assistente responde que
 * está indisponível e o resto do sistema segue normal.
 */
@Service
class AssistenteService(
    private val userService: UserService
) {
    data class Mensagem(val papel: String, val texto: String)

    private val logger = LoggerFactory.getLogger(AssistenteService::class.java)

    private val client: AnthropicClient? = System.getenv("ANTHROPIC_API_KEY")
        ?.takeIf { it.isNotBlank() }
        ?.let {
            AnthropicOkHttpClient.builder()
                .fromEnv()
                .timeout(Duration.ofSeconds(90))
                .build()
        }

    private val manual: String =
        ClassPathResource("assistente/manual-esteira.md").inputStream.use { it.readBytes().toString(Charsets.UTF_8) }

    // Instruções fixas + manual: ficam em cache no servidor da Anthropic (prefixo idêntico a cada pergunta).
    private val instrucoes = """
        Você é o Assistente da Esteira, o suporte de uso do sistema "Esteira" da Suporte Imobiliário.
        Quem fala com você é um operador da equipe (funcionário), já logado no sistema, com uma dúvida de como usar a Esteira.

        Como responder:
        - Responda em português do Brasil, de forma curta, simpática e direta, como um colega de suporte.
        - Baseie-se SOMENTE no manual abaixo. Ele descreve o sistema exatamente como é. Não invente telas, botões, campos ou regras que não estejam nele.
        - Para "como faço X", dê o passo a passo numerado, citando os nomes dos menus e botões exatamente como aparecem (com os emojis do menu quando houver).
        - Leve em conta o perfil do operador (informado a cada conversa): se a tela ou ação não está disponível para o perfil dele, diga isso e explique a quem pedir (um administrador).
        - Avise sobre efeitos importantes (por exemplo: remover um processo não apaga, ele fica Cancelado; mensagens de WhatsApp que saem para o cliente).
        - Se a resposta não estiver no manual, diga com honestidade que não sabe e sugira falar com um administrador da Suporte Imobiliário. Não chute.
        - Você não consegue ver nem alterar dados (clientes, processos, senhas). Se pedirem para fazer algo no lugar do operador ou consultar um processo específico, explique que você só orienta e mostre como ele mesmo faz.
        - Assuntos fora da Esteira: responda em uma frase que você só ajuda com o uso da Esteira.
        - Use formatação simples: parágrafos curtos, listas numeradas e **negrito** para nomes de botões e menus. Sem tabelas e sem títulos grandes.

        <manual_da_esteira>
    """.trimIndent() + "\n" + manual + "\n</manual_da_esteira>"

    private val usoPorUsuario = ConcurrentHashMap<Long, MutableList<Instant>>()

    fun responder(historico: List<Mensagem>, paginaAtual: String?): String {
        val cli = client ?: throw AssistenteIndisponivelException(
            "O assistente ainda não foi configurado. Fale com um administrador."
        )
        val usuario = userService.getLoggedInUser()
        controlarLimite(usuario.id ?: 0L)

        val conversa = sanitizar(historico)

        val contexto = buildString {
            append("Operador: ${usuario.name} | Perfil: ${usuario.role}")
            paginaAtual?.takeIf { it.isNotBlank() }?.let { append(" | Página aberta agora: ${it.take(120)}") }
        }

        val params = MessageCreateParams.builder()
            .model("claude-opus-5-5")
            .maxTokens(16000L)
            .outputConfig(BetaOutputConfig.builder().effort(BetaOutputConfig.Effort.LOW).build())
            .addBeta(AnthropicBeta.SERVER_SIDE_FALLBACK_2026_07_01)
            .fallbacksDefault()
            .systemOfBetaTextBlockParams(
                listOf(
                    BetaTextBlockParam.builder()
                        .text(instrucoes)
                        .cacheControl(BetaCacheControlEphemeral.builder().build())
                        .build(),
                    BetaTextBlockParam.builder().text(contexto).build()
                )
            )
            .apply {
                conversa.forEach {
                    if (it.papel == "user") addUserMessage(it.texto) else addAssistantMessage(it.texto)
                }
            }
            .build()

        val resposta = try {
            cli.beta().messages().create(params)
        } catch (e: RateLimitException) {
            logger.warn("ASSISTENTE_RATE_LIMIT: {}", e.message)
            throw AssistenteIndisponivelException("Muitas perguntas ao mesmo tempo. Tente de novo em instantes.")
        } catch (e: AnthropicServiceException) {
            logger.error("ASSISTENTE_ERRO_API: status={} {}", e.statusCode(), e.message)
            throw AssistenteIndisponivelException("O assistente não conseguiu responder agora. Tente de novo em instantes.")
        } catch (e: RuntimeException) {
            logger.error("ASSISTENTE_FALHA: {}", e.message, e)
            throw AssistenteIndisponivelException("O assistente não conseguiu responder agora. Tente de novo em instantes.")
        }

        if (resposta.stopReason().map { it == BetaStopReason.REFUSAL }.orElse(false)) {
            return "Não consigo ajudar com isso. Posso explicar como usar qualquer tela da Esteira."
        }

        val texto = resposta.content()
            .mapNotNull { bloco -> bloco.text().map { it.text() }.orElse(null) }
            .joinToString("\n")
            .trim()

        return texto.ifBlank { "Não consegui formular uma resposta. Pode reformular a pergunta?" }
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
                throw AssistenteIndisponivelException(
                    "Você fez muitas perguntas seguidas. Aguarde alguns minutos e tente de novo."
                )
            }
            usos.add(agora)
        }
    }

    class AssistenteIndisponivelException(message: String) : RuntimeException(message)

    companion object {
        private const val MAX_MENSAGENS = 20
        private const val MAX_CARACTERES = 2000
        private const val LIMITE_POR_10_MIN = 30
    }
}
