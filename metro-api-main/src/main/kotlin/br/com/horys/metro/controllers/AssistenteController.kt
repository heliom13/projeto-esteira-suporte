package br.com.horys.metro.controllers

import br.com.horys.metro.services.AssistenteService
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/v1/assistente")
class AssistenteController(
    private val assistenteService: AssistenteService
) {
    data class MensagemRequest(val papel: String = "", val texto: String = "")
    data class ChatRequest(val mensagens: List<MensagemRequest> = emptyList(), val pagina: String? = null)
    data class ChatResponse(val resposta: String, val sugestoes: List<String> = emptyList())

    @PostMapping("/chat")
    fun chat(@RequestBody request: ChatRequest): ChatResponse {
        val historico = request.mensagens.map { AssistenteService.Mensagem(it.papel, it.texto) }
        val r = assistenteService.responder(historico, request.pagina)
        return ChatResponse(r.texto, r.sugestoes)
    }

    @ExceptionHandler(AssistenteService.AssistenteIndisponivelException::class)
    fun indisponivel(e: AssistenteService.AssistenteIndisponivelException): ResponseEntity<Map<String, String>> =
        ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(mapOf("message" to (e.message ?: "Indisponível")))
}
