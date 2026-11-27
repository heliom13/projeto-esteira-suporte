package br.com.horys.metro.controllers

import br.com.horys.metro.configs.security.AuthenticationResponse
import br.com.horys.metro.configs.security.EcometroSso
import br.com.horys.metro.configs.security.JWTUtil
import br.com.horys.metro.configs.security.UserDetailsImpl
import br.com.horys.metro.models.LoginLog
import br.com.horys.metro.models.User
import br.com.horys.metro.repositories.LoginLogRepository
import br.com.horys.metro.repositories.UserRepository
import org.slf4j.LoggerFactory
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.security.SecureRandom
import java.time.LocalDateTime
import java.util.Base64

/**
 * Entrada pelo EcoMetro: troca o passe emitido la por uma sessao da Esteira.
 * Quem ja tem conta aqui (mesmo e-mail) entra com a permissao que tem. Quem nao
 * tem ganha uma conta na hora: administrador do EcoMetro vira ADMIN; os demais,
 * SECRETARY ("Comum"). O Convidado (so consulta) do EcoMetro nao entra.
 */
@RestController
@RequestMapping("/v1/auth")
class EcometroLoginController(
    private val userRepository: UserRepository,
    private val loginLogRepository: LoginLogRepository,
    private val jwtUtil: JWTUtil,
    private val bCryptPasswordEncoder: BCryptPasswordEncoder
) {
    private val log = LoggerFactory.getLogger(this::class.java)
    private val sso = EcometroSso(System.getenv("ECOMETRO_SSO_SEGREDO"))

    data class PedidoEntrada(val token: String = "")

    @PostMapping("/ecometro")
    fun entrar(@RequestBody pedido: PedidoEntrada): ResponseEntity<Any> {
        val passe = try {
            sso.conferir(pedido.token)
        } catch (e: EcometroSso.PasseInvalido) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(mapOf("erro" to e.message))
        }
        if (passe.perfil == "convidado") {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(mapOf("erro" to "O perfil Convidado do EcoMetro nao acessa o Processos Metro."))
        }

        val usuario = userRepository.findByEmailIgnoreCase(passe.email).orElseGet { criarConta(passe) }
        try {
            loginLogRepository.save(LoginLog(id = null, user = usuario, createdAt = LocalDateTime.now()))
        } catch (e: Exception) {
            log.error(">>> [LOGIN_LOG] Erro ao registrar login pelo EcoMetro: ${e.message}", e)
        }
        return ResponseEntity.ok(AuthenticationResponse(jwtUtil.generateToken(UserDetailsImpl(usuario))))
    }

    private fun criarConta(passe: EcometroSso.Passe): User {
        // Senha aleatoria que ninguem conhece: a pessoa entra sempre pelo EcoMetro.
        val senha = ByteArray(24).also { SecureRandom().nextBytes(it) }
        val usuario = userRepository.save(
            User(
                name = passe.nome.ifBlank { passe.email.substringBefore("@") },
                username = passe.email.lowercase(),
                email = passe.email.lowercase(),
                password = bCryptPasswordEncoder.encode(Base64.getEncoder().encodeToString(senha)),
                role = if (passe.admin) User.Role.ADMIN else User.Role.SECRETARY
            )
        )
        log.info(">>> [ECOMETRO] Conta criada no primeiro acesso pelo EcoMetro (id ${usuario.id}, ${usuario.role}).")
        return usuario
    }
}
