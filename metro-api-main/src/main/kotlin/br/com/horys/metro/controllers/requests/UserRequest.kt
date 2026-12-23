package br.com.horys.metro.controllers.requests

import br.com.horys.metro.models.User

class UserRequest(
    val email: String,
    val name: String,
    val username: String,
    val password: String,
    val role: User.Role = User.Role.SECRETARY,
    val bankType: User.BankType? = null
)