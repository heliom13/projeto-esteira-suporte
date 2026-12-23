package br.com.horys.metro.controllers

import br.com.horys.metro.controllers.requests.ApproveUserRequest
import br.com.horys.metro.controllers.requests.CreateUserRequest
import br.com.horys.metro.controllers.requests.ForgotPasswordRequest
import br.com.horys.metro.controllers.requests.ListUserRequest
import br.com.horys.metro.controllers.requests.ResetPasswordWithTokenRequest
import br.com.horys.metro.controllers.requests.SignupRequest
import br.com.horys.metro.controllers.requests.UpdateUserRequest
import br.com.horys.metro.controllers.requests.UserRequest
import br.com.horys.metro.controllers.requests.UserResetRequest
import br.com.horys.metro.controllers.response.UserResponse
import br.com.horys.metro.models.User
import br.com.horys.metro.services.UserService
import org.springframework.data.domain.Pageable
import org.springframework.http.HttpStatus
import org.springframework.security.access.prepost.PreAuthorize
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import javax.validation.Valid

@RestController
@RequestMapping("/v1/users")
class UserController(
    private val service: UserService
) {
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{email:.+}/reset")
    fun reset(@PathVariable email: String, @RequestBody request: UserResetRequest) {
        service.reset(java.net.URLDecoder.decode(email, "UTF-8"), request.password)
    }

    @PostMapping("/forgot-password")
    fun forgotPassword(@Valid @RequestBody request: ForgotPasswordRequest) {
        service.forgotPassword(request.email)
    }

    @PostMapping("/reset-password")
    fun resetPassword(@Valid @RequestBody request: ResetPasswordWithTokenRequest) {
        service.resetPasswordWithToken(request.token, request.password)
    }

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    fun signup(@Valid @RequestBody request: SignupRequest) {
        service.signup(request)
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/pending")
    fun listPending(): List<UserResponse> = service.findPending()

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/{id}/approve")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun approve(@PathVariable id: Long, @RequestBody request: ApproveUserRequest) {
        service.approve(id, request.role)
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin")
    @ResponseStatus(HttpStatus.CREATED)
    fun createUserAdmin(
        @Valid @RequestBody createUserRequest: CreateUserRequest
    ): UserResponse = service.executeAdmin(createUserRequest)


    @GetMapping
    fun listUsers(query: ListUserRequest, page: Pageable): List<UserResponse> = service.findAll(query, page)

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/basic")
    fun basic(@RequestBody request: UserRequest): UserResponse {
        val user = service.create(request)
        return UserResponse(
            id = user.id!!,
            name = user.name,
            username = user.username,
            email = user.email,
            role = user.role,
            bankType = user.bankType
        )
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    fun update(@Valid @RequestBody updateUserRequest: UpdateUserRequest, @PathVariable id: Long): User {
        return service.update(id, updateUserRequest)
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(@PathVariable id: Long) {
        service.delete(id)
    }
}