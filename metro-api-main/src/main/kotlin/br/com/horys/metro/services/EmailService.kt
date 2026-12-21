package br.com.horys.metro.services

import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.http.HttpEntity
import org.springframework.http.HttpHeaders
import org.springframework.http.MediaType
import org.springframework.http.client.SimpleClientHttpRequestFactory
import org.springframework.stereotype.Service
import org.springframework.web.client.RestClientException
import org.springframework.web.client.RestTemplate

/**
 * Envio de e-mail por HTTPS (o Render bloqueia SMTP no plano free).
 *
 * 1. GMAIL_SCRIPT_URL definido: envia pelo Google Apps Script da conta Gmail do
 *    Suporte (sai do Gmail de verdade, sem domínio próprio; ~100 e-mails/dia).
 * 2. Senão: Resend (precisa de domínio verificado para entregar a qualquer um).
 */
@Service
class EmailService(
    @Value("\${resend.api-key}") private val apiKey: String,
    @Value("\${resend.from-address}") private val fromAddress: String,
    @Value("\${gmail-script.url:}") private val gmailScriptUrl: String,
    @Value("\${gmail-script.token:}") private val gmailScriptToken: String
) {
    private val logger = LoggerFactory.getLogger(EmailService::class.java)

    private val restTemplate = RestTemplate(
        SimpleClientHttpRequestFactory().apply {
            setConnectTimeout(8000)
            setReadTimeout(20000)
        }
    )

    fun sendPasswordResetEmail(to: String, resetLink: String) {
        val subject = "Redefinição de senha - Suporte Imobiliário"
        val text = """
            Olá,

            Recebemos uma solicitação para redefinir a senha da sua conta no sistema Suporte Imobiliário.

            Clique no link abaixo para criar uma nova senha. Esse link é válido por 30 minutos:
            $resetLink

            Se você não solicitou essa redefinição, ignore este e-mail — sua senha permanece a mesma.
        """.trimIndent()
        val html = """
            <p>Olá,</p>
            <p>Recebemos uma solicitação para redefinir a senha da sua conta no sistema Suporte Imobiliário.</p>
            <p>
              <a href="$resetLink" style="color:#4762EA; text-decoration:underline; font-weight:bold;" target="_blank" rel="noopener noreferrer">
                Clique aqui para criar uma nova senha
              </a>
              (válido por 30 minutos).
            </p>
            <p>Se o botão acima não funcionar, copie e cole este endereço no navegador:<br/>
              <a href="$resetLink" style="color:#4762EA; text-decoration:underline;">$resetLink</a>
            </p>
            <p>Se você não solicitou essa redefinição, ignore este e-mail — sua senha permanece a mesma.</p>
        """.trimIndent()

        if (gmailScriptUrl.isNotBlank()) sendViaGmailScript(to, subject, text, html)
        else sendViaResend(to, subject, text, html)
    }

    private fun sendViaGmailScript(to: String, subject: String, text: String, html: String) {
        val headers = HttpHeaders()
        headers.contentType = MediaType.APPLICATION_JSON
        val body = mapOf(
            "token" to gmailScriptToken,
            "to" to to,
            "subject" to subject,
            "text" to text,
            "html" to html
        )
        try {
            // O Apps Script executa no POST e responde 302 para a página com o
            // resultado; o RestTemplate não segue redirect de POST, então lemos
            // o resultado com um GET no endereço indicado.
            val resp = restTemplate.postForEntity(gmailScriptUrl, HttpEntity(body, headers), String::class.java)
            val result = if (resp.statusCode.is3xxRedirection() && resp.headers.location != null)
                restTemplate.getForObject(resp.headers.location!!, String::class.java)
            else resp.body
            if (result == null || !result.contains("\"ok\":true")) {
                logger.error("GMAIL_SCRIPT_SEND_FAILED: {}", result?.take(300))
                throw RestClientException("Falha no envio pelo Gmail: ${result?.take(200)}")
            }
        } catch (e: RestClientException) {
            logger.error("GMAIL_SCRIPT_SEND_FAILED: {}", e.message, e)
            throw e
        }
    }

    private fun sendViaResend(to: String, subject: String, text: String, html: String) {
        val headers = HttpHeaders()
        headers.contentType = MediaType.APPLICATION_JSON
        headers.setBearerAuth(apiKey)
        val body = mapOf(
            "from" to fromAddress,
            "to" to listOf(to),
            "subject" to subject,
            "text" to text,
            "html" to html
        )
        try {
            restTemplate.postForEntity("https://api.resend.com/emails", HttpEntity(body, headers), String::class.java)
        } catch (e: RestClientException) {
            logger.error("RESEND_SEND_FAILED: {}", e.message, e)
            throw e
        }
    }
}
