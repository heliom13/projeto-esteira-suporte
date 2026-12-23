package br.com.horys.metro.controllers.requests

import br.com.horys.metro.models.User
import javax.validation.constraints.Email
import javax.validation.constraints.NotBlank
import javax.validation.constraints.Size

// Cadastro publico: de proposito nao tem "role". Quem define o tipo e o administrador ao aprovar.
data class SignupRequest(
    @field:NotBlank
    @field:Size(max = 120)
    val name: String,
    @field:NotBlank
    @field:Email
    @field:Size(max = 200)
    val email: String,
    @field:Size(min = 8, max = 72)
    val password: String,
    val bankType: User.BankType? = null
)
