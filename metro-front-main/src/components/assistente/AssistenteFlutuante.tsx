import React, {useEffect, useRef, useState} from "react";
import {useLocation} from "react-router-dom";
import styled, {keyframes} from "styled-components";
import {Button, Input, Tooltip} from "antd";
import {CloseOutlined, DeleteOutlined, SendOutlined} from "@ant-design/icons";
import api from "../../services/api";
import {useAuth} from "../../contexts/AuthContext";

/**
 * Assistente de IA da Esteira: boneco flutuante no canto inferior direito.
 * Clicar abre um chat de suporte que responde dúvidas de uso do sistema
 * (back-end: POST /v1/assistente/chat, com base no manual da Esteira).
 */

type Mensagem = { papel: "user" | "assistant"; texto: string; erro?: boolean; sugestoes?: string[] };

const PREFIXO_CONVERSA = "assistente-esteira-conversa";
// A conversa fica presa ao login: outra pessoa na mesma aba não vê o histórico (que pode ter dados de processos).
const chaveConversa = () => `${PREFIXO_CONVERSA}-${(localStorage.getItem("token") || "").slice(-24)}`;
const AZUL = "#4762EA";

const SUGESTOES = [
    "Quais processos estão atrasados?",
    "Em que etapa estão os meus processos?",
    "Quais são as minhas tarefas pendentes?",
    "Como avanço um processo para a próxima etapa?",
    "Como apago um processo?",
];

// Só administradores passam demandas (mesma regra da tela de Tarefas).
const SUGESTOES_ADMIN = ["📝 Passar uma demanda", "📋 Demandas da equipe", ...SUGESTOES.slice(0, 3)];

const BOAS_VINDAS =
    "Oi! Eu sou o **Assistente da Esteira**. Posso consultar os dados do sistema (processos, etapas, atrasos, tarefas, clientes) e explicar como fazer qualquer coisa: cadastrar, avançar etapas, registrar imprevistos, remover processos e mais. Qual é a sua dúvida?";

const flutuar = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
`;

const aparecer = keyframes`
  from { opacity: 0; transform: translateY(16px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
`;

const pontinhos = keyframes`
  0%, 80%, 100% { opacity: 0.25; }
  40% { opacity: 1; }
`;

const BotaoBoneco = styled.button`
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 1000;
  width: 72px;
  height: 72px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
  animation: ${flutuar} 3s ease-in-out infinite;
  filter: drop-shadow(0 6px 14px rgba(71, 98, 234, 0.45));
  &:hover { animation-play-state: paused; transform: scale(1.06); }
  &:focus-visible { outline: 3px solid #ffd666; outline-offset: 4px; }
  @media (prefers-reduced-motion: reduce) { animation: none; }
`;

const Balao = styled.div`
  position: fixed;
  right: 104px;
  bottom: 44px;
  z-index: 1000;
  background: #fff;
  color: #262626;
  padding: 8px 12px;
  border-radius: 12px 12px 2px 12px;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.15);
  font-size: 13px;
  pointer-events: none;
  animation: ${aparecer} 0.3s ease-out;
`;

const Painel = styled.section`
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 1001;
  width: 380px;
  max-width: calc(100vw - 32px);
  height: 560px;
  max-height: calc(100vh - 48px);
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
  overflow: hidden;
  animation: ${aparecer} 0.25s ease-out;
`;

const Cabecalho = styled.header`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  background: ${AZUL};
  color: #fff;
`;

const Corpo = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 14px;
  background: #f5f7ff;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const Bolha = styled.div<{ $minha: boolean; $erro?: boolean }>`
  align-self: ${(p) => (p.$minha ? "flex-end" : "flex-start")};
  max-width: 85%;
  padding: 9px 12px;
  border-radius: ${(p) => (p.$minha ? "14px 14px 2px 14px" : "14px 14px 14px 2px")};
  background: ${(p) => (p.$minha ? AZUL : p.$erro ? "#fff1f0" : "#fff")};
  color: ${(p) => (p.$minha ? "#fff" : p.$erro ? "#a8071a" : "#262626")};
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  font-size: 14px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
  p { margin: 0 0 6px; }
  p:last-child { margin-bottom: 0; }
  ol, ul { margin: 4px 0 6px; padding-left: 20px; }
  li { margin-bottom: 3px; }
`;

const Digitando = styled.div`
  align-self: flex-start;
  padding: 10px 14px;
  background: #fff;
  border-radius: 14px 14px 14px 2px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  span {
    display: inline-block;
    width: 7px;
    height: 7px;
    margin: 0 2px;
    border-radius: 50%;
    background: ${AZUL};
    animation: ${pontinhos} 1.2s infinite ease-in-out;
  }
  span:nth-child(2) { animation-delay: 0.2s; }
  span:nth-child(3) { animation-delay: 0.4s; }
`;

const Sugestao = styled.button`
  align-self: flex-start;
  border: 1px solid ${AZUL};
  background: #fff;
  color: ${AZUL};
  border-radius: 14px;
  padding: 5px 12px;
  font-size: 13px;
  cursor: pointer;
  text-align: left;
  &:hover { background: ${AZUL}; color: #fff; }
`;

const Sugestoes = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const Rodape = styled.form`
  display: flex;
  gap: 8px;
  padding: 10px;
  border-top: 1px solid #f0f0f0;
  background: #fff;
`;

/** Mascote: atendente com headset, nas cores da Suporte. */
const Boneco = ({tamanho = 72}: { tamanho?: number }) => (
    <svg width={tamanho} height={tamanho} viewBox="0 0 72 72" aria-hidden="true">
        <circle cx="36" cy="36" r="36" fill={AZUL}/>
        <circle cx="36" cy="38" r="22" fill="#ffffff"/>
        <path d="M14 34a22 22 0 0 1 44 0" fill="none" stroke="#1d2b7a" strokeWidth="4" strokeLinecap="round"/>
        <rect x="9" y="31" width="8" height="14" rx="4" fill="#1d2b7a"/>
        <rect x="55" y="31" width="8" height="14" rx="4" fill="#1d2b7a"/>
        <path d="M59 45c0 8-6 12-14 12" fill="none" stroke="#1d2b7a" strokeWidth="3" strokeLinecap="round"/>
        <circle cx="44" cy="57" r="3" fill="#1d2b7a"/>
        <circle cx="28.5" cy="36" r="3.5" fill="#1d2b7a"/>
        <circle cx="43.5" cy="36" r="3.5" fill="#1d2b7a"/>
        <circle cx="29.6" cy="34.8" r="1.1" fill="#fff"/>
        <circle cx="44.6" cy="34.8" r="1.1" fill="#fff"/>
        <path d="M29 45c4 4 10 4 14 0" fill="none" stroke="#1d2b7a" strokeWidth="3" strokeLinecap="round"/>
        <circle cx="23" cy="42" r="3" fill="#ffadd2" opacity="0.7"/>
        <circle cx="49" cy="42" r="3" fill="#ffadd2" opacity="0.7"/>
    </svg>
);

/** Negrito com **texto**, sem usar HTML vindo da resposta. */
const comNegrito = (texto: string, chave: string) =>
    texto.split(/(\*\*[^*]+\*\*)/g).map((parte, i) =>
        parte.startsWith("**") && parte.endsWith("**") && parte.length > 4
            ? <strong key={`${chave}-${i}`}>{parte.slice(2, -2)}</strong>
            : <React.Fragment key={`${chave}-${i}`}>{parte}</React.Fragment>
    );

/** Converte o texto da resposta em parágrafos e listas (numeradas ou com marcador). */
const Formatado = ({texto}: { texto: string }) => {
    const blocos: React.ReactNode[] = [];
    let lista: { tipo: "ol" | "ul"; itens: string[] } | null = null;
    const fecharLista = () => {
        if (!lista) return;
        const itens = lista.itens.map((it, i) => <li key={i}>{comNegrito(it, `li${blocos.length}-${i}`)}</li>);
        blocos.push(lista.tipo === "ol" ? <ol key={blocos.length}>{itens}</ol> : <ul key={blocos.length}>{itens}</ul>);
        lista = null;
    };
    texto.split("\n").forEach((linha) => {
        const numerada = linha.match(/^\s*\d+[.)]\s+(.*)$/);
        const marcador = linha.match(/^\s*[-*•]\s+(.*)$/);
        const continuacao = lista && !numerada && !marcador && /^\s{2,}\S/.test(linha);
        if (continuacao) {
            // Linha recuada logo abaixo de um item: continua o mesmo item (não reinicia a numeração).
            lista!.itens[lista!.itens.length - 1] += " — " + linha.trim();
        } else if (numerada || marcador) {
            const tipo = numerada ? "ol" : "ul";
            if (!lista || lista.tipo !== tipo) {
                fecharLista();
                lista = {tipo, itens: []};
            }
            lista.itens.push((numerada || marcador)![1]);
        } else if (linha.trim()) {
            fecharLista();
            blocos.push(<p key={blocos.length}>{comNegrito(linha.trim(), `p${blocos.length}`)}</p>);
        } else {
            fecharLista();
        }
    });
    fecharLista();
    return <>{blocos}</>;
};

export const AssistenteFlutuante = () => {
    const location = useLocation();
    const {hasAnyRole} = useAuth();
    const admin = hasAnyRole(["ADMIN"]);
    const [aberto, setAberto] = useState(false);
    const [mostrarBalao, setMostrarBalao] = useState(true);
    const [texto, setTexto] = useState("");
    const [carregando, setCarregando] = useState(false);
    const [mensagens, setMensagens] = useState<Mensagem[]>(() => {
        try {
            Object.keys(sessionStorage)
                .filter((k) => k.startsWith(PREFIXO_CONVERSA) && k !== chaveConversa())
                .forEach((k) => sessionStorage.removeItem(k));
            return JSON.parse(sessionStorage.getItem(chaveConversa()) || "[]");
        } catch {
            return [];
        }
    });
    const fimRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        sessionStorage.setItem(chaveConversa(), JSON.stringify(mensagens.slice(-30)));
    }, [mensagens]);

    useEffect(() => {
        fimRef.current?.scrollIntoView({behavior: "smooth"});
    }, [mensagens, carregando, aberto]);

    useEffect(() => {
        const t = setTimeout(() => setMostrarBalao(false), 6000);
        return () => clearTimeout(t);
    }, []);

    const enviar = async (pergunta: string) => {
        const limpa = pergunta.trim();
        if (!limpa || carregando) return;
        const novas: Mensagem[] = [...mensagens, {papel: "user", texto: limpa}];
        setMensagens(novas);
        setTexto("");
        setCarregando(true);
        try {
            const historico = novas
                .filter((m) => !m.erro)
                .slice(-20)
                .map(({papel, texto}) => ({papel, texto}));
            const {data} = await api.post("/assistente/chat", {mensagens: historico, pagina: location.pathname});
            const sugestoes = Array.isArray(data.sugestoes) ? data.sugestoes.filter((x: unknown) => typeof x === "string").slice(0, 4) : [];
            setMensagens((atual) => [...atual, {papel: "assistant", texto: data.resposta, sugestoes}]);
        } catch (e: any) {
            const msg = e?.response?.data?.message
                || (e?.isNetworkError
                    ? "Sem conexão com o servidor. Verifique a internet e tente de novo."
                    : "Não consegui responder agora. Tente de novo em instantes.");
            setMensagens((atual) => [...atual, {papel: "assistant", texto: msg, erro: true}]);
        } finally {
            setCarregando(false);
        }
    };

    const ultima = mensagens[mensagens.length - 1];

    if (!aberto) {
        return (
            <>
                {mostrarBalao && <Balao>Precisa de ajuda? Clique em mim!</Balao>}
                <Tooltip title="Assistente da Esteira" placement="left">
                    <BotaoBoneco
                        type="button"
                        aria-label="Abrir o Assistente da Esteira"
                        onClick={() => {
                            setAberto(true);
                            setMostrarBalao(false);
                        }}
                    >
                        <Boneco/>
                    </BotaoBoneco>
                </Tooltip>
            </>
        );
    }

    return (
        <Painel role="dialog" aria-label="Assistente da Esteira">
            <Cabecalho>
                <Boneco tamanho={36}/>
                <div style={{flex: 1, lineHeight: 1.2}}>
                    <div style={{fontWeight: 600}}>Assistente da Esteira</div>
                    <div style={{fontSize: 12, opacity: 0.85}}>Consulta seus processos e tira dúvidas</div>
                </div>
                {mensagens.length > 0 && (
                    <Tooltip title="Limpar conversa">
                        <Button
                            type="text"
                            aria-label="Limpar conversa"
                            icon={<DeleteOutlined style={{color: "#fff"}}/>}
                            onClick={() => setMensagens([])}
                        />
                    </Tooltip>
                )}
                <Tooltip title="Fechar">
                    <Button
                        type="text"
                        aria-label="Fechar o assistente"
                        icon={<CloseOutlined style={{color: "#fff"}}/>}
                        onClick={() => setAberto(false)}
                    />
                </Tooltip>
            </Cabecalho>

            <Corpo aria-live="polite">
                <Bolha $minha={false}><Formatado texto={BOAS_VINDAS}/></Bolha>
                {mensagens.length === 0 && (
                    <Sugestoes>
                        {(admin ? SUGESTOES_ADMIN : SUGESTOES).map((s) => (
                            <Sugestao key={s} type="button" onClick={() => enviar(s)}>{s}</Sugestao>
                        ))}
                    </Sugestoes>
                )}
                {mensagens.map((m, i) => (
                    <Bolha key={i} $minha={m.papel === "user"} $erro={m.erro}>
                        {m.papel === "user" ? m.texto : <Formatado texto={m.texto}/>}
                    </Bolha>
                ))}
                {!carregando && ultima?.papel === "assistant" && !!ultima.sugestoes?.length && (
                    <Sugestoes aria-label="Perguntas sugeridas">
                        {ultima.sugestoes.map((s) => (
                            <Sugestao key={s} type="button" onClick={() => enviar(s)}>{s}</Sugestao>
                        ))}
                    </Sugestoes>
                )}
                {carregando && (
                    <Digitando aria-label="O assistente está escrevendo"><span/><span/><span/></Digitando>
                )}
                <div ref={fimRef}/>
            </Corpo>

            <Rodape
                onSubmit={(e) => {
                    e.preventDefault();
                    enviar(texto);
                }}
            >
                <Input.TextArea
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                    onPressEnter={(e) => {
                        if (!e.shiftKey) {
                            e.preventDefault();
                            enviar(texto);
                        }
                    }}
                    placeholder={admin ? "Escreva sua dúvida ou demanda..." : "Escreva sua dúvida..."}
                    autoSize={{minRows: 1, maxRows: 4}}
                    maxLength={2000}
                    disabled={carregando}
                    aria-label="Sua pergunta"
                />
                <Button
                    type="primary"
                    htmlType="submit"
                    icon={<SendOutlined/>}
                    loading={carregando}
                    disabled={!texto.trim()}
                    aria-label="Enviar pergunta"
                    style={{background: AZUL, borderColor: AZUL}}
                />
            </Rodape>
        </Painel>
    );
};

export default AssistenteFlutuante;
