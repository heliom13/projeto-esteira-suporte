import React, {useEffect, useRef, useState} from "react";
import {useLocation} from "react-router-dom";
import styled, {keyframes} from "styled-components";
import {Input, Tooltip} from "antd";
import {ArrowRightOutlined, CloseOutlined, DeleteOutlined, SendOutlined} from "@ant-design/icons";
import api from "../../services/api";
import {useAuth} from "../../contexts/AuthContext";

/**
 * Assistente de IA da Esteira: boneco flutuante no canto inferior direito.
 * Clicar abre um chat de suporte que responde dúvidas de uso do sistema
 * (back-end: POST /v1/assistente/chat, com base no manual da Esteira).
 */

type Mensagem = { papel: "user" | "assistant"; texto: string; erro?: boolean; sugestoes?: string[]; hora?: string };

const agora = () => new Date().toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"});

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
    "Consulto processos, etapas, atrasos, tarefas e clientes, e explico o passo a passo de qualquer tela da Esteira.";

const AZUL_ESCURO = "#2F45C9";
const MARINHO = "#1d2b7a";
const GRADIENTE = `linear-gradient(135deg, ${AZUL} 0%, ${AZUL_ESCURO} 100%)`;

const flutuar = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
`;

const pulsar = keyframes`
  0% { transform: scale(0.9); opacity: 0.55; }
  70% { transform: scale(1.35); opacity: 0; }
  100% { transform: scale(1.35); opacity: 0; }
`;

const aparecer = keyframes`
  from { opacity: 0; transform: translateY(16px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
`;

const entrar = keyframes`
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
`;

const pular = keyframes`
  0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
  30% { transform: translateY(-4px); opacity: 1; }
`;

const semMovimento = `
  @media (prefers-reduced-motion: reduce) {
    animation: none !important;
    &::before { animation: none !important; }
  }
`;

const BotaoBoneco = styled.button`
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 1000;
  width: 68px;
  height: 68px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
  animation: ${flutuar} 3.2s ease-in-out infinite;
  filter: drop-shadow(0 8px 18px rgba(47, 69, 201, 0.45));
  transition: transform 0.2s ease;
  &::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: ${AZUL};
    animation: ${pulsar} 2.6s ease-out infinite;
    z-index: -1;
  }
  &:hover { animation-play-state: paused; transform: scale(1.07); }
  &:focus-visible { outline: 3px solid #ffd666; outline-offset: 4px; }
  ${semMovimento}
`;

const Balao = styled.div`
  position: fixed;
  right: 104px;
  bottom: 40px;
  z-index: 1000;
  max-width: 220px;
  background: #fff;
  color: #1f2340;
  padding: 10px 14px;
  border-radius: 14px 14px 4px 14px;
  border: 1px solid #e3e8fb;
  box-shadow: 0 10px 30px rgba(31, 35, 64, 0.14);
  font-size: 13px;
  line-height: 1.4;
  pointer-events: none;
  animation: ${aparecer} 0.35s ease-out;
  strong { color: ${AZUL_ESCURO}; display: block; margin-bottom: 2px; }
  ${semMovimento}
`;

const Painel = styled.section`
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 1001;
  width: 400px;
  max-width: calc(100vw - 32px);
  height: 620px;
  max-height: calc(100vh - 48px);
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 20px;
  border: 1px solid rgba(71, 98, 234, 0.12);
  box-shadow: 0 24px 60px rgba(31, 35, 64, 0.22), 0 4px 14px rgba(31, 35, 64, 0.08);
  overflow: hidden;
  animation: ${aparecer} 0.25s ease-out;
  font-family: inherit;
  ${semMovimento}
  @media (max-width: 480px) {
    right: 0;
    bottom: 0;
    width: 100vw;
    max-width: 100vw;
    height: 100vh;
    max-height: 100vh;
    border-radius: 0;
    border: none;
  }
`;

const Cabecalho = styled.header`
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 14px 16px 16px;
  background: ${GRADIENTE};
  color: #fff;
  overflow: hidden;
  &::after {
    content: "";
    position: absolute;
    right: -40px;
    top: -60px;
    width: 160px;
    height: 160px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.08);
    pointer-events: none;
  }
`;

const AvatarCabecalho = styled.div`
  position: relative;
  flex-shrink: 0;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.35);
  svg { display: block; }
  &::after {
    content: "";
    position: absolute;
    right: -1px;
    bottom: -1px;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #52c41a;
    border: 2px solid ${AZUL_ESCURO};
  }
`;

const Titulo = styled.div`
  flex: 1;
  min-width: 0;
  line-height: 1.25;
  .nome { font-weight: 600; font-size: 15px; letter-spacing: 0.1px; }
  .status { font-size: 12px; opacity: 0.85; display: flex; align-items: center; gap: 6px; }
`;

const BotaoCabecalho = styled.button`
  position: relative;
  z-index: 1;
  width: 32px;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: #fff;
  font-size: 15px;
  cursor: pointer;
  transition: background 0.15s ease;
  &:hover { background: rgba(255, 255, 255, 0.16); }
  &:focus-visible { outline: 2px solid #ffd666; outline-offset: 1px; }
`;

const Corpo = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 18px 16px 12px;
  background: linear-gradient(180deg, #f7f8fe 0%, #eef1fb 100%);
  display: flex;
  flex-direction: column;
  gap: 12px;
  scrollbar-width: thin;
  scrollbar-color: #c9d1f5 transparent;
  &::-webkit-scrollbar { width: 6px; }
  &::-webkit-scrollbar-thumb { background: #c9d1f5; border-radius: 3px; }
`;

const Inicio = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 4px 8px 2px;
  animation: ${entrar} 0.35s ease-out;
  h3 { margin: 8px 0 4px; font-size: 17px; font-weight: 600; color: #1f2340; }
  p { margin: 0; font-size: 13px; color: #5b6180; line-height: 1.5; max-width: 300px; }
  ${semMovimento}
`;

const Linha = styled.div<{ $minha: boolean }>`
  display: flex;
  align-items: flex-end;
  gap: 8px;
  justify-content: ${(p) => (p.$minha ? "flex-end" : "flex-start")};
  animation: ${entrar} 0.25s ease-out;
  ${semMovimento}
`;

const MiniAvatar = styled.div`
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  margin-bottom: 18px;
  svg { display: block; }
`;

const Coluna = styled.div<{ $minha: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: ${(p) => (p.$minha ? "flex-end" : "flex-start")};
  max-width: 82%;
  min-width: 0;
`;

const Bolha = styled.div<{ $minha: boolean; $erro?: boolean }>`
  padding: 10px 14px;
  border-radius: ${(p) => (p.$minha ? "18px 18px 4px 18px" : "18px 18px 18px 4px")};
  background: ${(p) => (p.$minha ? GRADIENTE : p.$erro ? "#fff4f2" : "#fff")};
  color: ${(p) => (p.$minha ? "#fff" : p.$erro ? "#a8071a" : "#2a2e45")};
  border: 1px solid ${(p) => (p.$minha ? "transparent" : p.$erro ? "#ffccc7" : "#e6eaf7")};
  box-shadow: ${(p) => (p.$minha ? "0 4px 12px rgba(47, 69, 201, 0.25)" : "0 2px 6px rgba(31, 35, 64, 0.05)")};
  font-size: 14px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
  p { margin: 0 0 8px; }
  p:last-child { margin-bottom: 0; }
  strong { font-weight: 600; color: ${(p) => (p.$minha ? "#fff" : MARINHO)}; }
  ol, ul { margin: 4px 0 8px; padding-left: 20px; }
  ol:last-child, ul:last-child { margin-bottom: 0; }
  li { margin-bottom: 4px; padding-left: 2px; }
  li::marker { color: ${AZUL}; font-weight: 600; }
`;

const Hora = styled.span`
  margin: 4px 6px 0;
  font-size: 11px;
  color: #9aa0bb;
`;

const Digitando = styled.div`
  padding: 12px 16px;
  background: #fff;
  border: 1px solid #e6eaf7;
  border-radius: 18px 18px 18px 4px;
  box-shadow: 0 2px 6px rgba(31, 35, 64, 0.05);
  margin-bottom: 18px;
  span {
    display: inline-block;
    width: 7px;
    height: 7px;
    margin: 0 2px;
    border-radius: 50%;
    background: ${AZUL};
    animation: ${pular} 1.2s infinite ease-in-out;
  }
  span:nth-child(2) { animation-delay: 0.15s; }
  span:nth-child(3) { animation-delay: 0.3s; }
  @media (prefers-reduced-motion: reduce) { span { animation: none; opacity: 0.7; } }
`;

const Sugestoes = styled.div<{ $lista?: boolean }>`
  display: flex;
  flex-direction: ${(p) => (p.$lista ? "column" : "row")};
  flex-wrap: wrap;
  gap: ${(p) => (p.$lista ? "8px" : "6px")};
  padding-left: ${(p) => (p.$lista ? "0" : "36px")};
  animation: ${entrar} 0.3s ease-out;
  ${semMovimento}
`;

const Sugestao = styled.button`
  border: 1px solid #d9e0fb;
  background: #fff;
  color: ${AZUL_ESCURO};
  border-radius: 999px;
  padding: 6px 13px;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition: all 0.15s ease;
  &:hover { background: ${AZUL}; border-color: ${AZUL}; color: #fff; transform: translateY(-1px); box-shadow: 0 4px 10px rgba(71, 98, 234, 0.25); }
  &:focus-visible { outline: 2px solid ${AZUL}; outline-offset: 2px; }
`;

const CartaoSugestao = styled.button`
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 14px;
  border: 1px solid #e3e8fb;
  border-radius: 14px;
  background: #fff;
  color: #2a2e45;
  font-size: 13.5px;
  text-align: left;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(31, 35, 64, 0.04);
  transition: all 0.15s ease;
  .texto { flex: 1; }
  .seta { color: #b4bce0; font-size: 12px; transition: transform 0.15s ease, color 0.15s ease; }
  &:hover { border-color: ${AZUL}; box-shadow: 0 6px 16px rgba(71, 98, 234, 0.15); transform: translateY(-1px); }
  &:hover .seta { color: ${AZUL}; transform: translateX(3px); }
  &:focus-visible { outline: 2px solid ${AZUL}; outline-offset: 2px; }
`;

const Rodape = styled.form`
  padding: 10px 12px 8px;
  background: #fff;
  border-top: 1px solid #eef0f8;
`;

const CaixaTexto = styled.div<{ $foco: boolean }>`
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 6px 6px 6px 14px;
  border-radius: 22px;
  background: #f5f7fd;
  border: 1px solid ${(p) => (p.$foco ? AZUL : "#e3e8fb")};
  box-shadow: ${(p) => (p.$foco ? "0 0 0 3px rgba(71, 98, 234, 0.12)" : "none")};
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
  textarea.ant-input {
    padding: 6px 0 !important;
    background: transparent;
    font-size: 14px;
    resize: none;
    box-shadow: none !important;
  }
`;

const BotaoEnviar = styled.button`
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 50%;
  background: ${GRADIENTE};
  color: #fff;
  font-size: 15px;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(47, 69, 201, 0.3);
  transition: transform 0.15s ease, opacity 0.15s ease;
  &:hover:not(:disabled) { transform: scale(1.06); }
  &:disabled { opacity: 0.4; cursor: default; box-shadow: none; }
  &:focus-visible { outline: 2px solid #ffd666; outline-offset: 2px; }
`;

const Dica = styled.div`
  margin-top: 6px;
  text-align: center;
  font-size: 11px;
  color: #a3a9c4;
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
    const {hasAnyRole, user} = useAuth();
    const admin = hasAnyRole(["ADMIN"]);
    const [aberto, setAberto] = useState(false);
    const [mostrarBalao, setMostrarBalao] = useState(true);
    const [texto, setTexto] = useState("");
    const [carregando, setCarregando] = useState(false);
    const [foco, setFoco] = useState(false);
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
        // Sem conversa, a tela inicial fica no topo; com conversa, desce até a última mensagem.
        if (mensagens.length || carregando) fimRef.current?.scrollIntoView({behavior: "smooth"});
    }, [mensagens, carregando, aberto]);

    useEffect(() => {
        const t = setTimeout(() => setMostrarBalao(false), 6000);
        return () => clearTimeout(t);
    }, []);

    const enviar = async (pergunta: string) => {
        const limpa = pergunta.trim();
        if (!limpa || carregando) return;
        const novas: Mensagem[] = [...mensagens, {papel: "user", texto: limpa, hora: agora()}];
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
            setMensagens((atual) => [...atual, {papel: "assistant", texto: data.resposta, sugestoes, hora: agora()}]);
        } catch (e: any) {
            const msg = e?.response?.data?.message
                || (e?.isNetworkError
                    ? "Sem conexão com o servidor. Verifique a internet e tente de novo."
                    : "Não consegui responder agora. Tente de novo em instantes.");
            setMensagens((atual) => [...atual, {papel: "assistant", texto: msg, erro: true, hora: agora()}]);
        } finally {
            setCarregando(false);
        }
    };

    const ultima = mensagens[mensagens.length - 1];
    const primeiroNome = (user?.name || "").trim().split(" ")[0];

    if (!aberto) {
        return (
            <>
                {mostrarBalao && (
                    <Balao><strong>Precisa de ajuda?</strong>Clique em mim e pergunte o que quiser sobre a Esteira.</Balao>
                )}
                <Tooltip title="Assistente da Esteira" placement="left">
                    <BotaoBoneco
                        type="button"
                        aria-label="Abrir o Assistente da Esteira"
                        onClick={() => {
                            setAberto(true);
                            setMostrarBalao(false);
                        }}
                    >
                        <Boneco tamanho={68}/>
                    </BotaoBoneco>
                </Tooltip>
            </>
        );
    }

    return (
        <Painel role="dialog" aria-label="Assistente da Esteira">
            <Cabecalho>
                <AvatarCabecalho><Boneco tamanho={42}/></AvatarCabecalho>
                <Titulo>
                    <div className="nome">Assistente da Esteira</div>
                    <div className="status">Online · responde na hora</div>
                </Titulo>
                {mensagens.length > 0 && (
                    <Tooltip title="Nova conversa">
                        <BotaoCabecalho type="button" aria-label="Limpar conversa" onClick={() => setMensagens([])}>
                            <DeleteOutlined/>
                        </BotaoCabecalho>
                    </Tooltip>
                )}
                <Tooltip title="Fechar">
                    <BotaoCabecalho type="button" aria-label="Fechar o assistente" onClick={() => setAberto(false)}>
                        <CloseOutlined/>
                    </BotaoCabecalho>
                </Tooltip>
            </Cabecalho>

            <Corpo aria-live="polite">
                {mensagens.length === 0 && (
                    <>
                        <Inicio>
                            <Boneco tamanho={54}/>
                            <h3>Olá{primeiroNome ? `, ${primeiroNome}` : ""}! Como posso ajudar?</h3>
                            <p>{BOAS_VINDAS}</p>
                        </Inicio>
                        <Sugestoes $lista>
                            {(admin ? SUGESTOES_ADMIN : SUGESTOES).map((s) => (
                                <CartaoSugestao key={s} type="button" onClick={() => enviar(s)}>
                                    <span className="texto">{s}</span>
                                    <ArrowRightOutlined className="seta"/>
                                </CartaoSugestao>
                            ))}
                        </Sugestoes>
                    </>
                )}
                {mensagens.map((m, i) => {
                    const minha = m.papel === "user";
                    return (
                        <Linha key={i} $minha={minha}>
                            {!minha && <MiniAvatar><Boneco tamanho={28}/></MiniAvatar>}
                            <Coluna $minha={minha}>
                                <Bolha $minha={minha} $erro={m.erro}>
                                    {minha ? m.texto : <Formatado texto={m.texto}/>}
                                </Bolha>
                                {m.hora && <Hora>{m.hora}</Hora>}
                            </Coluna>
                        </Linha>
                    );
                })}
                {!carregando && ultima?.papel === "assistant" && !!ultima.sugestoes?.length && (
                    <Sugestoes aria-label="Perguntas sugeridas">
                        {ultima.sugestoes.map((s) => (
                            <Sugestao key={s} type="button" onClick={() => enviar(s)}>{s}</Sugestao>
                        ))}
                    </Sugestoes>
                )}
                {carregando && (
                    <Linha $minha={false}>
                        <MiniAvatar><Boneco tamanho={28}/></MiniAvatar>
                        <Digitando aria-label="O assistente está escrevendo"><span/><span/><span/></Digitando>
                    </Linha>
                )}
                <div ref={fimRef}/>
            </Corpo>

            <Rodape
                onSubmit={(e) => {
                    e.preventDefault();
                    enviar(texto);
                }}
            >
                <CaixaTexto $foco={foco}>
                    <Input.TextArea
                        bordered={false}
                        value={texto}
                        onChange={(e) => setTexto(e.target.value)}
                        onFocus={() => setFoco(true)}
                        onBlur={() => setFoco(false)}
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
                    <BotaoEnviar type="submit" disabled={!texto.trim() || carregando} aria-label="Enviar pergunta">
                        <SendOutlined/>
                    </BotaoEnviar>
                </CaixaTexto>
                <Dica>Enter envia · Shift+Enter quebra linha</Dica>
            </Rodape>
        </Painel>
    );
};

export default AssistenteFlutuante;
