package br.com.horys.metro.models

import br.com.horys.metro.models.User.Role.ADMIN
import br.com.horys.metro.models.User.Role.ANALYST
import br.com.horys.metro.models.User.Role.PROCESSOR
import br.com.horys.metro.models.User.Role.SECRETARY
import com.fasterxml.jackson.annotation.JsonIgnore
import javax.persistence.Entity
import javax.persistence.EnumType
import javax.persistence.Enumerated
import javax.persistence.GeneratedValue
import javax.persistence.GenerationType
import javax.persistence.Id
import javax.persistence.Table

@Entity
@Table(name = "users")
data class User(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long? = null,
    val name: String = "",
    val username: String,
    val email: String = "",
    @JsonIgnore
    val password: String = "",
    @Enumerated(EnumType.STRING)
    val role: Role = SECRETARY,
    // Tipo de banco que o correspondente opera (vazio = não informado).
    @Enumerated(EnumType.STRING)
    val bankType: BankType? = null,
    // true = criou a propria conta e aguarda um administrador. Vazio = liberado
    // (usuarios anteriores a este campo e os cadastrados por administrador).
    val pendingApproval: Boolean? = null
) {

    enum class Role {
        ADMIN, SECRETARY, ANALYST, PROCESSOR
    }

    enum class BankType {
        PRIVADOS, CAIXA
    }

    companion object {
        val USER_ROLE_LIST = listOf(ADMIN, SECRETARY, ANALYST, PROCESSOR)
    }
}