import api, {apiLogin} from './api'

export class AuthService {
  static async createUser(data) {
    return api.post('users/basic', {
      name: data.name,
      email: data.mail,
      password: data.password,
    })
  }

  // signup, forgotPassword e resetPasswordWithToken usam o apiLogin: quem esta deslogado
  // nao tem token, e a API recusa (403) o "Bearer null" que o api enviaria.
  static async signup(data: {name: string; email: string; password: string; bankType: string | null}) {
    return apiLogin.post('v1/users/signup', data)
  }

  static async findPending() {
    return api.get('users/pending')
  }

  static async approve(id: string, role: string) {
    return api.post(`users/${id}/approve`, {role})
  }

  static async findAll() {
    return api.get('users')
  }

  static async forgotPassword(email: string) {
    return apiLogin.post('v1/users/forgot-password', {email})
  }

  static async resetPasswordWithToken(token: string, password: string) {
    return apiLogin.post('v1/users/reset-password', {token, password})
  }
}
