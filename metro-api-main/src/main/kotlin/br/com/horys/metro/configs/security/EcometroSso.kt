package br.com.horys.metro.configs.security

import com.fasterxml.jackson.databind.ObjectMapper
import com.fasterxml.jackson.module.kotlin.registerKotlinModule
import java.security.MessageDigest
import java.util.Base64
import java.util.concurrent.ConcurrentHashMap
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

/**
 * Login unico com o EcoMetro. Quem ja entrou no EcoMetro recebe de la um "passe"
 * curto (60 s), assinado com HMAC-SHA256 pelo segredo compartilhado
 * ECOMETRO_SSO_SEGREDO. Aqui o passe e conferido (assinatura, validade e uso unico)
 * e trocado por uma sessao normal da Esteira.
 *
 * Formato: base64url(json).base64url(hmac(json)), com
 * {"email","nome","perfil","admin","iat","exp","jti"} (iat/exp em segundos).
 */
class EcometroSso(
    private val segredo: String?,
    private val agoraSegundos: () -> Long = { System.currentTimeMillis() / 1000 }
) {
    data class Passe(
        val email: String = "",
        val nome: String = "",
        val perfil: String = "",
        val admin: Boolean = false,
        val iat: Long = 0,
        val exp: Long = 0,
        val jti: String = ""
    )

    class PasseInvalido(message: String) : RuntimeException(message)

    private val mapper = ObjectMapper().registerKotlinModule()
    private val usados = ConcurrentHashMap<String, Long>()

    val configurado: Boolean get() = !segredo.isNullOrBlank()

    fun conferir(token: String): Passe {
        if (!configurado) throw PasseInvalido("Login pelo EcoMetro nao configurado.")
        val partes = token.trim().split(".")
        if (partes.size != 2) throw PasseInvalido("Passe invalido.")
        val (corpo, assinatura) = partes
        val esperada = assinar(corpo)
        val recebida = try {
            Base64.getUrlDecoder().decode(assinatura)
        } catch (e: IllegalArgumentException) {
            throw PasseInvalido("Passe invalido.")
        }
        if (!MessageDigest.isEqual(esperada, recebida)) throw PasseInvalido("Passe invalido.")

        val passe = try {
            mapper.readValue(Base64.getUrlDecoder().decode(corpo), Passe::class.java)
        } catch (e: Exception) {
            throw PasseInvalido("Passe invalido.")
        }
        val agora = agoraSegundos()
        if (passe.exp < agora || passe.iat > agora + 30 || passe.exp - passe.iat > 300) {
            throw PasseInvalido("Passe expirado. Clique de novo em Processos Metro no EcoMetro.")
        }
        if (passe.email.isBlank() || passe.jti.isBlank()) throw PasseInvalido("Passe invalido.")

        usados.entries.removeIf { it.value < agora }
        if (usados.putIfAbsent(passe.jti, passe.exp) != null) {
            throw PasseInvalido("Este passe ja foi usado. Clique de novo em Processos Metro no EcoMetro.")
        }
        return passe
    }

    private fun assinar(corpo: String): ByteArray {
        val mac = Mac.getInstance("HmacSHA256")
        mac.init(SecretKeySpec(segredo!!.toByteArray(Charsets.UTF_8), "HmacSHA256"))
        return mac.doFinal(corpo.toByteArray(Charsets.UTF_8))
    }
}
