package br.com.horys.metro.configs.security

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Test
import java.util.Base64
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

internal class EcometroSsoTest {
    private val segredo = "segredo-de-teste-com-tamanho-bom"
    private val agora = 1_800_000_000L

    private fun passe(json: String, chave: String = segredo): String {
        val corpo = Base64.getUrlEncoder().withoutPadding().encodeToString(json.toByteArray())
        val mac = Mac.getInstance("HmacSHA256").apply { init(SecretKeySpec(chave.toByteArray(), "HmacSHA256")) }
        return corpo + "." + Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(corpo.toByteArray()))
    }

    private fun json(jti: String = "a1", exp: Long = agora + 60) =
        """{"email":"maria@metro.com","nome":"Maria","perfil":"locacao","admin":false,"iat":$agora,"exp":$exp,"jti":"$jti"}"""

    @Test
    fun `aceita passe valido uma unica vez`() {
        val sso = EcometroSso(segredo) { agora }
        val token = passe(json())
        assertEquals("maria@metro.com", sso.conferir(token).email)
        assertThrows(EcometroSso.PasseInvalido::class.java) { sso.conferir(token) }
    }

    @Test
    fun `recusa assinatura errada, passe vencido e falta de segredo`() {
        val sso = EcometroSso(segredo) { agora }
        assertThrows(EcometroSso.PasseInvalido::class.java) { sso.conferir(passe(json(), "outra-chave")) }
        assertThrows(EcometroSso.PasseInvalido::class.java) { sso.conferir(passe(json(jti = "b", exp = agora - 1))) }
        assertThrows(EcometroSso.PasseInvalido::class.java) { sso.conferir("lixo") }
        assertThrows(EcometroSso.PasseInvalido::class.java) { EcometroSso(null) { agora }.conferir(passe(json(jti = "c"))) }
    }
}
