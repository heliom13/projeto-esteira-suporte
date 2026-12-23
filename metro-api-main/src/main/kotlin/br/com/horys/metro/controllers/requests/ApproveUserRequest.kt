package br.com.horys.metro.controllers.requests

import br.com.horys.metro.models.User

data class ApproveUserRequest(
    val role: User.Role
)
