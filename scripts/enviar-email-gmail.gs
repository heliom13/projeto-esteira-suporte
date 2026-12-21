/**
 * Esteira (Suporte Imobiliário): envia os e-mails do sistema pelo Gmail.
 * A API chama este script por HTTPS (o Render free bloqueia SMTP).
 *
 * Instalação (na conta Gmail que vai enviar):
 * 1. script.google.com > Novo projeto > cole este código.
 * 2. Troque COLE_AQUI_O_TOKEN pelo valor de GMAIL_SCRIPT_TOKEN da API.
 * 3. Rode a função "autorizar" uma vez e aceite as permissões.
 * 4. Implantar > Nova implantação > Tipo "App da Web"
 *    Executar como: Eu | Quem pode acessar: Qualquer pessoa.
 * 5. Copie o URL do app da Web para GMAIL_SCRIPT_URL na API.
 */
var TOKEN = 'COLE_AQUI_O_TOKEN';
var NOME_REMETENTE = 'Suporte Imobiliário';

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    if (!d || d.token !== TOKEN) return resposta({ ok: false, erro: 'token inválido' });
    if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(d.to || '')) return resposta({ ok: false, erro: 'destinatário inválido' });
    MailApp.sendEmail({
      to: d.to,
      subject: String(d.subject || '').slice(0, 200),
      body: d.text || '',
      htmlBody: d.html || undefined,
      name: NOME_REMETENTE
    });
    return resposta({ ok: true, restantesHoje: MailApp.getRemainingDailyQuota() });
  } catch (err) {
    return resposta({ ok: false, erro: String(err) });
  }
}

function doGet() {
  return resposta({ ok: true, servico: 'email-esteira' });
}

function resposta(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Rode uma vez no editor para autorizar o envio de e-mails.
function autorizar() {
  Logger.log('Envios restantes hoje: ' + MailApp.getRemainingDailyQuota());
}
